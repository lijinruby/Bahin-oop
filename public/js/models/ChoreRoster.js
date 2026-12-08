import { BahinError } from './BahinError.js';
export class Chore {
    title;
    done;
    swaps;
    constructor(title, done = false, swaps = 0) {
        this.title = title;
        this.done = done;
        this.swaps = swaps;
    }
}
/** Takes turns: every round, each chore moves to the next housemate. */
export class ChoreRoster {
    static defaults = ['Refill drinking water', 'Sweep & mop', 'Clean the bathroom', 'Take out the trash', 'Wash the dishes'];
    #round;
    #chores;
    constructor(data) {
        this.#round = data?.round ?? 1;
        this.#chores = data
            ? data.chores.map(c => new Chore(c.title, c.done, c.swaps))
            : ChoreRoster.defaults.map(title => new Chore(title));
    }
    get round() { return this.#round; }
    get chores() { return this.#chores; }
    get completed() { return this.#chores.filter(c => c.done).length; }
    assignee(index, members) {
        if (!members.length)
            throw new BahinError('Add a housemate first');
        return members[(index + this.#round - 1 + this.#chores[index].swaps) % members.length];
    }
    toggle(index) { this.#chores[index].done = !this.#chores[index].done; }
    swap(index) { this.#chores[index].swaps += 1; }
    rotate() {
        this.#round += 1;
        for (const chore of this.#chores) {
            chore.done = false;
            chore.swaps = 0;
        }
    }
    toJSON() { return { round: this.#round, chores: this.#chores.map(c => ({ ...c })) }; }
}
