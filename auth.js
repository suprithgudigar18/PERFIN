// ============================================================
// FinanceFlow — Authentication Logic (auth.js)
// ============================================================

/* ===== Tab Switching ===== */
function switchTab(tab) {
  const loginForm  = document.getElementById('loginForm');
  const regForm    = document.getElementById('registerForm');
  const loginTab   = document.getElementById('loginTab');
  const regTab     = document.getElementById('registerTab');
  const tabSlider  = document.getElementById('tabSlider');

  clearErrors();

  if (tab === 'login') {
    loginForm.classList.add('active');
    regForm.classList.remove('active');
    loginTab.classList.add('active');
    regTab.classList.remove('active');
    tabSlider.classList.remove('right');
  } else {
    regForm.classList.add('active');
    loginForm.classList.remove('active');
    regTab.classList.add('active');
    loginTab.classList.remove('active');
    tabSlider.classList.add('right');
  }
}

function clearErrors() {
  const msgs = document.querySelectorAll('.error-msg');
  msgs.forEach(m => { m.textContent = ''; m.classList.remove('visible'); });
}

/* ===== Show/Hide Password ===== */
function togglePass(inputId, btn) {
  const input = document.getElementById(inputId);
  const icon  = btn.querySelector('i');
  if (input.type === 'password') {
    input.type = 'text';
    icon.classList.replace('fa-eye', 'fa-eye-slash');
  } else {
    input.type = 'password';
    icon.classList.replace('fa-eye-slash', 'fa-eye');
  }
}

/* ===== Password Strength ===== */
function checkPasswordStrength(password) {
  const fill  = document.getElementById('strengthFill');
  const label = document.getElementById('strengthLabel');
  if (!fill || !label) return;

  let score = 0;
  if (password.length >= 8)  score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  const levels = [
    { pct: '25%', color: '#FF4D6D', text: 'Weak' },
    { pct: '50%', color: '#FFB800', text: 'Fair' },
    { pct: '75%', color: '#6C63FF', text: 'Good' },
    { pct: '100%', color: '#00D9A3', text: 'Strong' }
  ];

  const lvl = levels[score - 1] || { pct: '5%', color: '#FF4D6D', text: 'Too short' };
  fill.style.width      = lvl.pct;
  fill.style.background = lvl.color;
  label.textContent     = lvl.text;
  label.style.color     = lvl.color;
}

/* ===== Toast Notifications ===== */
function showToast(message, type = 'success') {
  // Remove existing toast
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const icon = type === 'success' ? 'fa-circle-check' : 'fa-circle-xmark';
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <i class="fa-solid ${icon} toast-icon"></i>
    <span class="toast-msg">${message}</span>
  `;
  document.body.appendChild(toast);

  requestAnimationFrame(() => {
    requestAnimationFrame(() => { toast.classList.add('show'); });
  });

  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 400);
  }, 3500);
}

function showError(elementId, message) {
  const el = document.getElementById(elementId);
  if (el) { el.textContent = message; el.classList.add('visible'); }
}

/* ===== Local Storage Helpers ===== */
function getUsers() {
  return JSON.parse(localStorage.getItem('ff_users') || '[]');
}
function saveUsers(users) {
  localStorage.setItem('ff_users', JSON.stringify(users));
}
function setSession(user) {
  localStorage.setItem('ff_session', JSON.stringify(user));
}
function getSession() {
  return JSON.parse(localStorage.getItem('ff_session') || 'null');
}

/* ===== Redirect if Already Logged In ===== */
window.addEventListener('DOMContentLoaded', () => {
  const session = getSession();
  if (session) {
    window.location.href = 'dashboard.html';
  }
  // Initialize tab slider position
  const tabSlider = document.getElementById('tabSlider');
  if (tabSlider) tabSlider.classList.remove('right');
});

/* ===== Register Handler ===== */
function handleRegister(e) {
  e.preventDefault();
  clearErrors();

  const name    = document.getElementById('regName').value.trim();
  const phone   = document.getElementById('regPhone').value.trim();
  const email   = document.getElementById('regEmail').value.trim().toLowerCase();
  const pass    = document.getElementById('regPass').value;
  const confirm = document.getElementById('regConfirmPass').value;
  const currency = document.getElementById('regCurrency').value;
  const agreed  = document.getElementById('agreeTerms').checked;

  // Validation
  if (!name || name.length < 2) {
    return showError('registerError', 'Please enter your full name (at least 2 characters).');
  }
  if (!/^\+?[\d\s\-()]{7,15}$/.test(phone)) {
    return showError('registerError', 'Please enter a valid phone number.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return showError('registerError', 'Please enter a valid email address.');
  }
  if (pass.length < 8) {
    return showError('registerError', 'Password must be at least 8 characters long.');
  }
  if (pass !== confirm) {
    return showError('registerError', 'Passwords do not match.');
  }
  if (!agreed) {
    return showError('registerError', 'Please agree to the Terms of Service.');
  }

  // Check duplicate email
  const users = getUsers();
  if (users.find(u => u.email === email)) {
    return showError('registerError', 'An account with this email already exists. Please login.');
  }

  // Save user
  const newUser = {
    id:        Date.now().toString(),
    name,
    phone,
    email,
    password:  btoa(pass), // basic obfuscation (not real encryption)
    currency,
    createdAt: new Date().toISOString(),
    avatar:    name.charAt(0).toUpperCase()
  };
  users.push(newUser);
  saveUsers(users);

  // Auto-login
  const sessionUser = { ...newUser };
  delete sessionUser.password;
  setSession(sessionUser);

  if (window.trackVisitorActivity) {
    window.trackVisitorActivity('Registered New Account', { email: newUser.email, name: newUser.name });
  }

  showToast('Account created successfully! Welcome to FinanceFlow!', 'success');

  setTimeout(() => {
    window.location.href = 'dashboard.html';
  }, 1200);
}

/* ===== Login Handler ===== */
function handleLogin(e) {
  e.preventDefault();
  clearErrors();

  const email = document.getElementById('loginEmail').value.trim().toLowerCase();
  const pass  = document.getElementById('loginPass').value;

  if (!email || !pass) {
    return showError('loginError', 'Please fill in all fields.');
  }

  const users = getUsers();
  const user  = users.find(u => u.email === email && u.password === btoa(pass));

  if (!user) {
    if (window.trackVisitorActivity) {
      window.trackVisitorActivity('Failed Login Attempt', { email: email });
    }
    return showError('loginError', 'Invalid email or password. Please try again.');
  }

  const sessionUser = { ...user };
  delete sessionUser.password;
  setSession(sessionUser);

  if (window.trackVisitorActivity) {
    window.trackVisitorActivity('User Logged In', { email: user.email, name: user.name });
  }

  showToast('Welcome back, ' + user.name.split(' ')[0] + '! 🎉', 'success');

  setTimeout(() => {
    window.location.href = 'dashboard.html';
  }, 1000);
}

/* ===== Social Login (demo) ===== */
document.addEventListener('DOMContentLoaded', () => {
  const googleBtn   = document.getElementById('googleLoginBtn');
  const facebookBtn = document.getElementById('facebookLoginBtn');
  if (googleBtn) {
    googleBtn.addEventListener('click', () => {
      showToast('Social login is coming soon!', 'error');
    });
  }
  if (facebookBtn) {
    facebookBtn.addEventListener('click', () => {
      showToast('Social login is coming soon!', 'error');
    });
  }
});
