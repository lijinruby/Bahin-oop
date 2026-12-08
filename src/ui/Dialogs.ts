import { ExpenseFactory } from '../models/Expense.js';
import { House } from '../models/House.js';
import { Money } from '../models/Money.js';

const escape = (text: string) => text.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const close = '<button type="button" data-action="close">Close</button>';

/** Builds the pop-up forms. */
export class Dialogs {
  static addBill(house: House): string {
    const first = house.members[0];
    const latest = house.ledger.expenses.map(e => e.date).sort().pop();
    const today = latest ?? new Date().toLocaleDateString('en-CA');
    return `<form data-form="bill"><h2>Add a bill</h2>
      <label>Category<select name="kind">${ExpenseFactory.kinds.map(k => `<option value="${k}">${k}</option>`).join('')}</select></label>
      <label>Description<input name="description" maxlength="60" required placeholder="e.g. Electricity bill"></label>
      <label>Amount (₱)<input name="amount" inputmode="decimal" required placeholder="0.00"></label>
      <label>Bill date<input name="date" type="date" value="${today}" required></label>
      <label>Paid by<select name="payer">${house.members.map(m => `<option value="${m.id}">${escape(m.name)}</option>`).join('')}</select></label>
      <label>Split rule<select name="rule"><option value="">Default for this category</option>
        <option value="equal">Equal shares</option><option value="days">By days present</option><option value="custom">Custom weights</option></select></label>
      <fieldset><legend>Split among (weight is used for custom splits only)</legend>
      ${house.members.map(m => `<div class="row"><label class="grow"><input type="checkbox" name="people" value="${m.id}" ${first ? 'checked' : ''}> ${escape(m.name)}</label>
        <input class="small" type="number" min="0" step="any" value="1" name="weight-${m.id}" aria-label="Weight for ${escape(m.name)}"></div>`).join('')}</fieldset>
      <div class="actions">${close}<button class="primary">Save bill</button></div></form>`;
  }

  static billDetails(house: House, id: string): string {
    const bill = house.ledger.expenses.find(e => e.id === id);
    if (!bill) return close;
    const shares = [...bill.shares()].map(([memberId, cents]) =>
      `<p class="line"><span>${escape(house.member(memberId).name)}</span><b>${Money.format(cents)}</b></p>`).join('');
    return `<h2>${escape(bill.description)}</h2><p class="muted">${bill.category} · ${bill.rule.label} · ${bill.date}</p>${shares}
      <div class="actions">${close}<button data-action="delete-bill" data-id="${bill.id}">Delete bill</button></div>`;
  }

  static settings(house: House): string {
    const form = (id: string, name: string, days: number, button: string) =>
      `<form class="row" data-form="member" data-id="${id}"><input class="grow" name="name" value="${escape(name)}" placeholder="New housemate" required maxlength="40" aria-label="Name">
       <input class="small" name="days" type="number" min="0" max="31" value="${days}" aria-label="Days present"><button>${button}</button></form>`;
    return `<h2>${escape(house.name)}</h2><p class="muted">Name and days present this month</p>
      ${house.members.map(m => form(m.id, m.name, m.days, 'Save')).join('')}${form('', '', 30, 'Add')}
      <div class="actions">${close}<button data-action="reset">Start over</button></div>`;
  }
}
