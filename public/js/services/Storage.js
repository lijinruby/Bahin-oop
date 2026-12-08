import { BahinError } from '../models/BahinError.js';
import { House } from '../models/House.js';
/** Keeps the house in the SQLite database, through the server. */
export class DatabaseStore {
    #revision = 0;
    async load() {
        const response = await fetch('api/house');
        if (!response.ok)
            throw new BahinError('Could not reach the database');
        const data = await response.json();
        this.#revision = data.revision;
        return data.house ? House.fromJSON(data.house) : null;
    }
    save(house) { return this.#send('PUT', { house: house.toJSON() }); }
    clear() { return this.#send('DELETE', {}); }
    async #send(method, body) {
        const response = await fetch('api/house', {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...body, revision: this.#revision }),
        });
        if (response.status === 409)
            throw new BahinError('Another device made changes. Showing the latest, so please try again.');
        if (!response.ok)
            throw new BahinError('Your change was not saved');
        this.#revision = (await response.json()).revision;
    }
}
