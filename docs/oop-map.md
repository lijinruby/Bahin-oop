# Bahin OOP map

| Concept | Where (file in `src`) | Class and method | In plain words |
|---|---|---|---|
| Classes and objects | `models/` | `House`, `Member`, `Ledger`, `Expense`, `ChoreRoster`, `DebtSimplifier`, `RecurringBill` | Each one has a single job |
| Encapsulation | `models/Member.ts` | `#name`, `#days`, `#active`, `set name`, `set days`, `leave()` | Bad values cannot get in |
| Encapsulation | `models/RecurringBill.ts` | `#last`, `pendingDates()`, `markMade()` | Only the class knows which months it already made |
| Inheritance | `models/Expense.ts` | `Expense` → `ElectricityBill`, `WaterBill`, `InternetBill`, `GroceryExpense`, `RiceExpense`, `GasExpense`, `OtherExpense` | Bills share checks and fields |
| Inheritance | `models/SplitRule.ts` | `SplitRule` → `EqualSplit`, `DaysPresentSplit`, `CustomSplit` | Rules share the split steps |
| Polymorphism | `models/Expense.ts` | `Expense.shares()` calls `rule.split()`; each rule's `weightFor()` differs | Same call, different result |
| Polymorphism | `ui/Screen.tsx` | `Screen.render()` calls each page's `title()` and `body()` | One base class draws any page |
| Polymorphism | `models/Notifier.ts` | `Notifier.notify()` with each child's `wording()` | Reminders get firmer |
| Abstraction | `models/SplitRule.ts`, `services/Storage.ts`, `ui/Actions.ts` | `ISplit`, `IStorage`, `Actions` | Say what, not how |
| Abstraction | `models/Expense.ts`, `models/Notifier.ts`, `ui/Screen.tsx` | abstract `Expense`, `Notifier`, `Screen` | Cannot be created directly |
| Composition | `models/House.ts` | `House` holds members, `Ledger`, `ChoreRoster`, `ReminderLadder`, `RecurringBill`s | Objects inside objects |
| Composition | `ui/App.tsx` | `App` holds the page classes and builds the tab bar from them | The app is built from pages |
| Collections | `models/Ledger.ts` | `balances()` uses arrays and `Map` | |
| Exception handling | `models/BahinError.ts`, `ui/App.tsx` | `App.#change()` catches `BahinError` | Shows a message, no crash |
| File or data saving | `services/Storage.ts` | `PhoneStorage.save()`, `load()` (and `MemoryStorage` for tests) | Keeps the house on the phone |
