# Requirements Document

## Introduction

The Expense & Budget Visualizer is a client-side web application that allows users to track personal expenses, categorize transactions, visualize spending distribution through charts, and manage their budget — all without a backend server. The app stores data using the browser's Local Storage API and is built with plain HTML, CSS, and vanilla JavaScript. It supports custom categories, transaction sorting, and a dark/light mode toggle.

## Glossary

- **App**: The Expense & Budget Visualizer web application
- **Transaction**: A single expense entry consisting of an item name, amount, and category
- **Transaction_List**: The scrollable UI component displaying all recorded transactions
- **Category**: A label grouping transactions by type (e.g., Food, Transport, Fun, or user-defined)
- **Balance**: The computed total sum of all transaction amounts
- **Chart**: The pie chart component visualizing spending distribution by category
- **Storage**: The browser's Local Storage API used to persist transaction data
- **Form**: The input form used to add a new transaction
- **Theme**: The visual color scheme of the App, either light mode or dark mode
- **Validator**: The client-side validation logic within the Form

---

## Requirements

### Requirement 1: Transaction Input Form

**User Story:** As a user, I want to fill in an input form with an item name, amount, and category, so that I can record a new expense transaction.

#### Acceptance Criteria

1. THE Form SHALL display an item name text input field, a numeric amount input field, and a category selector.
2. THE Form SHALL include the default categories: Food, Transport, and Fun in the category selector.
3. WHEN the user submits the Form, THE Validator SHALL verify that the item name field is not empty, the amount field contains a positive number, and a category is selected.
4. IF the Validator detects any empty or invalid field, THEN THE Form SHALL display a descriptive inline error message identifying the invalid field and prevent submission.
5. WHEN all fields pass validation, THE Form SHALL add the transaction to the Transaction_List and clear all input fields.

---

### Requirement 2: Transaction List Display

**User Story:** As a user, I want to see a scrollable list of all my expense transactions, so that I can review my spending history.

#### Acceptance Criteria

1. THE Transaction_List SHALL display each transaction with its item name, amount, and category.
2. THE Transaction_List SHALL be vertically scrollable when the number of transactions exceeds the visible area.
3. WHEN the Transaction_List contains no transactions, THE Transaction_List SHALL display a placeholder message indicating no transactions have been recorded.

---

### Requirement 3: Delete a Transaction

**User Story:** As a user, I want to delete a transaction from the list, so that I can correct mistakes or remove unwanted entries.

#### Acceptance Criteria

1. THE Transaction_List SHALL render a delete control for each transaction entry.
2. WHEN the user activates the delete control for a transaction, THE App SHALL remove that transaction from the Transaction_List.
3. WHEN a transaction is deleted, THE App SHALL update the Balance and the Chart to reflect the removal.

---

### Requirement 4: Total Balance Display

**User Story:** As a user, I want to see my total balance at the top of the page, so that I can quickly understand my overall spending.

#### Acceptance Criteria

1. THE App SHALL display the Balance prominently at the top of the page.
2. WHEN a transaction is added or deleted, THE App SHALL recalculate and update the Balance without requiring a page reload.
3. THE App SHALL display the Balance as a numeric value formatted to two decimal places with a currency symbol.

---

### Requirement 5: Pie Chart Visualization

**User Story:** As a user, I want to see a pie chart of my spending by category, so that I can understand how my expenses are distributed.

#### Acceptance Criteria

1. THE Chart SHALL display a pie chart showing the proportion of total spending per Category.
2. WHEN a transaction is added or deleted, THE App SHALL update the Chart to reflect the current spending distribution.
3. WHEN the Transaction_List contains no transactions, THE Chart SHALL display an empty or placeholder state.
4. THE Chart SHALL render using Chart.js or an equivalent client-side charting library loaded from a CDN.

---

### Requirement 6: Custom Categories

**User Story:** As a user, I want to add custom categories beyond the defaults, so that I can organize my expenses to match my lifestyle.

#### Acceptance Criteria

1. THE App SHALL provide a mechanism for the user to define and add a new Category name.
2. WHEN a new custom Category is added, THE Form's category selector SHALL include the new Category as a selectable option for all subsequent transactions.
3. WHEN a custom Category is added, THE Storage SHALL persist the custom Category so it remains available after a page reload.
4. IF the user attempts to add a Category with an empty name or a name that duplicates an existing Category, THEN THE App SHALL display an error message and reject the addition.

---

### Requirement 7: Sort Transactions

**User Story:** As a user, I want to sort my transaction list by amount or category, so that I can analyze my expenses more easily.

#### Acceptance Criteria

1. THE App SHALL provide sort controls allowing the user to sort the Transaction_List by amount in ascending or descending order.
2. THE App SHALL provide sort controls allowing the user to sort the Transaction_List by Category in alphabetical order.
3. WHEN the user selects a sort option, THE Transaction_List SHALL re-render to reflect the selected sort order immediately.
4. WHEN a sort option is active and a new transaction is added, THE Transaction_List SHALL maintain the current sort order.

---

### Requirement 8: Dark/Light Mode Toggle

**User Story:** As a user, I want to switch between dark and light mode, so that I can use the app comfortably in different lighting environments.

#### Acceptance Criteria

1. THE App SHALL display a toggle control to switch between dark Theme and light Theme.
2. WHEN the user activates the toggle, THE App SHALL apply the selected Theme to all visible UI elements without a page reload.
3. WHEN a Theme is selected, THE Storage SHALL persist the user's Theme preference so it is applied on the next page load.

---

### Requirement 9: Data Persistence

**User Story:** As a user, I want my transactions and settings to be saved automatically, so that my data is not lost when I close or refresh the browser.

#### Acceptance Criteria

1. WHEN a transaction is added or deleted, THE Storage SHALL save the current Transaction_List to Local Storage.
2. WHEN the App loads, THE App SHALL read all transactions, custom categories, and Theme preference from Storage and restore the previous application state.
3. IF Storage is unavailable or returns malformed data, THEN THE App SHALL initialize with an empty Transaction_List and default settings without throwing an unhandled error.

---

### Requirement 10: Performance and Responsiveness

**User Story:** As a user, I want the app to respond quickly to my interactions, so that data entry and visualization feel smooth and natural.

#### Acceptance Criteria

1. WHEN the App is loaded for the first time in a modern browser (Chrome, Firefox, Edge, Safari), THE App SHALL become interactive within 3 seconds on a standard broadband connection.
2. WHEN the user adds or deletes a transaction, THE App SHALL update the Balance, Transaction_List, and Chart within 200 milliseconds.
3. WHILE the Transaction_List contains up to 500 transactions, THE App SHALL render the list and update the Chart without noticeable lag.

---

### Requirement 11: File and Code Structure

**User Story:** As a developer, I want the project to follow a defined folder structure, so that the codebase stays clean and maintainable.

#### Acceptance Criteria

1. THE App SHALL be structured with exactly one HTML entry point file, exactly one CSS file inside a `css/` directory, and exactly one JavaScript file inside a `js/` directory.
2. THE App SHALL require no build tools, package managers, or server-side runtime to run — opening the HTML file directly in a modern browser SHALL launch the App.
