import { BahinError } from '../models/BahinError.js';
import { House } from '../models/House.js';

/** Anything that can keep a house between visits. */
export interface IStorage {
  load(): Promise<House | null>;
  save(house: House): Promise<void>;
  clear(): Promise<void>;
}

/** Keeps the house in the SQLite database, through the server. */
export class DatabaseStore implements IStorage {
  #revision = 0;

  async load(): Promise<House | null> {
    const response = await fetch('api/house');
    if (!response.ok) throw new BahinError('Could not reach the database');
    const data = await response.json();
    this.#revision = data.revision;
    return data.house ? House.fromJSON(data.house) : null;
  }

  save(house: House): Promise<void> { return this.#send('PUT', { house: house.toJSON() }); }

  clear(): Promise<void> { return this.#send('DELETE', {}); }

  async #send(method: string, body: object): Promise<void> {
    const response = await fetch('api/house', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, revision: this.#revision }),
    });
    if (response.status === 409) throw new BahinError('Another device made changes. Showing the latest, so please try again.');
    if (!response.ok) throw new BahinError('Your change was not saved');
    this.#revision = (await response.json()).revision;
  }
}
