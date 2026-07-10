# Implementation Plan: Expense & Budget Visualizer

## Overview

Implement a fully client-side single-page application using plain HTML, CSS, and vanilla JavaScript. The architecture follows a data-driven render loop with a single state object as the source of truth. Implementation proceeds from project scaffold → constants/state → validator → storage → renderer → chart → event handlers → init → CSS polish → tests.

## Tasks

- [x] 1. Scaffold the project and set up the HTML entry point
  - Create `index.html` with semantic structure: balance section, transaction form, category management section, transaction list, chart container, and theme toggle control
  - Add `<link rel="stylesheet" href="css/style.css">` and `<script src="js/app.js" defer></script>` tags
  - Add Chart.js v4.x CDN `<script>` tag before `app.js`: `<script src="https://cdn.jsdelivr.net/npm/chart.js@4"></script>`
  - Add `<canvas id="expense-chart">` inside the chart container div
  - Assign `id` attributes on all key elements: `#balance-display`, `#transaction-form`, `#transaction-list`, `#category-select`, `#chart-container`, `#theme-toggle`, `#add-category-input`, `#add-category-btn`
  - Create `css/` and `js/` directories; create empty `css/style.css` and `js/app.js` files
  - _Requirements: 11.1, 11.2_

- [x] 2. Implement base CSS with custom properties and layout
  - [x] 2.1 Define CSS custom properties and base layout in `css/style.css`
    - Define all color tokens in `:root`: `--bg`, `--text`, `--card-bg`, `--accent`, `--border`, `--error`, `--muted`
    - Define `[data-theme="dark"]` overrides for every token defined in `:root`
    - Apply `background-color: var(--bg)` and `color: var(--text)` to `body`; ensure all child elements inherit via `var(--*)` only (no hard-coded colors)
    - Lay out the main regions using CSS Grid or Flexbox for a responsive single-column layout on mobile and two-column on wider screens
    - Make `#transaction-list` vertically scrollable with a fixed `max-height` and `overflow-y: auto`
    - _Requirements: 8.1, 8.2, 2.2, 11.1_

- [x] 3. Implement the Constants and State modules in `js/app.js`
  - [x] 3.1 Implement Constants module (top of `js/app.js`)
    - Define `const DEFAULT_CATEGORIES = ['Food', 'Transport', 'Fun']`
    - Define `const STORAGE_KEYS = { transactions: 'evb_transactions', categories: 'evb_categories', theme: 'evb_theme', sort: 'evb_sort' }`
    - Define `const CURRENCY_SYMBOL = '$'`
    - _Requirements: 1.2, 4.3, 11.1_

  - [x] 3.2 Implement State module
    - Define `const state = { transactions: [], categories: [], theme: 'light', sortMode: null }`
    - Implement `addTransaction(name, amount, category)`: create `{ id: crypto.randomUUID() || Date.now()+Math.random(), name, amount: parseFloat(amount), category }`, push to `state.transactions`, call `saveState()` then `renderAll()`
    - Implement `deleteTransaction(id)`: filter `state.transactions` by id, call `saveState()` then `renderAll()`
    - Implement `addCategory(name)`: push `name.trim()` to `state.categories`, call `saveState()` then `renderCategories()`
    - Implement `setTheme(theme)`: set `state.theme = theme`, call `saveState()` then `renderTheme()`
    - Implement `setSortMode(mode)`: set `state.sortMode = mode`, call `saveState()` then `renderList()`
    - Implement `getAllCategories()`: return `[...DEFAULT_CATEGORIES, ...state.categories]`
    - _Requirements: 1.5, 3.2, 3.3, 6.2, 6.3, 7.3, 7.4, 8.2, 8.3_

