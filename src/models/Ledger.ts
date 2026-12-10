import { BahinError } from './BahinError';
import { Expense } from './Expense';
import { Member } from './Member';

export interface Transfer { from: string; to: string; cents: number; }

/** Remembers bills and paybacks and works out who owes what. */
export class Ledger {
  readonly #expenses: Expense[] = [];
  readonly #payments: Transfer[] = [];

  get expenses(): readonly Expense[] { return this.#expenses; }
  get payments(): readonly Transfer[] { return this.#payments; }

  addExpense(expense: Expense): void {
    expense.shares(); // throws if the split is impossible, before anything is saved
    this.#expenses.push(expense);
  }

  removeExpense(id: string): void {
    const index = this.#expenses.findIndex(e => e.id === id);
    if (index >= 0) this.#expenses.splice(index, 1);
  }

  /** Swaps a bill for an edited version. It keeps its place in the list, and a bad edit changes nothing. */
  replaceExpense(id: string, expense: Expense): void {
    const index = this.#expenses.findIndex(e => e.id === id);
    if (index < 0) throw new BahinError('That bill no longer exists');
    expense.shares(); // throws if the split is impossible, before anything changes
    this.#expenses[index] = expense;
  }

  /** True when this person is in any bill or payment, so deleting them would break the history. */
  involves(memberId: string): boolean {
    return this.#expenses.some(e => e.payer.id === memberId || e.people.some(m => m.id === memberId))
      || this.#payments.some(p => p.from === memberId || p.to === memberId);
  }

  addPayment(payment: Transfer): void { this.#payments.push({ ...payment }); }

  /** Bills dated in one month ("2026-11"), or all bills when no month is given. */
  inMonth(month?: string): Expense[] {
    return this.#expenses.filter(e => !month || e.date.startsWith(month));
  }

  total(month?: string): number { return this.inMonth(month).reduce((sum, e) => sum + e.cents, 0); }

  /** What this member should have paid, after splitting. */
  shareOf(memberId: string, month?: string): number {
    return this.inMonth(month).reduce((sum, e) => sum + (e.shares().get(memberId) ?? 0), 0);
  }

  /** What this member actually paid out for bills. */
  paidBy(memberId: string, month?: string): number {
    return this.inMonth(month).filter(e => e.payer.id === memberId).reduce((sum, e) => sum + e.cents, 0);
  }

  /** How many separate "A owes B" debts the bills created, before any simplifying. People in `skip` are already square. */
  rawDebts(skip: ReadonlySet<string> = new Set()): number {
    let count = 0;
    for (const e of this.#expenses) {
      for (const [id, share] of e.shares()) if (id !== e.payer.id && share > 0 && !skip.has(id)) count += 1;
    }
    return count;
  }

  /** Positive means the house owes this member. Negative means the member owes. */
  balances(members: readonly Member[]): Map<string, number> {
    const balance = new Map(members.map(m => [m.id, 0]));
    const add = (id: string, cents: number) => balance.set(id, (balance.get(id) ?? 0) + cents);
    for (const expense of this.#expenses) {
      add(expense.payer.id, expense.cents);
      for (const [id, share] of expense.shares()) add(id, -share);
    }
    for (const payment of this.#payments) {
      add(payment.from, payment.cents);
      add(payment.to, -payment.cents);
    }
    return balance;
  }
}

/** Turns many small debts into a short list of payments. */
export class DebtSimplifier {
  simplify(balances: Map<string, number>): Transfer[] {
    const owes = [...balances].filter(([, v]) => v < 0).map(([id, v]) => ({ id, left: -v }));
    const owed = [...balances].filter(([, v]) => v > 0).map(([id, v]) => ({ id, left: v }));
    const transfers: Transfer[] = [];
    while (owes.length && owed.length) {
      owes.sort((a, b) => b.left - a.left);
      owed.sort((a, b) => b.left - a.left);
      const cents = Math.min(owes[0].left, owed[0].left);
      transfers.push({ from: owes[0].id, to: owed[0].id, cents });
      owes[0].left -= cents;
      owed[0].left -= cents;
      if (owes[0].left === 0) owes.shift();
      if (owed[0].left === 0) owed.shift();
    }
    return transfers;
  }
}
