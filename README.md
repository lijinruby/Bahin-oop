# Bahin
A mobile-first app that splits boarding house bills fairly, suggests who pays whom, and rotates chores.

**Language:** TypeScript (object-oriented), HTML and CSS. No framework.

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
