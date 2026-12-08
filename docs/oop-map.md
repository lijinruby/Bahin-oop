# Bahin OOP map

| Concept | Where (file in `src`) | Class and method | In plain words |
|---|---|---|---|
| Classes and objects | `models/` | `House`, `Member`, `Ledger`, `Expense`, `ChoreRoster`, `DebtSimplifier` | Each one has a single job |
| Encapsulation | `models/Member.ts` | `#name`, `#days`, `set name`, `set days` | Bad values cannot get in |
| Inheritance | `models/Expense.ts` | `Expense` → `ElectricityBill`, `WaterBill`, `InternetBill`, `GroceryExpense`, `OtherExpense` | Bills share checks and fields |
| Inheritance | `models/SplitRule.ts` | `SplitRule` → `EqualSplit`, `DaysPresentSplit`, `CustomSplit` | Rules share the split steps |
| Polymorphism | `models/Expense.ts` | `Expense.shares()` calls `rule.split()`; each rule's `weightFor()` differs | Same call, different result |
| Polymorphism | `ui/App.ts` | `#render()` calls `Screen.render()` and each screen's `body()` | One call draws any page |
| Polymorphism | `models/Notifier.ts` | `Notifier.notify()` with each child's `wording()` | Reminders get firmer |
| Abstraction | `models/SplitRule.ts`, `services/Storage.ts` | `ISplit`, `IStorage` | Say what, not how |
| Abstraction | `models/Expense.ts`, `models/Notifier.ts`, `ui/Screen.ts` | abstract `Expense`, `Notifier`, `Screen` | Cannot be created directly |
| Composition | `models/House.ts` | `House` holds members, `Ledger`, `ChoreRoster`, `ReminderLadder` | Objects inside objects |
| Collections | `models/Ledger.ts` | `balances()` uses arrays and `Map` | |
| Exception handling | `ui/App.ts` | `#safely()` catches `BahinError` | Shows a message, no crash |
| File or data saving | `services/Storage.ts` | `DatabaseStore.save()`, `load()` | Sends the house to the server |
| Database | `../database.mjs` | `HouseDatabase.save()`, `load()` | SQLite tables, SQL hidden in one class |
