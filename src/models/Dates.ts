/** Small date helpers. Dates are plain "YYYY-MM-DD" text, and maths is done in UTC so time zones never shift a day. */
export class Dates {
  static readonly #months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  /** Today in the phone's own time zone, as "YYYY-MM-DD". */
  static today(): string {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  }

  static #utc(iso: string): Date {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d));
  }

  static #iso(date: Date): string { return date.toISOString().slice(0, 10); }

  static monthOf(iso: string): string { return iso.slice(0, 7); }

  static addDays(iso: string, days: number): string {
    const date = Dates.#utc(iso);
    date.setUTCDate(date.getUTCDate() + days);
    return Dates.#iso(date);
  }

  /** Whole days from `from` to `to` (negative when `to` is earlier). */
  static diffDays(from: string, to: string): number {
    return Math.round((Dates.#utc(to).getTime() - Dates.#utc(from).getTime()) / 86_400_000);
  }

  /** The date for "day N" in a month. Day 31 in a 30-day month becomes the last day. */
  static dayIn(month: string, day: number): string {
    return `${month}-${String(Math.min(day, Dates.daysInMonth(month))).padStart(2, '0')}`;
  }

  static monthEnd(iso: string): string {
    const [y, m] = iso.split('-').map(Number);
    return Dates.#iso(new Date(Date.UTC(y, m, 0)));
  }

  static daysInMonth(month: string): number { return Number(Dates.monthEnd(`${month}-01`).slice(8)); }

  static shiftMonth(month: string, delta: number): string {
    const [y, m] = month.split('-').map(Number);
    return Dates.#iso(new Date(Date.UTC(y, m - 1 + delta, 1))).slice(0, 7);
  }

  static mondayOf(iso: string): string {
    const day = (Dates.#utc(iso).getUTCDay() + 6) % 7; // Monday = 0
    return Dates.addDays(iso, -day);
  }

  /** "Nov 16" */
  static short(iso: string): string {
    const date = Dates.#utc(iso);
    return `${Dates.#months[date.getUTCMonth()].slice(0, 3)} ${date.getUTCDate()}`;
  }

  /** "November 2026" */
  static monthLabel(month: string): string {
    const [y, m] = month.split('-').map(Number);
    return `${Dates.#months[m - 1]} ${y}`;
  }
}
