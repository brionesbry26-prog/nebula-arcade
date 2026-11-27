/*
 * Shared free-coin wallet for the lobby and every game.
 * Balance and recent deposits live in localStorage, so the lobby and games see the same balance
 * (also across open tabs). Coins are free, for entertainment only: nothing is charged and nothing can be cashed out.
 *
 *   Wallet.balance()              current balance
 *   Wallet.set(v) / Wallet.add(v) change it (saves + notifies)
 *   Wallet.onChange(fn)           fn(balance) after any change, including other tabs
 *   Wallet.openDeposit(note?)     opens the deposit window; resolves with the amount added or null
 *   Wallet.mountBalance(el)       keeps el's text in sync with the balance
 */
(function () {
  'use strict';
  const KEY = { balance: 'arcade.balance', deposits: 'arcade.deposits' };
  const OLD_KEY = 'gumdrop.balance';
  const START = 10000;
  const DEPOSIT_MAX = 100000;
  const PRESETS = [1000, 5000, 10000, 25000, 50000, 100000];
  const listeners = [];
  const fmt = (n) => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const round = (x) => Math.round(x * 100) / 100;

  function read(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }
  function write(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* storage unavailable */ }
  }

  let balance = (() => {
    const saved = Number(read(KEY.balance, read(OLD_KEY, START)));
    return Number.isFinite(saved) && saved >= 0 ? saved : START;
  })();
  let deposits = (() => {
    try { return JSON.parse(read(KEY.deposits, '[]')).slice(0, 5); } catch (e) { return []; }
  })();

  function emit() { listeners.forEach((fn) => fn(balance)); }
  function save() {
    write(KEY.balance, String(balance));
    write(KEY.deposits, JSON.stringify(deposits));
  }
  function set(v) {
    balance = round(Math.max(0, v));
    save();
    emit();
    return balance;
  }

  // keep tabs in sync
  window.addEventListener('storage', (e) => {
    if (e.key === KEY.balance && e.newValue !== null) {
      const v = Number(e.newValue);
      if (Number.isFinite(v)) { balance = v; emit(); }
    }
    if (e.key === KEY.deposits) {
      try { deposits = JSON.parse(e.newValue || '[]'); } catch (err) { /* ignore */ }
    }
  });

  // ---------- deposit window (built on first use) ----------
  let dlg = null;
  let choice = 0;
  let resolver = null;

  function build() {
    dlg = document.createElement('dialog');
    dlg.className = 'wl-modal';
    dlg.setAttribute('aria-labelledby', 'wl-title');
    dlg.innerHTML = `
      <form method="dialog" class="wl-form">
        <button class="wl-x" value="cancel" aria-label="Close">✕</button>
        <div class="wl-icon">🪙</div>
        <h2 id="wl-title">Add free coins</h2>
        <p class="wl-note">For entertainment only. Coins are free: nothing is bought or charged, and coins have no cash value.</p>
        <div class="wl-balance">Your coins <b data-wl-balance></b></div>
        ${window.ArcadeAds ? `<div class="wl-ad">
          <button type="button" class="wl-ad-btn" data-wl-ad>📺 Watch an ad <b>+${window.ArcadeAds.CONFIG.reward.toLocaleString('en-US')} coins</b></button>
          <span class="wl-ad-info" aria-live="polite"></span>
        </div>
        <div class="wl-or"><span>or add coins</span></div>` : ''}
        <div class="wl-amounts">${PRESETS.map((a) => `<button type="button" data-amount="${a}"${a === DEPOSIT_MAX ? ' class="wl-max"' : ''}>${a.toLocaleString('en-US')}</button>`).join('')}</div>
        <label class="wl-custom">Other amount
          <input type="number" inputmode="decimal" min="1" max="${DEPOSIT_MAX}" step="1" placeholder="1 – ${DEPOSIT_MAX.toLocaleString('en-US')}" />
        </label>
        <p class="wl-error" hidden></p>
        <div class="wl-actions">
          <button value="cancel" class="wl-btn ghost">Close</button>
          <button type="button" class="wl-btn primary" data-wl-ok>Add coins</button>
        </div>
        <div class="wl-history">
          <div class="wl-history-title">Recently added</div>
          <ul></ul>
        </div>
      </form>`;
    document.body.appendChild(dlg);
    const input = dlg.querySelector('input');
    dlg.querySelectorAll('[data-amount]').forEach((b) =>
      b.addEventListener('click', () => {
        choice = Number(b.dataset.amount);
        input.value = '';
        hideError();
        dlg.querySelectorAll('[data-amount]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      })
    );
    input.addEventListener('input', () => {
      choice = 0;
      dlg.querySelectorAll('[data-amount]').forEach((x) => x.setAttribute('aria-pressed', 'false'));
    });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); confirm(); } });
    dlg.querySelector('[data-wl-ok]').addEventListener('click', confirm);
    dlg.addEventListener('close', () => {
      if (resolver) { resolver(null); resolver = null; }
    });
    mountBalance(dlg.querySelector('[data-wl-balance]'));
    const adBtn = dlg.querySelector('[data-wl-ad]');
    if (adBtn) adBtn.addEventListener('click', watchAd);
  }

  // ---------- rewarded ad (arcade/ads.js) ----------
  let adTicker = null;
  function paintAd() {
    const btn = dlg && dlg.querySelector('[data-wl-ad]');
    if (!btn) return;
    const s = window.ArcadeAds.status();
    btn.disabled = !s.ok;
    dlg.querySelector('.wl-ad-info').textContent = s.ok ? `${s.left} ad${s.left === 1 ? '' : 's'} left today` : s.reason;
  }
  async function watchAd() {
    const btn = dlg.querySelector('[data-wl-ad]');
    btn.disabled = true;
    const coins = await window.ArcadeAds.showRewarded();
    paintAd();
    if (!coins) return showError('No coins this time — the ad was skipped.');
    hideError();
    deposits = [{ amount: coins, at: Date.now(), src: 'ad' }].concat(deposits).slice(0, 5);
    set(balance + coins);
    const r = resolver;
    resolver = null;
    dlg.close();
    if (r) r(coins);
  }

  function showError(msg) {
    const el = dlg.querySelector('.wl-error');
    el.textContent = msg;
    el.hidden = false;
  }
  function hideError() { dlg.querySelector('.wl-error').hidden = true; }

  function renderHistory() {
    const ul = dlg.querySelector('.wl-history ul');
    ul.innerHTML = deposits.length
      ? deposits.map((d) => `<li><span>${new Date(d.at).toLocaleString()}${d.src === 'ad' ? ' · ad' : ''}</span><b>+${fmt(d.amount)}</b></li>`).join('')
      : '<li class="empty">None yet</li>';
  }

  function confirm() {
    const typed = dlg.querySelector('input').value.trim();
    const amount = typed ? Number(typed) : choice;
    if (!Number.isFinite(amount) || amount <= 0) return showError('Pick an amount or type one.');
    if (amount > DEPOSIT_MAX) return showError(`The most you can add at once is ${fmt(DEPOSIT_MAX)}.`);
    const value = round(amount);
    deposits = [{ amount: value, at: Date.now() }].concat(deposits).slice(0, 5);
    set(balance + value);
    const r = resolver;
    resolver = null;
    dlg.close();
    if (r) r(value);
  }

  function openDeposit(note) {
    if (!dlg) build();
    choice = 0;
    dlg.querySelector('input').value = '';
    dlg.querySelectorAll('[data-amount]').forEach((x) => x.setAttribute('aria-pressed', 'false'));
    if (note) showError(note);
    else hideError();
    renderHistory();
    if (!dlg.open) dlg.showModal();
    if (window.ArcadeAds) { paintAd(); clearInterval(adTicker); adTicker = setInterval(() => (dlg.open ? paintAd() : clearInterval(adTicker)), 1000); }
    return new Promise((resolve) => { resolver = resolve; });
  }

  function mountBalance(el) {
    const paint = () => (el.textContent = fmt(balance));
    paint();
    listeners.push(paint);
  }

  window.Wallet = {
    DEPOSIT_MAX,
    fmt,
    balance: () => balance,
    set,
    add: (v) => set(balance + v),
    onChange: (fn) => listeners.push(fn),
    openDeposit,
    mountBalance,
  };
})();
