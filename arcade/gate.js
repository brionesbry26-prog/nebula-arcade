/*
 * Welcome note, entertainment notice and cookie consent — loaded on every page.
 * Saved in localStorage: arcade.welcome = '1', arcade.consent = 'all' | 'essential'.
 */
(function () {
  'use strict';
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } };

  // one-time welcome note (no age gate: this is a game, not gambling)
  function welcome(done) {
    if (get('arcade.welcome') === '1') return done();
    const dlg = document.createElement('dialog');
    dlg.className = 'modal gate';
    dlg.innerHTML = `
      <div class="modal-icon">🎮</div>
      <h2>Welcome to Nebula Arcade</h2>
      <p>Free arcade and casino-style games <b>for fun</b>. You play with free coins that have no cash value:
      nothing to buy, nothing to win in real life and nothing to cash out. You start with <b>10,000 free coins</b>, and when they run out you can watch an ad for more.</p>
      <div class="modal-actions"><button type="button" class="btn primary" data-ok>Let's play</button></div>
      <p class="gate-small">See our <a href="privacy.html">Privacy Policy</a>.</p>`;
    document.body.appendChild(dlg);
    const close = () => { set('arcade.welcome', '1'); dlg.close(); dlg.remove(); done(); };
    dlg.querySelector('[data-ok]').addEventListener('click', close);
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
    dlg.showModal();
  }

  function consentBanner(force) {
    if (!force && get('arcade.consent')) return;
    document.querySelector('.consent')?.remove();
    const bar = document.createElement('div');
    bar.className = 'consent';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Cookie choices');
    bar.innerHTML = `
      <p>We save your coins and progress in this browser (needed for the games). If ads are switched on, our ad partner may use cookies
      to show and measure ads. <a href="privacy.html">Privacy Policy</a></p>
      <div class="consent-actions">
        <button type="button" class="btn ghost" data-consent="essential">Essential only</button>
        <button type="button" class="btn primary" data-consent="all">Accept all</button>
      </div>`;
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-consent]');
      if (!b) return;
      set('arcade.consent', b.dataset.consent);
      bar.remove();
    });
    document.body.appendChild(bar);
  }

  function footerLinks() {
    document.querySelectorAll('.fine, .foot p').forEach((p) => {
      if (p.querySelector('.legal')) return;
      p.insertAdjacentHTML('beforeend', ' <span class="legal">· <a href="privacy.html">Privacy</a> · <button type="button" class="link-btn" data-cookies>Cookie settings</button></span>');
    });
    document.addEventListener('click', (e) => { if (e.target.closest('[data-cookies]')) consentBanner(true); });
  }

  function start() {
    if (document.body.dataset.noGate !== undefined) { footerLinks(); return; }
    welcome(() => consentBanner(false));
    footerLinks();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
  // footers on the game pages are added by script after load
  window.addEventListener('load', footerLinks);
  window.ArcadeGate = { cookieSettings: () => consentBanner(true) };
})();
