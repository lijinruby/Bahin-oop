import { House } from '../models/House.js';
import { Money } from '../models/Money.js';
import { Screen } from './Screen.js';

const newestFirst = (house: House) => [...house.ledger.expenses].sort((a, b) => b.date.localeCompare(a.date));
const total = (house: House) => house.ledger.expenses.reduce((sum, e) => sum + e.cents, 0);

export class HomeScreen extends Screen {
  readonly id = 'home';
  readonly label = 'Home';
  readonly icon = '⌂';
  protected readonly eyebrow = 'THE SHARED HOME LEDGER';
  protected readonly intro = '';

  protected override heading(house: House): string {
    const first = house.members[0]?.name.split(' ')[0] ?? 'there';
    return `Kumusta, ${this.escape(first)}`;
  }

  protected body(house: House): string {
    const me = house.members[0];
    if (!me) return '<button class="primary" data-action="settings">Add your first housemate</button>';
    const balance = house.balances().get(me.id) ?? 0;
    const status = balance > 0 ? 'You’re owed' : balance < 0 ? 'You owe' : 'All settled';
    return `<p class="muted">${this.escape(house.name)} · ${house.members.length} housemates</p>
      <section class="hero"><p class="eyebrow">YOUR NET BALANCE</p><p>${status}</p>
        <strong>${Money.format(Math.abs(balance))}</strong>
        <button class="lime" data-action="go" data-id="settle">View settlements →</button>
        <p>All bills ${Money.format(total(house))} · Your share ${Money.format(house.ledger.shareOf(me.id))}</p></section>
      <button class="primary" data-action="add-bill">+ Add a bill</button>
      <section class="card"><h2>Recent bills</h2>${this.billRows(newestFirst(house).slice(0, 4))}</section>`;
  }
}

export class BillsScreen extends Screen {
  readonly id = 'bills';
  readonly label = 'Bills';
  readonly icon = '▤';
  protected readonly eyebrow = 'THE BILL BOOK';
  protected readonly intro = 'Every shared expense, all in one place.';

  protected body(house: House): string {
    return `<button class="primary" data-action="add-bill">+ Add a bill</button>
      ${this.stats(['TOTAL SPENT', Money.format(total(house))], ['BILLS LOGGED', String(house.ledger.expenses.length)])}
      <section class="card"><h2>Bill history</h2>${this.billRows(newestFirst(house))}</section>`;
  }
}

export class SettleScreen extends Screen {
  readonly id = 'settle';
  readonly label = 'Settle';
  readonly icon = '⇄';
  protected readonly eyebrow = 'CLEAR THE TAB';
  protected readonly intro = 'See the suggested transfers that clear the house balance.';

  protected override heading(): string { return 'Settle up'; }

  protected body(house: House): string {
    const transfers = house.suggestedPayments();
    const rows = transfers.map((t, i) => {
      const from = house.member(t.from);
      return `<div class="item"><div class="row">${this.avatar(from)}
        <span class="grow"><b>${this.escape(from.name)} → ${this.escape(house.member(t.to).name)}</b>
        <small>Next: ${house.nextReminder(t.from)}</small></span><b>${Money.format(t.cents)}</b></div>
        <div class="actions"><button class="primary" data-action="pay" data-id="${i}">✓ Mark paid</button>
        <button data-action="remind" data-id="${i}">Simulate reminder</button></div></div>`;
    }).join('');
    return `${this.stats(['BILLS LOGGED', String(house.ledger.expenses.length)], ['SUGGESTED PAYMENTS', String(transfers.length)])}
      <section class="card"><h2>Suggested payments</h2>
      <p class="muted">Bahin records simulations only. It doesn’t move money or send real reminders.</p>
      ${rows || '<p>Everyone is settled.</p>'}</section>`;
  }
}

export class ChoresScreen extends Screen {
  readonly id = 'chores';
  readonly label = 'Chores';
  readonly icon = '☑';
  protected readonly eyebrow = 'SHARE THE HOUSEWORK';
  protected readonly intro = 'Check off what’s done or pass a task to the next housemate.';

  protected body(house: House): string {
    const roster = house.chores;
    if (!house.members.length) return '<p>Add a housemate to start the roster.</p>';
    const rows = roster.chores.map((chore, i) => {
      const member = roster.assignee(i, house.members);
      return `<div class="row item">
        <button class="check" data-action="toggle" data-id="${i}" aria-pressed="${chore.done}" aria-label="Done: ${chore.title}">${chore.done ? '✓' : ''}</button>
        <span class="grow"><b class="${chore.done ? 'done' : ''}">${this.escape(chore.title)}</b><small>${this.escape(member.name)}</small></span>
        ${this.avatar(member)}<button data-action="swap" data-id="${i}">Swap</button></div>`;
    }).join('');
    return `<button data-action="rotate">↻ Rotate roster</button>
      ${this.stats(['CURRENT ROSTER', `Round ${roster.round}`], ['COMPLETED', `${roster.completed} / ${roster.chores.length}`])}
      <section class="card"><h2>Chore roster</h2><progress max="${roster.chores.length}" value="${roster.completed}"></progress>${rows}</section>`;
  }
}

export class ReportScreen extends Screen {
  readonly id = 'report';
  readonly label = 'Report';
  readonly icon = '▥';
  protected readonly eyebrow = 'THE BIG PICTURE';
  protected readonly intro = 'Where the money went and where everyone stands.';

  protected body(house: House): string {
    const categories = new Map<string, number>();
    for (const e of house.ledger.expenses) categories.set(e.category, (categories.get(e.category) ?? 0) + e.cents);
    const byCategory = [...categories].sort((a, b) => b[1] - a[1]).map(([name, cents]) =>
      `<p class="line"><span>${name}</span><b>${Money.format(cents)}</b></p><progress max="${total(house)}" value="${cents}"></progress>`).join('');
    const balances = house.balances();
    const people = house.members.map(m =>
      `<p class="line"><span>${this.escape(m.name)}<small>Share ${Money.format(house.ledger.shareOf(m.id))}</small></span>
       <b>${Money.format(balances.get(m.id) ?? 0)}</b></p>`).join('');
    return `<section class="card"><h2>By category</h2>${byCategory || '<p>No bills yet.</p>'}</section>
      <section class="card"><h2>Balances</h2>${people}</section>
      <section class="card"><h2>Recent activity</h2>${house.activity.slice(0, 8).map(a => `<p>${this.escape(a)}</p>`).join('')}</section>`;
  }
}
