import { BahinError } from './BahinError';
import { ChoreRoster, RosterData } from './ChoreRoster';
import { Dates } from './Dates';
import { Expense, ExpenseFactory } from './Expense';
import { DebtSimplifier, Ledger, Transfer } from './Ledger';
import { Member, MemberData } from './Member';
import { Money } from './Money';
import { ReminderLadder } from './Notifier';
import { RecurringBill, RecurringData } from './RecurringBill';
import { SplitRule } from './SplitRule';

export interface BillForm {
  kind: string; description: string; amount: string; payerId: string;
  peopleIds: string[]; date: string; due?: string; rule?: SplitRule;
  /** Make the same bill again every month (only used when adding a bill). */
  repeat?: boolean;
}

export type ActivityKind = 'bill' | 'payment' | 'reminder' | 'chores' | 'time' | 'note';
export interface ActivityEntry { message: string; at: number; kind: ActivityKind; }

export interface HouseData {
  name: string;
  me: string | null;
  clock: string | null;
  members: MemberData[];
  expenses: ReturnType<Expense['toJSON']>[];
  payments: Transfer[];
  chores: RosterData;
  reminders: [string, number][];
  activity: ActivityEntry[];
  recurring: RecurringData[];
}

/** The whole household. It is built from smaller objects (composition). */
export class House {
  readonly name: string;
  readonly #members: Member[] = [];
  readonly ledger = new Ledger();
  chores = new ChoreRoster();
  #reminders = new Map<string, number>();
  #activity: ActivityEntry[] = [];
  #meId: string | null = null;
  #clock: string | null = null; // null = real time; a date = the demo clock
  readonly #ladder = new ReminderLadder();
  #recurring: RecurringBill[] = [];

  constructor(name: string) {
    this.name = name.trim();
    if (!this.name || this.name.length > 50) throw new BahinError('Give your house a name (up to 50 characters)');
  }

