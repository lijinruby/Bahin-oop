import { Money } from '../models/Money.js';
/** Every page of the app is a Screen. The App calls render() without knowing which page it is. */
export class Screen {
    heading(_house) { return this.label; }
    render(house) {
        return `<p class="eyebrow">${this.eyebrow}</p>
      <h1>${this.heading(house)}<span class="dot">.</span></h1>
      <p class="muted">${this.intro}</p>${this.body(house)}`;
    }
    escape(text) {
        return text.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
    }
    avatar(member) {
        return `<span class="avatar">${this.escape(member.initials)}</span>`;
    }
    stats(a, b) {
        return `<div class="stats">${[a, b].map(([label, value]) => `<div><p class="eyebrow">${label}</p><strong>${value}</strong></div>`).join('')}</div>`;
    }
    billRows(bills) {
        if (!bills.length)
            return '<p class="muted">No bills yet. Add your first one.</p>';
        return bills.map(e => `<button class="row" data-action="bill" data-id="${e.id}">
      <span class="avatar">${e.icon}</span>
      <span class="grow"><b>${this.escape(e.description)}</b><small>${this.escape(e.payer.name)} paid · ${e.date}</small></span>
      <b>${Money.format(e.cents)}</b></button>`).join('');
    }
}
