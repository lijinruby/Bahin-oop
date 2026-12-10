import { test } from 'node:test';
import assert from 'node:assert/strict';
import { House } from '../src/models/House';
import { Money } from '../src/models/Money';
import { SplitRule } from '../src/models/SplitRule';
import { DemoHouse } from '../src/services/DemoHouse';

const sum = values => [...values].reduce((a, b) => a + b, 0);

test('shares add up exactly', () => assert.deepEqual(Money.allocate(100, [1, 1, 1]), [34, 33, 33]));

test('bad amounts are rejected', () => {
  for (const bad of ['', '0', '-5', 'abc', '1.234']) assert.throws(() => Money.parse(bad));
});

test('demo balances cancel out and paying everything settles the house', () => {
  const house = DemoHouse.create();
  assert.equal(sum(house.ledger.expenses.map(e => e.cents)), 840900);
  assert.equal(sum(house.balances().values()), 0);
  for (const transfer of house.suggestedPayments()) house.markPaid(transfer);
  assert.equal(house.suggestedPayments().length, 0);
});

test('save and load keeps everything', () => {
  const house = DemoHouse.create();
  const [a, b] = house.members;
  house.addBill({ kind: 'other', description: 'Aircon', amount: '100', payerId: a.id,
    peopleIds: [a.id, b.id], date: '2026-11-20', rule: SplitRule.create('custom', { [a.id]: 3, [b.id]: 1 }) });
  const copy = House.fromJSON(JSON.parse(JSON.stringify(house)));
  assert.deepEqual(copy.toJSON(), house.toJSON());
});

test('a rejected member edit changes nothing', () => {
  const house = new House('Test');
  const a = house.addMember('Ana', 10);
  house.addBill({ kind: 'water', description: 'Water', amount: '50', payerId: a.id, peopleIds: [a.id], date: '2026-11-01' });
  assert.throws(() => house.updateMember(a.id, 'Ana', 0));
  assert.equal(a.days, 10);
});

test('reminders get firmer and chores rotate', () => {
  const house = DemoHouse.create();
  const transfer = house.suggestedPayments()[0];
  assert.match(house.remind(transfer), /^In-app/);
  assert.match(house.remind(transfer), /^Email/);
  assert.match(house.remind(transfer), /^SMS/);
  const first = house.chores.assignee(0, house.members);
  house.chores.rotate();
  assert.notEqual(house.chores.assignee(0, house.members), first);
  assert.equal(house.chores.completed, 0);
});

test('demo matches the design: fair shares, two payments, one overdue bill', () => {
  const house = DemoHouse.create();
  const byName = Object.fromEntries(house.members.map(m => [m.name, m.id]));
  const balances = house.balances();
  assert.equal(balances.get(byName['Lijin Rubyjane']), 86168);
  assert.equal(balances.get(byName['Jessa Lim']), -86168);
  assert.equal(balances.get(byName['Miko Santos']), -2979);
  assert.equal(house.ledger.shareOf(byName['Lijin Rubyjane'], '2026-11'), 197846);
  assert.equal(house.fairness(byName['Lijin Rubyjane']), 217154);
  assert.equal(house.suggestedPayments().length, 2);
  assert.equal(house.me.name, 'Lijin Rubyjane');
  assert.deepEqual(house.pastDueBills().map(b => b.description), ['Fiber internet']);
  assert.equal(house.chores.weekLabel, 'Week of Nov 16 – Nov 22');
  assert.equal(house.chores.assignee(0, house.members).name, 'Ate Bing');
});

test('fast-forward moves the clock to month end and activity is logged', () => {
  const house = new House('Test');
  house.addMember('Ana');
  house.setClock('2026-11-10');
  house.fastForward();
  assert.equal(house.today, '2026-11-30');
  house.fastForward();
  assert.equal(house.today, '2026-12-31');
  assert.equal(house.activity[0].kind, 'time');
});

test('reminding a housemate uses the ladder and totals what they owe', () => {
  const house = DemoHouse.create();
  const jessa = house.members.find(m => m.name === 'Jessa Lim');
  assert.equal(house.nextReminderLabel(jessa.id), 'friendly nudge');
  assert.match(house.remindMember(jessa.id), /^In-app nudge to Jessa Lim.*₱861\.68/);
  assert.equal(house.nextReminderLabel(jessa.id), 'email reminder');
  const lijin = house.me;
  assert.throws(() => house.remindMember(lijin.id));
});

test('months and rotation', () => {
  const house = DemoHouse.create();
  assert.equal(house.ledger.inMonth('2026-10').length, 0);
  house.rotateChores();
  assert.equal(house.chores.weekLabel, 'Week of Nov 23 – Nov 29');
  assert.equal(house.chores.completed, 0);
});

test('storage can save, load and clear a house', async () => {
  const { MemoryStorage } = await import('../src/services/Storage');
  const storage = new MemoryStorage();
  assert.equal(await storage.load(), null);
  const house = DemoHouse.create();
  await storage.save(house);
  assert.deepEqual((await storage.load())!.toJSON(), house.toJSON());
  await storage.clear();
  assert.equal(await storage.load(), null);
});

test('money and dates do not depend on the phone locale', async () => {
  const { Dates } = await import('../src/models/Dates');
  assert.equal(Money.format(129900), '₱1,299.00');
  assert.equal(Money.format(100000000), '₱1,000,000.00');
  assert.equal(Money.format(5), '₱0.05');
  assert.equal(Money.format(-86168), '-₱861.68');
  assert.equal(Money.signed(2979), '+₱29.79');
  assert.match(Dates.today(), /^\d{4}-\d{2}-\d{2}$/);
});
