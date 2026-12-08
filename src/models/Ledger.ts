import { Expense } from './Expense.js';
import { Member } from './Member.js';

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

  addPayment(payment: Transfer): void { this.#payments.push({ ...payment }); }

  shareOf(memberId: string): number {
    return this.#expenses.reduce((sum, e) => sum + (e.shares().get(memberId) ?? 0), 0);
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
