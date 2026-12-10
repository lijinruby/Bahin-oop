/** A mistake the user can fix. The screen shows its message instead of crashing. */
export class BahinError extends Error {}

export const newId = (): string => Math.random().toString(36).slice(2, 10);