- [x] 4. Implement the Validator module
  - [x] 4.1 Implement `validateTransaction(name, amountStr, category)`
    - Return `{ valid: false, field: 'name', message: 'Item name is required.' }` if `name.trim()` is empty
    - Return `{ valid: false, field: 'amount', message: 'Amount must be a positive number.' }` if `parseFloat(amountStr)` is NaN, ≤ 0, or `amountStr` is empty/whitespace
    - Return `{ valid: false, field: 'category', message: 'Please select a category.' }` if `category` is falsy or empty string
    - Return `{ valid: true }` when all fields pass
    - _Requirements: 1.3, 1.4_

  - [x] 4.2 Implement `validateCategory(name, existingCategories)`
    - Return `{ valid: false, message: 'Category name is required.' }` if `name.trim()` is empty
    - Return `{ valid: false, message: 'Category already exists.' }` if `name.trim().toLowerCase()` matches any entry in `existingCategories` (case-insensitive comparison)
    - Return `{ valid: true }` otherwise
    - _Requirements: 6.4_

  - [ ]* 4.3 Write property tests for Validator (Properties 1 and 8)
    - **Property 1: Validation rejects invalid input**
    - **Validates: Requirements 1.3, 1.4**
    - **Property 8: Invalid category addition is rejected**
    - **Validates: Requirements 6.4**

- [x] 5. Implement the Storage module
  - [x] 5.1 Implement `saveState()` and `loadState()`
    - In `saveState()`: wrap each `localStorage.setItem` call in its own `try/catch`; serialize `state.transactions` and `state.categories` with `JSON.stringify`; store `state.theme` and `state.sortMode` as plain strings using `STORAGE_KEYS.*`
    - In `loadState()`: wrap each `localStorage.getItem` + `JSON.parse` call in its own `try/catch` with a fallback: transactions → `[]`, categories → `[]`, theme → `'light'`, sortMode → `null`
    - After loading, assign all parsed values back onto the `state` object fields
    - _Requirements: 9.1, 9.2, 9.3_

  - [ ]* 5.2 Write property test for Storage (Property 9)
    - **Property 9: Persistence round-trip preserves state**
    - **Validates: Requirements 6.3, 9.1, 9.2**

- [x] 6. Implement the Renderer module
  - [x] 6.1 Implement `renderBalance()`
    - Compute: `const balance = state.transactions.reduce((s, t) => s + t.amount, 0)`
    - Format: `` `${CURRENCY_SYMBOL}${balance.toFixed(2)}` ``
    - Write formatted string to `document.querySelector('#balance-display').textContent`
    - _Requirements: 4.1, 4.2, 4.3_

  - [ ]* 6.2 Write property test for balance renderer (Property 5)
    - **Property 5: Balance is always the arithmetic sum of all amounts**
    - **Validates: Requirements 4.2, 4.3**

  - [x] 6.3 Implement `renderList()`
    - Copy transactions: `const sorted = [...state.transactions]`
    - Apply sort based on `state.sortMode`: `'amount-asc'` → sort by `amount` ascending; `'amount-desc'` → sort by `amount` descending; `'category-asc'` → sort by `category` alphabetically; `null` → no sort (insertion order)
    - If `sorted.length === 0`, set `#transaction-list` innerHTML to `<li class="empty-placeholder">No transactions recorded yet.</li>`
    - Otherwise, for each transaction render: `<li class="transaction-item" data-id="${t.id}"><span class="tx-name">${t.name}</span><span class="tx-amount">${CURRENCY_SYMBOL}${t.amount.toFixed(2)}</span><span class="tx-category">${t.category}</span><button class="delete-btn" data-id="${t.id}">Delete</button></li>`
    - Replace entire `#transaction-list` innerHTML on each call
    - _Requirements: 2.1, 2.3, 3.1, 7.1, 7.2, 7.3, 7.4_

  - [ ]* 6.4 Write property tests for list renderer (Properties 3, 4, and 10)
    - **Property 3: Every rendered transaction has a delete control**
    - **Validates: Requirements 3.1**
    - **Property 4: Delete removes exactly the targeted transaction**
    - **Validates: Requirements 3.2**
    - **Property 10: Sort invariant is maintained after insertion**
    - **Validates: Requirements 7.3, 7.4**

  - [x] 6.5 Implement `renderCategories()`
    - Build an `<option>` element for each name in `getAllCategories()`
    - Replace the `options` of every `<select>` used for category input (at minimum `#category-select`) by clearing innerHTML then appending new options
    - Before clearing, save `select.value`; after rebuilding, restore it if the value still exists among the new options
    - _Requirements: 1.1, 1.2, 6.2_

  - [x] 6.6 Implement `renderTheme()`
    - If `state.theme === 'dark'`: call `document.body.setAttribute('data-theme', 'dark')`
    - Otherwise: call `document.body.removeAttribute('data-theme')`
    - Update the `#theme-toggle` button's text content or `aria-label` to reflect the currently active theme (e.g., "Switch to Light Mode" / "Switch to Dark Mode")
    - _Requirements: 8.1, 8.2_

  - [x] 6.7 Implement `renderAll()`
    - Call in sequence: `renderBalance()`, `renderList()`, `renderChart()`, `renderCategories()`, `renderTheme()`
    - _Requirements: 3.3, 4.2, 5.2_

