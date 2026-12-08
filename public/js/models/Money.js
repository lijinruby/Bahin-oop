import { BahinError } from './BahinError.js';
/** Money is kept in whole centavos so that totals never drift from rounding. */
export class Money {
    static parse(text) {
        const clean = text.replace(/[₱,\s]/g, '');
        if (!/^\d{1,9}(\.\d{1,2})?$/.test(clean))
            throw new BahinError('Enter a valid amount, like 1299.50');
        const cents = Math.round(Number(clean) * 100);
        if (cents <= 0)
            throw new BahinError('Amount must be more than zero');
        return cents;
    }
    static format(cents) {
        const value = (Math.abs(cents) / 100).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        return `${cents < 0 ? '-' : ''}₱${value}`;
    }
    /** Divides `total` by weight. Leftover centavos go to the largest remainders, so shares always add up exactly. */
    static allocate(total, weights) {
        const sum = weights.reduce((a, b) => a + b, 0);
        if (weights.some(w => !Number.isFinite(w) || w < 0) || sum <= 0) {
            throw new BahinError('Weights must be zero or more, and not all zero');
        }
        const exact = weights.map(w => (total * w) / sum);
        const shares = exact.map(Math.floor);
        let left = total - shares.reduce((a, b) => a + b, 0);
        const order = exact.map((_, i) => i).sort((a, b) => (exact[b] - shares[b]) - (exact[a] - shares[a]));
        for (const i of order) {
            if (left <= 0)
                break;
            shares[i] += 1;
            left -= 1;
        }
        return shares;
    }
}
