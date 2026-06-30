/**
 * BETPRO Frontend Error Reporter
 * Drop this script on any page to capture JS errors and send them to the backend.
 * Works silently — never interrupts the user.
 */
(function () {
  'use strict';
  const ENDPOINT = 'http://127.0.0.1:3000/api/errors/report';
  const uid = (() => { try { return JSON.parse(localStorage.getItem('betproUser') || localStorage.getItem('user') || 'null')?.id; } catch { return null; } })();

  function send(data) {
    try {
      navigator.sendBeacon
        ? navigator.sendBeacon(ENDPOINT, new Blob([JSON.stringify(data)], { type: 'application/json' }))
        : fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), keepalive: true }).catch(() => {});
    } catch { /* silent */ }
  }

  /* Uncaught JS errors */
  window.addEventListener('error', e => {
    send({
      source:  'frontend',
      type:    'JS_ERROR',
      message: e.message,
      stack:   e.error?.stack,
      url:     e.filename || location.href,
      line:    e.lineno,
      col:     e.colno,
      user_id: uid,
      metadata: { page: location.pathname },
    });
  });

  /* Unhandled Promise rejections */
  window.addEventListener('unhandledrejection', e => {
    send({
      source:  'frontend',
      type:    'UNHANDLED_PROMISE',
      message: String(e.reason?.message || e.reason || 'Unhandled rejection'),
      stack:   e.reason?.stack,
      url:     location.href,
      user_id: uid,
      metadata: { page: location.pathname },
    });
  });

  /* API call errors — intercept fetch */
  const origFetch = window.fetch;
  window.fetch = function (...args) {
    return origFetch.apply(this, args).then(res => {
      if (res.status >= 500) {
        send({
          source:  'frontend',
          type:    'API_ERROR',
          message: `HTTP ${res.status} — ${args[0]}`,
          url:     String(args[0]),
          user_id: uid,
          metadata: { status: res.status, page: location.pathname },
        });
      }
      return res;
    }).catch(err => {
      send({
        source:  'frontend',
        type:    'FETCH_FAILED',
        message: `Fetch failed: ${err.message} — ${args[0]}`,
        url:     String(args[0]),
        user_id: uid,
        metadata: { page: location.pathname },
      });
      throw err;
    });
  };
})();
