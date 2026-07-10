// ============================================================
// CONSTANTS
// ============================================================

const DEFAULT_CATEGORIES = ['Food', 'Transport', 'Fun'];

const STORAGE_KEYS = {
  transactions: 'evb_transactions',
  categories: 'evb_categories',
  theme: 'evb_theme',
  sort: 'evb_sort'
};

const CURRENCY_SYMBOL = '$';

// ============================================================
// STATE
// ============================================================

const state = {
  transactions: [],
  categories: [],
  theme: 'light',
  sortMode: null
};

function addTransaction(name, amount, category) {
  const id = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString() + Math.random().toString(36).slice(2));
  const transaction = {
    id,
    name,
    amount: parseFloat(amount),
    category
  };
  state.transactions.push(transaction);
  saveState();
  renderAll();
}

function deleteTransaction(id) {
  state.transactions = state.transactions.filter(t => t.id !== id);
  saveState();
  renderAll();
}

function addCategory(name) {
  state.categories.push(name.trim());
  saveState();
  renderCategories();
}

function setTheme(theme) {
  state.theme = theme;
  saveState();
  renderTheme();
}

function setSortMode(mode) {
  state.sortMode = mode;
  saveState();
  renderList();
}

function getAllCategories() {
  return [...DEFAULT_CATEGORIES, ...state.categories];
}

// ============================================================
// VALIDATOR
// ============================================================

/**
 * Validates a transaction input.
 * @param {string} name - Item name
 * @param {string} amountStr - Amount as a string
 * @param {string} category - Selected category
 * @returns {{ valid: true } | { valid: false, field: string, message: string }}
 */
function validateTransaction(name, amountStr, category) {
  if (!name || name.trim() === '') {
    return { valid: false, field: 'name', message: 'Item name is required.' };
  }

  const parsedAmount = parseFloat(amountStr);
  if (!amountStr || amountStr.trim() === '' || isNaN(parsedAmount) || parsedAmount <= 0) {
    return { valid: false, field: 'amount', message: 'Amount must be a positive number.' };
  }

  if (!category || category === '') {
    return { valid: false, field: 'category', message: 'Please select a category.' };
  }

  return { valid: true };
}

/**
 * Validates a new category name.
 * @param {string} name - Proposed category name
 * @param {string[]} existingCategories - Array of existing category names
 * @returns {{ valid: true } | { valid: false, message: string }}
 */
function validateCategory(name, existingCategories) {
  if (!name || name.trim() === '') {
    return { valid: false, message: 'Category name is required.' };
  }

  const normalised = name.trim().toLowerCase();
  const isDuplicate = existingCategories.some(
    cat => cat.trim().toLowerCase() === normalised
  );
  if (isDuplicate) {
    return { valid: false, message: 'Category already exists.' };
  }

  return { valid: true };
}

// ============================================================
// STORAGE
// ============================================================

/**
 * Persists the current state to localStorage.
 * Each key is saved independently so a failure on one does not block the others.
 */
function saveState() {
  try {
    localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(state.transactions));
  } catch (e) {
    console.error('saveState: failed to save transactions', e);
  }

  try {
    localStorage.setItem(STORAGE_KEYS.categories, JSON.stringify(state.categories));
  } catch (e) {
    console.error('saveState: failed to save categories', e);
  }

  try {
    localStorage.setItem(STORAGE_KEYS.theme, state.theme);
  } catch (e) {
    console.error('saveState: failed to save theme', e);
  }

  try {
    localStorage.setItem(STORAGE_KEYS.sort, state.sortMode);
  } catch (e) {
    console.error('saveState: failed to save sortMode', e);
  }
}

