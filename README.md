# Bahin
A mobile-first app that splits boarding house bills fairly, suggests who pays whom, and rotates chores.

**Language:** TypeScript (object-oriented), HTML and CSS. No framework.

## Requirements
- [VS Code](https://code.visualstudio.com/)
- [Node.js](https://nodejs.org/) 22.13 or newer (check with `node -v`)

## Run it
1. Unzip, then in VS Code choose **File > Open Folder** and pick `bahin`.
2. Open the terminal (**Terminal > New Terminal**).
3. `npm install` (first time only)
4. `npm start`
5. Open http://localhost:3000 and tap **Try the demo house**. No login needed.

`npm test` runs the tests. Press Ctrl+C to stop the app.

## Use it on a phone
Put the phone and laptop on the same Wi-Fi, run `npm start`, and open the "On your phone" address in the phone's browser.
Then use **Add to Home Screen**. The laptop must stay on. If Windows asks about the firewall, allow private networks.

## Folders
| Folder | Contents |
|---|---|
| `src/models` | Bills, members, split rules, ledger, chores, house |
| `src/services` | Saving data and demo data |
| `src/ui` | Screens, pop-up forms, app controller |
| `database.mjs`, `server.mjs` | SQLite database and web server |
| `public` | Page, styles, icon (compiled code goes to `public/js`) |

## Database
Bahin uses SQLite, which is built into Node.js. The file `data/bahin.db` is created on the first save.
All devices connected to your server share it. A warning saying SQLite is experimental is normal.

Tables: `house`, `members`, `expenses`, `expense_people`, `payments`, `chores`, `reminders`, `activity`, `meta`.

There is no login, so anyone on the same network who has the address can view and change the data.
The app needs this server running, so a static host such as Netlify Drop will not work.
