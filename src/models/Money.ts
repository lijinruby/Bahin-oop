import { BahinError } from './BahinError';

/** Money is kept in whole centavos so that totals never drift from rounding. */
export class Money {
  static parse(text: string): number {
    const clean = text.replace(/[₱,\s]/g, '');
    if (!/^\d{1,9}(\.\d{1,2})?$/.test(clean)) throw new BahinError('Enter a valid amount, like 1299.50');
    const cents = Math.round(Number(clean) * 100);
    if (cents <= 0) throw new BahinError('Amount must be more than zero');
    return cents;
  }

  static format(cents: number): string {
    // Built by hand instead of toLocaleString, because phones differ in how much locale data they carry.
    const abs = Math.abs(cents);
    const pesos = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return `${cents < 0 ? '-' : ''}₱${pesos}.${String(abs % 100).padStart(2, '0')}`;
  }

  /** Like format(), but always shows the sign: +₱29.79, −₱861.68, ₱0.00 */
  static signed(cents: number): string {
    if (cents === 0) return Money.format(0);
    return `${cents > 0 ? '+' : '−'}${Money.format(Math.abs(cents))}`;
  }

  /** Divides `total` by weight. Leftover centavos go to the largest remainders, so shares always add up exactly. */
  static allocate(total: number, weights: number[]): number[] {
    const sum = weights.reduce((a, b) => a + b, 0);
    if (weights.some(w => !Number.isFinite(w) || w < 0) || sum <= 0) {
      throw new BahinError('Weights must be zero or more, and not all zero');
    }
    const exact = weights.map(w => (total * w) / sum);
    const shares = exact.map(Math.floor);
    let left = total - shares.reduce((a, b) => a + b, 0);
    const order = exact.map((_, i) => i).sort((a, b) => (exact[b] - shares[b]) - (exact[a] - shares[a]));
    for (const i of order) {
      if (left <= 0) break;
      shares[i] += 1;
      left -= 1;
    }
    return shares;
  }
}
