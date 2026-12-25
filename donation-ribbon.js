/*!
 * donationRibbon v1.0.1
 * A polite, smart, self-minimizing donation ribbon. Zero dependencies.
 * Waits for a quiet moment and an empty corner, then shows a small
 * "Support" pill that expands into a card with your wallet address.
 * Never suggests amounts. Remembers when a visitor minimizes it.
 *
 * Repo:    https://github.com/shek-hrd/donationRibbon
 * Demo:    https://shek-hrd.github.io/donationRibbon/
 * License: MIT
 *
 * Simplest embed (one line):
 *   <script src="https://cdn.jsdelivr.net/gh/shek-hrd/donationRibbon@main/donation-ribbon.js" defer></script>
 *
 * Optional overrides, set as data-* attributes on the script tag:
 *   data-address   wallet address           (default: NC Wallet TON address below)
 *   data-explorer  block explorer URL       (default: https://tonviewer.com/<address>)
 *   data-transfer  wallet deep link         (default: ton://transfer/<address>)
 *   data-network   network label            (default: "TON")
 *   data-globe     portfolio / ideas globe  (default: https://shek-hrd.github.io/breakthroughIdeas/)
 *   data-globe-label  link text             (default: "Explore the breakthroughIdeas globe")
 *   data-idle      idle seconds before reveal (default: 20, min 3)
 *   data-side      "auto" | "left" | "right" (default: auto — picks the emptier corner)
 *   data-messages  pipe-separated custom encouragement lines
 */
