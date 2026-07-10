# Design Document

## Expense & Budget Visualizer

---

## Overview

The Expense & Budget Visualizer is a fully client-side single-page application built with HTML, CSS, and vanilla JavaScript. No server, no build tools, and no framework dependencies — the app runs by opening a single HTML file directly in a browser.

The core architecture is a **data-driven render loop**: the application maintains a single in-memory state object, mutations always go through state-modifying functions, and every mutation triggers a full re-render of the affected UI regions. This keeps the UI in sync with state without needing a virtual DOM or reactive framework.

Chart.js (loaded from CDN) handles pie chart rendering. All persistent data — transactions, custom categories, and theme preference — is stored in `localStorage` using JSON serialization.

**Key design decisions:**
- Single state object as the source of truth; no scattered DOM-as-state patterns.
- All DOM updates are idempotent re-renders, not incremental patches.
- Validation is pure (no side effects) and separated from submission handling.
- Sort state is stored in memory alongside the main state object so sort order survives mutations.

---

## Architecture

```mermaid
flowchart TD
    User([User])

    subgraph Browser
        HTML[index.html]
        CSS[css/style.css]
        JS[js/app.js]
        LS[(localStorage)]
        CDN[Chart.js CDN]
    end

    User -->|interacts| HTML
    HTML --> CSS
    HTML --> JS
    HTML -->|loads| CDN
    JS -->|read/write| LS
    JS -->|renders| HTML
    JS -->|calls| CDN
```

### Module Responsibilities (inside `js/app.js`)

```mermaid
flowchart LR
    State[State Module\n- transactions\n- categories\n- theme\n- sortMode] --> Storage[Storage Module\n- save\n- load]
    State --> Validator[Validator Module\n- validateTransaction\n- validateCategory]
    State --> Renderer[Renderer Module\n- renderList\n- renderBalance\n- renderChart\n- renderCategories]
    UI[UI Event Handlers] --> State
    UI --> Validator
    Renderer -->|writes DOM| DOM[(DOM)]
    Storage -->|read/write| LS[(localStorage)]
```

The single JS file is organized into logical sections separated by comments:
1. **Constants** — default categories, localStorage keys, currency symbol
2. **State** — in-memory state object and mutation functions
3. **Storage** — localStorage read/write helpers
4. **Validator** — pure validation functions
5. **Renderer** — DOM update functions
6. **Chart** — Chart.js initialization and update wrapper
7. **Event Handlers** — DOM event wiring
8. **Init** — bootstrap on `DOMContentLoaded`

---

## Components and Interfaces

### State Object

```javascript
const state = {
  transactions: [],   // Transaction[]
  categories: [],     // string[] — custom categories (defaults not stored here)
  theme: 'light',     // 'light' | 'dark'
  sortMode: null      // 'amount-asc' | 'amount-desc' | 'category-asc' | null
};
```

All mutations go through dedicated functions that call `save()` and trigger re-renders:

```javascript
function addTransaction(name, amount, category)
function deleteTransaction(id)
function addCategory(name)
function setTheme(theme)
function setSortMode(mode)
```

### Transaction Object

```javascript
{
  id: string,       // crypto.randomUUID() or Date.now().toString() fallback
  name: string,     // item name
  amount: number,   // positive float
  category: string  // one of the available categories
}
```

### Validator Module (pure functions)

```javascript
// Returns { valid: true } or { valid: false, field: string, message: string }
function validateTransaction(name, amountStr, category)

// Returns { valid: true } or { valid: false, message: string }
function validateCategory(name, existingCategories)
```

### Renderer Module

```javascript
function renderAll()          // calls all render sub-functions
function renderBalance()      // updates #balance-display element
function renderList()         // re-renders #transaction-list
function renderChart()        // updates Chart.js dataset
function renderCategories()   // updates <select> option lists
function renderTheme()        // toggles dark/light class on <body>
```

