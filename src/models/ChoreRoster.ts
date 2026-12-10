import { BahinError } from './BahinError';
import { Dates } from './Dates';
import { Member } from './Member';

export class Chore {
  constructor(readonly title: string, public done = false, public swaps = 0) {}
}

export interface RosterData { round: number; week?: string; chores: { title: string; done: boolean; swaps: number }[]; }

/** Takes turns: every week, each chore moves to the next housemate. */
export class ChoreRoster {
  static readonly defaults = ['Water refill', 'Sweep & mop', 'Comfort room', 'Trash & recycling', 'Dishes'];

  #round: number;
  #week: string;
  readonly #chores: Chore[];

  constructor(data?: RosterData) {
    this.#round = data?.round ?? 1;
    this.#week = data?.week ?? Dates.mondayOf(Dates.today());
    this.#chores = data
      ? data.chores.map(c => new Chore(c.title, c.done, c.swaps))
      : ChoreRoster.defaults.map(title => new Chore(title));
  }

  static startingOn(week: string): ChoreRoster {
    return new ChoreRoster({ round: 1, week, chores: ChoreRoster.defaults.map(title => ({ title, done: false, swaps: 0 })) });
  }

  get round(): number { return this.#round; }
  get week(): string { return this.#week; }
  get weekLabel(): string { return `Week of ${Dates.short(this.#week)} – ${Dates.short(Dates.addDays(this.#week, 6))}`; }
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
    this.#week = Dates.addDays(this.#week, 7);
    for (const chore of this.#chores) {
      chore.done = false;
      chore.swaps = 0;
    }
  }

  toJSON(): RosterData { return { round: this.#round, week: this.#week, chores: this.#chores.map(c => ({ ...c })) }; }
}
