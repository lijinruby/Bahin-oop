import { Dates } from './Dates';
import { Expense } from './Expense';

export interface RecurringData {
  id: string;
  kind: string;
  description: string;
  cents: number;
  payer: string;
  people: string[];
  day: number;
  dueInDays: number | null;
  rule: { type: string; weights?: Record<string, number> } | null;
  last: string; // the last month ("2026-11") a bill was made for
}

/** A bill that comes back every month, like rent or WiFi. It only remembers the pattern; the House makes the bills. */
export class RecurringBill {
  /** Never make more than this many bills in one go, so a very old save cannot flood the house. */
  static readonly maxCatchUp = 24;

  #last: string;

  constructor(readonly data: Omit<RecurringData, 'last'>, last: string) {
    this.#last = last;
  }

  /** Learns the pattern from a bill that was just added: same day each month, same due-date gap. */
  static from(bill: Expense): RecurringBill {
    const json = bill.toJSON();
    return new RecurringBill({
      id: bill.id, kind: bill.kind, description: bill.description, cents: bill.cents, payer: json.payer,
      people: json.people, day: Number(bill.date.slice(8)), rule: json.rule,
      dueInDays: bill.due ? Dates.diffDays(bill.date, bill.due) : null,
    }, Dates.monthOf(bill.date));
  }

  static fromJSON(data: RecurringData): RecurringBill {
    const { last, ...rest } = data;
    return new RecurringBill({ ...rest, people: [...rest.people] }, last);
  }

  get id(): string { return this.data.id; }
  get description(): string { return this.data.description; }
  get cents(): number { return this.data.cents; }
  get day(): number { return this.data.day; }

  /** Bill dates that have come up since the last bill, up to and including today. */
  pendingDates(today: string): string[] {
    const dates: string[] = [];
    let month = Dates.shiftMonth(this.#last, 1);
    while (dates.length < RecurringBill.maxCatchUp) {
      const date = Dates.dayIn(month, this.data.day);
      if (date > today) break;
      dates.push(date);
      month = Dates.shiftMonth(month, 1);
    }
    return dates;
  }

  dueFor(date: string): string | undefined {
    return this.data.dueInDays === null ? undefined : Dates.addDays(date, this.data.dueInDays);
  }

  markMade(date: string): void { this.#last = Dates.monthOf(date); }

  /** Takes someone out of the split, because they left the house. */
  dropPerson(memberId: string): void {
    this.data.people = this.data.people.filter(id => id !== memberId);
  }

  toJSON(): RecurringData {
    return { ...this.data, people: [...this.data.people], rule: this.data.rule && { ...this.data.rule }, last: this.#last };
  }
}
