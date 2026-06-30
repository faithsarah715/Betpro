/* ============================================================
   BETPRO Notifications — checks for unread win alerts on load
   Include on any authenticated page AFTER user is stored in localStorage
   ============================================================ */
(function () {
  'use strict';

  var API = 'http://127.0.0.1:3000/api/notifications';
  var SHOWN_KEY = 'betproShownNotifs'; // track which IDs we've already toasted

  function getUser() {
    try { return JSON.parse(localStorage.getItem('betproUser') || 'null'); } catch (_) { return null; }
  }

  function getShown() {
    try { return JSON.parse(localStorage.getItem(SHOWN_KEY) || '[]'); } catch (_) { return []; }
  }

  function addShown(id) {
    var shown = getShown();
    if (!shown.includes(id)) {
      shown.push(id);
      if (shown.length > 200) shown = shown.slice(-100); // keep last 100
      localStorage.setItem(SHOWN_KEY, JSON.stringify(shown));
    }
  }

  function money(v) {
    return new Intl.NumberFormat('en-NG', { minimumFractionDigits: 2 }).format(Number(v) || 0);
  }

  function showWinToast(notif) {
    var toast = document.createElement('div');
    toast.className = 'notif-toast';
    toast.innerHTML =
      '<div class="notif-toast-icon">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#facc15" stroke-width="2.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>' +
      '</div>' +
      '<div class="notif-toast-body">' +
        '<span class="notif-toast-title">You won!</span>' +
        '<span class="notif-toast-msg">' + _esc(notif.message) + '</span>' +
      '</div>' +
      '<button class="notif-toast-close" aria-label="Dismiss">' +
        '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
      '</button>' +
      '<div class="notif-toast-bar"></div>';

    document.body.appendChild(toast);

    function dismiss() {
      toast.classList.add('notif-out');
      setTimeout(function () { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 300);
    }

    toast.querySelector('.notif-toast-close').addEventListener('click', dismiss);

    var timer = setTimeout(dismiss, 6000);
    toast.addEventListener('mouseenter', function () { clearTimeout(timer); });
    toast.addEventListener('mouseleave', function () { timer = setTimeout(dismiss, 3000); });

    /* Mark read on server + remember locally */
    fetch(API + '/' + notif.id + '/read', { method: 'PATCH' }).catch(function () {});
    addShown(notif.id);
  }

  function _esc(s) {
    return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function injectStyles() {
    if (document.getElementById('notif-styles')) return;
    var s = document.createElement('style');
    s.id = 'notif-styles';
    s.textContent = `
      .notif-toast {
        position: fixed; top: 20px; right: 20px; z-index: 600;
        display: flex; align-items: flex-start; gap: 12px;
        padding: 14px 16px; min-width: 290px; max-width: 370px;
        background: #14100a;
        border: 1.5px solid rgba(250,204,21,.3);
        border-radius: 14px;
        box-shadow: 0 8px 40px rgba(0,0,0,.5), 0 0 0 1px rgba(250,204,21,.08);
        animation: notifIn .3s cubic-bezier(.34,1.56,.64,1) forwards;
        cursor: default;
      }
      .notif-toast + .notif-toast { top: 110px; }
      .notif-toast.notif-out { animation: notifOut .25s ease forwards; }
      @keyframes notifIn  { from{opacity:0;transform:translateX(120%) scale(.9)} to{opacity:1;transform:translateX(0) scale(1)} }
      @keyframes notifOut { from{opacity:1;transform:translateX(0)} to{opacity:0;transform:translateX(100%)} }
      .notif-toast-icon {
        width: 32px; height: 32px; flex-shrink: 0;
        display: grid; place-items: center;
        background: rgba(250,204,21,.1); border: 1px solid rgba(250,204,21,.2);
        border-radius: 10px;
      }
      .notif-toast-body { flex: 1; min-width: 0; }
      .notif-toast-title {
        display: block; font-size: 12px; font-weight: 900;
        color: #facc15; margin-bottom: 4px;
      }
      .notif-toast-msg {
        display: block; font-size: 11px; line-height: 1.5;
        color: rgba(255,255,255,.6);
      }
      .notif-toast-close {
        flex-shrink: 0; width: 20px; height: 20px;
        display: grid; place-items: center;
        background: rgba(255,255,255,.06); border: none; border-radius: 6px;
        color: rgba(255,255,255,.35); cursor: pointer; transition: .2s;
      }
      .notif-toast-close:hover { background: rgba(255,255,255,.12); color: #fff; }
      .notif-toast-bar {
        position: absolute; bottom: 0; left: 0;
        height: 2px; background: rgba(250,204,21,.5);
        border-radius: 0 0 14px 14px; width: 100%;
        transform-origin: left;
        animation: notifBar 6s linear forwards;
      }
      @keyframes notifBar { from{transform:scaleX(1)} to{transform:scaleX(0)} }
      @media (max-width:600px) {
        .notif-toast { top:auto; bottom:80px; right:12px; left:12px; max-width:none;
          animation: notifInM .3s cubic-bezier(.34,1.56,.64,1) forwards; }
        .notif-toast.notif-out { animation: notifOutM .25s ease forwards; }
        @keyframes notifInM  { from{opacity:0;transform:translateY(40px)} to{opacity:1;transform:translateY(0)} }
        @keyframes notifOutM { from{opacity:1;transform:translateY(0)} to{opacity:0;transform:translateY(40px)} }
      }
    `;
    document.head.appendChild(s);
  }

  function checkNotifications() {
    var user = getUser();
    if (!user || !user.id) return;

    injectStyles();

    fetch(API + '/user/' + user.id)
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d.success || !Array.isArray(d.notifications)) return;
        var shown = getShown();
        var unread = d.notifications.filter(function (n) {
          return !n.is_read && !shown.includes(n.id);
        });
        /* Show newest first, max 3 at once */
        unread.slice(0, 3).forEach(function (n, i) {
          setTimeout(function () { showWinToast(n); }, i * 600);
        });
      })
      .catch(function () {});
  }

  /* Run after DOM is ready */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', checkNotifications);
  } else {
    setTimeout(checkNotifications, 800); /* small delay so topbar renders first */
  }

}());