/**
 * Loads persisted state from localStorage into the state object.
 * Each key is loaded independently; on any failure the field falls back to its default.
 */
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.transactions);
    state.transactions = raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('loadState: failed to load transactions', e);
    state.transactions = [];
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEYS.categories);
    state.categories = raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('loadState: failed to load categories', e);
    state.categories = [];
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEYS.theme);
    state.theme = raw ? raw : 'light';
  } catch (e) {
    console.error('loadState: failed to load theme', e);
    state.theme = 'light';
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEYS.sort);
    state.sortMode = raw && raw !== 'null' ? raw : null;
  } catch (e) {
    console.error('loadState: failed to load sortMode', e);
    state.sortMode = null;
  }
}

// ============================================================
// RENDERER
// ============================================================

/**
 * Computes the total balance and writes it to #balance-display.
 */
function renderBalance() {
  const balance = state.transactions.reduce((s, t) => s + t.amount, 0);
  const formatted = `${CURRENCY_SYMBOL}${balance.toFixed(2)}`;
  const el = document.querySelector('#balance-display');
  if (el) {
    el.textContent = formatted;
  }
}

/**
 * Rebuilds the category <option> elements for every select.category-select in the DOM.
 * Preserves the previously selected value when it still exists after the rebuild.
 */
function renderCategories() {
  const selects = document.querySelectorAll('select.category-select');
  const categories = getAllCategories();

  selects.forEach(select => {
    const previousValue = select.value;

    // Clear existing options
    select.innerHTML = '';

    // Add a blank placeholder option
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = '-- Select category --';
    select.appendChild(placeholder);

    // Rebuild from current category list
    categories.forEach(cat => {
      const option = document.createElement('option');
      option.value = cat;
      option.textContent = cat;
      select.appendChild(option);
    });

    // Restore previous selection if it is still available
    if (previousValue && categories.includes(previousValue)) {
      select.value = previousValue;
    }
  });
}

/**
 * Applies the current theme to <body> and updates the #theme-toggle button label.
 */
function renderTheme() {
  if (state.theme === 'dark') {
    document.body.setAttribute('data-theme', 'dark');
  } else {
    document.body.removeAttribute('data-theme');
  }

  const toggleBtn = document.querySelector('#theme-toggle');
  if (toggleBtn) {
    toggleBtn.textContent = state.theme === 'dark'
      ? 'Switch to Light Mode'
      : 'Switch to Dark Mode';
  }
}

/**
 * Renders the transaction list, sorted according to state.sortMode.
 * Replaces the entire #transaction-list innerHTML on each call.
 */
function renderList() {
  const listEl = document.querySelector('#transaction-list');
  if (!listEl) return;

  const sorted = [...state.transactions];

  if (state.sortMode === 'amount-asc') {
    sorted.sort((a, b) => a.amount - b.amount);
  } else if (state.sortMode === 'amount-desc') {
    sorted.sort((a, b) => b.amount - a.amount);
  } else if (state.sortMode === 'category-asc') {
    sorted.sort((a, b) => a.category.localeCompare(b.category));
  }
  // null / any other value: keep insertion order

  if (sorted.length === 0) {
    listEl.innerHTML = '<li class="empty-placeholder">No transactions recorded yet.</li>';
  } else {
    listEl.innerHTML = sorted.map(t => `<li class="transaction-item" data-id="${t.id}">
    <span class="tx-name">${t.name}</span>
    <span class="tx-amount">${CURRENCY_SYMBOL}${t.amount.toFixed(2)}</span>
    <span class="tx-category">${t.category}</span>
    <button class="delete-btn" data-id="${t.id}" aria-label="Delete ${t.name}">Delete</button>
  </li>`).join('');
  }
}

/**
 * Re-renders all UI regions in sequence.
 */
function renderAll() {
  renderBalance();
  renderList();
  renderChart();
  renderCategories();
  renderTheme();
}

// ============================================================
// CHART
// ============================================================

let chartInstance = null;

/**
 * Aggregates transaction amounts by category.
 * @returns {{ labels: string[], values: number[] }}
 */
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

