import { BahinError, newId } from './BahinError.js';
import { Member } from './Member.js';
import { DaysPresentSplit, EqualSplit, SplitRule } from './SplitRule.js';

export type ExpenseKind = 'electricity' | 'water' | 'internet' | 'grocery' | 'other';

export interface ExpenseInput {
  id?: string;
  description: string;
  cents: number;
  payer: Member;
  people: Member[];
  date: string;
  rule?: SplitRule;
}

/** Parent of every bill. Children choose their own default split rule (inheritance + polymorphism). */
export abstract class Expense {
  abstract readonly kind: ExpenseKind;
  abstract readonly category: string;
  abstract readonly icon: string;
  protected abstract defaultRule(): SplitRule;

  readonly id: string;
  readonly description: string;
  readonly cents: number;
  readonly payer: Member;
  readonly people: readonly Member[];
  readonly date: string;
  readonly #chosenRule?: SplitRule;

  constructor(input: ExpenseInput) {
    const description = input.description.trim();
    if (!description || description.length > 60) throw new BahinError('Add a description (up to 60 characters)');
    if (!Number.isInteger(input.cents) || input.cents <= 0) throw new BahinError('Amount must be more than zero');
    if (!input.people.length) throw new BahinError('Pick at least one person to split with');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) throw new BahinError('Pick a bill date');
    this.id = input.id ?? newId();
    this.description = description;
    this.cents = input.cents;
    this.payer = input.payer;
    this.people = [...input.people];
    this.date = input.date;
    this.#chosenRule = input.rule;
  }

  get rule(): SplitRule { return this.#chosenRule ?? this.defaultRule(); }

  shares(): Map<string, number> { return this.rule.split(this.cents, [...this.people]); }

  toJSON() {
    return {
      kind: this.kind, id: this.id, description: this.description, cents: this.cents,
      payer: this.payer.id, people: this.people.map(m => m.id), date: this.date,
      rule: this.#chosenRule?.toJSON() ?? null,
    };
  }
}

export class ElectricityBill extends Expense {
  readonly kind = 'electricity';
  readonly category = 'Electricity';
  readonly icon = '⚡';
  protected defaultRule(): SplitRule { return new DaysPresentSplit(); }
}

export class WaterBill extends Expense {
  readonly kind = 'water';
  readonly category = 'Water';
  readonly icon = '💧';
  protected defaultRule(): SplitRule { return new DaysPresentSplit(); }
}

export class InternetBill extends Expense {
  readonly kind = 'internet';
  readonly category = 'Internet';
  readonly icon = '📶';
  protected defaultRule(): SplitRule { return new EqualSplit(); }
}

export class GroceryExpense extends Expense {
  readonly kind = 'grocery';
  readonly category = 'Groceries';
  readonly icon = '🛒';
  protected defaultRule(): SplitRule { return new EqualSplit(); }
}

export class OtherExpense extends Expense {
  readonly kind = 'other';
  readonly category = 'Other';
  readonly icon = '🧾';
  protected defaultRule(): SplitRule { return new EqualSplit(); }
}

const TYPES = {
  electricity: ElectricityBill, water: WaterBill, internet: InternetBill,
  grocery: GroceryExpense, other: OtherExpense,
};

export class ExpenseFactory {
  static readonly kinds = Object.keys(TYPES) as ExpenseKind[];

  static create(kind: string, input: ExpenseInput): Expense {
    const Type = TYPES[kind as ExpenseKind];
    if (!Type) throw new BahinError('Unknown bill category');
    return new Type(input);
  }
}
