// ============================================================
// FinanceFlow — Dashboard Logic (dashboard.js)
// ============================================================

/* ===== State ===== */
let state = {
  user:        null,
  income:      [],
  expenses:    [],
  budgets:     [],
  goals:       [],
  investments: [],
  currency:    'INR'
};

const CURRENCY_SYMBOLS = { INR: 'Rs.', USD: '$', EUR: '€', GBP: '£', AED: 'AED' };

/* ===== Init ===== */
window.addEventListener('DOMContentLoaded', () => {
  // Auth guard
  const session = JSON.parse(localStorage.getItem('ff_session') || 'null');
  if (!session) { window.location.href = 'index.html'; return; }

  state.user = session;
  state.currency = session.currency || 'INR';

  loadData();
  initUI();
  setGreeting();
  renderAll();

  // Add sidebar overlay for mobile
  const overlay = document.createElement('div');
  overlay.className = 'sidebar-overlay';
  overlay.id = 'sidebarOverlay';
  overlay.onclick = toggleSidebar;
  document.body.appendChild(overlay);

  // Set today's date in modals
  setDefaultDates();

  // Initialize report year dropdown
  initReportYears();

  // Close notif panel on outside click
  document.addEventListener('click', (e) => {
    const notifPanel = document.getElementById('notifPanel');
    const notifBtn   = document.getElementById('notifBtn');
    if (notifPanel && notifBtn && !notifPanel.contains(e.target) && !notifBtn.contains(e.target)) {
      notifPanel.classList.remove('open');
    }
  });
});

/* ===== Load/Save Data ===== */
function loadData() {
  const uid = state.user.id;
  state.income      = JSON.parse(localStorage.getItem(`ff_income_${uid}`) || '[]');
  state.expenses    = JSON.parse(localStorage.getItem(`ff_expenses_${uid}`) || '[]');
  state.budgets     = JSON.parse(localStorage.getItem(`ff_budgets_${uid}`) || '[]');
  state.goals       = JSON.parse(localStorage.getItem(`ff_goals_${uid}`) || '[]');
  state.investments = JSON.parse(localStorage.getItem(`ff_investments_${uid}`) || '[]');
}

function saveData(type) {
  const uid = state.user.id;
  localStorage.setItem(`ff_${type}_${uid}`, JSON.stringify(state[type]));
}