### Storage Module

```javascript
function saveState()          // serializes state → localStorage
function loadState()          // deserializes localStorage → state (with error handling)
```

### Chart Module

```javascript
function initChart(ctx)       // creates Chart.js PieChart instance
function updateChart(data)    // updates chart.data.datasets and calls chart.update()

// data shape:
// { labels: string[], values: number[] }
```

---

## Data Models

### localStorage Keys

| Key | Type | Description |
|-----|------|-------------|
| `evb_transactions` | JSON string | Serialized `Transaction[]` array |
| `evb_categories` | JSON string | Serialized custom `string[]` array |
| `evb_theme` | `'light'` \| `'dark'` | Theme preference |
| `evb_sort` | string | Active sort mode |

### Serialization Format

**Transactions** stored as a JSON array:
```json
[
  { "id": "abc123", "name": "Coffee", "amount": 4.50, "category": "Food" },
  { "id": "def456", "name": "Bus fare", "amount": 2.00, "category": "Transport" }
]
```

**Categories** stored as a JSON array of strings (custom only; defaults are hard-coded):
```json
["Fitness", "Healthcare"]
```

### Computed Values

`Balance` is always computed fresh from `state.transactions`:
```javascript
function computeBalance() {
  return state.transactions.reduce((sum, t) => sum + t.amount, 0);
}
```

`Chart data` is always computed fresh by grouping transactions by category:
```javascript
function computeChartData() {
  const totals = {};
  for (const t of state.transactions) {
    totals[t.category] = (totals[t.category] || 0) + t.amount;
  }
  return {
    labels: Object.keys(totals),
    values: Object.values(totals)
  };
}
```

### File Structure

