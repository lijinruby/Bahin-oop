# Bahin class diagram
Preview in VS Code with a Mermaid extension, or view on GitHub.

```mermaid
classDiagram
  class House { +name; +addMember(); +removeMember(); +addBill(); +updateBill(); +applyRecurring(); +balances(); +suggestedPayments(); +markPaid(); +remind() }
  class Member { -name; -days; -active; +initials; +leave() }
  class RecurringBill { -last; +pendingDates(); +markMade() }
  class Ledger { -expenses; -payments; +addExpense(); +replaceExpense(); +removeExpense(); +balances(); +shareOf() }
  class DebtSimplifier { +simplify() }
  class Expense { <<abstract>> +cents; +payer; +people; +shares(); #defaultRule()* }
  class ISplit { <<interface>> +split() }
  class SplitRule { <<abstract>> +split(); #weightFor()* }
  class ChoreRoster { -round; +assignee(); +toggle(); +swap(); +rotate() }
  class Notifier { <<abstract>> +notify(); #wording()* }
  class ReminderLadder { +step() }
  class IStorage { <<interface>> +load(); +save(); +clear() }
  class Actions { <<interface>> +go(); +addBill(); +pay(); +rotateChores() }
  class Screen { <<abstract>> +render(); #title()*; #body()* }
  class App { -state; +pay(); +openBill() }

  House *-- Member
  House *-- Ledger
  House *-- ChoreRoster
  House *-- ReminderLadder
  House *-- RecurringBill
  RecurringBill ..> Expense : makes
  House ..> DebtSimplifier
  Ledger o-- Expense
  Expense --> Member
  Expense --> SplitRule
  ISplit <|.. SplitRule
  SplitRule <|-- EqualSplit
  SplitRule <|-- DaysPresentSplit
  SplitRule <|-- CustomSplit
  Expense <|-- ElectricityBill
  Expense <|-- WaterBill
  Expense <|-- InternetBill
  Expense <|-- GroceryExpense
  Expense <|-- RiceExpense
  Expense <|-- GasExpense
  Expense <|-- OtherExpense
  ExpenseFactory ..> Expense
  ReminderLadder *-- Notifier
  Notifier <|-- InAppNotifier
  Notifier <|-- EmailNotifier
  Notifier <|-- SmsNotifier
  IStorage <|.. PhoneStorage
  IStorage <|.. MemoryStorage
  Actions <|.. App
  App --> IStorage
  App --> House
  App *-- Screen
  Screen --> Actions
  Screen <|-- HomeScreen
  Screen <|-- BillsScreen
  Screen <|-- SettleScreen
  Screen <|-- ChoresScreen
  Screen <|-- ReportScreen
```
