import { test } from 'node:test';
import assert from 'node:assert/strict';
import { House } from '../public/js/models/House.js';
import { Money } from '../public/js/models/Money.js';
import { SplitRule } from '../public/js/models/SplitRule.js';
import { DemoHouse } from '../public/js/services/DemoHouse.js';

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