```
index.html
css/
  style.css
js/
  app.js
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property Reflection

Before listing final properties, the following consolidations were made:

- **1.3 + 1.4** (validation rejects invalid inputs + shows error): Both test the same validator/submission path. Consolidated into one property covering the full contract: invalid input → error displayed + list unchanged.
- **1.5 + 2.1** (form submission adds transaction + list renders all fields): Both verify successful addition. 2.1 is broader (all transactions rendered), so 1.5 is subsumed.
- **3.2 + 3.3** (delete removes entry + updates balance): Balance invariant (4.2) subsumes the balance side of 3.3. Delete-removes-entry becomes its own property; balance correctness is covered by the balance invariant.
- **4.2 + 4.3** (balance updates + balance formatted): These are separate concerns — correctness vs. formatting — kept separate.
- **7.3 + 7.4** (sort renders correctly + sort maintained on insert): Combined into one "sort invariant" property.
- **9.1 + 9.2** (save on mutation + load on start): Both test persistence round-trip. Consolidated into one serialization round-trip property.

---

### Property 1: Validation rejects invalid input

*For any* combination of transaction fields where at least one field is invalid (empty name, non-positive amount, or missing category), the validator SHALL return an invalid result, and submitting such input SHALL leave the transaction list unchanged.

**Validates: Requirements 1.3, 1.4**

---

### Property 2: Successful submission adds transaction to list

*For any* valid transaction input (non-empty name, positive amount, existing category), adding it SHALL increase the transaction list length by exactly one, and the new transaction's name, amount, and category SHALL all be present in the rendered list.

**Validates: Requirements 1.5, 2.1**

---

### Property 3: Every rendered transaction has a delete control

*For any* non-empty transaction list, every rendered list item SHALL contain exactly one delete control.

**Validates: Requirements 3.1**

---

### Property 4: Delete removes exactly the targeted transaction

*For any* transaction list and any transaction in that list, deleting it SHALL produce a list that contains every other transaction and does not contain the deleted transaction.

**Validates: Requirements 3.2**

---

### Property 5: Balance is always the arithmetic sum of all amounts

*For any* sequence of add and delete operations on the transaction list, the displayed balance SHALL always equal the sum of all current transaction amounts, formatted to two decimal places with a currency symbol.

**Validates: Requirements 4.2, 4.3**

---

### Property 6: Chart data matches category aggregation

*For any* transaction list, the data passed to the chart SHALL contain exactly the set of categories present in the list, with each category's value equal to the sum of amounts of all transactions in that category.

**Validates: Requirements 5.1, 5.2**

---

### Property 7: Valid custom category is added to the selector

*For any* non-empty category name that does not duplicate an existing category, adding it SHALL cause that name to appear as a selectable option in the category selector for all subsequent transactions.

**Validates: Requirements 6.1, 6.2**

---

### Property 8: Invalid category addition is rejected

*For any* input that is either an empty/whitespace-only string or a string matching an existing category (case-insensitively), the add-category operation SHALL display an error message and leave the category list unchanged.

**Validates: Requirements 6.4**

---

### Property 9: Persistence round-trip preserves state

*For any* app state (transactions, custom categories, theme), serializing it to localStorage and then deserializing it SHALL produce an equivalent state with identical transactions, categories, and theme preference.

**Validates: Requirements 6.3, 9.1, 9.2**

---

### Property 10: Sort invariant is maintained after insertion

*For any* transaction list with an active sort mode, and any new transaction added, the resulting list SHALL satisfy the sort predicate: amounts in ascending/descending numeric order, or categories in ascending alphabetical order, depending on the active mode.

**Validates: Requirements 7.3, 7.4**

---

## Error Handling

### Validation Errors (user-facing)
- Empty item name → inline error below name field: "Item name is required."
- Non-positive or non-numeric amount → inline error below amount field: "Amount must be a positive number."
- No category selected → inline error below category selector: "Please select a category."
- Empty or duplicate category name → inline error below category input: "Category name is required." / "Category already exists."

All inline errors are cleared when the corresponding field is changed or on successful submission.

### Storage Errors
- `localStorage` unavailable (e.g., private mode quota exceeded): caught in a `try/catch`; app initializes with empty state and defaults.
- Malformed JSON in localStorage: `JSON.parse` wrapped in `try/catch`; returns `null` and triggers default initialization.
- Missing individual keys: each key is loaded independently with a fallback default value.

### Chart Errors
- Chart.js CDN fails to load: `window.Chart` is checked before initialization; a fallback message ("Chart unavailable — please check your connection") is displayed in the chart container.
- Empty transaction list: chart renders with an empty dataset and displays a "No data yet" center label via a Chart.js plugin or fallback div.

### Unexpected Errors
- All event handlers are wrapped in `try/catch` at the top level to prevent unhandled rejections from crashing the entire app.
- Console errors are logged for debugging but never surfaced as raw stack traces to the user.

---

## Testing Strategy

### Overview

The project uses a dual testing approach:
- **Unit/example tests** for specific behaviors, structural checks, and edge cases
- **Property-based tests** for universal invariants that must hold across all inputs

Since this is a vanilla JS project with no build tools, tests will use **[fast-check](https://github.com/dubzzz/fast-check)** (loaded via CDN in a test HTML file) for property-based testing, paired with a minimal assertion helper or the native `console.assert` API.

Property-based tests are configured to run a minimum of **100 iterations** per property.

Each property test is tagged with a comment in the format:
```
// Feature: expense-budget-visualizer, Property N: <property text>
```

---

### Unit / Example Tests

| Test | Validates |
|------|-----------|
| Form renders name input, amount input, category selector | Req 1.1 |
| Default categories Food/Transport/Fun appear in selector | Req 1.2 |
| Empty transaction list shows placeholder message | Req 2.3 |
| Balance element exists at top of page | Req 4.1 |
| Chart.js CDN script tag is present in HTML | Req 5.4 |
| Empty transaction list shows chart placeholder state | Req 5.3 |
| Add-category input and button exist in DOM | Req 6.1 |
| Theme toggle element exists in DOM | Req 8.1 |
| Toggling theme applies correct class to body | Req 8.2 |
| Theme preference is written to/read from localStorage | Req 8.3 |
| Malformed localStorage data initializes to default state | Req 9.3 |

---

### Property-Based Tests

Each test runs ≥ 100 iterations using fast-check arbitraries.

**Property 1 — Validation rejects invalid input**
```
// Feature: expense-budget-visualizer, Property 1: Validation rejects invalid input
fc.assert(fc.property(
  fc.oneof(emptyNameArb, nonPositiveAmountArb, noCategoryArb),
  (invalidInput) => {
    const result = validateTransaction(invalidInput.name, invalidInput.amount, invalidInput.category);
    return result.valid === false;
  }
), { numRuns: 100 });
```

**Property 2 — Successful submission adds transaction to list**
```
// Feature: expense-budget-visualizer, Property 2: Successful submission adds transaction to list
fc.assert(fc.property(
  validTransactionArb,
  (tx) => {
    const before = state.transactions.length;
    addTransaction(tx.name, tx.amount, tx.category);
    return state.transactions.length === before + 1
      && state.transactions.some(t => t.name === tx.name && t.amount === tx.amount);
  }
), { numRuns: 100 });
```

**Property 3 — Every rendered transaction has a delete control**
```
// Feature: expense-budget-visualizer, Property 3: Every rendered transaction has a delete control
fc.assert(fc.property(
  fc.array(validTransactionArb, { minLength: 1 }),
  (txList) => {
    setState(txList);
    renderList();
    const items = document.querySelectorAll('.transaction-item');
    const deleteControls = document.querySelectorAll('.transaction-item .delete-btn');
    return items.length === deleteControls.length;
  }
), { numRuns: 100 });
```

**Property 4 — Delete removes exactly the targeted transaction**
```
// Feature: expense-budget-visualizer, Property 4: Delete removes exactly the targeted transaction
fc.assert(fc.property(
  fc.array(validTransactionArb, { minLength: 1 }),
  fc.nat(),
  (txList, idx) => {
    const targetIdx = idx % txList.length;
    setState(txList);
    const target = state.transactions[targetIdx];
    deleteTransaction(target.id);
    return !state.transactions.find(t => t.id === target.id)
      && state.transactions.length === txList.length - 1;
  }
), { numRuns: 100 });
```

**Property 5 — Balance is always the arithmetic sum**
```
// Feature: expense-budget-visualizer, Property 5: Balance is always the arithmetic sum
fc.assert(fc.property(
  fc.array(validTransactionArb),
  (txList) => {
    setState(txList);
    const expected = txList.reduce((s, t) => s + t.amount, 0);
    const displayed = parseFloat(document.querySelector('#balance').textContent.replace(/[^0-9.]/g, ''));
    return Math.abs(displayed - expected) < 0.001;
  }
), { numRuns: 100 });
```

**Property 6 — Chart data matches category aggregation**
```
// Feature: expense-budget-visualizer, Property 6: Chart data matches category aggregation
fc.assert(fc.property(
  fc.array(validTransactionArb),
  (txList) => {
    setState(txList);
    const chartData = computeChartData();
    // compute expected aggregation
    const expected = {};
    txList.forEach(t => { expected[t.category] = (expected[t.category] || 0) + t.amount; });
    return chartData.labels.every((cat, i) => Math.abs(chartData.values[i] - expected[cat]) < 0.001);
  }
), { numRuns: 100 });
```

**Property 7 — Valid custom category is added to the selector**
```
// Feature: expense-budget-visualizer, Property 7: Valid custom category is added to selector
fc.assert(fc.property(
  fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
  (name) => {
    const unique = name + '_' + Date.now();
    addCategory(unique);
    const options = [...document.querySelectorAll('#category-select option')].map(o => o.value);
    return options.includes(unique);
  }
), { numRuns: 100 });
```

**Property 8 — Invalid category addition is rejected**
```
// Feature: expense-budget-visualizer, Property 8: Invalid category addition is rejected
fc.assert(fc.property(
  fc.oneof(fc.constant(''), fc.string().map(s => s.trim() === '' ? '' : s), existingCategoryArb),
  (invalidName) => {
    const before = getAllCategories().length;
    const result = validateCategory(invalidName, getAllCategories());
    return result.valid === false && getAllCategories().length === before;
  }
), { numRuns: 100 });
```

**Property 9 — Persistence round-trip preserves state**
```
// Feature: expense-budget-visualizer, Property 9: Persistence round-trip preserves state
fc.assert(fc.property(
  fc.array(validTransactionArb),
  fc.array(validCategoryNameArb),
  fc.oneof(fc.constant('light'), fc.constant('dark')),
  (txList, customCats, theme) => {
    setState({ transactions: txList, categories: customCats, theme });
    saveState();
    const loaded = loadState();
    return JSON.stringify(loaded.transactions) === JSON.stringify(txList)
      && JSON.stringify(loaded.categories) === JSON.stringify(customCats)
      && loaded.theme === theme;
  }
), { numRuns: 100 });
```

**Property 10 — Sort invariant is maintained after insertion**
```
// Feature: expense-budget-visualizer, Property 10: Sort invariant maintained after insertion
fc.assert(fc.property(
  fc.array(validTransactionArb),
  validTransactionArb,
  fc.oneof(fc.constant('amount-asc'), fc.constant('amount-desc'), fc.constant('category-asc')),
  (txList, newTx, sortMode) => {
    setState(txList);
    setSortMode(sortMode);
    addTransaction(newTx.name, newTx.amount, newTx.category);
    return isSorted(state.transactions, sortMode);
  }
), { numRuns: 100 });
```

---

### Test Arbitraries Reference

```javascript
const validTransactionArb = fc.record({
  name: fc.string({ minLength: 1 }).map(s => s.trim()).filter(s => s.length > 0),
  amount: fc.float({ min: 0.01, max: 9999.99 }),
  category: fc.oneof(fc.constant('Food'), fc.constant('Transport'), fc.constant('Fun'))
});

