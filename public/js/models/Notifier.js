/** A way to remind someone. Nothing is really sent: these are simulations. */
export class Notifier {
    notify(member, amount) {
        return `${this.channel} to ${member.name} (simulated): ${this.wording(amount)}`;
    }
}
export class InAppNotifier extends Notifier {
    channel = 'In-app nudge';
    wording(amount) { return `Friendly reminder about ${amount}.`; }
}
export class EmailNotifier extends Notifier {
    channel = 'Email';
    wording(amount) { return `Please settle ${amount} this week.`; }
}
export class SmsNotifier extends Notifier {
    channel = 'SMS';
    wording(amount) { return `Final notice: ${amount} is still unpaid.`; }
}
/** Each new reminder to the same person is firmer than the last. */
export class ReminderLadder {
    #steps = [new InAppNotifier(), new EmailNotifier(), new SmsNotifier()];
    step(count) { return this.#steps[Math.min(count, this.#steps.length - 1)]; }
}
