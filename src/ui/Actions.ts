export type ScreenId = 'home' | 'bills' | 'settle' | 'chores' | 'report';

/**
 * Everything a screen is allowed to ask the app to do (abstraction).
 * The screens only know this list; the App decides how each one really works.
 */
export interface Actions {
  go(screen: ScreenId): void;
  addBill(): void;
  openBill(id: string): void;
  editBill(id: string): void;
  deleteBill(id: string): void;
  openSettings(): void;
  pay(index: number): void;
  nudge(memberId: string): void;
  remindDue(): void;
  toggleChore(index: number): void;
  swapChore(index: number): void;
  rotateChores(): void;
  stopRepeat(id: string): void;
}