/* ===== Format Currency ===== */
function fmt(amount) {
  const sym = CURRENCY_SYMBOLS[state.currency] || 'Rs.';
  return `${sym} ${Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

/* ===== Init UI ===== */
function initUI() {
  const u = state.user;
  // Sidebar
  document.getElementById('sidebarAvatar').textContent   = u.avatar || u.name.charAt(0).toUpperCase();
  document.getElementById('sidebarUserName').textContent = u.name.split(' ')[0];
  // Topbar
  document.getElementById('topbarAvatar').textContent    = u.avatar || u.name.charAt(0).toUpperCase();
  document.getElementById('topbarUserName').textContent  = u.name.split(' ')[0];
  // Profile
  document.getElementById('profileAvatarLarge').textContent = u.avatar || u.name.charAt(0).toUpperCase();
  document.getElementById('profileName').textContent     = u.name;
  document.getElementById('profileEmail').textContent    = u.email;
  document.getElementById('profilePhone').textContent    = u.phone || '';
  document.getElementById('setName').textContent         = u.name;
  document.getElementById('setEmail').textContent        = u.email;
  document.getElementById('setPhone').textContent        = u.phone || '-';
  document.getElementById('setCurrency').textContent     = state.currency;
  document.getElementById('memberSince').textContent     = 'Since ' + new Date(u.createdAt || Date.now()).getFullYear();
}

/* ===== Set Greeting ===== */
function setGreeting() {
  const hour = new Date().getHours();
  let greeting = 'Good Morning';
  if (hour >= 12 && hour < 17) greeting = 'Good Afternoon';
  else if (hour >= 17) greeting = 'Good Evening';
  const el = document.getElementById('greetingText');
  if (el) el.textContent = `${greeting}, ${state.user.name.split(' ')[0]}! 👋`;
}

/* ===== Default Dates ===== */
function setDefaultDates() {
  const today = new Date().toISOString().split('T')[0];
  ['txIncomeDate','txExpenseDate','incomeDate','expenseDate'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = today;
  });
}

/* ===== Navigation ===== */
function navigateTo(page, clickedEl) {
  // Hide all pages
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  // Show target page
  const target = document.getElementById(`page-${page}`);
  if (target) target.classList.add('active');

  // Highlight nav
  if (clickedEl) {
    clickedEl.classList.add('active');
  } else {
    const navEl = document.querySelector(`[data-page="${page}"]`);
    if (navEl) navEl.classList.add('active');
  }

  // Update breadcrumb
  const titles = {
    overview: 'Overview', income: 'Income Manager',
    expenses: 'Expense Tracker', budget: 'Budget Planner',
    goals: 'Savings Goals', investments: 'Investments',
    reports: 'Financial Reports', calculator: 'Finance Calculator',
    profile: 'My Profile'
  };
  document.getElementById('pageTitle').textContent = titles[page] || page;

  // Close sidebar on mobile
  const sidebar = document.getElementById('sidebar');
  if (window.innerWidth <= 900 && sidebar.classList.contains('open')) {
    toggleSidebar();
  }

  // Page-specific init
  if (page === 'reports') initReportCharts();
  if (page === 'profile') updateProfileStats();
  if (page === 'income')  renderIncomeTable();
  if (page === 'expenses') renderExpenseTable();
  if (page === 'budget') renderBudgets();
  if (page === 'goals') renderGoals();
  if (page === 'investments') renderInvestments();

  return false;
}

/* ===== Sidebar Toggle ===== */
function toggleSidebar() {
  const sidebar  = document.getElementById('sidebar');
  const overlay  = document.getElementById('sidebarOverlay');
  sidebar.classList.toggle('open');
  if (overlay) overlay.classList.toggle('show');
}

/* ===== Logout ===== */
function handleLogout() {
  localStorage.removeItem('ff_session');
  window.location.href = 'index.html';
}

/* ===== Render All ===== */
function renderAll() {
  updateSummaryCards();
  renderRecentTransactions();
  renderQuickStats();
  renderIncomeTable();
  renderExpenseTable();
  renderBudgets();
  renderGoals();
  renderInvestments();
  updateIncomeSummaryBar();
  updateExpenseSummaryBar();
}

/* ===== Summary Cards ===== */
function updateSummaryCards() {
  const now   = new Date();
  const month = now.getMonth();
  const year  = now.getFullYear();

  const thisMonthIncome  = state.income.filter(t => {
    const d = new Date(t.date);
    return d.getMonth() === month && d.getFullYear() === year;
  }).reduce((s, t) => s + t.amount, 0);

  const thisMonthExpense = state.expenses.filter(t => {
    const d = new Date(t.date);
    return d.getMonth() === month && d.getFullYear() === year;
  }).reduce((s, t) => s + t.amount, 0);

  const totalIncome  = state.income.reduce((s,t) => s + t.amount, 0);
  const totalExpense = state.expenses.reduce((s,t) => s + t.amount, 0);
  const netBalance   = totalIncome - totalExpense;
  const savingsRate  = totalIncome > 0 ? Math.round(((totalIncome - totalExpense) / totalIncome) * 100) : 0;

  document.getElementById('totalIncomeDisplay').textContent  = fmt(thisMonthIncome);
  document.getElementById('totalExpenseDisplay').textContent = fmt(thisMonthExpense);
  document.getElementById('netBalanceDisplay').textContent   = fmt(netBalance);
  document.getElementById('savingsRateDisplay').textContent  = `${Math.max(0, savingsRate)}%`;

  const balEl = document.getElementById('balanceStatus');
  if (netBalance < 0) {
    balEl.className = 'card-change negative';
    balEl.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Overspent!';
  } else {
    balEl.className = 'card-change positive';
    balEl.innerHTML = '<i class="fa-solid fa-circle-check"></i> Positive balance';
  }

  // Update charts
  setTimeout(() => { updateCashflowChart(); updateExpenseChart(); }, 100);
}

/* ===== Recent Transactions ===== */
function renderRecentTransactions() {
  const container = document.getElementById('recentTransactions');
  if (!container) return;

  const allTx = [
    ...state.income.map(t => ({ ...t, type: 'income' })),
    ...state.expenses.map(t => ({ ...t, type: 'expense' }))
  ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 8);

  if (allTx.length === 0) {
    container.innerHTML = `<div class="empty-state"><i class="fa-solid fa-receipt"></i><p>No transactions yet. Add your first one!</p></div>`;
    return;
  }

  container.innerHTML = allTx.map(tx => {
    const catIcons = {
      Salary:'fa-briefcase', Freelance:'fa-laptop', Business:'fa-store', Investment:'fa-coins',
      Rental:'fa-key', Food:'fa-utensils', Transport:'fa-car', Housing:'fa-home',
      Entertainment:'fa-gamepad', Utilities:'fa-bolt', Healthcare:'fa-heartbeat',
      Shopping:'fa-shopping-bag', Education:'fa-graduation-cap', Other:'fa-circle-dot', Gift:'fa-gift'
    };
    const icon = catIcons[tx.category] || 'fa-circle-dot';
    return `
      <div class="tx-item">
        <div class="tx-icon ${tx.type}"><i class="fa-solid ${icon}"></i></div>
        <div class="tx-info">
          <div class="tx-desc">${escHtml(tx.description)}</div>
          <div class="tx-meta">${tx.category} • ${formatDate(tx.date)}</div>
        </div>
        <span class="tx-amount ${tx.type}">${tx.type === 'income' ? '+' : '-'}${fmt(tx.amount)}</span>
      </div>
    `;
  }).join('');
}

/* ===== Quick Stats ===== */
function renderQuickStats() {
  const now   = new Date();
  const month = now.getMonth();
  const year  = now.getFullYear();

  const catTotals = { Food:0, Transport:0, Housing:0, Entertainment:0, Utilities:0, Others:0 };
  state.expenses.forEach(e => {
    const d = new Date(e.date);
    if (d.getMonth() === month && d.getFullYear() === year) {
      if (catTotals.hasOwnProperty(e.category)) catTotals[e.category] += e.amount;
      else catTotals.Others += e.amount;
    }
  });

  const maxVal = Math.max(...Object.values(catTotals), 1);
  const maps = {
    Food:['qsFood','qsFoodAmt'], Transport:['qsTransport','qsTransportAmt'],
    Housing:['qsHousing','qsHousingAmt'], Entertainment:['qsEntertain','qsEntertainAmt'],
    Utilities:['qsUtilities','qsUtilitiesAmt'], Others:['qsOthers','qsOthersAmt']
  };
  Object.entries(maps).forEach(([cat, [barId, amtId]]) => {
    const bar = document.getElementById(barId);
    const amt = document.getElementById(amtId);
    if (bar) bar.style.width = `${Math.round((catTotals[cat] / maxVal) * 100)}%`;
    if (amt) amt.textContent = fmt(catTotals[cat]);
  });
}

/* ===== Income Summary Bar ===== */
function updateIncomeSummaryBar() {
  const now = new Date();
  const m = now.getMonth(), y = now.getFullYear();
  const lm = m === 0 ? 11 : m - 1, ly = m === 0 ? y - 1 : y;

  const thisM = state.income.filter(t => { const d=new Date(t.date); return d.getMonth()===m && d.getFullYear()===y; }).reduce((s,t)=>s+t.amount,0);
  const lastM = state.income.filter(t => { const d=new Date(t.date); return d.getMonth()===lm && d.getFullYear()===ly; }).reduce((s,t)=>s+t.amount,0);
  const thisY = state.income.filter(t => new Date(t.date).getFullYear()===y).reduce((s,t)=>s+t.amount,0);

  const months = [...new Set(state.income.map(t => `${new Date(t.date).getFullYear()}-${new Date(t.date).getMonth()}`))].length || 1;
  const avg = thisY / 12;

  document.getElementById('incomeThisMonth').textContent  = fmt(thisM);
  document.getElementById('incomeLastMonth').textContent  = fmt(lastM);
  document.getElementById('incomeThisYear').textContent   = fmt(thisY);
  document.getElementById('incomeAvgMonthly').textContent = fmt(avg);
}

/* ===== Expense Summary Bar ===== */
function updateExpenseSummaryBar() {
  const now = new Date();
  const m = now.getMonth(), y = now.getFullYear();
  const lm = m === 0 ? 11 : m - 1, ly = m === 0 ? y - 1 : y;

  const thisM = state.expenses.filter(t => { const d=new Date(t.date); return d.getMonth()===m && d.getFullYear()===y; }).reduce((s,t)=>s+t.amount,0);
  const lastM = state.expenses.filter(t => { const d=new Date(t.date); return d.getMonth()===lm && d.getFullYear()===ly; }).reduce((s,t)=>s+t.amount,0);

  // Largest category this month
  const catMap = {};
  state.expenses.filter(t => { const d=new Date(t.date); return d.getMonth()===m && d.getFullYear()===y; })
    .forEach(t => { catMap[t.category] = (catMap[t.category]||0) + t.amount; });
  const largest = Object.entries(catMap).sort((a,b) => b[1]-a[1])[0];

  // Avg daily spend (days in current month so far)
  const dayOfMonth = now.getDate();
  const avgDaily = thisM / dayOfMonth;

  document.getElementById('expThisMonth').textContent  = fmt(thisM);
  document.getElementById('expLastMonth').textContent  = fmt(lastM);
  document.getElementById('expLargestCat').textContent = largest ? largest[0] : '-';
  document.getElementById('expAvgDaily').textContent   = fmt(avgDaily);
}

/* ===== Income Table ===== */
function renderIncomeTable(filter = '', cat = '') {
  updateIncomeSummaryBar();
  const tbody = document.getElementById('incomeTbody');
  if (!tbody) return;

  let data = [...state.income].sort((a,b) => new Date(b.date) - new Date(a.date));
  const catFilter = document.getElementById('incomeFilterCat')?.value || cat;
  if (catFilter) data = data.filter(t => t.category === catFilter);
  const q = (filter || document.getElementById('incomeSearch')?.value || '').toLowerCase();
  if (q) data = data.filter(t => t.description.toLowerCase().includes(q) || t.category.toLowerCase().includes(q));

  if (data.length === 0) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="5"><div class="empty-state"><i class="fa-solid fa-hand-holding-dollar"></i><p>No income records found.</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = data.map(t => `
    <tr>
      <td>${formatDate(t.date)}</td>
      <td>${escHtml(t.description)}${t.recurring && t.recurring !== 'no' ? ` <span class="cat-badge" style="font-size:0.65rem; margin-left:6px;">${t.recurring}</span>` : ''}</td>
      <td><span class="cat-badge">${t.category}</span></td>
      <td class="amount-positive">${fmt(t.amount)}</td>
      <td>
        <button class="action-btn edit-btn" onclick="editTransaction('income', '${t.id}')"><i class="fa-solid fa-pen"></i></button>
        <button class="action-btn" onclick="deleteTransaction('income', '${t.id}')"><i class="fa-solid fa-trash"></i></button>
      </td>
    </tr>
  `).join('');
}

/* ===== Expense Table ===== */
function renderExpenseTable(filter = '', cat = '') {
  updateExpenseSummaryBar();
  const tbody = document.getElementById('expenseTbody');
  if (!tbody) return;

  let data = [...state.expenses].sort((a,b) => new Date(b.date) - new Date(a.date));
  const catFilter = document.getElementById('expenseFilterCat')?.value || cat;
  if (catFilter) data = data.filter(t => t.category === catFilter);
  const q = (filter || document.getElementById('expenseSearch')?.value || '').toLowerCase();
  if (q) data = data.filter(t => t.description.toLowerCase().includes(q) || t.category.toLowerCase().includes(q));

  if (data.length === 0) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="5"><div class="empty-state"><i class="fa-solid fa-receipt"></i><p>No expense records found.</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = data.map(t => `
    <tr>
      <td>${formatDate(t.date)}</td>
      <td>${escHtml(t.description)}</td>
      <td><span class="cat-badge">${t.category}</span></td>
      <td class="amount-negative">-${fmt(t.amount)}</td>
      <td>
        <button class="action-btn edit-btn" onclick="editTransaction('expense', '${t.id}')"><i class="fa-solid fa-pen"></i></button>
        <button class="action-btn" onclick="deleteTransaction('expense', '${t.id}')"><i class="fa-solid fa-trash"></i></button>
      </td>
    </tr>
  `).join('');
}

/* ===== Filter Table ===== */
function filterTable(type, q) {
  if (type === 'income') renderIncomeTable(q);
  else renderExpenseTable(q);
}

/* ===== Submit Transaction ===== */
function submitTransaction(e, type) {
  e.preventDefault();
  const isFromOverview = e.target.closest('#addTransactionModal') !== null;

  let desc, amount, category, date, notes, payment, recurring;

  if (type === 'income') {
    if (isFromOverview) {
      desc = document.getElementById('txIncomeDesc').value.trim();
      amount = parseFloat(document.getElementById('txIncomeAmount').value);
      category = document.getElementById('txIncomeCat').value;
      date = document.getElementById('txIncomeDate').value;
      notes = document.getElementById('txIncomeNotes').value.trim();
      recurring = 'no';
    } else {
      desc = document.getElementById('incomeDesc').value.trim();
      amount = parseFloat(document.getElementById('incomeAmount').value);
      category = document.getElementById('incomeCat').value;
      date = document.getElementById('incomeDate').value;
      notes = document.getElementById('incomeNotes').value.trim();
      recurring = document.getElementById('incomeRecurring').value;
    }
  } else {
    if (isFromOverview) {
      desc = document.getElementById('txExpenseDesc').value.trim();
      amount = parseFloat(document.getElementById('txExpenseAmount').value);
      category = document.getElementById('txExpenseCat').value;
      date = document.getElementById('txExpenseDate').value;
      notes = document.getElementById('txExpenseNotes').value.trim();
      payment = document.getElementById('txExpensePayment').value;
    } else {
      desc = document.getElementById('expenseDesc').value.trim();
      amount = parseFloat(document.getElementById('expenseAmount').value);
      category = document.getElementById('expenseCat').value;
      date = document.getElementById('expenseDate').value;
      notes = document.getElementById('expenseNotes').value.trim();
      payment = document.getElementById('expensePayment').value;
    }
  }

  if (!desc || isNaN(amount) || amount <= 0 || !date) {
    showToast('Please fill in all required fields.', 'error');
    return;
  }

  const tx = {
    id: Date.now().toString(),
    description: desc,
    amount,
    category,
    date,
    notes,
    createdAt: new Date().toISOString()
  };
  if (type === 'income') tx.recurring = recurring;
  if (type === 'expense') tx.payment = payment;

  state[type === 'income' ? 'income' : 'expenses'].unshift(tx);
  saveData(type === 'income' ? 'income' : 'expenses');

  // Close modals
  closeModal('addTransactionModal');
  closeModal('addIncomeModal');
  closeModal('addExpenseModal');

  // Reset forms
  e.target.reset();
  setDefaultDates();

  renderAll();
  checkBudgetAlerts(category);
  showToast(`${type === 'income' ? 'Income' : 'Expense'} added successfully!`, 'success');
}

/* ===== Edit Transaction ===== */
function editTransaction(type, id) {
  const arr = type === 'income' ? state.income : state.expenses;
  const tx  = arr.find(t => t.id === id);
  if (!tx) return;

  const newAmount = parseFloat(prompt(`Edit amount for "${tx.description}" (current: ${tx.amount}):`, tx.amount));
  if (isNaN(newAmount) || newAmount <= 0) return;
  tx.amount = newAmount;
  saveData(type === 'income' ? 'income' : 'expenses');
  renderAll();
  showToast('Transaction updated!', 'success');
}

/* ===== Delete Transaction ===== */
function deleteTransaction(type, id) {
  showConfirm('Delete this transaction?', () => {
    if (type === 'income') {
      state.income = state.income.filter(t => t.id !== id);
      saveData('income');
    } else {
      state.expenses = state.expenses.filter(t => t.id !== id);
      saveData('expenses');
    }
    renderAll();
    showToast('Transaction deleted.', 'info');
  });
}

/* ===== Budget ===== */
function submitBudget(e) {
  e.preventDefault();
  const cat    = document.getElementById('budgetCat').value;
  const amount = parseFloat(document.getElementById('budgetAmount').value);
  const alert  = parseInt(document.getElementById('budgetAlert').value);

  if (!cat || isNaN(amount) || amount <= 0) {
    showToast('Please fill in all fields.', 'error');
    return;
  }
  const existing = state.budgets.findIndex(b => b.category === cat);
  const budget = { id: Date.now().toString(), category: cat, amount, alertAt: alert };
  if (existing >= 0) state.budgets[existing] = budget;
  else state.budgets.push(budget);

  saveData('budgets');
  closeModal('addBudgetModal');
  e.target.reset();
  renderBudgets();
  showToast(`Budget set for ${cat}!`, 'success');
}

function renderBudgets() {
  const grid = document.getElementById('budgetGrid');
  if (!grid) return;

  if (state.budgets.length === 0) {
    grid.innerHTML = `<div class="empty-state full-width"><i class="fa-solid fa-sliders"></i><p>No budgets set yet. Create your first budget!</p></div>`;
    return;
  }

  const now = new Date();
  const m = now.getMonth(), y = now.getFullYear();

  const catIcons = {
    Food:'fa-utensils', Transport:'fa-car', Housing:'fa-home',
    Entertainment:'fa-gamepad', Utilities:'fa-bolt', Healthcare:'fa-heartbeat',
    Shopping:'fa-shopping-bag', Education:'fa-graduation-cap', Other:'fa-circle-dot'
  };

  grid.innerHTML = state.budgets.map(b => {
    const spent = state.expenses
      .filter(t => t.category === b.category && new Date(t.date).getMonth() === m && new Date(t.date).getFullYear() === y)
      .reduce((s,t) => s + t.amount, 0);
    const pct = Math.min(Math.round((spent / b.amount) * 100), 100);
    const fillClass = pct >= 100 ? 'danger' : pct >= b.alertAt ? 'warn' : '';
    const icon = catIcons[b.category] || 'fa-circle-dot';

    return `
      <div class="budget-item">
        <div class="budget-item-header">
          <div class="budget-cat">
            <div class="budget-cat-icon"><i class="fa-solid ${icon}"></i></div>
            <div><strong>${b.category}</strong><span>Monthly Budget</span></div>
          </div>
          <div class="budget-amounts">
            <strong style="color:${pct>=100?'var(--error)':pct>=b.alertAt?'var(--warning)':'var(--success)'}">${fmt(spent)}</strong>
            <span>of ${fmt(b.amount)}</span>
          </div>
        </div>
        <div class="budget-progress-wrap">
          <div class="budget-progress-bar">
            <div class="budget-progress-fill ${fillClass}" style="width:${pct}%"></div>
          </div>
          <div class="budget-pct">${pct}% used ${pct >= b.alertAt ? (pct >= 100 ? '🚨 Over budget!' : '⚠️ Approaching limit!') : ''}</div>
        </div>
        <button class="budget-delete" onclick="deleteBudget('${b.id}')"><i class="fa-solid fa-trash"></i> Remove</button>
      </div>
    `;
  }).join('');
}

function deleteBudget(id) {
  showConfirm('Remove this budget?', () => {
    state.budgets = state.budgets.filter(b => b.id !== id);
    saveData('budgets');
    renderBudgets();
    showToast('Budget removed.', 'info');
  });
}

function checkBudgetAlerts(category) {
  const budget = state.budgets.find(b => b.category === category);
  if (!budget) return;

  const now = new Date();
  const m = now.getMonth(), y = now.getFullYear();
  const spent = state.expenses
    .filter(t => t.category === category && new Date(t.date).getMonth() === m && new Date(t.date).getFullYear() === y)
    .reduce((s,t) => s + t.amount, 0);
  const pct = Math.round((spent / budget.amount) * 100);
  if (pct >= budget.alertAt) {
    showToast(`⚠️ ${category} budget is ${pct}% used!`, 'warning');
  }
}

/* ===== Goals ===== */
function submitGoal(e) {
  e.preventDefault();
  const name    = document.getElementById('goalName').value.trim();
  const target  = parseFloat(document.getElementById('goalTarget').value);
  const current = parseFloat(document.getElementById('goalCurrent').value || '0');
  const date    = document.getElementById('goalDate').value;
  const icon    = document.getElementById('goalIcon').value;

  if (!name || isNaN(target) || target <= 0 || !date) {
    showToast('Please fill all fields.', 'error');
    return;
  }
  state.goals.push({ id: Date.now().toString(), name, target, current: current||0, date, icon, createdAt: new Date().toISOString() });
  saveData('goals');
  closeModal('addGoalModal');
  e.target.reset();
  renderGoals();
  showToast('Savings goal created!', 'success');
}

function renderGoals() {
  const grid = document.getElementById('goalsGrid');
  if (!grid) return;

  if (state.goals.length === 0) {
    grid.innerHTML = `<div class="empty-state full-width"><i class="fa-solid fa-bullseye"></i><p>No savings goals yet. Set one now!</p></div>`;
    return;
  }

  grid.innerHTML = state.goals.map(g => {
    const pct     = Math.min(Math.round((g.current / g.target) * 100), 100);
    const remaining = Math.max(0, g.target - g.current);
    const daysLeft = Math.max(0, Math.ceil((new Date(g.date) - new Date()) / (1000*60*60*24)));
    return `
      <div class="goal-card">
        <div class="goal-icon-wrap"><i class="fa-solid ${g.icon}"></i></div>
        <div class="goal-name">${escHtml(g.name)}</div>
        <div class="goal-dates">Target: ${formatDate(g.date)} (${daysLeft} days left)</div>
        <div class="goal-progress-info">
          <span>${fmt(g.current)} saved</span>
          <strong>${pct}%</strong>
        </div>
        <div class="goal-bar-wrap">
          <div class="goal-bar-fill" style="width:${pct}%"></div>
        </div>
        <div class="goal-footer">
          <span class="goal-remaining">${fmt(remaining)} remaining of ${fmt(g.target)}</span>
          <div style="display:flex;gap:6px;align-items:center;">
            <button class="goal-add-btn" onclick="addToGoal('${g.id}')">+ Add</button>
            <button class="goal-delete-btn" onclick="deleteGoal('${g.id}')"><i class="fa-solid fa-trash"></i></button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function addToGoal(id) {
  const goal = state.goals.find(g => g.id === id);
  if (!goal) return;
  const amount = parseFloat(prompt(`Add amount to "${goal.name}" (current: ${fmt(goal.current)}):`, ''));
  if (isNaN(amount) || amount <= 0) return;
  goal.current = Math.min(goal.current + amount, goal.target);
  saveData('goals');
  renderGoals();
  if (goal.current >= goal.target) showToast(`🎉 Goal "${goal.name}" achieved!`, 'success');
  else showToast(`Added ${fmt(amount)} to ${goal.name}!`, 'success');
}

function deleteGoal(id) {
  showConfirm('Delete this savings goal?', () => {
    state.goals = state.goals.filter(g => g.id !== id);
    saveData('goals');
    renderGoals();
    showToast('Goal deleted.', 'info');
  });
}

/* ===== Investments ===== */
function submitInvestment(e) {
  e.preventDefault();
  const name    = document.getElementById('investName').value.trim();
  const type    = document.getElementById('investType').value;
  const amount  = parseFloat(document.getElementById('investAmount').value);
  const current = parseFloat(document.getElementById('investCurrent').value);
  const date    = document.getElementById('investDate').value;

  if (!name || isNaN(amount) || isNaN(current) || !date) {
    showToast('Please fill all fields.', 'error');
    return;
  }
  state.investments.push({ id: Date.now().toString(), name, type, amount, current, date, createdAt: new Date().toISOString() });
  saveData('investments');
  closeModal('addInvestmentModal');
  e.target.reset();
  renderInvestments();
  showToast('Investment added!', 'success');
}

function renderInvestments() {
  const grid = document.getElementById('investmentsGrid');
  if (!grid) return;

  if (state.investments.length === 0) {
    grid.innerHTML = `<div class="empty-state full-width"><i class="fa-solid fa-coins"></i><p>No investments tracked yet.</p></div>`;
    return;
  }

  let totalInvested = 0, totalCurrent = 0;
  grid.innerHTML = state.investments.map(inv => {
    const returns = inv.current - inv.amount;
    const returnsPct = ((returns / inv.amount) * 100).toFixed(1);
    totalInvested += inv.amount;
    totalCurrent  += inv.current;
    return `
      <div class="invest-card">
        <div class="invest-card-header">
          <span class="invest-type-badge">${inv.type}</span>
          <button class="invest-delete" onclick="deleteInvestment('${inv.id}')"><i class="fa-solid fa-trash"></i></button>
        </div>
        <div class="invest-name">${escHtml(inv.name)}</div>
        <div class="invest-amounts">
          <div class="invest-amt-item">
            <span>Invested</span>
            <strong>${fmt(inv.amount)}</strong>
          </div>
          <div class="invest-amt-item">
            <span>Current Value</span>
            <strong>${fmt(inv.current)}</strong>
          </div>
          <div class="invest-amt-item">
            <span>Returns</span>
            <strong class="invest-returns ${returns >= 0 ? 'positive' : 'negative'}">${returns >= 0 ? '+' : ''}${fmt(returns)} (${returnsPct}%)</strong>
          </div>
          <div class="invest-amt-item">
            <span>Since</span>
            <strong>${formatDate(inv.date)}</strong>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function deleteInvestment(id) {
  showConfirm('Delete this investment?', () => {
    state.investments = state.investments.filter(i => i.id !== id);
    saveData('investments');
    renderInvestments();
    showToast('Investment deleted.', 'info');
  });
}

/* ===== Profile ===== */
function updateProfileStats() {
  document.getElementById('totalTransactions').textContent    = state.income.length + state.expenses.length;
  document.getElementById('totalIncomeRecorded').textContent  = fmt(state.income.reduce((s,t) => s+t.amount, 0));
  document.getElementById('totalExpensesRecorded').textContent = fmt(state.expenses.reduce((s,t) => s+t.amount, 0));
  document.getElementById('activeGoals').textContent          = state.goals.filter(g => g.current < g.target).length;
}

function saveProfile(e) {
  e.preventDefault();
  const name     = document.getElementById('editName').value.trim();
  const phone    = document.getElementById('editPhone').value.trim();
  const currency = document.getElementById('editCurrency').value;

  state.user.name     = name;
  state.user.phone    = phone;
  state.user.currency = currency;
  state.user.avatar   = name.charAt(0).toUpperCase();
  state.currency      = currency;

  localStorage.setItem('ff_session', JSON.stringify(state.user));

  // Update users array too
  const users = JSON.parse(localStorage.getItem('ff_users') || '[]');
  const idx = users.findIndex(u => u.id === state.user.id);
  if (idx >= 0) {
    users[idx] = { ...users[idx], name, phone, currency, avatar: name.charAt(0).toUpperCase() };
    localStorage.setItem('ff_users', JSON.stringify(users));
  }

  closeModal('editProfileModal');
  initUI();
  renderAll();
  showToast('Profile updated!', 'success');
}

function confirmClearData() {
  showConfirm('⚠️ This will delete ALL your financial data (income, expenses, budgets, goals, investments). This cannot be undone!', () => {
    const uid = state.user.id;
    ['income', 'expenses', 'budgets', 'goals', 'investments'].forEach(k => {
      localStorage.removeItem(`ff_${k}_${uid}`);
    });
    state.income = []; state.expenses = []; state.budgets = [];
    state.goals  = []; state.investments = [];
    renderAll();
    showToast('All data cleared.', 'info');
  });
}

/* ===== Modal Helpers ===== */
function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) {
    modal.classList.add('open');
    // Pre-fill edit profile
    if (id === 'editProfileModal') {
      document.getElementById('editName').value    = state.user.name;
      document.getElementById('editPhone').value   = state.user.phone || '';
      document.getElementById('editCurrency').value = state.currency;
    }
  }
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.remove('open');
}

// Close on overlay click
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('open');
  }
});

/* ===== Modal Tab Switch ===== */
function switchModalTab(show, btn) {
  const txIncome  = document.getElementById('txIncome');
  const txExpense = document.getElementById('txExpense');
  document.querySelectorAll('.modal-tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  if (show === 'txIncome') {
    txIncome.style.display  = 'block';
    txExpense.style.display = 'none';
  } else {
    txExpense.style.display = 'block';
    txIncome.style.display  = 'none';
  }
}

/* ===== Confirm Dialog ===== */
let pendingConfirmAction = null;
function showConfirm(text, action) {
  document.getElementById('confirmText').textContent = text;
  pendingConfirmAction = action;
  openModal('confirmModal');
  document.getElementById('confirmActionBtn').onclick = () => {
    closeModal('confirmModal');
    if (pendingConfirmAction) pendingConfirmAction();
    pendingConfirmAction = null;
  };
}

/* ===== Toast ===== */
function showToast(message, type = 'success') {
  const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', info: 'fa-circle-info', warning: 'fa-triangle-exclamation' };
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<i class="fa-solid ${icons[type] || icons.info} toast-icon"></i><span class="toast-msg">${message}</span>`;
  container.appendChild(toast);
  requestAnimationFrame(() => { requestAnimationFrame(() => toast.classList.add('show')); });
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 400);
  }, 3500);
}

