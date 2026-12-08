# Bahin class diagram
Preview in VS Code with a Mermaid extension, or view on GitHub.

```mermaid
classDiagram
  class House { +name; +addMember(); +addBill(); +balances(); +suggestedPayments(); +markPaid(); +remind() }
  class Member { -name; -days; +initials }
  class Ledger { -expenses; -payments; +addExpense(); +removeExpense(); +balances(); +shareOf() }
  class DebtSimplifier { +simplify() }
  class Expense { <<abstract>> +cents; +payer; +people; +shares(); #defaultRule()* }
  class ISplit { <<interface>> +split() }
  class SplitRule { <<abstract>> +split(); #weightFor()* }
  class ChoreRoster { -round; +assignee(); +toggle(); +swap(); +rotate() }
  class Chore { +title; +done; +swaps }
  class Notifier { <<abstract>> +notify(); #wording()* }
  class ReminderLadder { +step() }
  class IStorage { <<interface>> +load(); +save(); +clear() }
  class Screen { <<abstract>> +render(); #body()* }
  class App { -house; -screens }

  House *-- Member
  House *-- Ledger
  House *-- ChoreRoster
  House *-- ReminderLadder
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
  Expense <|-- OtherExpense
  ExpenseFactory ..> Expense
  ChoreRoster *-- Chore
  ReminderLadder *-- Notifier
  Notifier <|-- InAppNotifier
  Notifier <|-- EmailNotifier
  Notifier <|-- SmsNotifier
  IStorage <|.. DatabaseStore
  DatabaseStore ..> HouseDatabase : api
  class HouseDatabase { -db; +load(); +save(); +clear() }
  App --> IStorage
  App --> House
  App *-- Screen
  Screen <|-- HomeScreen
  Screen <|-- BillsScreen
  Screen <|-- SettleScreen
  Screen <|-- ChoresScreen
  Screen <|-- ReportScreen
```
