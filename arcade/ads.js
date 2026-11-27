/*
 * Rewarded ads: "watch an ad, get free coins".
 *
 * Right now the provider is 'demo': a clearly labelled placeholder that plays a 15-second countdown
 * instead of a real ad, so the whole flow can be tested. To go live, pick an ad network whose policy
 * allows free casino-style games, then replace showDemo() with that network's rewarded-ad call
 * (keep the same promise: resolve true only when the player earned the reward).
 *
 * Coins from ads are still free play coins: no cash value, no prizes, no cash-out.
 */
(function () {
  'use strict';
  const CONFIG = {
    provider: 'demo', // 'demo' until a real ad network is connected
    reward: 5000, // coins per completed ad
    dailyLimit: 20, // completed ads per day
    cooldownSec: 20, // wait between ads
    demoSeconds: 15,
  };
  const KEY = 'arcade.ads';
  const today = () => new Date().toISOString().slice(0, 10);
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || '{}');
      return d.day === today() ? d : { day: today(), count: 0, last: d.last || 0 };
    } catch (e) { return { day: today(), count: 0, last: 0 }; }
  }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* storage blocked */ } }

  /** {ok, reason, left, waitSec} — whether an ad can be shown now. */
  function status() {
    const d = load();
    const left = Math.max(0, CONFIG.dailyLimit - d.count);
    const waitSec = Math.max(0, Math.ceil(CONFIG.cooldownSec - (Date.now() - d.last) / 1000));
    if (!left) return { ok: false, left, waitSec: 0, reason: 'Daily ad limit reached — come back tomorrow.' };
    if (waitSec) return { ok: false, left, waitSec, reason: `Next ad in ${waitSec}s` };
    return { ok: true, left, waitSec: 0, reason: '' };
  }

  // personalised ads only with consent (see arcade/gate.js)
  const personalised = () => { try { return localStorage.getItem('arcade.consent') === 'all'; } catch (e) { return false; } };

  function showDemo() {
    return new Promise((resolve) => {
      const dlg = document.createElement('dialog');
      dlg.className = 'ad-modal';
      dlg.setAttribute('aria-label', 'Advertisement');
      dlg.innerHTML = `
        <div class="ad-top"><span class="ad-tag">Ad</span><span class="ad-timer" aria-live="polite"></span>
          <button type="button" class="ad-close" aria-label="Close ad" hidden>✕</button></div>
        <div class="ad-body">
          <div class="ad-icon">📺</div>
          <h2>Ad placeholder</h2>
          <p>A real video ad from your ad network will play here once one is connected.
          ${personalised() ? 'Personalised ads allowed.' : 'Non-personalised ads only (no consent given).'}</p>
          <div class="ad-bar"><i></i></div>
        </div>
        <p class="ad-foot">Watch to the end to get <b>${CONFIG.reward.toLocaleString('en-US')}</b> free coins.
          <button type="button" class="ad-skip">Skip (no coins)</button></p>`;
      document.body.appendChild(dlg);
      dlg.showModal();
      const total = CONFIG.demoSeconds;
      const t0 = Date.now();
      let done = false;
      const timer = setInterval(() => {
        const left = Math.max(0, total - Math.floor((Date.now() - t0) / 1000));
        dlg.querySelector('.ad-timer').textContent = left ? `Reward in ${left}s` : 'Reward earned';
        dlg.querySelector('.ad-bar i').style.width = Math.min(100, ((Date.now() - t0) / 1000 / total) * 100) + '%';
        if (!left && !done) { done = true; dlg.querySelector('.ad-close').hidden = false; dlg.querySelector('.ad-skip').hidden = true; }
      }, 200);
      const finish = (earned) => { clearInterval(timer); dlg.close(); dlg.remove(); resolve(earned); };
      const skip = dlg.querySelector('.ad-skip');
      dlg.querySelector('.ad-close').addEventListener('click', () => finish(done));
      skip.addEventListener('click', () => finish(false));
      dlg.addEventListener('cancel', (e) => { e.preventDefault(); finish(done); });
    });
  }

  /** Show a rewarded ad. Resolves with the coins earned (0 if skipped or not allowed). */
  async function showRewarded() {
    const s = status();
    if (!s.ok) return 0;
    let earned = false;
    if (CONFIG.provider === 'demo') earned = await showDemo();
    // else: call the real ad network's rewarded ad here and set `earned` when it reports a completed view
    if (!earned) return 0;
    const d = load();
    d.count += 1;
    d.last = Date.now();
    save(d);
    return CONFIG.reward;
  }

  window.ArcadeAds = { CONFIG, status, showRewarded };
})();
