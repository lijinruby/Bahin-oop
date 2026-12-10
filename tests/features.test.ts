import { test } from 'node:test';
import assert from 'node:assert/strict';
import { House } from '../src/models/House';
import { SplitRule } from '../src/models/SplitRule';
import { DemoHouse } from '../src/services/DemoHouse';
import { MemoryStorage } from '../src/services/Storage';

const sum = values => [...values].reduce((a, b) => a + b, 0);
const bill = (payer, people, extra = {}) => ({
  kind: 'internet', description: 'WiFi', amount: '1000', payerId: payer.id, peopleIds: people.map(p => p.id), date: '2026-11-12', ...extra,
});
function trio() {
  const house = new House('Test');
  const [a, b, c] = ['Ana', 'Ben', 'Cy'].map(n => house.addMember(n, 30));
  house.setClock('2026-11-20');
  return { house, a, b, c };
}

// ---------- edit a bill
test('editing a bill changes the amount and shares but keeps its id and place', () => {
  const { house, a, b } = trio();
  const first = house.addBill(bill(a, [a, b], { amount: '100' }));
  const second = house.addBill(bill(b, [a, b], { description: 'Water', kind: 'water', amount: '60' }));
  house.updateBill(first.id, bill(a, [a, b], { amount: '250', description: 'WiFi plan' }));
  assert.deepEqual(house.ledger.expenses.map(e => e.id), [first.id, second.id]);
  const edited = house.ledger.expenses[0];
  assert.equal(edited.cents, 25000);
  assert.equal(edited.description, 'WiFi plan');
  assert.equal(sum(edited.shares().values()), 25000);
  assert.equal(sum(house.balances().values()), 0);
});

test('an edit can change the category, payer, people and split rule', () => {
  const { house, a, b, c } = trio();
  const original = house.addBill(bill(a, [a, b, c]));
  house.updateBill(original.id, bill(b, [a, b], {
    kind: 'electricity', amount: '300', rule: SplitRule.create('custom', { [a.id]: 2, [b.id]: 1 }),
  }));
  const edited = house.ledger.expenses[0];
  assert.equal(edited.kind, 'electricity');
  assert.equal(edited.payer.id, b.id);
  assert.deepEqual([...edited.shares()], [[a.id, 20000], [b.id, 10000]]);
});

test('a bad edit changes nothing', () => {
  const { house, a, b } = trio();
  const original = house.addBill(bill(a, [a, b]));
  const before = JSON.stringify(house.toJSON().expenses);
  assert.throws(() => house.updateBill(original.id, bill(a, [a, b], { amount: '0' })));
  assert.throws(() => house.updateBill(original.id, bill(a, [], {})));
  assert.throws(() => house.updateBill(original.id, bill(a, [a, b], { rule: SplitRule.create('custom', {}) })));
  assert.throws(() => house.updateBill('nope', bill(a, [a, b])));
  assert.equal(JSON.stringify(house.toJSON().expenses), before);
});

// ---------- remove a housemate
test('someone who was never in a bill is deleted outright', () => {
  const { house, a, c } = trio();
  house.addBill(bill(a, [a]));
  house.removeMember(c.id);
  assert.deepEqual(house.members.map(m => m.name), ['Ana', 'Ben']);
  assert.equal(house.allMembers.length, 2);
});

test('someone in past bills is kept as "left", so the history stays correct', () => {
  const { house, a, b, c } = trio();
  house.addBill(bill(a, [a, b, c], { amount: '90' }));
  house.markPaid({ from: c.id, to: a.id, cents: 3000 });
  const share = house.ledger.shareOf(c.id, '2026-11');
  house.removeMember(c.id);
  assert.equal(c.active, false);
  assert.deepEqual(house.members.map(m => m.name), ['Ana', 'Ben']);
  assert.equal(house.allMembers.length, 3);
  assert.equal(house.ledger.shareOf(c.id, '2026-11'), share); // unchanged
  assert.equal(sum(house.balances().values()), 0); // no money vanished
  assert.deepEqual(house.reportMembers('2026-11').map(m => m.name), ['Ana', 'Ben', 'Cy']);
  assert.deepEqual(house.reportMembers('2026-12').map(m => m.name), ['Ana', 'Ben']);
});

test('you cannot remove someone who still owes or is owed, or yourself', () => {
  const { house, a, b, c } = trio();
  house.addBill(bill(a, [a, b, c], { amount: '90' }));
  assert.throws(() => house.removeMember(c.id), /still owes ₱30\.00/);
  assert.throws(() => house.removeMember(a.id), /Me/);
  house.setMe(b.id);
  assert.throws(() => house.removeMember(a.id), /still is owed|is still owed/);
  assert.equal(house.members.length, 3);
});

test('new bills cannot include someone who left, but an old bill can still be edited', () => {
  const { house, a, b, c } = trio();
  const old = house.addBill(bill(a, [a, b, c], { amount: '90' }));
  house.markPaid({ from: c.id, to: a.id, cents: 3000 });
  house.removeMember(c.id);
  assert.throws(() => house.addBill(bill(a, [a, c])), /left the house/);
  assert.throws(() => house.setMe(c.id), /left the house/);
  house.updateBill(old.id, bill(a, [a, b, c], { amount: '120' })); // c was already part of it
  assert.equal(house.ledger.expenses[0].shares().get(c.id), 4000);
});