- [x] 7. Implement the Chart module
  - [x] 7.1 Implement `computeChartData()` and `initChart(ctx)`
    - Implement `computeChartData()`: iterate `state.transactions`, accumulate amounts per category key using a plain object, return `{ labels: Object.keys(totals), values: Object.values(totals) }`
    - Implement `initChart(ctx)`: check `if (!window.Chart)` — if missing, set `document.querySelector('#chart-container').textContent = 'Chart unavailable — please check your connection'` and return
    - Otherwise create `window.chartInstance = new Chart(ctx, { type: 'pie', data: { labels: [], datasets: [{ data: [] }] }, options: { ... } })` and store in module-level variable `let chartInstance = null`
    - _Requirements: 5.1, 5.4_

  - [x] 7.2 Implement `updateChart(data)` and `renderChart()`
    - Implement `updateChart(data)`: assign `chartInstance.data.labels = data.labels` and `chartInstance.data.datasets[0].data = data.values`, then call `chartInstance.update()`
    - If `data.labels.length === 0`, show a "No data yet" placeholder inside `#chart-container` (a `<div class="chart-placeholder">No data yet</div>`) and hide the canvas; restore canvas visibility when data is non-empty
    - Implement `renderChart()`: call `updateChart(computeChartData())`
    - _Requirements: 5.2, 5.3_

  - [ ]* 7.3 Write property test for chart data computation (Property 6)
    - **Property 6: Chart data matches category aggregation**
    - **Validates: Requirements 5.1, 5.2**

