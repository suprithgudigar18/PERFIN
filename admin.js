// ============================================================
// PERFIN / FinanceFlow — Admin Control Panel Logic (admin.js)
// ============================================================

const ADMIN_USER_DEFAULT = 'admin';
const ADMIN_PASS_DEFAULT = 'admin123';

document.addEventListener('DOMContentLoaded', () => {
  checkAdminSession();
  startLiveClock();
});

/* ===== Admin Authentication ===== */
function checkAdminSession() {
  const isAuth = localStorage.getItem('ff_admin_session') === 'true';
  const modal  = document.getElementById('adminAuthModal');
  const dash   = document.getElementById('adminDashboard');

  if (isAuth) {
    modal.classList.remove('active');
    dash.style.display = 'block';
    refreshAdminData();
  } else {
    modal.classList.add('active');
    dash.style.display = 'none';
  }
}

function fillAdminCredentials() {
  document.getElementById('adminUser').value = ADMIN_USER_DEFAULT;
  document.getElementById('adminPass').value = ADMIN_PASS_DEFAULT;
  const err = document.getElementById('adminLoginError');
  err.textContent = '';
  err.classList.remove('visible');
}

function handleAdminLogin(e) {
  e.preventDefault();
  const userInput = document.getElementById('adminUser').value.trim();
  const passInput = document.getElementById('adminPass').value.trim();
  const err = document.getElementById('adminLoginError');

  if (userInput === ADMIN_USER_DEFAULT && passInput === ADMIN_PASS_DEFAULT) {
    localStorage.setItem('ff_admin_session', 'true');
    
    // Log admin access in visitor log
    if (window.trackVisitorActivity) {
      window.trackVisitorActivity('Admin Authorized Access', { email: 'admin@perfin.internal', name: 'System Administrator' });
    }

    checkAdminSession();
  } else {
    err.textContent = 'Invalid credentials. Use admin / admin123';
    err.classList.add('visible');
  }
}

function logoutAdmin() {
  localStorage.removeItem('ff_admin_session');
  checkAdminSession();
}

/* ===== Live Clock & UI Refresh ===== */
function startLiveClock() {
  const clockEl = document.getElementById('liveClock');
  if (!clockEl) return;
  setInterval(() => {
    const now = new Date();
    clockEl.textContent = now.toLocaleTimeString();
  }, 1000);
}

function switchAdminTab(tabName) {
  const tabs = ['visitors', 'users', 'system'];
  tabs.forEach(t => {
    const btn = document.getElementById('tabBtn' + capitalize(t));
    const panel = document.getElementById('panel' + capitalize(t));
    if (t === tabName) {
      if (btn) btn.classList.add('active');
      if (panel) panel.classList.add('active');
    } else {
      if (btn) btn.classList.remove('active');
      if (panel) panel.classList.remove('active');
    }
  });

  if (tabName === 'visitors') renderVisitorLogs();
  if (tabName === 'users') renderUserAccounts();
  if (tabName === 'system') updateDiagnostics();
}

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function refreshAdminData() {
  updateStats();
  renderVisitorLogs();
  renderUserAccounts();
  updateDiagnostics();
}

/* ===== Stats Updates ===== */
function updateStats() {
  const logs  = JSON.parse(localStorage.getItem('ff_visitor_logs') || '[]');
  const users = JSON.parse(localStorage.getItem('ff_users') || '[]');

  document.getElementById('statTotalVisitors').textContent = logs.length;
  document.getElementById('statTotalUsers').textContent    = users.length;
  document.getElementById('userCountBadge').textContent     = users.length;

  const todayStr = new Date().toISOString().split('T')[0];
  const todayCount = logs.filter(l => l.timestamp.startsWith(todayStr)).length;
  document.getElementById('statTodayEntries').textContent = todayCount;
}

