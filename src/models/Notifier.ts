import { Member } from './Member';

/** A way to remind someone. Nothing is really sent: these are simulations. */
export abstract class Notifier {
  abstract readonly channel: string;
  /** Short name shown as "next: ..." on the Settle screen. */
  abstract readonly label: string;
  protected abstract wording(amount: string): string;

  notify(member: Member, amount: string): string {
    return `${this.channel} to ${member.name} (simulated): ${this.wording(amount)}`;
  }
}

export class InAppNotifier extends Notifier {
  readonly channel = 'In-app nudge';
  readonly label = 'friendly nudge';
  protected wording(amount: string): string { return `Friendly reminder about ${amount}.`; }
}

export class EmailNotifier extends Notifier {
  readonly channel = 'Email';
  readonly label = 'email reminder';
  protected wording(amount: string): string { return `Please settle ${amount} this week.`; }
}

export class SmsNotifier extends Notifier {
  readonly channel = 'SMS';
  readonly label = 'final notice';
  protected wording(amount: string): string { return `Final notice: ${amount} is still unpaid.`; }
}

/** Each new reminder to the same person is firmer than the last. */
export class ReminderLadder {
  readonly #steps: Notifier[] = [new InAppNotifier(), new EmailNotifier(), new SmsNotifier()];

  get length(): number { return this.#steps.length; }
  step(count: number): Notifier { return this.#steps[Math.min(count, this.#steps.length - 1)]; }
}
