# Bahin
A mobile app (Expo / React Native, TypeScript) that splits boarding house bills fairly, suggests who pays whom, and rotates chores.

## Requirements
- [Node.js](https://nodejs.org/) 20 or newer
- The **Expo Go** app on your phone (App Store or Google Play), on the same Wi-Fi as your laptop

## Run it
1. Unzip, then open the `bahin` folder in VS Code and open the terminal.
2. `npm install` (first time only)
3. `npx expo start`
4. Scan the QR code with your phone (Camera on iPhone, Expo Go on Android).
5. Tap **Try the demo house**. No login needed.

Press `w` in the terminal to try it in a web browser instead. Don't press `i` unless Xcode is installed.
If Expo asks you to sign in, run `npx expo login` (a free Expo account) and sign in to Expo Go with the same account.

## Check the code
| Command | What it does |
|---|---|
| `npm test` | Runs the model and feature tests |
| `npm run typecheck` | Checks the TypeScript |

## Folders
| Folder | Contents |
|---|---|
| `src/models` | Bills, members, split rules, ledger, repeating bills, chores, house (no UI code) |
| `src/services` | Saving data on the phone, and demo data |
| `src/ui` | `App` controller, `Screen` classes, pop-up dialogs, theme |
| `src/ui/screens` | Home, Bills, Settle, Chores, Report |
| `tests` | Tests for the models and storage |
| `docs` | Documentation, OOP map, class diagram |

## Where the data lives
The house is saved on the phone itself (AsyncStorage), so it works offline and survives closing the app.
Nothing is sent anywhere. Each phone keeps its own copy.