  /** Housemates who live here now. */
  get members(): readonly Member[] { return this.#members.filter(m => m.active); }
  /** Everyone ever in the house, including people who left. Old bills still point at them. */
  get allMembers(): readonly Member[] { return this.#members; }
  get recurring(): readonly RecurringBill[] { return this.#recurring; }
  get activity(): readonly ActivityEntry[] { return this.#activity; }
  get ladder(): ReminderLadder { return this.#ladder; }

  /** The person using this device. */
  get me(): Member | undefined {
    const active = this.members;
    return active.find(m => m.id === this.#meId) ?? active[0];
  }

  setMe(id: string): void {
    const member = this.member(id);
    if (!member.active) throw new BahinError(`${member.name} has left the house`);
    this.#meId = member.id;
  }

  /** Today's date in the house. The demo can fast-forward it. */
  get today(): string { return this.#clock ?? Dates.today(); }
  get month(): string { return Dates.monthOf(this.today); }
  get clock(): string | null { return this.#clock; }

  member(id: string): Member {
    const member = this.#members.find(m => m.id === id);
    if (!member) throw new BahinError('Unknown housemate');
    return member;
  }

  addMember(name: string, days = 30, id?: string): Member {
    const member = new Member(name, days, id);
    this.#assertFreeName(member.name, member.id);
    this.#members.push(member);
    this.#meId ??= member.id;
    this.log(`${member.name} joined`, 'note');
    return member;
  }

  /**
   * Takes a housemate out of the house. Someone who was never in a bill is deleted. Everyone else is kept
   * as "left", so old bills and reports stay correct. They must be settled up first, or their debt would vanish.
   */
  removeMember(id: string): void {
    const member = this.member(id);
    if (!member.active) return;
    if (member.id === this.me?.id) throw new BahinError('Tap “Me” on another housemate first, then remove this one');
    const balance = this.balances().get(id) ?? 0;
    if (balance !== 0) {
      throw new BahinError(`${member.name} ${balance < 0 ? 'still owes' : 'is still owed'} ${Money.format(Math.abs(balance))}. Settle up first`);
    }
    // Bills they paid can no longer repeat; bills they shared simply continue without them.
    const stopped = this.#recurring.filter(r => r.data.payer === id);
    this.#recurring = this.#recurring.filter(r => r.data.payer !== id);
    this.#recurring.forEach(r => r.dropPerson(id));
    this.#recurring = this.#recurring.filter(r => r.data.people.length > 0);
    this.#reminders.delete(id);
    if (this.ledger.involves(id)) member.leave();
    else this.#members.splice(this.#members.indexOf(member), 1);
    this.log(`${member.name} left the house`, 'note');
    if (stopped.length) this.log(`Stopped repeating: ${stopped.map(r => r.description).join(', ')}`, 'note');
  }

  updateMember(id: string, name: string, days: number): void {
    const member = this.member(id);
    // Check everything on a copy first, so a bad value changes nothing and bills stay splittable.
    const draft = new Member(name, days, id);
    this.#assertFreeName(draft.name, id);
    const old = member.toJSON();
    member.name = draft.name;
    member.days = draft.days;
    try {
      this.ledger.expenses.forEach(e => e.shares());
    } catch (error) {
      member.name = old.name;
      member.days = old.days;
      throw error;
    }
  }

  #assertFreeName(name: string, ownId: string): void {
    if (this.members.some(m => m.id !== ownId && m.name.toLowerCase() === name.toLowerCase())) {
      throw new BahinError(`${name} is already in the house`);
    }
  }

  addBill(form: BillForm): Expense {
    const expense = this.#buildBill(form, undefined);
    this.ledger.addExpense(expense);
    if (form.repeat) this.#recurring.push(RecurringBill.from(expense));
    this.log(`${expense.payer.name} logged ${expense.description} · ${Money.format(expense.cents)}${form.repeat ? ' · repeats monthly' : ''}`, 'bill');
    return expense;
  }

  /** Changes a bill that was already logged. It keeps its place in the list, and a bad edit changes nothing. */
  updateBill(id: string, form: BillForm): Expense {
    const old = this.#bill(id);
    const expense = this.#buildBill(form, old);
    this.ledger.replaceExpense(id, expense);
    this.log(`${expense.payer.name} edited ${expense.description} · ${Money.format(expense.cents)}`, 'bill');
    return expense;
  }

  #bill(id: string): Expense {
    const bill = this.ledger.expenses.find(e => e.id === id);
    if (!bill) throw new BahinError('That bill no longer exists');
    return bill;
  }

  /** New bills can only involve current housemates. An edit may keep someone who has since left. */
  #buildBill(form: BillForm, existing?: Expense): Expense {
    const allowed = (id: string): Member => {
      const member = this.member(id);
      const wasInBill = existing && (existing.payer.id === id || existing.people.some(m => m.id === id));
      if (!member.active && !wasInBill) throw new BahinError(`${member.name} has left the house`);
      return member;
    };
    return ExpenseFactory.create(form.kind, {
      id: existing?.id,
      description: form.description,
      cents: Money.parse(form.amount),
      payer: allowed(form.payerId),
      people: form.peopleIds.map(allowed),
      date: form.date,
      due: form.due,
      rule: form.rule,
    });
  }

  removeBill(id: string): void {
    this.ledger.removeExpense(id);
    this.log('A bill was removed', 'bill');
  }

  /** Stops a bill from repeating. Bills already made stay. */
  stopRecurring(id: string): void {
    const found = this.#recurring.find(r => r.id === id);
    if (!found) return;
    this.#recurring = this.#recurring.filter(r => r !== found);
    this.log(`${found.description} will no longer repeat`, 'bill');
  }

  /**
   * Makes the bills that repeating bills owe since last time, up to today. Safe to call any time:
   * each month is only made once. Returns how many bills were added.
   */
  applyRecurring(): number {
    let made = 0;
    for (const repeat of this.#recurring) {
      const payer = this.member(repeat.data.payer);
      const people = repeat.data.people.map(id => this.member(id)).filter(m => m.active);
      if (!payer.active || !people.length) continue;
      for (const date of repeat.pendingDates(this.today)) {
        try {
          const expense = ExpenseFactory.create(repeat.data.kind, {
            description: repeat.data.description, cents: repeat.data.cents, payer, people, date,
            due: repeat.dueFor(date),
            rule: repeat.data.rule ? SplitRule.create(repeat.data.rule.type, repeat.data.rule.weights) : undefined,
          });
          this.ledger.addExpense(expense);
          this.log(`${expense.description} was added automatically · ${Money.format(expense.cents)}`, 'bill');
        } catch (error) {
          if (error instanceof BahinError) break; // for example nobody is present this month; try again later
          throw error;
        }
        repeat.markMade(date);
        made += 1;
      }
    }
    return made;
  }

  /** Housemates to show in a month's report: everyone here now, plus people who left but still have bills that month. */
  reportMembers(month: string): Member[] {
    return this.#members.filter(m => m.active
      || this.ledger.paidBy(m.id, month) > 0 || this.ledger.shareOf(m.id, month) > 0);
  }

  balances(): Map<string, number> { return this.ledger.balances(this.#members); } // includes people who left, so no debt disappears

  suggestedPayments(): Transfer[] { return new DebtSimplifier().simplify(this.balances()); }

  /** Unsettled bills whose due date has passed while money is still owed in the house. Biggest first. */
  pastDueBills(): Expense[] {
    if (!this.suggestedPayments().length) return [];
    return this.ledger.expenses.filter(e => !e.settled && e.due && e.due < this.today).sort((a, b) => b.cents - a.cents);
  }

  /** Separate debts before simplifying. Housemates who are fully square no longer owe anything, so they are left out. */
  rawDebts(): number {
    const square = new Set([...this.balances()].filter(([, cents]) => cents === 0).map(([id]) => id));
    return this.ledger.rawDebts(square);
  }

  /** Paid minus fair share for one month. Positive means they covered more than their share. */
  fairness(memberId: string, month = this.month): number {
    return this.ledger.paidBy(memberId, month) - this.ledger.shareOf(memberId, month);
  }

  markPaid(transfer: Transfer, method = 'GCash'): void {
    this.ledger.addPayment(transfer);
    this.#reminders.delete(transfer.from);
    if (!this.suggestedPayments().length) this.ledger.expenses.forEach(e => e.settle()); // everyone is square
    this.log(`${this.member(transfer.from).name} paid ${this.member(transfer.to).name} ${Money.format(transfer.cents)} via ${method}`, 'payment');
  }

  /** How many reminders this person has already been sent. */
  reminderCount(memberId: string): number { return this.#reminders.get(memberId) ?? 0; }

  nextReminder(memberId: string): string { return this.#ladder.step(this.reminderCount(memberId)).channel; }

  nextReminderLabel(memberId: string): string { return this.#ladder.step(this.reminderCount(memberId)).label; }

  remind(transfer: Transfer): string {
    const count = this.reminderCount(transfer.from);
    const message = this.#ladder.step(count).notify(this.member(transfer.from), Money.format(transfer.cents));
    this.#reminders.set(transfer.from, count + 1);
    this.log(message, 'reminder');
    return message;
  }

  /** Reminds a housemate about everything they still owe. */
  remindMember(memberId: string): string {
    const transfers = this.suggestedPayments().filter(t => t.from === memberId);
    if (!transfers.length) throw new BahinError(`${this.member(memberId).name} does not owe anything`);
    const cents = transfers.reduce((sum, t) => sum + t.cents, 0);
    return this.remind({ from: memberId, to: transfers[0].to, cents });
  }

  rotateChores(): void {
    this.chores.rotate();
    this.log('This week’s chore roster was generated', 'chores');
  }

  /** Demo helper: jump to the last day of the month so due dates pass. */
  fastForward(): void {
    const end = Dates.monthEnd(this.today);
    this.#clock = this.today >= end ? Dates.monthEnd(Dates.addDays(end, 1)) : end;
    this.log('Fast-forwarded to month end — bills are now due', 'time');
    this.applyRecurring();
  }

  log(message: string, kind: ActivityKind = 'note', at = Date.now()): void {
    this.#activity = [{ message, at, kind }, ...this.#activity].slice(0, 40);
  }

  /** Forget the activity so far (used when seeding the demo). */
  resetActivity(): void { this.#activity = []; }

  /** Makes every activity entry look older. Used so the demo does not say "just now" everywhere. */
  backdateActivity(ms: number): void { this.#activity = this.#activity.map(a => ({ ...a, at: a.at - ms })); }

  setClock(date: string | null): void { this.#clock = date; }

  toJSON(): HouseData {
    return {
      name: this.name,
      me: this.me?.id ?? null,
      clock: this.#clock,
      members: this.#members.map(m => m.toJSON()),
      expenses: this.ledger.expenses.map(e => e.toJSON()),
      payments: [...this.ledger.payments],
      chores: this.chores.toJSON(),
      reminders: [...this.#reminders],
      activity: this.#activity.map(a => ({ ...a })),
      recurring: this.#recurring.map(r => r.toJSON()),
    };
  }

  static fromJSON(data: HouseData): House {
    const house = new House(data.name);
    for (const m of data.members) {
      if (m.active === false) house.#members.push(new Member(m.name, m.days, m.id, false)); // someone who left
      else house.addMember(m.name, m.days, m.id);
    }
    if (data.me) house.setMe(data.me);
    house.#clock = data.clock ?? null;
    for (const e of data.expenses) {
      house.ledger.addExpense(ExpenseFactory.create(e.kind, {
        id: e.id, description: e.description, cents: e.cents, date: e.date, due: e.due, settled: e.settled,
        payer: house.member(e.payer), people: e.people.map(id => house.member(id)),
        rule: e.rule ? SplitRule.create(e.rule.type, e.rule.weights) : undefined,
      }));
    }
    data.payments.forEach(p => house.ledger.addPayment(p));
    house.#recurring = (data.recurring ?? []).map(r => RecurringBill.fromJSON(r));
    house.chores = new ChoreRoster(data.chores);
    house.#reminders = new Map(data.reminders);
    // Older saves kept plain text; turn those into entries.
    house.#activity = data.activity.map((a: ActivityEntry | string) =>
      typeof a === 'string' ? { message: a, at: Date.now(), kind: 'note' as const } : { ...a });
    return house;
  }
}
