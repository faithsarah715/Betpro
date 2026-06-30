(function () {
  'use strict';

  const API = 'http://127.0.0.1:3000/api/auth/login';

  /* ── Element refs ─────────────────────────────────────────────── */
  const loginForm       = document.getElementById('loginForm');
  const errorMsg        = document.getElementById('errorMsg');
  const submitBtn       = document.getElementById('submitBtn');
  const pwToggle        = document.getElementById('pwToggle');
  const iconShow        = document.getElementById('iconShow');
  const iconHide        = document.getElementById('iconHide');
  const welcomeState    = document.getElementById('welcomeState');
  const avatarRing      = document.getElementById('avatarRing');
  const welcomeName     = document.getElementById('welcomeName');
  const welcomeEmail    = document.getElementById('welcomeEmail');
  const redirectBarFill = document.getElementById('redirectBarFill');
  const redirectNote    = document.getElementById('redirectNote');

  const $email    = document.getElementById('email');
  const $password = document.getElementById('password');
  const $remember = document.getElementById('rememberMe');

  /* ── Password visibility toggle ───────────────────────────────── */
  pwToggle.addEventListener('click', function () {
    const revealing = $password.type === 'password';
    $password.type        = revealing ? 'text'     : 'password';
    iconShow.style.display = revealing ? 'none'     : '';
    iconHide.style.display = revealing ? ''         : 'none';
    this.setAttribute('aria-label', revealing ? 'Hide password' : 'Show password');
  });

  /* ── Clear error when user starts typing ──────────────────────── */
  [$email, $password].forEach(function (el) {
    el.addEventListener('input', clearError);
  });

  /* ── Helpers ──────────────────────────────────────────────────── */
  function setError(msg) {
    errorMsg.textContent = msg;
    loginForm.classList.remove('shake');
    void loginForm.offsetWidth; /* reflow to restart animation */
    loginForm.classList.add('shake');
  }

  function clearError() {
    errorMsg.textContent = '';
    loginForm.classList.remove('shake');
  }

  function setLoading(on) {
    submitBtn.disabled  = on;
    submitBtn.innerHTML = on
      ? '<span class="spinner"></span>Signing in…'
      : 'Sign in';
  }

  function isValidEmail(v) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  }

  /* ── Client-side validation ───────────────────────────────────── */
  function validate(email, password) {
    if (!email)                    return 'Email address is required.';
    if (!isValidEmail(email))      return 'Enter a valid email address.';
    if (!password)                 return 'Password is required.';
    return null;
  }

  /* ── Persist session to localStorage ─────────────────────────── */
  function saveSession(token, user) {
    localStorage.setItem('token',       token);
    localStorage.setItem('user',        JSON.stringify(user));
    localStorage.setItem('betproUser',  JSON.stringify(user));
    localStorage.setItem('loggedIn',    'true');
    localStorage.setItem('betproLoggedIn', 'true');
    localStorage.setItem('username',    user.full_name);
    localStorage.setItem('balance',     String(user.balance));
  }

  /* ── Welcome state → then redirect ───────────────────────────── */
  function showWelcomeAndRedirect(user) {
    /* Hide the form */
    loginForm.style.display = 'none';

    /* Populate avatar */
    const initials = user.full_name
      .trim()
      .split(/\s+/)
      .map(function (w) { return w[0]; })
      .join('')
      .toUpperCase()
      .slice(0, 2);

    avatarRing.textContent  = initials;
    welcomeName.textContent = user.full_name;
    welcomeEmail.textContent = user.email;

    welcomeState.classList.add('visible');

    /* Animate progress bar */
    requestAnimationFrame(function () {
      redirectBarFill.style.width = '100%';
    });

    /* Countdown */
    let secs = 2;
    redirectNote.textContent = 'Redirecting in ' + secs + 's…';

    const tick = setInterval(function () {
      secs--;
      if (secs <= 0) {
        clearInterval(tick);
        redirectNote.textContent = 'Redirecting…';
        window.location.href = 'dashboard.html';
      } else {
        redirectNote.textContent = 'Redirecting in ' + secs + 's…';
      }
    }, 1000);
  }

  /* ── Form submit ──────────────────────────────────────────────── */
  loginForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    clearError();

    const email    = $email.value.trim();
    const password = $password.value;

    const validationError = validate(email, password);
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(API, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ email, password }),
      });

      const data = await response.json().catch(function () { return {}; });

      if (response.ok && data.success) {
        /* ── Success ─────────────────────────────────────────── */
        saveSession(data.token, data.user);
        showWelcomeAndRedirect(data.user);

      } else {
        /* ── API-level error ─────────────────────────────────── */
        setError(data.message || data.error || 'Login failed. Please try again.');
        setLoading(false);
      }

    } catch (err) {
      /* ── Network / server unreachable ────────────────────── */
      const offline = err.message && err.message.toLowerCase().includes('failed to fetch');
      setError(
        offline
          ? 'Cannot reach the server. Make sure the backend is running on port 3000.'
          : 'Something went wrong. Please try again.'
      );
      setLoading(false);
    }
  });

  /* ── Pre-fill email if previously saved ──────────────────────── */
  try {
    const saved = JSON.parse(localStorage.getItem('user') || 'null');
    if (saved && saved.email) {
      $email.value = saved.email;
    }
  } catch (_) { /* ignore */ }

  /* ── Redirect if already logged in ───────────────────────────── */
  if (localStorage.getItem('loggedIn') === 'true' &&
      localStorage.getItem('token')) {
    window.location.replace('dashboard.html');
  }

})();