test('chores skip people who left, and a new housemate can reuse their name', () => {
  const { house, a, c } = trio();
  house.addBill(bill(a, [a, c], { amount: '10' }));
  house.markPaid({ from: c.id, to: a.id, cents: 500 });
  house.removeMember(c.id);
  for (let i = 0; i < 5; i++) assert.notEqual(house.chores.assignee(i, house.members).id, c.id);
  assert.doesNotThrow(() => house.addMember('Cy', 30));
});

test('people who left survive save and load, in JSON and in storage', async () => {
  const { house, a, b, c } = trio();
  house.addBill(bill(a, [a, b, c], { amount: '90' }));
  house.markPaid({ from: c.id, to: a.id, cents: 3000 });
  house.removeMember(c.id);
  const viaJson = House.fromJSON(JSON.parse(JSON.stringify(house)));
  assert.deepEqual(viaJson.toJSON(), house.toJSON());
  assert.equal(viaJson.members.length, 2);
  const storage = new MemoryStorage();
  await storage.save(house);
  assert.deepEqual((await storage.load())!.toJSON(), house.toJSON());
});

// ---------- repeating bills
test('a repeating bill is made once per month and never twice', () => {
  const { house, a, b } = trio();
  house.addBill(bill(a, [a, b], { due: '2026-11-25', repeat: true }));
  assert.equal(house.recurring.length, 1);
  assert.equal(house.applyRecurring(), 0); // this month already has it
  house.setClock('2026-12-11');
  assert.equal(house.applyRecurring(), 0); // not the 12th yet
  house.setClock('2026-12-12');
  assert.equal(house.applyRecurring(), 1);
  assert.equal(house.applyRecurring(), 0); // safe to call again
  const made = house.ledger.expenses.at(-1);
  assert.equal(made.date, '2026-12-12');
  assert.equal(made.due, '2026-12-25'); // same gap as the first bill
  assert.equal(made.cents, 100000);
  assert.equal(house.ledger.expenses.length, 2);
});

test('missed months are caught up, and day 31 falls on the last day of short months', () => {
  const { house, a, b } = trio();
  house.addBill(bill(a, [a, b], { date: '2026-01-31', repeat: true }));
  house.setClock('2026-04-30');
  assert.equal(house.applyRecurring(), 3);
  assert.deepEqual(house.ledger.expenses.map(e => e.date), ['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
});

test('deleting an automatic bill does not bring it back, and stopping ends the repeats', () => {
  const { house, a, b } = trio();
  house.addBill(bill(a, [a, b], { repeat: true }));
  house.setClock('2026-12-15');
  house.applyRecurring();
  house.removeBill(house.ledger.expenses.at(-1).id);
  assert.equal(house.applyRecurring(), 0);
  house.stopRecurring(house.recurring[0].id);
  house.setClock('2027-03-15');
  assert.equal(house.applyRecurring(), 0);
  assert.equal(house.recurring.length, 0);
});

test('repeating bills keep their custom split rule', () => {
  const { house, a, b } = trio();
  house.addBill(bill(a, [a, b], { kind: 'electricity', amount: '300', repeat: true, rule: SplitRule.create('custom', { [a.id]: 2, [b.id]: 1 }) }));
  house.setClock('2026-12-20');
  house.applyRecurring();
  assert.deepEqual([...house.ledger.expenses.at(-1).shares().values()], [20000, 10000]);
});

test('when a housemate leaves, repeats continue without them, and repeats they paid stop', () => {
  const { house, a, b, c } = trio();
  house.addBill(bill(a, [a, b, c], { amount: '90', repeat: true }));
  house.addBill(bill(c, [a, b, c], { amount: '60', description: 'Water', kind: 'water', repeat: true }));
  house.markPaid({ from: b.id, to: a.id, cents: 3000 });
  for (const t of house.suggestedPayments()) house.markPaid(t);
  house.removeMember(c.id);
  assert.deepEqual(house.recurring.map(r => r.description), ['WiFi']);
  house.setClock('2026-12-20');
  assert.equal(house.applyRecurring(), 1);
  assert.deepEqual([...house.ledger.expenses.at(-1).shares().keys()], [a.id, b.id]);
});

test('repeating bills survive save and load, in JSON and in storage', async () => {
  const { house, a, b } = trio();
  house.addBill(bill(a, [a, b], { due: '2026-11-25', repeat: true, kind: 'electricity', rule: SplitRule.create('custom', { [a.id]: 2, [b.id]: 1 }) }));
  const viaJson = House.fromJSON(JSON.parse(JSON.stringify(house)));
  assert.deepEqual(viaJson.toJSON(), house.toJSON());
  const storage = new MemoryStorage();
  await storage.save(house);
  const reloaded = (await storage.load())!;
  assert.deepEqual(reloaded.toJSON(), house.toJSON());
  reloaded.setClock('2027-01-12');
  assert.equal(reloaded.applyRecurring(), 2); // December and January
});

test('older saves without repeating bills or "left" flags still load', () => {
  const data = DemoHouse.create().toJSON();
  delete data.recurring;
  data.members.forEach(m => delete m.active);
  const house = House.fromJSON(data);
  assert.equal(house.members.length, 5);
  assert.equal(house.recurring.length, 0);
});

test('the demo house repeats its internet bill, so fast-forwarding shows December appearing', () => {
  const house = DemoHouse.create();
  assert.deepEqual(house.recurring.map(r => r.description), ['Fiber internet']);
  assert.equal(house.ledger.expenses.length, 6);
  house.fastForward(); // to 2026-12-31
  assert.equal(house.ledger.expenses.length, 7);
  assert.equal(house.ledger.expenses.at(-1).date, '2026-12-12');
  assert.equal(sum(house.balances().values()), 0);
});
