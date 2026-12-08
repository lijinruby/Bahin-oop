import { BahinError, newId } from './BahinError.js';
import { DaysPresentSplit, EqualSplit } from './SplitRule.js';
/** Parent of every bill. Children choose their own default split rule (inheritance + polymorphism). */
export class Expense {
    id;
    description;
    cents;
    payer;
    people;
    date;
    #chosenRule;
    constructor(input) {
        const description = input.description.trim();
        if (!description || description.length > 60)
            throw new BahinError('Add a description (up to 60 characters)');
        if (!Number.isInteger(input.cents) || input.cents <= 0)
            throw new BahinError('Amount must be more than zero');
        if (!input.people.length)
            throw new BahinError('Pick at least one person to split with');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date))
            throw new BahinError('Pick a bill date');
        this.id = input.id ?? newId();
        this.description = description;
        this.cents = input.cents;
        this.payer = input.payer;
        this.people = [...input.people];
        this.date = input.date;
        this.#chosenRule = input.rule;
    }
    get rule() { return this.#chosenRule ?? this.defaultRule(); }
    shares() { return this.rule.split(this.cents, [...this.people]); }
    toJSON() {
        return {
            kind: this.kind, id: this.id, description: this.description, cents: this.cents,
            payer: this.payer.id, people: this.people.map(m => m.id), date: this.date,
            rule: this.#chosenRule?.toJSON() ?? null,
        };
    }
}
export class ElectricityBill extends Expense {
    kind = 'electricity';
    category = 'Electricity';
    icon = '⚡';
    defaultRule() { return new DaysPresentSplit(); }
}
export class WaterBill extends Expense {
    kind = 'water';
    category = 'Water';
    icon = '💧';
    defaultRule() { return new DaysPresentSplit(); }
}
export class InternetBill extends Expense {
    kind = 'internet';
    category = 'Internet';
    icon = '📶';
    defaultRule() { return new EqualSplit(); }
}
export class GroceryExpense extends Expense {
    kind = 'grocery';
    category = 'Groceries';
    icon = '🛒';
    defaultRule() { return new EqualSplit(); }
}
export class OtherExpense extends Expense {
    kind = 'other';
    category = 'Other';
    icon = '🧾';
    defaultRule() { return new EqualSplit(); }
}
const TYPES = {
    electricity: ElectricityBill, water: WaterBill, internet: InternetBill,
    grocery: GroceryExpense, other: OtherExpense,
};
export class ExpenseFactory {
    static kinds = Object.keys(TYPES);
    static create(kind, input) {
        const Type = TYPES[kind];
        if (!Type)
            throw new BahinError('Unknown bill category');
        return new Type(input);
    }
}
