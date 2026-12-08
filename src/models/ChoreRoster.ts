import { BahinError } from './BahinError.js';
import { Member } from './Member.js';

export class Chore {
  constructor(readonly title: string, public done = false, public swaps = 0) {}
}

export interface RosterData { round: number; chores: { title: string; done: boolean; swaps: number }[]; }

/** Takes turns: every round, each chore moves to the next housemate. */
export class ChoreRoster {
  static readonly defaults = ['Refill drinking water', 'Sweep & mop', 'Clean the bathroom', 'Take out the trash', 'Wash the dishes'];

  #round: number;
  readonly #chores: Chore[];

  constructor(data?: RosterData) {
    this.#round = data?.round ?? 1;
    this.#chores = data
      ? data.chores.map(c => new Chore(c.title, c.done, c.swaps))
      : ChoreRoster.defaults.map(title => new Chore(title));
  }

  get round(): number { return this.#round; }
  get chores(): readonly Chore[] { return this.#chores; }
  get completed(): number { return this.#chores.filter(c => c.done).length; }

  assignee(index: number, members: readonly Member[]): Member {
    if (!members.length) throw new BahinError('Add a housemate first');
    return members[(index + this.#round - 1 + this.#chores[index].swaps) % members.length];
  }

  toggle(index: number): void { this.#chores[index].done = !this.#chores[index].done; }
  swap(index: number): void { this.#chores[index].swaps += 1; }

  rotate(): void {
    this.#round += 1;
    for (const chore of this.#chores) {
      chore.done = false;
      chore.swaps = 0;
    }
  }

  toJSON(): RosterData { return { round: this.#round, chores: this.#chores.map(c => ({ ...c })) }; }
}
