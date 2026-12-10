import { ChoreRoster } from '../models/ChoreRoster';
import { House } from '../models/House';
import { SplitRule } from '../models/SplitRule';

const HOUR = 3_600_000;

/** Sample data for the demo fair: Sunrise Boarding House, mid-to-late November 2026. */
export class DemoHouse {
  static create(): House {
    const house = new House('Sunrise Boarding House');
    const [bing, karl, jessa, miko, lijin] = ([
      ['Ate Bing', 30], ['Karl Reyes', 30], ['Jessa Lim', 30], ['Miko Santos', 30], ['Lijin Rubyjane', 30],
    ] as const).map(([name, days]) => house.addMember(name, days));
    house.setMe(lijin.id);
    house.setClock('2026-11-22');
    house.chores = ChoreRoster.startingOn('2026-11-16');
    house.chores.toggle(4); // Dishes are already done
    house.resetActivity();

    // Oldest first, so the newest event ends up on top of the list.
    house.log('This week’s chore roster was generated', 'chores');
    const everyone = house.members.map(m => m.id);
    const bills = [
      ['grocery', 'Market run', '1860', bing, '05', undefined],
      ['gas', 'LPG gas', '420', karl, '07', undefined],
      ['rice', 'Rice sack', '1150', lijin, '10', undefined],
      ['internet', 'Fiber internet', '1299', miko, '12', '2026-11-25'],
      ['water', 'MCWD water', '680', jessa, '14', '2026-12-03'],
      ['electricity', 'VECO electricity', '3000', lijin, '16', '2026-12-05'],
    ] as const;
    // Electricity is split by how much power each person used (custom weights); the rest follow the default rules.
    const usage = SplitRule.create('custom', {
      [bing.id]: 748.41, [karl.id]: 278.55, [jessa.id]: 459.88, [miko.id]: 616.5, [lijin.id]: 896.66,
    });
    for (const [kind, description, amount, payer, day, due] of bills) {
      house.addBill({
        kind, description, amount, payerId: payer.id, peopleIds: everyone, date: `2026-11-${day}`, due,
        rule: kind === 'electricity' ? usage : undefined,
        repeat: kind === 'internet', // the internet comes back every month, so December's bill appears on its own
      });
    }
    house.log('Sunrise Boarding House was created with 5 housemates', 'note');
    house.markPaid({ from: karl.id, to: lijin.id, cents: 94035 });
    house.markPaid({ from: miko.id, to: lijin.id, cents: 36951 });
    house.fastForward();
    house.backdateActivity(8 * HOUR);
    return house;
  }
}
