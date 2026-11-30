/*
 * Shared free-coin wallet for the lobby and every game.
 * Every new player starts with 10,000 free coins. There is no way to add coins by hand:
 * when a player runs out (under LOW coins, or not enough for the bet they want), they can watch
 * an ad for more coins (arcade/ads.js). Coins are for entertainment only: no cash value, no cash-out.
 *
 *   Wallet.balance()               current balance
 *   Wallet.set(v) / Wallet.add(v)  change it (saves + notifies)
 *   Wallet.onChange(fn)            fn(balance) after any change, including other tabs
 *   Wallet.openDeposit(note?, need?)  opens the "Get coins" window; resolves with coins earned or null
 *   Wallet.mountBalance(el)        keeps el's text in sync with the balance
 */
(function () {
  'use strict';
  const KEY = { balance: 'arcade.balance', rewards: 'arcade.deposits' };
  const START = 10000;
  const LOW = 100; // ads unlock below this many coins
  const listeners = [];
  const fmt = (n) => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const round = (x) => Math.round(x * 100) / 100;
  const read = (k, f) => { try { const v = localStorage.getItem(k); return v === null ? f : v; } catch (e) { return f; } };
  const write = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } };

  let balance = (() => {
    const saved = Number(read(KEY.balance, START));
    return Number.isFinite(saved) && saved >= 0 ? saved : START;
  })();
  if (read(KEY.balance, null) === null) write(KEY.balance, String(START)); // welcome coins
  let rewards = (() => { try { return JSON.parse(read(KEY.rewards, '[]')).filter((r) => r.src === 'ad').slice(0, 5); } catch (e) { return []; } })();

  const emit = () => listeners.forEach((fn) => fn(balance));
  function set(v) {
    balance = round(Math.max(0, v));
    write(KEY.balance, String(balance));
    write(KEY.rewards, JSON.stringify(rewards));
    emit();
    return balance;
  }
  window.addEventListener('storage', (e) => {
    if (e.key === KEY.balance && e.newValue !== null) { const v = Number(e.newValue); if (Number.isFinite(v)) { balance = v; emit(); } }
    if (e.key === KEY.rewards) { try { rewards = JSON.parse(e.newValue || '[]'); } catch (err) { /* ignore */ } }
  });

  // ---------- "Get coins" window (built on first use) ----------
  let dlg = null, resolver = null, need = 0, ticker = null;
  const canWatch = () => balance < LOW || (need > 0 && balance < need);

  function build() {
    dlg = document.createElement('dialog');
    dlg.className = 'wl-modal';
    dlg.setAttribute('aria-labelledby', 'wl-title');
    dlg.innerHTML = `
      <form method="dialog" class="wl-form">
        <button class="wl-x" value="cancel" aria-label="Close">✕</button>
        <div class="wl-icon">🪙</div>
        <h2 id="wl-title">Get more coins</h2>
        <p class="wl-note">Every player starts with ${START.toLocaleString('en-US')} free coins. When you run out, watch a short ad for more.
        For entertainment only: coins have no cash value.</p>
        <div class="wl-balance">Your coins <b data-wl-balance></b></div>
        <p class="wl-error" hidden></p>
        <div class="wl-ad">
          <button type="button" class="wl-ad-btn" data-wl-ad>📺 Watch an ad <b></b></button>
          <span class="wl-ad-info" aria-live="polite"></span>
        </div>
        <div class="wl-actions"><button value="cancel" class="wl-btn ghost">Close</button></div>
        <div class="wl-history"><div class="wl-history-title">Recent rewards</div><ul></ul></div>
      </form>`;
    document.body.appendChild(dlg);
    dlg.querySelector('[data-wl-ad]').addEventListener('click', watchAd);
    dlg.addEventListener('close', () => { clearInterval(ticker); if (resolver) { resolver(null); resolver = null; } });
    mountBalance(dlg.querySelector('[data-wl-balance]'));
  }
  const showError = (m) => { const e = dlg.querySelector('.wl-error'); e.textContent = m; e.hidden = false; };
  const hideError = () => { dlg.querySelector('.wl-error').hidden = true; };

  function paint() {
    const btn = dlg.querySelector('[data-wl-ad]');
    const info = dlg.querySelector('.wl-ad-info');
    const ads = window.ArcadeAds;
    if (!ads) { btn.disabled = true; info.textContent = 'Ads are not available right now.'; return; }
    btn.querySelector('b').textContent = '+' + ads.CONFIG.reward.toLocaleString('en-US') + ' coins';
    if (!canWatch()) {
      btn.disabled = true;
      info.textContent = `You still have coins to play with. Ads unlock when you have fewer than ${LOW} coins.`;
      return;
    }
    const s = ads.status();
    btn.disabled = !s.ok;
    info.textContent = s.ok ? `${s.left} ad${s.left === 1 ? '' : 's'} left today` : s.reason;
  }
  function renderRewards() {
    dlg.querySelector('.wl-history ul').innerHTML = rewards.length
      ? rewards.map((r) => `<li><span>${new Date(r.at).toLocaleString()} · ad</span><b>+${fmt(r.amount)}</b></li>`).join('')
      : '<li class="empty">None yet</li>';
  }
  async function watchAd() {
    if (!canWatch() || !window.ArcadeAds) return;
    dlg.querySelector('[data-wl-ad]').disabled = true;
    const coins = await window.ArcadeAds.showRewarded();
    paint();
    if (!coins) return showError('No coins this time: the ad was skipped.');
    hideError();
    rewards = [{ amount: coins, at: Date.now(), src: 'ad' }].concat(rewards).slice(0, 5);
    set(balance + coins);
    const r = resolver;
    resolver = null;
    dlg.close();
    if (r) r(coins);
  }

  function openDeposit(note, needCoins = 0) {
    if (!dlg) build();
    need = needCoins;
    if (note) showError(note); else hideError();
    renderRewards();
    paint();
    if (!dlg.open) dlg.showModal();
    clearInterval(ticker);
    ticker = setInterval(paint, 1000);
    return new Promise((resolve) => { resolver = resolve; });
  }

  function mountBalance(el) {
    const p = () => (el.textContent = fmt(balance));
    p();
    listeners.push(p);
  }

  window.Wallet = { START, LOW, fmt, balance: () => balance, set, add: (v) => set(balance + v), onChange: (fn) => listeners.push(fn), openDeposit, getCoins: openDeposit, mountBalance };
})();
