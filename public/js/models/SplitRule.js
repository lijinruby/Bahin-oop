import { BahinError } from './BahinError.js';
import { Money } from './Money.js';
/** Shared steps for splitting. Each child only decides how heavy a member's share is. */
export class SplitRule {
    split(total, members) {
        const shares = Money.allocate(total, members.map(m => this.weightFor(m)));
        return new Map(members.map((m, i) => [m.id, shares[i]]));
    }
    toJSON() { return { type: this.type }; }
    static create(type, weights = {}) {
        if (type === 'equal')
            return new EqualSplit();
        if (type === 'days')
            return new DaysPresentSplit();
        if (type === 'custom')
            return new CustomSplit(weights);
        throw new BahinError('Unknown split rule');
    }
}
export class EqualSplit extends SplitRule {
    type = 'equal';
    label = 'Equal shares';
    weightFor() { return 1; }
}
export class DaysPresentSplit extends SplitRule {
    type = 'days';
    label = 'By days present';
    weightFor(member) { return member.days; }
}
/** The user types a number per person, such as hours of aircon use. */
export class CustomSplit extends SplitRule {
    type = 'custom';
    label = 'Custom weights';
    #weights;
    constructor(weights) {
        super();
        this.#weights = { ...weights };
    }
    weightFor(member) { return this.#weights[member.id] ?? 0; }
    toJSON() {
        return { type: this.type, weights: { ...this.#weights } };
    }
}
