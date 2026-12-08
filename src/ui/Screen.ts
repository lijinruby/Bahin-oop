import { Expense } from '../models/Expense.js';
import { House } from '../models/House.js';
import { Member } from '../models/Member.js';
import { Money } from '../models/Money.js';

/** Every page of the app is a Screen. The App calls render() without knowing which page it is. */
export abstract class Screen {
  abstract readonly id: string;
  abstract readonly label: string;
  abstract readonly icon: string;
  protected abstract readonly eyebrow: string;
  protected abstract readonly intro: string;
  protected abstract body(house: House): string;

  protected heading(_house: House): string { return this.label; }

  render(house: House): string {
    return `<p class="eyebrow">${this.eyebrow}</p>
      <h1>${this.heading(house)}<span class="dot">.</span></h1>
      <p class="muted">${this.intro}</p>${this.body(house)}`;
  }

  protected escape(text: string): string {
    return text.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  }

  protected avatar(member: Member): string {
    return `<span class="avatar">${this.escape(member.initials)}</span>`;
  }

  protected stats(a: [string, string], b: [string, string]): string {
    return `<div class="stats">${[a, b].map(([label, value]) =>
      `<div><p class="eyebrow">${label}</p><strong>${value}</strong></div>`).join('')}</div>`;
  }

  protected billRows(bills: readonly Expense[]): string {
    if (!bills.length) return '<p class="muted">No bills yet. Add your first one.</p>';
    return bills.map(e => `<button class="row" data-action="bill" data-id="${e.id}">
      <span class="avatar">${e.icon}</span>
      <span class="grow"><b>${this.escape(e.description)}</b><small>${this.escape(e.payer.name)} paid · ${e.date}</small></span>
      <b>${Money.format(e.cents)}</b></button>`).join('');
  }
}