const validCategoryNameArb = fc.string({ minLength: 1 }).map(s => s.trim()).filter(s => s.length > 0);

const emptyNameArb = fc.record({
  name: fc.constant(''),
  amount: fc.float({ min: 0.01, max: 9999.99 }),
  category: fc.constant('Food')
});

const nonPositiveAmountArb = fc.record({
  name: fc.string({ minLength: 1 }),
  amount: fc.oneof(fc.constant(0), fc.float({ max: -0.01 }), fc.constant(NaN)),
  category: fc.constant('Food')
});
```

---

### Cross-Browser Compatibility

The app must work in Chrome, Firefox, Edge, and Safari. Key compatibility points:

- `localStorage` — universally supported; wrapped in try/catch for private mode
- `crypto.randomUUID()` — supported in modern browsers; fallback to `Date.now().toString() + Math.random()`
- CSS custom properties (`--var`) — supported in all target browsers
- `Array.reduce`, `Object.keys/values` — universally supported
- No ES modules, no `import/export` — single file, global scope
- Chart.js v4.x from CDN — compatible with all target browsers

---

### Dark/Light Mode Implementation

Theme is toggled by adding/removing a `data-theme="dark"` attribute on `<body>`. All colors are defined as CSS custom properties:

```css
:root {
  --bg: #ffffff;
  --text: #111111;
  --card-bg: #f5f5f5;
  /* ... */
}

[data-theme="dark"] {
  --bg: #1a1a2e;
  --text: #e0e0e0;
  --card-bg: #16213e;
  /* ... */
}
```

Chart.js colors are updated alongside the theme toggle to maintain readability in both modes.