/**
 * Initialises the Chart.js pie chart.
 * If Chart.js is not available, shows a fallback message instead.
 * @param {CanvasRenderingContext2D} ctx
 */
function initChart(ctx) {
  if (!window.Chart) {
    const container = document.querySelector('#chart-container');
    if (container) {
      container.textContent = 'Chart unavailable — please check your connection';
    }
    return;
  }

  const CHART_COLORS = [
    '#4e79a7',
    '#f28e2b',
    '#e15759',
    '#76b7b2',
    '#59a14f',
    '#edc948',
    '#b07aa1',
    '#ff9da7',
    '#9c755f',
    '#bab0ac'
  ];

  chartInstance = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: [],
      datasets: [{
        data: [],
        backgroundColor: CHART_COLORS
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom' }
      }
    }
  });
}

/**
 * Updates the chart with new aggregated data.
 * Shows a placeholder when there is no data and hides it when data is available.
 * @param {{ labels: string[], values: number[] }} data
 */
function updateChart(data) {
  if (!chartInstance) return;

  const container = document.querySelector('#chart-container');
  const canvas = container ? container.querySelector('canvas') : null;

  if (data.labels.length === 0) {
    // Ensure placeholder exists
    let placeholder = container ? container.querySelector('.chart-placeholder') : null;
    if (container && !placeholder) {
      placeholder = document.createElement('div');
      placeholder.className = 'chart-placeholder';
      placeholder.textContent = 'No data yet';
      container.appendChild(placeholder);
    } else if (placeholder) {
      placeholder.style.display = '';
    }
    if (canvas) canvas.style.display = 'none';
    return;
  }

  // Hide placeholder, show canvas
  if (container) {
    const placeholder = container.querySelector('.chart-placeholder');
    if (placeholder) placeholder.style.display = 'none';
  }
  if (canvas) canvas.style.display = '';

  chartInstance.data.labels = data.labels;
  chartInstance.data.datasets[0].data = data.values;
  chartInstance.update();
}

/**
 * Computes chart data from state and pushes it to the chart.
 */
function renderChart() {
  updateChart(computeChartData());
}

// ============================================================
// EVENT HANDLERS
// ============================================================

/**
 * Clears the error span and removes the input-error class for a given field name.
 * @param {'name'|'amount'|'category'} field
 */
function clearError(field) {
  const fieldMap = {
    name:     { errorId: '#name-error',     inputId: '#tx-name' },
    amount:   { errorId: '#amount-error',   inputId: '#tx-amount' },
    category: { errorId: '#category-error', inputId: '#category-select' }
  };
  const mapping = fieldMap[field];
  if (!mapping) return;

  const errorEl = document.querySelector(mapping.errorId);
  const inputEl = document.querySelector(mapping.inputId);
  if (errorEl) errorEl.textContent = '';
  if (inputEl) inputEl.classList.remove('input-error');
}

/**
 * Clears all inline form errors and removes input-error classes from all fields.
 */
function clearFormErrors() {
  clearError('name');
  clearError('amount');
  clearError('category');
}

/**
 * 8.1 — Handles the transaction form submit event.
 * Validates inputs, displays inline errors on failure, or adds the transaction on success.
 * @param {Event} event
 */
function handleFormSubmit(event) {
  try {
    event.preventDefault();

    const name      = document.querySelector('#tx-name').value;
    const amountStr = document.querySelector('#tx-amount').value;
    const category  = document.querySelector('#category-select').value;

    const result = validateTransaction(name, amountStr, category);

    if (!result.valid) {
      // Map 'category' field to #category-error (same id pattern but field is 'category')
      const errorId = `#${result.field}-error`;
      const errorEl = document.querySelector(errorId);
      if (errorEl) errorEl.textContent = result.message;

      // Highlight the invalid input
      const inputMap = {
        name:     '#tx-name',
        amount:   '#tx-amount',
        category: '#category-select'
      };
      const inputEl = document.querySelector(inputMap[result.field]);
      if (inputEl) inputEl.classList.add('input-error');

      return;
    }

    // Success — clear all errors and submit
    clearFormErrors();
    addTransaction(name, amountStr, category);
    event.target.reset();
  } catch (e) {
    console.error('handleFormSubmit error:', e);
  }
}