- [x] 8. Implement Event Handlers and wire the UI
  - [x] 8.1 Implement transaction form submit handler
    - Add event listener: `document.querySelector('#transaction-form').addEventListener('submit', handler)`
    - In handler: call `event.preventDefault()`; read `name`, `amountStr`, `category` from form fields
    - Call `validateTransaction(name, amountStr, category)`; on failure, display the error `message` in the element with `id="${result.field}-error"` and add class `input-error` to the corresponding input; return early
    - On success: clear all inline error elements and `input-error` classes, call `addTransaction(name, amountStr, category)`, reset the form with `event.target.reset()`
    - Add `input` event listeners on each field to clear its specific inline error when the user types
    - Wrap the whole handler in `try/catch`; log caught errors to `console.error`
    - _Requirements: 1.3, 1.4, 1.5_

  - [x] 8.2 Implement delete transaction handler (event delegation)
    - Add event listener: `document.querySelector('#transaction-list').addEventListener('click', handler)`
    - In handler: check `if (!event.target.matches('.delete-btn')) return`
    - Read `const id = event.target.dataset.id`; call `deleteTransaction(id)`
    - Wrap in `try/catch`; log caught errors to `console.error`
    - _Requirements: 3.1, 3.2, 3.3_

  - [ ]* 8.3 Write property test for successful submission (Property 2)
    - **Property 2: Successful submission adds transaction to list**
    - **Validates: Requirements 1.5, 2.1**

  - [x] 8.4 Implement add-category handler
    - Add event listener on `#add-category-btn` for `click` (or wrap `#add-category-input` in a `<form>` and listen to `submit`)
    - Read `const name = document.querySelector('#add-category-input').value`
    - Call `validateCategory(name, getAllCategories())`; on failure, display `result.message` in `#category-error` element; on success, call `addCategory(name)`, clear `#add-category-input`, clear `#category-error`
    - Wrap in `try/catch`; log caught errors to `console.error`
    - _Requirements: 6.1, 6.2, 6.4_

  - [ ]* 8.5 Write property test for valid category addition (Property 7)
    - **Property 7: Valid custom category is added to the selector**
    - **Validates: Requirements 6.1, 6.2**

  - [x] 8.6 Implement sort controls handler
    - Add sort control elements to `index.html` (e.g., three `<button>` elements or a `<select>`) with values `'amount-asc'`, `'amount-desc'`, `'category-asc'`
    - Listen for `click` (or `change`) on the sort controls container; read the selected mode; call `setSortMode(selectedMode)`
    - `renderList()` already reads `state.sortMode` on every call, so sort order is automatically maintained when new transactions are added via `addTransaction` → `renderAll()` → `renderList()`
    - Wrap in `try/catch`; log caught errors to `console.error`
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

  - [x] 8.7 Implement theme toggle handler
    - Add event listener: `document.querySelector('#theme-toggle').addEventListener('click', handler)`
    - In handler: compute `const newTheme = state.theme === 'dark' ? 'light' : 'dark'`; call `setTheme(newTheme)`
    - Wrap in `try/catch`; log caught errors to `console.error`
    - _Requirements: 8.1, 8.2, 8.3_

- [x] 9. Implement the Init module and bootstrap
  - [x] 9.1 Implement `init()` called on `DOMContentLoaded`
    - Register `document.addEventListener('DOMContentLoaded', init)`
    - Inside `init()`: call `loadState()` to hydrate `state` from localStorage
    - Call `initChart(document.querySelector('#expense-chart').getContext('2d'))`
    - Call `renderAll()` to populate the UI from the loaded state
    - Register all event handlers: form submit (8.1), delete delegation (8.2), add-category (8.4), sort controls (8.6), theme toggle (8.7)
    - Wrap the entire `init()` body in `try/catch`; log errors to `console.error` and display a non-blocking user-facing message if initialization fails
    - _Requirements: 9.2, 9.3, 11.2_

- [x] 10. Checkpoint — Core functionality complete
  - Ensure all tests pass, ask the user if questions arise.
  - Verify programmatically (via browser console assertions or the property test file): adding a transaction updates balance, list, and chart; deleting a transaction works and updates balance and chart; theme toggle persists across reload; custom categories appear in the category selector; sort controls reorder the list in all three modes.

- [x] 11. Finalize CSS styling for all UI states
  - [x] 11.1 Style transaction list items, balance display, and chart container
    - Style `.transaction-item` as a flex row: name takes remaining space, amount is right-aligned, category is a colored badge, delete button is at the far right
    - Style `#balance-display` prominently at the top: large font size, bold, prefixed with `CURRENCY_SYMBOL`
    - Style `#chart-container` with a defined height (e.g., `300px`) so Chart.js canvas renders at the correct size
    - Style `.empty-placeholder` with muted color (`var(--muted)`), centered text, italic
    - _Requirements: 2.1, 2.3, 4.1_

  - [x] 11.2 Style form validation errors, sort controls, and dark mode correctness
    - Add `.error-message` rule: `color: var(--error); font-size: 0.8rem; margin-top: 2px`
    - Add `.input-error` rule: `border-color: var(--error)` to highlight invalid fields
    - Verify all UI elements exclusively use `var(--*)` tokens (no hard-coded `#hex` or `rgb()` color values outside `:root` / `[data-theme="dark"]`) so dark mode switches correctly
    - Style sort controls (buttons or select) to indicate the currently active sort option (e.g., `.sort-btn.active` with accent color)
    - Update Chart.js dataset `backgroundColor` array in `renderChart()` / `updateChart()` to use theme-appropriate colors when `state.theme === 'dark'`
    - _Requirements: 1.4, 7.1, 7.2, 8.2_

