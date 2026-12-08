import { BahinError } from './BahinError.js';
import { Member } from './Member.js';
import { Money } from './Money.js';

export type RuleType = 'equal' | 'days' | 'custom';

/** What any splitting rule must be able to do (interface). */
export interface ISplit {
  readonly type: RuleType;
  readonly label: string;
  split(total: number, members: Member[]): Map<string, number>;
}

/** Shared steps for splitting. Each child only decides how heavy a member's share is. */
export abstract class SplitRule implements ISplit {
  abstract readonly type: RuleType;
  abstract readonly label: string;
  protected abstract weightFor(member: Member): number;

  split(total: number, members: Member[]): Map<string, number> {
    const shares = Money.allocate(total, members.map(m => this.weightFor(m)));
    return new Map(members.map((m, i) => [m.id, shares[i]]));
  }

  toJSON(): { type: RuleType; weights?: Record<string, number> } { return { type: this.type }; }

  static create(type: string, weights: Record<string, number> = {}): SplitRule {
    if (type === 'equal') return new EqualSplit();
    if (type === 'days') return new DaysPresentSplit();
    if (type === 'custom') return new CustomSplit(weights);
    throw new BahinError('Unknown split rule');
  }
}

export class EqualSplit extends SplitRule {
  readonly type = 'equal';
  readonly label = 'Equal shares';
  protected weightFor(): number { return 1; }
}

export class DaysPresentSplit extends SplitRule {
  readonly type = 'days';
  readonly label = 'By days present';
  protected weightFor(member: Member): number { return member.days; }
}

/** The user types a number per person, such as hours of aircon use. */
export class CustomSplit extends SplitRule {
  readonly type = 'custom';
  readonly label = 'Custom weights';
  readonly #weights: Record<string, number>;

  constructor(weights: Record<string, number>) {
    super();
    this.#weights = { ...weights };
  }

  protected weightFor(member: Member): number { return this.#weights[member.id] ?? 0; }

  override toJSON(): { type: RuleType; weights?: Record<string, number> } {
    return { type: this.type, weights: { ...this.#weights } };
  }
}
