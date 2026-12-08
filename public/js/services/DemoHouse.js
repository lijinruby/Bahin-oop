import { House } from '../models/House.js';
/** Sample data for the demo fair. */
export class DemoHouse {
    static create() {
        const house = new House('Sunrise Boarding House');
        const [maya, bing, karl, jessa, miko] = [
            ['Maya Santos', 30], ['Ate Bing', 25], ['Karl Reyes', 20], ['Jessa Lim', 18], ['Miko Cruz', 16],
        ].map(([name, days]) => house.addMember(name, days));
        const everyone = house.members.map(m => m.id);
        const bills = [
            ['grocery', 'Market run', '1860', bing, '05'],
            ['grocery', 'Rice & essentials', '1150', maya, '07'],
            ['water', 'Water bill', '680', jessa, '11'],
            ['internet', 'Fiber internet', '1299', miko, '13'],
            ['other', 'Cooking gas', '420', karl, '14'],
            ['electricity', 'Electricity bill', '3000', maya, '16'],
        ];
        for (const [kind, description, amount, payer, day] of bills) {
            house.addBill({ kind, description, amount, payerId: payer.id, peopleIds: everyone, date: `2026-11-${day}` });
        }
        house.chores.toggle(0);
        house.chores.toggle(4);
        return house;
    }
}
