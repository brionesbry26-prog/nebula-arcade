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
  // In the Android app (Capacitor) the AdMob plugin is present, so real rewarded videos are used there.
  const NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const ADMOB = NATIVE && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob;
  const CONFIG = {
    provider: ADMOB ? 'admob' : 'demo', // website: demo placeholder; Android app: AdMob
    // AdMob rewarded ad unit. This is Google's TEST unit (always shows test ads, safe to tap).
    // Replace with your own unit ID from AdMob and set testing: false before publishing.
    admobRewardedId: 'ca-app-pub-3940256099942544/5224354917',
    testing: true,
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

  // ---------- AdMob (Android app) ----------
  let admobReady = null;
  function admobInit() {
    if (!admobReady) {
      admobReady = (async () => {
        await ADMOB.initialize({ initializeForTesting: CONFIG.testing });
        // Google's consent form (EU/UK); shows only where it is required
        try {
          let info = await ADMOB.requestConsentInfo();
          if (info.isConsentFormAvailable && info.status === 'REQUIRED') info = await ADMOB.showConsentForm();
        } catch (e) { /* consent service unavailable: ads may be limited */ }
      })().catch((e) => { admobReady = null; throw e; });
    }
    return admobReady;
  }
  // keep one ad loaded ahead of time so the button opens it straight away
  let prepared = null;
  function preload() {
    if (!prepared) {
      prepared = admobInit()
        .then(() => ADMOB.prepareRewardVideoAd({ adId: CONFIG.admobRewardedId, isTesting: CONFIG.testing, npa: !personalised() }))
        .catch((e) => { prepared = null; throw e; });
    }
    return prepared;
  }
  function loadingOverlay() {
    // a <dialog> so it sits above the "Get more coins" window
    const o = document.createElement('dialog');
    o.setAttribute('aria-label', 'Loading ad');
    o.style.cssText = 'border:0;padding:0;margin:auto;width:100vw;height:100dvh;max-width:100vw;max-height:100vh;background:rgba(5,6,10,.78);color:#fff;font:700 15px system-ui';
    o.innerHTML = '<div style="height:100%;display:grid;place-items:center"><div style="display:grid;justify-items:center;gap:12px"><i style="width:38px;height:38px;border-radius:50%;border:4px solid rgba(255,255,255,.25);border-top-color:#fff;animation:ad-spin .8s linear infinite"></i>Loading ad…</div></div><style>@keyframes ad-spin{to{transform:rotate(360deg)}}</style>';
    o.addEventListener('cancel', (e) => e.preventDefault());
    document.body.appendChild(o);
    o.showModal();
    return { remove() { if (o.open) o.close(); o.remove(); } };
  }
  function showAdmob() {
    return new Promise(async (resolve) => {
      let earned = false, settled = false;
      const handles = [];
      const overlay = loadingOverlay();
      const done = (v) => {
        if (settled) return;
        settled = true;
        overlay.remove();
        handles.forEach((h) => h.remove && h.remove());
        resolve(v);
        prepared = null;
        setTimeout(() => preload().catch(() => {}), 1500); // get the next one ready
      };
      try {
        handles.push(await ADMOB.addListener('onRewardedVideoAdReward', () => { earned = true; }));
        handles.push(await ADMOB.addListener('onRewardedVideoAdShowed', () => overlay.remove()));
        handles.push(await ADMOB.addListener('onRewardedVideoAdDismissed', () => done(earned)));
        handles.push(await ADMOB.addListener('onRewardedVideoAdFailedToShow', () => { noAd(); done(false); }));
        await Promise.race([preload(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 30000))]);
        await ADMOB.showRewardVideoAd();
      } catch (e) {
        noAd();
        done(false);
      }
    });
  }
  function noAd() {
    const t = document.createElement('div');
    t.className = 'ad-toast';
    t.textContent = 'No ad available right now. Check your connection and try again in a minute.';
    t.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:99;padding:10px 16px;border-radius:12px;background:#1f2533;color:#fff;font:600 13px system-ui;box-shadow:0 10px 30px rgba(0,0,0,.5);max-width:90vw;text-align:center';
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 3500);
  }

  /** Show a rewarded ad. Resolves with the coins earned (0 if skipped or not allowed). */
  async function showRewarded() {
    const s = status();
    if (!s.ok) return 0;
    let earned = false;
    if (CONFIG.provider === 'admob') earned = await showAdmob();
    else earned = await showDemo();
    if (!earned) return 0;
    const d = load();
    d.count += 1;
    d.last = Date.now();
    save(d);
    return CONFIG.reward;
  }

  // warm up: start AdMob, and load an ad early if the player is running low on coins
  if (ADMOB) {
    admobInit().catch(() => {});
    setTimeout(() => { if (window.Wallet && Wallet.balance() < 1000) preload().catch(() => {}); }, 3000);
  }
  window.ArcadeAds = { CONFIG, status, showRewarded };
})();
