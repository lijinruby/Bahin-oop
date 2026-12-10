import { BahinError, newId } from './BahinError';
import { Member } from './Member';
import { DaysPresentSplit, EqualSplit, SplitRule } from './SplitRule';

export type ExpenseKind = 'electricity' | 'water' | 'internet' | 'grocery' | 'rice' | 'gas' | 'other';

export interface ExpenseInput {
  id?: string;
  description: string;
  cents: number;
  payer: Member;
  people: Member[];
  date: string;
  due?: string | null;
  settled?: boolean;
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
  readonly due: string | null;
  readonly #chosenRule?: SplitRule;
  #settled: boolean;

  constructor(input: ExpenseInput) {
    const description = input.description.trim();
    if (!description || description.length > 60) throw new BahinError('Add a description (up to 60 characters)');
    if (!Number.isInteger(input.cents) || input.cents <= 0) throw new BahinError('Amount must be more than zero');
    if (!input.people.length) throw new BahinError('Pick at least one person to split with');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) throw new BahinError('Pick a bill date');
    if (input.due && !/^\d{4}-\d{2}-\d{2}$/.test(input.due)) throw new BahinError('Pick a valid due date');
    this.id = input.id ?? newId();
    this.description = description;
    this.cents = input.cents;
    this.payer = input.payer;
    this.people = [...input.people];
    this.date = input.date;
    this.due = input.due || null;
    this.#settled = input.settled ?? false;
    this.#chosenRule = input.rule;
  }

  /** True once everyone has paid each other back for this bill. */
  get settled(): boolean { return this.#settled; }
  settle(): void { this.#settled = true; }

  get rule(): SplitRule { return this.#chosenRule ?? this.defaultRule(); }

  shares(): Map<string, number> { return this.rule.split(this.cents, [...this.people]); }

  toJSON() {
    return {
      kind: this.kind, id: this.id, description: this.description, cents: this.cents,
      payer: this.payer.id, people: this.people.map(m => m.id), date: this.date, due: this.due, settled: this.#settled,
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

export class RiceExpense extends Expense {
  readonly kind = 'rice';
  readonly category = 'Rice';
  readonly icon = '🍚';
  protected defaultRule(): SplitRule { return new EqualSplit(); }
}

export class GasExpense extends Expense {
  readonly kind = 'gas';
  readonly category = 'Gas';
  readonly icon = '🔥';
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
  grocery: GroceryExpense, rice: RiceExpense, gas: GasExpense, other: OtherExpense,
};

const LABELS: Record<ExpenseKind, string> = {
  electricity: 'Electricity', water: 'Water', internet: 'Internet', grocery: 'Groceries', rice: 'Rice', gas: 'Gas', other: 'Other',
};

export class ExpenseFactory {
  static readonly kinds = Object.keys(TYPES) as ExpenseKind[];

  static label(kind: ExpenseKind): string { return LABELS[kind]; }

  static create(kind: string, input: ExpenseInput): Expense {
    const Type = TYPES[kind as ExpenseKind];
    if (!Type) throw new BahinError('Unknown bill category');
    return new Type(input);
  }
}
