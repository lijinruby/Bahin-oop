// The database layer. SQLite is built into Node.js, so there is nothing extra to install.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const SCHEMA = `
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS meta (id INTEGER PRIMARY KEY CHECK (id = 1), revision INTEGER NOT NULL);
INSERT OR IGNORE INTO meta VALUES (1, 0);
CREATE TABLE IF NOT EXISTS house (id INTEGER PRIMARY KEY CHECK (id = 1), name TEXT NOT NULL, chore_round INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS members (id TEXT PRIMARY KEY, name TEXT NOT NULL, days INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS expenses (id TEXT PRIMARY KEY, kind TEXT NOT NULL, description TEXT NOT NULL,
  cents INTEGER NOT NULL, payer_id TEXT NOT NULL REFERENCES members(id), date TEXT NOT NULL, rule_type TEXT);
CREATE TABLE IF NOT EXISTS expense_people (expense_id TEXT NOT NULL REFERENCES expenses(id),
  member_id TEXT NOT NULL REFERENCES members(id), weight REAL, PRIMARY KEY (expense_id, member_id));
CREATE TABLE IF NOT EXISTS payments (id INTEGER PRIMARY KEY, from_id TEXT NOT NULL REFERENCES members(id),
  to_id TEXT NOT NULL REFERENCES members(id), cents INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS chores (position INTEGER PRIMARY KEY, title TEXT NOT NULL, done INTEGER NOT NULL, swaps INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS reminders (member_id TEXT PRIMARY KEY REFERENCES members(id), count INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS activity (position INTEGER PRIMARY KEY, message TEXT NOT NULL);
`;

/** Reads and writes the house in SQL tables. The SQL stays hidden inside this class (encapsulation). */
export class HouseDatabase {
  #db;

  constructor(file) {
    if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
    this.#db = new DatabaseSync(file);
    this.#db.exec(SCHEMA);
  }

  get revision() { return this.#get('SELECT revision FROM meta').revision; }

  load() {
    const house = this.#get('SELECT * FROM house');
    if (!house) return null;
    return {
      name: house.name,
      members: this.#all('SELECT id, name, days FROM members ORDER BY rowid'),
      expenses: this.#all('SELECT * FROM expenses ORDER BY rowid').map(e => this.#expense(e)),
      payments: this.#all('SELECT from_id AS "from", to_id AS "to", cents FROM payments ORDER BY id'),
      chores: {
        round: house.chore_round,
        chores: this.#all('SELECT title, done, swaps FROM chores ORDER BY position')
          .map(c => ({ title: c.title, done: c.done === 1, swaps: c.swaps })),
      },
      reminders: this.#all('SELECT member_id, count FROM reminders').map(r => [r.member_id, r.count]),
      activity: this.#all('SELECT message FROM activity ORDER BY position').map(a => a.message),
    };
  }

  #expense(row) {
    const people = this.#all('SELECT member_id, weight FROM expense_people WHERE expense_id = ? ORDER BY rowid', row.id);
    let rule = null;
    if (row.rule_type) rule = { type: row.rule_type };
    if (row.rule_type === 'custom') {
      rule.weights = Object.fromEntries(people.filter(p => p.weight !== null).map(p => [p.member_id, p.weight]));
    }
    return {
      kind: row.kind, id: row.id, description: row.description, cents: row.cents, payer: row.payer_id,
      people: people.map(p => p.member_id), date: row.date, rule,
    };
  }

  /** Replaces the saved house. A transaction means it is saved completely or not at all. */
  save(data) {
    this.#transaction(() => {
      this.#deleteAll();
      this.#run('INSERT INTO house VALUES (1, ?, ?)', data.name, data.chores.round);
      for (const m of data.members) this.#run('INSERT INTO members VALUES (?, ?, ?)', m.id, m.name, m.days);
      for (const e of data.expenses) {
        this.#run('INSERT INTO expenses VALUES (?, ?, ?, ?, ?, ?, ?)',
          e.id, e.kind, e.description, e.cents, e.payer, e.date, e.rule?.type ?? null);
        for (const id of e.people) {
          this.#run('INSERT INTO expense_people VALUES (?, ?, ?)', e.id, id, e.rule?.weights?.[id] ?? null);
        }
      }
      for (const p of data.payments) {
        this.#run('INSERT INTO payments (from_id, to_id, cents) VALUES (?, ?, ?)', p.from, p.to, p.cents);
      }
      data.chores.chores.forEach((c, i) => this.#run('INSERT INTO chores VALUES (?, ?, ?, ?)', i, c.title, c.done ? 1 : 0, c.swaps));
      for (const [id, count] of data.reminders) this.#run('INSERT INTO reminders VALUES (?, ?)', id, count);
      data.activity.forEach((message, i) => this.#run('INSERT INTO activity VALUES (?, ?)', i, message));
    });
  }

  clear() { this.#transaction(() => this.#deleteAll()); }

  #deleteAll() {
    // Child tables first, because of the foreign keys.
    for (const table of ['expense_people', 'expenses', 'payments', 'reminders', 'members', 'chores', 'activity', 'house']) {
      this.#run(`DELETE FROM ${table}`);
    }
  }

  #transaction(work) {
    this.#db.exec('BEGIN');
    try {
      work();
      this.#run('UPDATE meta SET revision = revision + 1');
      this.#db.exec('COMMIT');
    } catch (error) {
      this.#db.exec('ROLLBACK');
      throw error;
    }
  }

  #run(sql, ...values) { this.#db.prepare(sql).run(...values); }
  #get(sql, ...values) { return this.#db.prepare(sql).get(...values); }
  #all(sql, ...values) { return this.#db.prepare(sql).all(...values).map(row => ({ ...row })); }
}
