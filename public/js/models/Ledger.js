/** Remembers bills and paybacks and works out who owes what. */
export class Ledger {
    #expenses = [];
    #payments = [];
    get expenses() { return this.#expenses; }
    get payments() { return this.#payments; }
    addExpense(expense) {
        expense.shares(); // throws if the split is impossible, before anything is saved
        this.#expenses.push(expense);
    }
    removeExpense(id) {
        const index = this.#expenses.findIndex(e => e.id === id);
        if (index >= 0)
            this.#expenses.splice(index, 1);
    }
    addPayment(payment) { this.#payments.push({ ...payment }); }
    shareOf(memberId) {
        return this.#expenses.reduce((sum, e) => sum + (e.shares().get(memberId) ?? 0), 0);
    }
    /** Positive means the house owes this member. Negative means the member owes. */
    balances(members) {
        const balance = new Map(members.map(m => [m.id, 0]));
        const add = (id, cents) => balance.set(id, (balance.get(id) ?? 0) + cents);
        for (const expense of this.#expenses) {
            add(expense.payer.id, expense.cents);
            for (const [id, share] of expense.shares())
                add(id, -share);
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
    simplify(balances) {
        const owes = [...balances].filter(([, v]) => v < 0).map(([id, v]) => ({ id, left: -v }));
        const owed = [...balances].filter(([, v]) => v > 0).map(([id, v]) => ({ id, left: v }));
        const transfers = [];
        while (owes.length && owed.length) {
            owes.sort((a, b) => b.left - a.left);
            owed.sort((a, b) => b.left - a.left);
            const cents = Math.min(owes[0].left, owed[0].left);
            transfers.push({ from: owes[0].id, to: owed[0].id, cents });
            owes[0].left -= cents;
            owed[0].left -= cents;
            if (owes[0].left === 0)
                owes.shift();
            if (owed[0].left === 0)
                owed.shift();
        }
        return transfers;
    }
}