(function () {
  'use strict';

  /* ---------- guards ---------- */
  if (window.__DONATION_RIBBON__) return;      // never double-initialize
  if (window.top !== window.self) return;      // never render inside iframes
  window.__DONATION_RIBBON__ = true;

  /* ---------- configuration ---------- */
  var script = document.currentScript;
  if (!script) {
    var found = document.querySelectorAll('script[src*="donation-ribbon"]');
    if (found.length) script = found[found.length - 1];
  }
  function data(name, fallback) {
    if (!script) return fallback;
    var v = script.getAttribute('data-' + name);
    return (v === null || v === '') ? fallback : v;
  }

  var DEFAULT_ADDRESS = 'UQCBkpiM6CQ3H9RmmRTPZf7lcLQVYeLcT5pHZvw-rHFKbm9O';
  var DEFAULT_MESSAGES = [
    'Every act of support keeps the ideas globe spinning.',
    'No set amounts, no pressure — give only what feels right.',
    'Small sparks fund big breakthroughs.',
    'Curiosity is free. Building is not. Thank you for helping.',
    'Kindness compounds: today\u2019s gift becomes tomorrow\u2019s discovery.',
    'Fuel the next idea before it becomes obvious.'
  ];

  var cfg = {
    address:    data('address', DEFAULT_ADDRESS),
    network:    data('network', 'TON'),
    globe:      data('globe', 'https://shek-hrd.github.io/breakthroughIdeas/'),
    globeLabel: data('globe-label', 'Explore the breakthroughIdeas globe'),
    idle:       Math.max(3, parseInt(data('idle', '20'), 10) || 20),
    side:       data('side', 'auto'),
    messages:   data('messages', DEFAULT_MESSAGES.join('|')).split('|').filter(Boolean)
  };
  cfg.explorer = data('explorer', 'https://tonviewer.com/' + cfg.address);
  cfg.transfer = data('transfer', 'ton://transfer/' + cfg.address);
  if (!cfg.messages.length) cfg.messages = DEFAULT_MESSAGES.slice();

  /* ---------- storage (fails silently when storage is blocked) ---------- */
  var LS_MIN = 'donation-ribbon:minimized';         // visitor minimized: stay a tiny dot across visits
  var SS_AUTO = 'donation-ribbon:auto-collapsed';    // pill was ignored: stay a dot for this session
  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k) { try { window.localStorage.setItem(k, '1'); } catch (e) {} }
  function lsDel(k) { try { window.localStorage.removeItem(k); } catch (e) {} }
  function ssGet(k) { try { return window.sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k) { try { window.sessionStorage.setItem(k, '1'); } catch (e) {} }
  function ssDel(k) { try { window.sessionStorage.removeItem(k); } catch (e) {} }

  /* ---------- markup + styles (Shadow DOM keeps host pages clean) ---------- */
  var CSS = [
    ':host{position:fixed;bottom:16px;z-index:2147483000;pointer-events:none;direction:ltr;width:min(320px,calc(100vw - 32px));height:0;',
    'font-family:system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;line-height:1.45;',
    '--dr-bg1:#1d2636;--dr-bg2:#131926;--dr-ink:#f4f6fb;--dr-dim:#a8b3c7;--dr-accent:#f6a821;--dr-line:rgba(255,255,255,.14);}',
    ':host(.dr-left){left:16px;}',
    ':host(.dr-right){right:16px;}',
    ':host(.dr-left) .dr-el{left:0;}',
    ':host(.dr-right) .dr-el{right:0;}',
    '*{box-sizing:border-box;}',
    '.dr-el{position:absolute;bottom:0;pointer-events:none;visibility:hidden;opacity:0;transform:translateY(8px);',
    'transition:opacity .35s ease,transform .35s ease,visibility 0s linear .35s;}',
    '.dr-el.dr-in{pointer-events:auto;visibility:visible;opacity:1;transform:none;',
    'transition:opacity .35s ease,transform .35s ease,visibility 0s;}',
    /* stage 1: the pill */
    '.dr-pill{display:inline-flex;align-items:center;gap:8px;padding:9px 14px 9px 11px;',
    'background:linear-gradient(135deg,var(--dr-bg1),var(--dr-bg2));color:var(--dr-ink);',
    'border:1px solid var(--dr-line);border-radius:999px;box-shadow:0 8px 28px rgba(0,0,0,.3);',
    'font-size:13px;font-weight:600;letter-spacing:.01em;cursor:pointer;user-select:none;}',
    '.dr-pill svg{color:var(--dr-accent);flex:none;}',
    '.dr-pill:hover,.dr-pill:focus-visible{border-color:rgba(246,168,33,.55);}',
    /* minimized dot */
    '.dr-dot{width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;',
    'background:var(--dr-bg2);color:var(--dr-accent);border:1px solid var(--dr-line);',
    'box-shadow:0 4px 14px rgba(0,0,0,.28);cursor:pointer;}',
    '.dr-dot.dr-in:hover,.dr-dot.dr-in:focus-visible{transform:scale(1.08);}',
    /* stage 2: the card */
    '.dr-card{width:min(320px,calc(100vw - 32px));padding:16px 16px 14px;',
    'background:linear-gradient(160deg,var(--dr-bg1),var(--dr-bg2));color:var(--dr-ink);',
    'border:1px solid var(--dr-line);border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.4);}',
    '.dr-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;}',
    '.dr-title{font-size:13.5px;font-weight:700;letter-spacing:.01em;}',
    '.dr-min{width:24px;height:24px;border:none;border-radius:8px;background:rgba(255,255,255,.06);',
    'color:var(--dr-dim);font:600 16px/1 system-ui;cursor:pointer;}',
    '.dr-min:hover,.dr-min:focus-visible{background:rgba(255,255,255,.14);color:#fff;}',
    '.dr-msg{margin:0 0 10px;font-size:12.5px;color:#c3cdde;min-height:2.6em;transition:opacity .4s ease;}',
    '.dr-globe{display:flex;align-items:center;gap:9px;padding:10px 12px;margin:0 0 10px;',
    'background:rgba(246,168,33,.1);border:1px solid rgba(246,168,33,.35);border-radius:12px;',
    'color:#ffd479;text-decoration:none;font-size:12.5px;font-weight:600;}',
    '.dr-globe:hover,.dr-globe:focus-visible{background:rgba(246,168,33,.18);}',
    '.dr-globe svg{flex:none;}',
    '.dr-addr-row{display:flex;gap:8px;margin:0 0 10px;}',
    '.dr-addr{flex:1;min-width:0;display:flex;align-items:center;gap:8px;padding:8px 10px;',
    'background:rgba(255,255,255,.05);border:1px dashed rgba(255,255,255,.22);border-radius:10px;',
    'color:#e8edf6;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px;',
    'cursor:pointer;white-space:nowrap;}',
    '.dr-addr:hover,.dr-addr:focus-visible,.dr-addr.dr-copied{border-color:var(--dr-accent);}',
    '.dr-addr-net{color:var(--dr-accent);font-weight:700;font-size:10px;letter-spacing:.04em;}',
    '.dr-addr-val{overflow:hidden;text-overflow:ellipsis;}',
    '.dr-copy{padding:8px 12px;border:1px solid rgba(255,255,255,.2);border-radius:10px;',
    'background:rgba(255,255,255,.07);color:var(--dr-ink);font-size:12px;font-weight:600;cursor:pointer;}',
    '.dr-copy:hover,.dr-copy:focus-visible{background:rgba(255,255,255,.15);}',
    '.dr-actions{display:flex;gap:8px;}',
    '.dr-btn{flex:1;text-align:center;padding:9px 10px;border-radius:10px;font-size:12.5px;',
    'font-weight:700;text-decoration:none;cursor:pointer;}',
    '.dr-btn-primary{background:var(--dr-accent);color:#241603;}',
    '.dr-btn-primary:hover,.dr-btn-primary:focus-visible{background:#ffb84d;}',
    '.dr-btn-ghost{background:rgba(255,255,255,.07);color:var(--dr-ink);border:1px solid rgba(255,255,255,.2);}',
    '.dr-btn-ghost:hover,.dr-btn-ghost:focus-visible{background:rgba(255,255,255,.15);}',
    '.dr-hint{margin:10px 0 0;font-size:10.5px;color:#8b97ad;text-align:center;}',
    '@media (prefers-reduced-motion:reduce){.dr-el,.dr-msg,.dr-dot{transition:none !important;}}'
  ].join('');

  var HEART = '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
    '<path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
  var GLOBE = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18"/></svg>';

  var TPL =
    '<div class="dr-el dr-pill" role="button" tabindex="0" aria-hidden="true" aria-expanded="false" aria-label="Show support options">' +
      HEART + '<span>Support this work</span></div>' +

    '<div class="dr-el dr-card" role="dialog" aria-label="Support this work" aria-hidden="true">' +
      '<div class="dr-head"><span class="dr-title">Support this work</span>' +
      '<button class="dr-min" type="button" aria-label="Minimize donation ribbon">&minus;</button></div>' +
      '<p class="dr-msg" aria-live="polite"></p>' +
      '<a class="dr-globe" target="_blank" rel="noopener">' + GLOBE + '<span class="dr-globe-label"></span></a>' +
      '<div class="dr-addr-row">' +
        '<span class="dr-addr" role="button" tabindex="0" aria-label="Copy wallet address">' +
          '<span class="dr-addr-net"></span><span class="dr-addr-val"></span></span>' +
        '<button class="dr-copy" type="button">Copy</button></div>' +
      '<div class="dr-actions">' +
        '<a class="dr-btn dr-btn-primary" rel="noopener">Send</a>' +
        '<a class="dr-btn dr-btn-ghost" target="_blank" rel="noopener">Explorer</a></div>' +
      '<p class="dr-hint">Any amount, always your choice — never suggested.</p>' +
    '</div>' +

    '<div class="dr-el dr-dot" role="button" tabindex="0" aria-hidden="true" aria-label="Support this work" title="Support">' + HEART + '</div>';

  var host = document.createElement('div');
  host.id = 'donation-ribbon';
  var root = host.attachShadow({ mode: 'open' });

  var styleEl = document.createElement('style');
  styleEl.textContent = CSS;
  root.appendChild(styleEl);

  var pool = document.createElement('div');
  pool.innerHTML = TPL;
  while (pool.firstChild) root.appendChild(pool.firstChild);
  (document.body || document.documentElement).appendChild(host);

  var $ = function (sel) { return root.querySelector(sel); };
  var pill = $('.dr-pill'), card = $('.dr-card'), dot = $('.dr-dot');
  var msgEl = $('.dr-msg'), globeLink = $('.dr-globe'), globeLabelEl = $('.dr-globe-label');
  var addrEl = $('.dr-addr'), addrNet = $('.dr-addr-net'), addrVal = $('.dr-addr-val');
  var copyBtn = $('.dr-copy'), minBtn = $('.dr-min');
  var sendBtn = $('.dr-btn-primary'), explorerBtn = $('.dr-btn-ghost');

  function shortAddr(a) { return a.length > 18 ? a.slice(0, 8) + '\u2026' + a.slice(-6) : a; }

  globeLink.href = cfg.globe;
  globeLabelEl.textContent = cfg.globeLabel;
  addrNet.textContent = cfg.network;
  addrVal.textContent = shortAddr(cfg.address);
  addrEl.title = cfg.address + ' — click to copy';
  sendBtn.href = cfg.transfer;
  sendBtn.textContent = 'Send ' + cfg.network;
  explorerBtn.href = cfg.explorer;

  /* ---------- state machine: waiting -> pill -> card -> dot ---------- */
  var state = 'waiting';
  var idleTimer = null, collapseTimer = null, rotateTimer = null, resizeTimer = null;

  function show(el) { el.classList.add('dr-in'); el.setAttribute('aria-hidden', 'false'); }
  function hide(el) { el.classList.remove('dr-in'); el.setAttribute('aria-hidden', 'true'); }

  function setSide(side) { host.className = (side === 'left') ? 'dr-left' : 'dr-right'; }

  /* Pick the emptier bottom corner by sampling points; ignore full-page wrappers. */
  function pickSide() {
    if (cfg.side === 'left' || cfg.side === 'right') return cfg.side;
    try {
      var w = window.innerWidth, h = window.innerHeight;
      function busyAt(x, y) {
        var el = document.elementFromPoint(x, y);
        if (!el || el === document.body || el === document.documentElement) return 0;
        var r = el.getBoundingClientRect();
        if (r.width >= w * 0.92 && r.height >= h * 0.92) return 0; /* full-page wrapper = effectively empty */
        return 1;
      }
      function score(x) {
        var s = 0;
        for (var y = h - 12; y > h - 100; y -= 30) s += busyAt(x, y);
        return s;
      }
      var left = score(10) + score(48) + score(90);
      var right = score(w - 90) + score(w - 48) + score(w - 10);
      return right <= left ? 'right' : 'left';
    } catch (e) { return 'right'; }
  }

  function revealPill() {
    if (state !== 'waiting') return;
    setSide(pickSide());
    hide(dot);
    show(pill);
    pill.setAttribute('aria-expanded', 'false');
    state = 'pill';
    clearTimeout(collapseTimer);
    /* If the pill is ignored for a minute, quietly shrink to the dot. */
    collapseTimer = setTimeout(function () { if (state === 'pill') toDot('session'); }, 60000);
  }

  function openCard(fromDot) {
    if (fromDot) { lsDel(LS_MIN); ssDel(SS_AUTO); } /* reopening = opt back in */
    clearTimeout(collapseTimer);
    hide(pill); hide(dot);
    show(card);
    pill.setAttribute('aria-expanded', 'true');
    state = 'card';
    startRotation();
  }

  function toDot(kind) { /* 'persist' | 'session' | none */
    stopRotation();
    hide(pill); hide(card);
    if (state === 'waiting') setSide(cfg.side === 'auto' ? 'right' : cfg.side);
    show(dot);
    state = 'dot';
    if (kind === 'persist') lsSet(LS_MIN);
    if (kind === 'session') ssSet(SS_AUTO);
  }

  /* ---------- idle detection ---------- */
  var ACTIVITY = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'];
  function armIdle() {
    clearTimeout(idleTimer);
    if (state !== 'waiting') return;
    idleTimer = setTimeout(revealPill, cfg.idle * 1000);
  }
  ACTIVITY.forEach(function (name) {
    document.addEventListener(name, armIdle, { passive: true, capture: true });
  });

  /* ---------- rotating encouragement lines ---------- */
  var msgIndex = Math.floor(Math.random() * cfg.messages.length);
  function setMsg() {
    msgEl.textContent = cfg.messages[msgIndex % cfg.messages.length];
    msgIndex++;
  }
  function startRotation() {
    stopRotation();
    setMsg();
    rotateTimer = setInterval(function () {
      msgEl.style.opacity = '0';
      setTimeout(function () { setMsg(); msgEl.style.opacity = '1'; }, 380);
    }, 7000);
  }
  function stopRotation() { clearInterval(rotateTimer); rotateTimer = null; }

  /* ---------- copy / transfer ---------- */
  function copyAddress(e) {
    if (e) e.preventDefault();
    copyText(cfg.address, function () {
      addrEl.classList.add('dr-copied');
      copyBtn.textContent = 'Copied';
      setTimeout(function () {
        addrEl.classList.remove('dr-copied');
        copyBtn.textContent = 'Copy';
      }, 1600);
    });
  }
  function copyText(text, done) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:-9999px;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (err) {}
      document.body.removeChild(ta);
      done();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else { fallback(); }
  }

  /* ---------- events ---------- */
  function activate(el, fn) {
    el.addEventListener('click', fn);
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); }
    });
  }
  activate(pill, function () { openCard(false); });
  activate(dot, function () { openCard(true); });
  activate(addrEl, copyAddress);
  copyBtn.addEventListener('click', copyAddress);
  minBtn.addEventListener('click', function () { toDot('persist'); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && state === 'card') toDot('session');
  });
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (state === 'pill') setSide(pickSide());
    }, 300);
  });

  /* ---------- boot ---------- */
  if (lsGet(LS_MIN) === '1' || ssGet(SS_AUTO) === '1') {
    toDot(null); /* returning visitor who minimized: stay quiet, just the dot */
  } else {
    armIdle();
  }

  /* ---------- tiny debug/demo API ---------- */
  window.DonationRibbon = {
    version: '1.0.1',
    show: function () { openCard(state === 'dot'); },
    minimize: function () { toDot('persist'); },
    reset: function () {
      lsDel(LS_MIN); ssDel(SS_AUTO);
      stopRotation();
      hide(card); hide(dot); hide(pill);
      state = 'waiting';
      armIdle();
    }
  };
})();