/* ===== Render Visitor Logs Table ===== */
function renderVisitorLogs() {
  const tbody = document.getElementById('visitorLogsTableBody');
  if (!tbody) return;

  const logs = JSON.parse(localStorage.getItem('ff_visitor_logs') || '[]');
  const search = (document.getElementById('visitorSearch').value || '').toLowerCase().trim();
  const pageFilter = document.getElementById('pageFilter').value;

  const filtered = logs.filter(log => {
    const matchSearch = !search || 
      log.ip.toLowerCase().includes(search) ||
      (log.userEmail || '').toLowerCase().includes(search) ||
      (log.userName || '').toLowerCase().includes(search) ||
      (log.action || '').toLowerCase().includes(search) ||
      (log.visitorId || '').toLowerCase().includes(search);

    const matchPage = (pageFilter === 'ALL') || (log.page === pageFilter);

    return matchSearch && matchPage;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8">
          <div class="empty-table-state">
            <i class="fa-solid fa-ghost"></i>
            <p>No visitor logs recorded matching your search filters.</p>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filtered.map(log => {
    const dateObj = new Date(log.timestamp);
    const formattedDate = dateObj.toLocaleDateString() + ' ' + dateObj.toLocaleTimeString();

    let pageBadge = '<span class="badge-tag info">' + log.page + '</span>';
    if (log.page.includes('admin')) pageBadge = '<span class="badge-tag purple">' + log.page + '</span>';
    if (log.page.includes('dashboard')) pageBadge = '<span class="badge-tag success">' + log.page + '</span>';

    return `
      <tr>
        <td style="font-size: 0.8rem; color: var(--text-sec);">${formattedDate}</td>
        <td><strong style="color: var(--admin-accent);">${log.visitorId || 'VIS-UNKNOWN'}</strong></td>
        <td>
          <div style="font-weight: 600;">${log.userName || 'Anonymous'}</div>
          <div style="font-size: 0.78rem; color: var(--text-sec);">${log.userEmail || 'Guest'}</div>
        </td>
        <td><span style="font-family: monospace; color: #fbbf24;">${log.ip || '127.0.0.1'}</span></td>
        <td style="font-size: 0.82rem;">${log.browser || 'Browser'} / <span style="color: var(--text-sec);">${log.os || 'OS'}</span></td>
        <td>${pageBadge}</td>
        <td><span class="badge-tag warning">${log.action || 'Site Visit'}</span></td>
        <td>
          <button class="btn-admin-nav" style="padding: 4px 10px; font-size: 0.75rem;" onclick="inspectLog('${log.id}')">
            <i class="fa-solid fa-code"></i> Details
          </button>
        </td>
      </tr>
    `;
  }).join('');

  updateStats();
}

/* ===== Render User Accounts Table ===== */
function renderUserAccounts() {
  const tbody = document.getElementById('userAccountsTableBody');
  if (!tbody) return;

  const users  = JSON.parse(localStorage.getItem('ff_users') || '[]');
  const search = (document.getElementById('userSearch').value || '').toLowerCase().trim();

  const filtered = users.filter(u => {
    return !search || u.name.toLowerCase().includes(search) || u.email.toLowerCase().includes(search);
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7">
          <div class="empty-table-state">
            <i class="fa-solid fa-users-slash"></i>
            <p>No registered user accounts found.</p>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filtered.map(u => {
    const created = u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'N/A';
    const status = u.suspended ? 
      '<span class="badge-tag danger"><i class="fa-solid fa-ban"></i> Suspended</span>' : 
      '<span class="badge-tag success"><i class="fa-solid fa-check"></i> Active</span>';

    return `
      <tr>
        <td>
          <div style="font-weight: 700;">${u.name}</div>
          <div style="font-size: 0.78rem; color: var(--text-sec);">ID: ${u.id}</div>
        </td>
        <td style="color: var(--admin-accent);">${u.email}</td>
        <td>${u.phone || 'N/A'}</td>
        <td><strong>${u.currency || 'INR'}</strong></td>
        <td style="font-size: 0.8rem; color: var(--text-sec);">${created}</td>
        <td>${status}</td>
        <td>
          <div style="display: flex; gap: 6px;">
            <button class="btn-admin-nav" style="padding: 4px 10px; font-size: 0.75rem;" onclick="toggleUserStatus('${u.id}')">
              <i class="fa-solid ${u.suspended ? 'fa-circle-check' : 'fa-ban'}"></i> ${u.suspended ? 'Activate' : 'Suspend'}
            </button>
            <button class="btn-admin-nav btn-admin-logout" style="padding: 4px 10px; font-size: 0.75rem;" onclick="deleteUser('${u.id}')">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function toggleUserStatus(userId) {
  let users = JSON.parse(localStorage.getItem('ff_users') || '[]');
  users = users.map(u => {
    if (u.id === userId) {
      u.suspended = !u.suspended;
    }
    return u;
  });
  localStorage.setItem('ff_users', JSON.stringify(users));
  renderUserAccounts();
}

function deleteUser(userId) {
  if (!confirm('Are you sure you want to delete this user account?')) return;
  let users = JSON.parse(localStorage.getItem('ff_users') || '[]');
  users = users.filter(u => u.id !== userId);
  localStorage.setItem('ff_users', JSON.stringify(users));
  renderUserAccounts();
  updateStats();
}

function promptAddUser() {
  const name = prompt('Enter User Full Name:');
  if (!name) return;
  const email = prompt('Enter User Email Address:');
  if (!email) return;

  const users = JSON.parse(localStorage.getItem('ff_users') || '[]');
  if (users.find(u => u.email === email.toLowerCase())) {
    alert('User with this email already exists!');
    return;
  }

  const newUser = {
    id: Date.now().toString(),
    name: name,
    phone: '+91 98765 00000',
    email: email.toLowerCase(),
    password: btoa('User123!'),
    currency: 'INR',
    createdAt: new Date().toISOString(),
    avatar: name.charAt(0).toUpperCase()
  };

  users.push(newUser);
  localStorage.setItem('ff_users', JSON.stringify(users));
  renderUserAccounts();
  updateStats();
  alert('User account created successfully! Default password: User123!');
}

/* ===== Diagnostics & Log Operations ===== */
function updateDiagnostics() {
  const logs  = JSON.parse(localStorage.getItem('ff_visitor_logs') || '[]');
  const users = JSON.parse(localStorage.getItem('ff_users') || '[]');

  document.getElementById('diagLogCount').textContent  = logs.length;
  document.getElementById('diagUserCount').textContent = users.length;
}

function clearAllVisitorLogs() {
  if (confirm('Are you sure you want to clear all recorded site visitor logs?')) {
    localStorage.removeItem('ff_visitor_logs');
    renderVisitorLogs();
    updateDiagnostics();
  }
}

function addMockVisitor() {
  const mockCities = ['Mumbai', 'Delhi', 'Bengaluru', 'London', 'New York', 'Tokyo'];
  const mockNames = ['Alex Morgan', 'Priya Sharma', 'Rohan Mehta', 'Sarah Connor', 'David Miller'];
  const pages = ['index.html', 'dashboard.html'];
  const browsers = ['Google Chrome', 'Apple Safari', 'Mozilla Firefox', 'Microsoft Edge'];

  const randomName = mockNames[Math.floor(Math.random() * mockNames.length)];
  const randomPage = pages[Math.floor(Math.random() * pages.length)];
  const randomBrowser = browsers[Math.floor(Math.random() * browsers.length)];
  const randomIP = `103.${Math.floor(Math.random() * 200 + 10)}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;

  if (window.trackVisitorActivity) {
    window.trackVisitorActivity(`Entered ${randomPage} (Simulated Visit)`, {
      name: randomName,
      email: randomName.toLowerCase().replace(' ', '.') + '@gmail.com'
    });
  }

  renderVisitorLogs();
}

function exportLogsCSV() {
  const logs = JSON.parse(localStorage.getItem('ff_visitor_logs') || '[]');
  if (logs.length === 0) {
    alert('No visitor logs to export.');
    return;
  }

  let csvContent = 'data:text/csv;charset=utf-8,Timestamp,VisitorID,UserName,UserEmail,IPAddress,Page,Browser,OS,Action\n';
  logs.forEach(l => {
    csvContent += `"${l.timestamp}","${l.visitorId}","${l.userName}","${l.userEmail}","${l.ip}","${l.page}","${l.browser}","${l.os}","${l.action}"\n`;
  });

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `perfin_visitor_logs_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function inspectLog(logId) {
  const logs = JSON.parse(localStorage.getItem('ff_visitor_logs') || '[]');
  const entry = logs.find(l => l.id === logId);
  if (!entry) return;

  const contentEl = document.getElementById('logInspectContent');
  contentEl.textContent = JSON.stringify(entry, null, 2);

  document.getElementById('logInspectModal').classList.add('active');
}

function closeInspectModal() {
  document.getElementById('logInspectModal').classList.remove('active');
}