/**
 * 8.2 — Handles clicks on the transaction list via event delegation.
 * Delegates delete actions to deleteTransaction().
 * @param {Event} event
 */
function handleListClick(event) {
  try {
    if (!event.target.matches('.delete-btn')) return;
    const id = event.target.dataset.id;
    deleteTransaction(id);
  } catch (e) {
    console.error('handleListClick error:', e);
  }
}

/**
 * 8.4 — Handles the add-category button click.
 * Validates the new category name and adds it if valid.
 */
function handleAddCategory() {
  try {
    const name   = document.querySelector('#add-category-input').value;
    const result = validateCategory(name, getAllCategories());

    if (!result.valid) {
      const errorEl = document.querySelector('#add-category-error');
      if (errorEl) errorEl.textContent = result.message;
      return;
    }

    addCategory(name);

    const input = document.querySelector('#add-category-input');
    if (input) input.value = '';

    const errorEl = document.querySelector('#add-category-error');
    if (errorEl) errorEl.textContent = '';
  } catch (e) {
    console.error('handleAddCategory error:', e);
  }
}

/**
 * 8.6 — Handles clicks on sort control buttons via event delegation.
 * Updates the active sort button highlight and sets the sort mode.
 * @param {Event} event
 */
function handleSortClick(event) {
  try {
    if (!event.target.matches('.sort-btn')) return;

    // Update active class
    document.querySelectorAll('.sort-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');

    // A data-sort of "" means default (null)
    const mode = event.target.dataset.sort || null;
    setSortMode(mode);
  } catch (e) {
    console.error('handleSortClick error:', e);
  }
}

/**
 * 8.7 — Handles the theme toggle button click.
 * Switches between 'light' and 'dark' themes.
 */
function handleThemeToggle() {
  try {
    const newTheme = state.theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
  } catch (e) {
    console.error('handleThemeToggle error:', e);
  }
}

// ============================================================
// INIT
// ============================================================

/**
 * Restores the active sort button based on state.sortMode.
 * Called after renderAll() so all buttons are in the DOM.
 */
function restoreActiveSortButton() {
  document.querySelectorAll('.sort-btn').forEach(btn => {
    // data-sort="" maps to null sortMode
    const btnMode = btn.dataset.sort || null;
    if (btnMode === state.sortMode) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
}

/**
 * Bootstraps the application: loads persisted state, initialises the chart,
 * renders the full UI, and wires all event handlers.
 */
function init() {
  try {
    loadState();

    const canvas = document.querySelector('#expense-chart');
    if (canvas) {
      initChart(canvas.getContext('2d'));
    }

    renderAll();

    // Restore the active sort button highlight after render
    restoreActiveSortButton();

    // Wire event handlers
    document.querySelector('#transaction-form')
      .addEventListener('submit', handleFormSubmit);

    document.querySelector('#transaction-list')
      .addEventListener('click', handleListClick);

    document.querySelector('#add-category-btn')
      .addEventListener('click', handleAddCategory);

    document.querySelector('#sort-controls')
      .addEventListener('click', handleSortClick);

    document.querySelector('#theme-toggle')
      .addEventListener('click', handleThemeToggle);

    // Wire input-level error clearing
    document.querySelector('#tx-name')
      .addEventListener('input', () => clearError('name'));

    document.querySelector('#tx-amount')
      .addEventListener('input', () => clearError('amount'));

    document.querySelector('#category-select')
      .addEventListener('change', () => clearError('category'));

  } catch (e) {
    console.error('init error:', e);
  }
}

document.addEventListener('DOMContentLoaded', init);
