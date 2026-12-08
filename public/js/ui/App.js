import { BahinError } from '../models/BahinError.js';
import { House } from '../models/House.js';
import { SplitRule } from '../models/SplitRule.js';
import { DemoHouse } from '../services/DemoHouse.js';
import { Dialogs } from './Dialogs.js';
import { BillsScreen, ChoresScreen, HomeScreen, ReportScreen, SettleScreen } from './Screens.js';
/** Connects taps and forms to the model, then redraws the current screen. */
export class App {
    store;
    #house = null;
    #queue = Promise.resolve();
    #screens = [new HomeScreen(), new BillsScreen(), new SettleScreen(), new ChoresScreen(), new ReportScreen()];
    #current = this.#screens[0];
    constructor(store) {
        this.store = store;
        document.addEventListener('click', event => {
            const target = event.target.closest('[data-action]');
            if (target)
                this.#safely(() => this.#act(target.dataset.action, target.dataset.id ?? ''));
        });
        document.addEventListener('submit', event => {
            event.preventDefault();
            const form = event.target;
            this.#safely(() => this.#submit(form));
        });
        // Pick up changes from other devices when you come back to the app.
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden && !this.#dialog().open)
                this.#sync(() => this.#reload());
        });
        this.#sync(() => this.#reload());
    }
    async #reload() {
        this.#house = await this.store.load();
        this.#render();
    }
    /** Database work runs one at a time, in the order it was asked for. */
    #sync(work) {
        this.#queue = this.#queue.then(work).catch(async (error) => {
            this.#toast(error instanceof BahinError ? error.message : 'Cannot reach the server. Is npm start still running?');
            await this.#reload().catch(() => { }); // show what is really saved
        });
    }
    /** Exception handling in one place: show the message instead of crashing. */
    #safely(work) {
        try {
            work();
        }
        catch (error) {
            if (!(error instanceof BahinError))
                console.error(error);
            this.#toast(error instanceof BahinError ? error.message : 'Something went wrong. Please try again.');
        }
    }
    #act(action, id) {
        if (action === 'demo')
            return this.#commit(DemoHouse.create());
        const house = this.#house;
        if (!house)
            return;
        switch (action) {
            case 'go':
                this.#current = this.#screens.find(s => s.id === id);
                window.scrollTo(0, 0);
                return this.#render();
            case 'close': return this.#dialog().close();
            case 'add-bill':
                if (!house.members.length)
                    throw new BahinError('Add a housemate first');
                return this.#open(Dialogs.addBill(house));
            case 'bill': return this.#open(Dialogs.billDetails(house, id));
            case 'settings': return this.#open(Dialogs.settings(house));
            case 'delete-bill':
                if (!confirm('Delete this bill?'))
                    return;
                house.removeBill(id);
                this.#dialog().close();
                break;
            case 'pay':
                house.markPaid(house.suggestedPayments()[Number(id)]);
                break;
            case 'remind':
                this.#toast(house.remind(house.suggestedPayments()[Number(id)]));
                break;
            case 'toggle':
                house.chores.toggle(Number(id));
                break;
            case 'swap':
                house.chores.swap(Number(id));
                break;
            case 'rotate':
                house.chores.rotate();
                break;
            case 'reset':
                if (!confirm('Erase this house from this device?'))
                    return;
                this.#sync(() => this.store.clear());
                this.#house = null;
                this.#current = this.#screens[0];
                this.#dialog().close();
                return this.#render();
            default: return;
        }
        this.#commit(house);
    }
    #submit(form) {
        const data = new FormData(form);
        const text = (name) => String(data.get(name) ?? '');
        if (form.dataset.form === 'create') {
            const house = new House(text('house'));
            house.addMember(text('name'));
            return this.#commit(house);
        }
        const house = this.#house;
        if (form.dataset.form === 'member') {
            const id = form.dataset.id;
            if (id)
                house.updateMember(id, text('name'), Number(text('days')));
            else
                house.addMember(text('name'), Number(text('days')));
            this.#commit(house);
            return this.#open(Dialogs.settings(house));
        }
        const peopleIds = data.getAll('people').map(String);
        const weights = Object.fromEntries(peopleIds.map(id => [id, Number(text(`weight-${id}`))]));
        house.addBill({
            kind: text('kind'), description: text('description'), amount: text('amount'), date: text('date'),
            payerId: text('payer'), peopleIds,
            rule: text('rule') ? SplitRule.create(text('rule'), weights) : undefined,
        });
        this.#dialog().close();
        this.#commit(house);
    }
    #commit(house) {
        this.#house = house;
        this.#render();
        this.#sync(() => this.store.save(house));
    }
    #render() {
        const main = document.getElementById('main');
        const nav = document.getElementById('nav');
        const header = document.getElementById('header');
        header.hidden = nav.hidden = !this.#house;
        if (!this.#house) {
            main.innerHTML = `<h1>Bahin<span class="dot">.</span></h1><p class="muted">A fair share for every housemate.</p>
        <button class="primary" data-action="demo">Try the demo house</button>
        <form class="card" data-form="create"><h2>Create your house</h2>
        <label>House name<input name="house" required maxlength="50"></label>
        <label>Your name<input name="name" required maxlength="40"></label><button class="primary">Create</button></form>`;
            return;
        }
        // Polymorphism: the same render() call draws whichever screen is current.
        main.innerHTML = this.#current.render(this.#house);
        nav.innerHTML = this.#screens.map(s => `<button data-action="go" data-id="${s.id}" ${s === this.#current ? 'aria-current="page"' : ''}><span>${s.icon}</span>${s.label}</button>`).join('');
    }
    #dialog() { return document.getElementById('dialog'); }
    #open(html) {
        const dialog = this.#dialog();
        dialog.innerHTML = html;
        if (!dialog.open)
            dialog.showModal();
    }
    #toast(message) {
        // A modal dialog covers the page, so show the message inside it when one is open.
        const toast = document.getElementById('toast');
        (this.#dialog().open ? this.#dialog() : document.body).append(toast);
        toast.textContent = message;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3500);
    }
}
