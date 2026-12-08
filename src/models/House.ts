import { BahinError } from './BahinError.js';
import { ChoreRoster, RosterData } from './ChoreRoster.js';
import { Expense, ExpenseFactory } from './Expense.js';
import { DebtSimplifier, Ledger, Transfer } from './Ledger.js';
import { Member, MemberData } from './Member.js';
import { Money } from './Money.js';
import { ReminderLadder } from './Notifier.js';
import { SplitRule } from './SplitRule.js';

export interface BillForm {
  kind: string; description: string; amount: string; payerId: string;
  peopleIds: string[]; date: string; rule?: SplitRule;
}

export interface HouseData {
  name: string;
  members: MemberData[];
  expenses: ReturnType<Expense['toJSON']>[];
  payments: Transfer[];
  chores: RosterData;
  reminders: [string, number][];
  activity: string[];
}

/** The whole household. It is built from smaller objects (composition). */
export class House {
  readonly name: string;
  readonly #members: Member[] = [];
  readonly ledger = new Ledger();
  chores = new ChoreRoster();
  #reminders = new Map<string, number>();
  #activity: string[] = [];
  readonly #ladder = new ReminderLadder();

  constructor(name: string) {
    this.name = name.trim();
    if (!this.name || this.name.length > 50) throw new BahinError('Give your house a name (up to 50 characters)');
  }

  get members(): readonly Member[] { return this.#members; }
  get activity(): readonly string[] { return this.#activity; }

  member(id: string): Member {
    const member = this.#members.find(m => m.id === id);
    if (!member) throw new BahinError('Unknown housemate');
    return member;
  }

  addMember(name: string, days = 30, id?: string): Member {
    const member = new Member(name, days, id);
    this.#assertFreeName(member.name, member.id);
    this.#members.push(member);
    this.#note(`${member.name} joined`);
    return member;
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
    if (this.#members.some(m => m.id !== ownId && m.name.toLowerCase() === name.toLowerCase())) {
      throw new BahinError(`${name} is already in the house`);
    }
  }

  addBill(form: BillForm): Expense {
    const expense = ExpenseFactory.create(form.kind, {
      description: form.description,
      cents: Money.parse(form.amount),
      payer: this.member(form.payerId),
      people: form.peopleIds.map(id => this.member(id)),
      date: form.date,
      rule: form.rule,
    });
    this.ledger.addExpense(expense);
    this.#note(`${expense.payer.name} logged ${expense.description}, ${Money.format(expense.cents)}`);
    return expense;
  }

  removeBill(id: string): void {
    this.ledger.removeExpense(id);
    this.#note('A bill was removed');
  }

  balances(): Map<string, number> { return this.ledger.balances(this.#members); }

  suggestedPayments(): Transfer[] { return new DebtSimplifier().simplify(this.balances()); }

  markPaid(transfer: Transfer): void {
    this.ledger.addPayment(transfer);
    this.#reminders.delete(transfer.from);
    this.#note(`${this.member(transfer.from).name} paid ${this.member(transfer.to).name} ${Money.format(transfer.cents)}`);
  }

  nextReminder(memberId: string): string {
    return this.#ladder.step(this.#reminders.get(memberId) ?? 0).channel;
  }

  remind(transfer: Transfer): string {
    const count = this.#reminders.get(transfer.from) ?? 0;
    const message = this.#ladder.step(count).notify(this.member(transfer.from), Money.format(transfer.cents));
    this.#reminders.set(transfer.from, count + 1);
    this.#note(message);
    return message;
  }

  #note(message: string): void {
    this.#activity = [message, ...this.#activity].slice(0, 30);
  }

  toJSON(): HouseData {
    return {
      name: this.name,
      members: this.#members.map(m => m.toJSON()),
      expenses: this.ledger.expenses.map(e => e.toJSON()),
      payments: [...this.ledger.payments],
      chores: this.chores.toJSON(),
      reminders: [...this.#reminders],
      activity: [...this.#activity],
    };
  }

  static fromJSON(data: HouseData): House {
    const house = new House(data.name);
    for (const m of data.members) house.addMember(m.name, m.days, m.id);
    for (const e of data.expenses) {
      house.ledger.addExpense(ExpenseFactory.create(e.kind, {
        id: e.id, description: e.description, cents: e.cents, date: e.date,
        payer: house.member(e.payer), people: e.people.map(id => house.member(id)),
        rule: e.rule ? SplitRule.create(e.rule.type, e.rule.weights) : undefined,
      }));
    }
    data.payments.forEach(p => house.ledger.addPayment(p));
    house.chores = new ChoreRoster(data.chores);
    house.#reminders = new Map(data.reminders);
    house.#activity = [...data.activity];
    return house;
  }
}