/* ===== Notifications ===== */
function toggleNotifications() {
  document.getElementById('notifPanel').classList.toggle('open');
}
function clearNotifications() {
  document.getElementById('notifList').innerHTML = '<div class="empty-state" style="padding:20px;"><i class="fa-solid fa-bell-slash"></i><p>No notifications</p></div>';
  document.getElementById('notifBadge').style.display = 'none';
}

/* ===== Search ===== */
function searchTransactions(q) {
  if (!q) return;
  const page = document.querySelector('.page.active')?.id;
  if (page === 'page-income') renderIncomeTable(q);
  else if (page === 'page-expenses') renderExpenseTable(q);
  else {
    navigateTo('expenses', null);
    setTimeout(() => renderExpenseTable(q), 100);
  }
}

/* ===== Export CSV ===== */
function exportToCSV(type) {
  const data = type === 'income' ? state.income : state.expenses;
  if (data.length === 0) { showToast('No data to export.', 'info'); return; }

  const headers = type === 'income'
    ? ['Date','Description','Category','Amount','Recurring','Notes']
    : ['Date','Description','Category','Amount','Payment Method','Notes'];

  const rows = data.map(t => [
    t.date, `"${t.description}"`, t.category, t.amount,
    type === 'income' ? (t.recurring || 'no') : (t.payment || ''),
    `"${t.notes || ''}"`
  ]);

  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `financeflow_${type}_${new Date().toISOString().split('T')[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Export successful!', 'success');
}

function exportFullReport() {
  const allData = {
    income: state.income,
    expenses: state.expenses,
    budgets: state.budgets,
    goals: state.goals,
    investments: state.investments
  };
  const blob = new Blob([JSON.stringify(allData, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `financeflow_report_${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Report exported!', 'success');
}

/* ===== Calculator ===== */
function switchCalcTab(tab, btn) {
  document.querySelectorAll('.calc-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.calc-tab-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(`${tab}Panel`).classList.add('active');
  btn.classList.add('active');
}

function calcEMI() {
  const P = parseFloat(document.getElementById('emiPrincipal').value);
  const r = parseFloat(document.getElementById('emiRate').value) / 100 / 12;
  const n = parseInt(document.getElementById('emiTenure').value);
  if (isNaN(P) || isNaN(r) || isNaN(n) || P <= 0 || r <= 0 || n <= 0) return;

  const emi = P * r * Math.pow(1+r, n) / (Math.pow(1+r, n) - 1);
  const total = emi * n;
  const interest = total - P;

  document.getElementById('emiMonthly').textContent  = fmt(emi.toFixed(0));
  document.getElementById('emiTotal').textContent    = fmt(total.toFixed(0));
  document.getElementById('emiInterest').textContent = fmt(interest.toFixed(0));
  document.getElementById('emiResult').style.display = 'flex';
}

function calcSIP() {
  const m = parseFloat(document.getElementById('sipAmount').value);
  const r = parseFloat(document.getElementById('sipReturn').value) / 100 / 12;
  const n = parseInt(document.getElementById('sipYears').value) * 12;
  if (isNaN(m) || isNaN(r) || isNaN(n)) return;

  const total = m * ((Math.pow(1+r, n) - 1) / r) * (1+r);
  const invested = m * n;
  const returns = total - invested;

  document.getElementById('sipInvested').textContent = fmt(invested.toFixed(0));
  document.getElementById('sipReturns').textContent  = fmt(returns.toFixed(0));
  document.getElementById('sipTotal').textContent    = fmt(total.toFixed(0));
  document.getElementById('sipResult').style.display = 'flex';
}

function calcSavingsGoal() {
  const target  = parseFloat(document.getElementById('sgTarget').value);
  const current = parseFloat(document.getElementById('sgCurrent').value || '0');
  const date    = document.getElementById('sgDate').value;
  if (!target || !date) return;

  const months    = Math.max(1, Math.ceil((new Date(date) - new Date()) / (1000*60*60*24*30)));
  const remaining = Math.max(0, target - current);
  const monthly   = remaining / months;

  document.getElementById('sgMonths').textContent    = months;
  document.getElementById('sgMonthly').textContent   = fmt(monthly.toFixed(0));
  document.getElementById('sgRemaining').textContent = fmt(remaining.toFixed(0));
  document.getElementById('sgResult').style.display  = 'flex';
}

/* ===== Report Year Dropdown ===== */
function initReportYears() {
  const el = document.getElementById('reportYear');
  if (!el) return;
  const years = new Set([...state.income, ...state.expenses].map(t => new Date(t.date).getFullYear()));
  years.add(new Date().getFullYear());
  el.innerHTML = [...years].sort((a,b) => b-a).map(y => `<option value="${y}">${y}</option>`).join('');
}

function updateReportChart() {
  if (window.reportBarChartInstance) {
    window.reportBarChartInstance.destroy();
  }
  initReportCharts();
}

/* ===== Utility Helpers ===== */
function escHtml(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' });
}

function getMonthLabel(offset) {
  const d = new Date();
  d.setMonth(d.getMonth() - offset);
  return d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
}

function getMonthData(monthsBack) {
  const d = new Date();
  d.setMonth(d.getMonth() - monthsBack);
  const m = d.getMonth(), y = d.getFullYear();
  const inc = state.income.filter(t => { const td=new Date(t.date); return td.getMonth()===m && td.getFullYear()===y; }).reduce((s,t)=>s+t.amount, 0);
  const exp = state.expenses.filter(t => { const td=new Date(t.date); return td.getMonth()===m && td.getFullYear()===y; }).reduce((s,t)=>s+t.amount, 0);
  return { inc, exp };
}