- [x] 12. Create the property-based test file
  - [x] 12.1 Create `tests/property-tests.html`
    - Create the `tests/` directory and `tests/property-tests.html` file
    - Add `<script>` tag for fast-check CDN: `<script src="https://cdn.jsdelivr.net/npm/fast-check@3"></script>`
    - Add `<script src="../js/app.js"></script>` so all module functions are available in global scope
    - Expose testable functions on `window` (or confirm they are already global): `validateTransaction`, `validateCategory`, `addTransaction`, `deleteTransaction`, `addCategory`, `saveState`, `loadState`, `computeChartData`, `getAllCategories`, `state`, `setSortMode`, `renderList`
    - Add a `setState(patch)` helper that merges `patch` into `state` for test isolation
    - Define all arbitraries from the design's "Test Arbitraries Reference" section (`validTransactionArb`, `validCategoryNameArb`, `emptyNameArb`, `nonPositiveAmountArb`)
    - Implement all 10 property tests exactly as specified in the design's "Property-Based Tests" section; tag each with `// Feature: expense-budget-visualizer, Property N: <text>`; configure each with `{ numRuns: 100 }`
    - Add a minimal test runner that logs `PASS` / `FAIL` for each property to the console and displays a summary `<div>` on the page
    - _Requirements: 9.3, 11.2_

- [x] 13. Final checkpoint — All tests pass
  - Ensure all tests pass, ask the user if questions arise.
  - Confirm `tests/property-tests.html` contains all 10 property test implementations and each is tagged with the correct `// Feature: expense-budget-visualizer, Property N:` comment.
  - Confirm `index.html` loads correctly (no console errors) and all features work: input form, transaction list, delete, balance, pie chart, custom categories, sort, dark/light mode, localStorage persistence.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP delivery
- Each task references specific requirements for full traceability
- Checkpoints (Tasks 10 and 13) ensure incremental validation at natural breakpoints
- The design document's "Testing Strategy" section contains the exact fast-check code for all 10 property tests — copy and adapt it in Task 12.1
- `renderAll()` is intentionally coarse-grained (re-renders everything on every mutation); this is correct by design for simplicity and correctness at the expected scale (≤ 500 transactions per Requirement 10.3)
- All event handlers must be wrapped in `try/catch` to prevent unhandled errors from crashing the app (Requirement 9.3 / Error Handling design section)
- No build tools, package managers, or server runtime are required — the app and tests run by opening HTML files directly in a browser (Requirement 11.2)
- `crypto.randomUUID()` fallback: `Date.now().toString() + Math.random().toString(36).slice(2)`

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["3.1"] },
    { "id": 1, "tasks": ["2.1", "3.2"] },
    { "id": 2, "tasks": ["4.1", "4.2", "5.1", "6.1", "6.5", "6.6"] },
    { "id": 3, "tasks": ["4.3", "5.2", "6.2", "6.3", "7.1"] },
    { "id": 4, "tasks": ["6.4", "6.7", "7.2", "8.1", "8.2", "8.4", "8.6", "8.7"] },
    { "id": 5, "tasks": ["7.3", "8.3", "8.5", "9.1"] },
    { "id": 6, "tasks": ["11.1", "11.2"] },
    { "id": 7, "tasks": ["12.1"] }
  ]
}
```
