import { BahinError, newId } from './BahinError';

export interface MemberData { id: string; name: string; days: number; active: boolean; }

/** One housemate. Fields are private and checked by the setters (encapsulation). */
export class Member {
  #name = '';
  #days = 0;
  #active = true;
  readonly id: string;

  constructor(name: string, days = 30, id: string = newId(), active = true) {
    this.id = id;
    this.name = name;
    this.days = days;
    this.#active = active;
  }

  /** False once the person has left the house. Their old bills stay, so the history is not rewritten. */
  get active(): boolean { return this.#active; }
  leave(): void { this.#active = false; }

  get name(): string { return this.#name; }
  set name(value: string) {
    const name = value.trim();
    if (!name || name.length > 40) throw new BahinError('Name must be 1 to 40 characters');
    this.#name = name;
  }

  /** Days this person stayed in the house this month. */
  get days(): number { return this.#days; }
  set days(value: number) {
    if (!Number.isInteger(value) || value < 0 || value > 31) throw new BahinError('Days present must be 0 to 31');
    this.#days = value;
  }

  get initials(): string {
    return this.#name.split(/\s+/).map(word => word[0]).slice(0, 2).join('').toUpperCase();
  }

  toJSON(): MemberData { return { id: this.id, name: this.#name, days: this.#days, active: this.#active }; }
}
