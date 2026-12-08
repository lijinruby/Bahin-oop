import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HouseDatabase } from '../database.mjs';
import { SplitRule } from '../public/js/models/SplitRule.js';
import { DemoHouse } from '../public/js/services/DemoHouse.js';

test('the database gives back exactly what was saved', () => {
  const house = DemoHouse.create();
  const [a, b] = house.members;
  house.addBill({ kind: 'other', description: 'Aircon', amount: '100', payerId: a.id,
    peopleIds: [a.id, b.id], date: '2026-11-20', rule: SplitRule.create('custom', { [a.id]: 3, [b.id]: 1 }) });
  house.remind(house.suggestedPayments()[0]);
  house.markPaid(house.suggestedPayments()[1]);
  const database = new HouseDatabase(':memory:');
  database.save(house.toJSON());
  assert.deepEqual(database.load(), house.toJSON());
  database.clear();
  assert.equal(database.load(), null);
});

test('a failed save keeps the old data', () => {
  const database = new HouseDatabase(':memory:');
  const data = DemoHouse.create().toJSON();
  database.save(data);
  assert.throws(() => database.save({ ...data, payments: [{ from: 'nobody', to: 'nobody', cents: 1 }] }));
  assert.deepEqual(database.load(), data);
});
