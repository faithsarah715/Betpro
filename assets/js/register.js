(function () {
  'use strict';

  const API = 'http://127.0.0.1:3000/api/auth/register';

  /* ── Element refs ─────────────────────────────────────────── */
  const form            = document.getElementById('registerForm');
  const errorMsg        = document.getElementById('errorMsg');
  const successBanner   = document.getElementById('successBanner');
  const successText     = document.getElementById('successText');
  const redirectNote    = document.getElementById('redirectNote');
  const redirectBarFill = document.getElementById('redirectBarFill');
  const submitBtn       = document.getElementById('submitBtn');
  const strengthBar     = document.getElementById('strengthBar');
  const strengthLabel   = document.getElementById('strengthLabel');

  const $fullName = document.getElementById('full_name');
  const $email    = document.getElementById('email');
  const $password = document.getElementById('password');
  const $confirm  = document.getElementById('confirm_password');

  const fullNameHint = document.getElementById('fullNameHint');
  const emailHint    = document.getElementById('emailHint');
  const confirmHint  = document.getElementById('confirmHint');

  /* ── Referral code detection ──────────────────────────────── */
  const refCode = new URLSearchParams(window.location.search).get('ref') || '';

  if (refCode) {
    /* Inject a referral banner above the form */
    const banner = document.createElement('div');
    banner.className = 'ref-banner';
    banner.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="18" height="18">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
        <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>
      </svg>
      <span>You were referred with code <strong>${refCode}</strong> — you'll both benefit!</span>`;
    form.insertAdjacentElement('beforebegin', banner);
  }

  /* ── Password visibility toggles ─────────────────────────── */
  function setupToggle(btnId, inputId, showId, hideId) {
    const btn   = document.getElementById(btnId);
    const input = document.getElementById(inputId);
    const show  = document.getElementById(showId);
    const hide  = document.getElementById(hideId);
    if (!btn || !input) return;

    btn.addEventListener('click', function () {
      const revealing = input.type === 'password';
      input.type        = revealing ? 'text'     : 'password';
      show.style.display = revealing ? 'none'     : '';
      hide.style.display = revealing ? ''         : 'none';
      btn.setAttribute('aria-label', revealing ? 'Hide password' : 'Show password');
    });
  }

  setupToggle('pwToggle1', 'password',         'iconShow1', 'iconHide1');
  setupToggle('pwToggle2', 'confirm_password', 'iconShow2', 'iconHide2');

  /* ── Password strength ────────────────────────────────────── */
  const STRENGTH_LABELS = ['', 'Weak', 'Fair', 'Good', 'Strong'];

  $password.addEventListener('input', function () {
    const v = this.value;
    let score = 0;
    if (v.length >= 6)              score++;
    if (v.length >= 10)             score++;
    if (/[A-Z]/.test(v) || /[0-9]/.test(v)) score++;
    if (/[^A-Za-z0-9]/.test(v))    score++;

    const level = v.length ? Math.max(1, score) : 0;
    strengthBar.className   = 'strength-bar' + (level ? ' s' + level : '');
    strengthLabel.textContent = STRENGTH_LABELS[level] || '';

    if ($confirm.value) validateConfirm();
  });

  /* ── Live confirm match ───────────────────────────────────── */
  function validateConfirm() {
    const val = $confirm.value;
    if (!val) {
      $confirm.classList.remove('invalid', 'valid');
      confirmHint.textContent = '';
      confirmHint.className   = 'field-hint';
      return;
    }
    if (val !== $password.value) {
      $confirm.classList.add('invalid');
      $confirm.classList.remove('valid');
      confirmHint.textContent = 'Passwords do not match.';
      confirmHint.className   = 'field-hint err';
    } else {
      $confirm.classList.remove('invalid');
      $confirm.classList.add('valid');
      confirmHint.textContent = 'Passwords match.';
      confirmHint.className   = 'field-hint ok';
    }
  }

  $confirm.addEventListener('input', validateConfirm);

  /* ── Email format hint ────────────────────────────────────── */
  $email.addEventListener('blur', function () {
    const val = this.value.trim();
    if (!val) return;
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
    if (!ok) {
      this.classList.add('invalid');
      emailHint.textContent = 'Enter a valid email address.';
      emailHint.className   = 'field-hint err';
    } else {
      this.classList.remove('invalid');
      this.classList.add('valid');
      emailHint.textContent = '';
      emailHint.className   = 'field-hint';
    }
  });

  $email.addEventListener('input', function () {
    this.classList.remove('invalid', 'valid');
    emailHint.textContent = '';
    emailHint.className   = 'field-hint';
  });

  /* ── Full name hint ───────────────────────────────────────── */
  $fullName.addEventListener('blur', function () {
    const val = this.value.trim();
    if (!val) return;
    if (val.length < 2) {
      this.classList.add('invalid');
      fullNameHint.textContent = 'At least 2 characters required.';
      fullNameHint.className   = 'field-hint err';
    } else {
      this.classList.remove('invalid');
      this.classList.add('valid');
      fullNameHint.textContent = '';
      fullNameHint.className   = 'field-hint';
    }
  });

  $fullName.addEventListener('input', function () {
    this.classList.remove('invalid', 'valid');
    fullNameHint.textContent = '';
    fullNameHint.className   = 'field-hint';
  });

  /* ── Helpers ──────────────────────────────────────────────── */
  function setError(msg) {
    errorMsg.textContent = msg;
    successBanner.classList.remove('visible');
    form.classList.remove('shake');
    void form.offsetWidth;
    form.classList.add('shake');
  }

  function clearError() {
    errorMsg.textContent = '';
    form.classList.remove('shake');
  }

  function setLoading(on) {
    submitBtn.disabled   = on;
    submitBtn.innerHTML  = on
      ? '<span class="spinner"></span>Creating account…'
      : 'Create account';
  }

  function isValidEmail(v) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  }

  function validate(fullName, email, password, confirm) {
    if (!fullName.trim())                      return 'Full name is required.';
    if (fullName.trim().length < 2)            return 'Full name must be at least 2 characters.';
    if (!email.trim())                         return 'Email address is required.';
    if (!isValidEmail(email.trim()))           return 'Enter a valid email address.';
    if (!password)                             return 'Password is required.';
    if (password.length < 6)                   return 'Password must be at least 6 characters.';
    if (!confirm)                              return 'Please confirm your password.';
    if (password !== confirm)                  return 'Passwords do not match.';
    return null;
  }

  /* ── Success state ────────────────────────────────────────── */
  function showSuccess(message) {
    successText.textContent = message;
    successBanner.classList.add('visible');
    errorMsg.textContent = '';

    form.querySelectorAll('input, button').forEach(el => (el.disabled = true));

    requestAnimationFrame(() => {
      redirectBarFill.style.width = '100%';
    });

    let secs = 2;
    const tick = setInterval(() => {
      secs--;
      redirectNote.textContent = secs > 0
        ? `Redirecting to login in ${secs}s…`
        : 'Redirecting…';
      if (secs <= 0) {
        clearInterval(tick);
        window.location.href = 'login.html';
      }
    }, 1000);
  }

  /* ── Form submit ──────────────────────────────────────────── */
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    clearError();

    const fullName = $fullName.value;
    const email    = $email.value;
    const password = $password.value;
    const confirm  = $confirm.value;

    const validationError = validate(fullName, email, password, confirm);
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);

    try {
      const body = {
        full_name: fullName.trim(),
        email:     email.trim().toLowerCase(),
        password,
      };
      if (refCode) body.referralCode = refCode;

      const response = await fetch(API, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(body),
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok && data.success) {
        showSuccess(data.message || 'Registration successful!');
      } else {
        setError(data.message || data.error || 'Registration failed. Please try again.');
        setLoading(false);
      }

    } catch (err) {
      const isOffline = err.message && err.message.toLowerCase().includes('failed to fetch');
      setError(
        isOffline
          ? 'Cannot reach the server. Make sure the backend is running on port 3000.'
          : 'Something went wrong. Please try again.'
      );
      setLoading(false);
    }
  });
})();
