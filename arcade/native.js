/*
 * Android app (Capacitor) extras. Does nothing on the website.
 *  - Android back button: closes an open window, else goes back to the lobby, else leaves the app
 *  - one-time age confirmation (Google Play expects it for simulated casino-style games)
 */
(function () {
  'use strict';
  const C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  const App = C.Plugins && C.Plugins.App;
  document.documentElement.classList.add('native-app');
  const inLobby = () => /(^|\/)(index\.html)?$/.test(location.pathname);

  if (App) {
    App.addListener('backButton', () => {
      if (document.getElementById('age-gate')) return; // the age question must be answered
      const dlg = document.querySelector('dialog[open]');
      if (dlg) { dlg.close(); return; }
      const ann = document.getElementById('announce');
      if (ann && !ann.hidden) { ann.click(); return; }
      if (inLobby()) App.exitApp();
      else location.href = 'index.html';
    });
  }

  // ---------- age confirmation (app only, once) ----------
  const KEY = 'arcade.age18';
  let ok = false;
  try { ok = localStorage.getItem(KEY) === 'yes'; } catch (e) { /* storage blocked */ }
  if (ok) return;
  function show() {
    // a <dialog> opened last sits above every other window (the welcome note, cookie banner…)
    const dlg = document.createElement('dialog');
    dlg.id = 'age-gate';
    dlg.style.cssText = 'border:0;padding:0;margin:auto;background:transparent;max-width:100vw;max-height:100vh;width:100vw;height:100dvh;font-family:system-ui,sans-serif;color:#fff';
    dlg.innerHTML = `<div style="position:fixed;inset:0;display:grid;place-items:center;padding:20px;background:rgba(5,6,10,.96)"><div style="width:min(380px,100%);padding:26px 22px;border-radius:24px;text-align:center;background:radial-gradient(120% 80% at 50% 0%,#2a2350,#0d1017 70%);box-shadow:0 0 0 2px rgba(255,255,255,.08),0 30px 80px rgba(0,0,0,.6)">
        <div style="font-size:44px;line-height:1">🎰</div>
        <h2 style="margin:10px 0 8px;font-size:22px">Are you 18 or older?</h2>
        <p style="margin:0 0 18px;font-size:14px;line-height:1.5;color:#c7cdda">Nebula Arcade has casino-style games for entertainment only. Coins are free, have no cash value and can't be bought or cashed out. There are no real-money prizes.</p>
        <button id="age-yes" type="button" style="width:100%;min-height:52px;border:0;border-radius:16px;font-size:17px;font-weight:800;color:#fff;background:linear-gradient(180deg,#4ade80,#16a34a);box-shadow:0 5px 0 #14532d">I'm 18 or older</button>
        <button id="age-no" type="button" style="width:100%;min-height:44px;margin-top:12px;border:0;border-radius:14px;font-size:15px;font-weight:700;color:#c7cdda;background:rgba(255,255,255,.07)">I'm under 18 — exit</button>
      </div></div>`;
    document.body.appendChild(dlg);
    dlg.addEventListener('cancel', (e) => e.preventDefault());
    dlg.showModal();
    dlg.querySelector('#age-yes').addEventListener('click', () => { try { localStorage.setItem(KEY, 'yes'); } catch (e) { /* ignore */ } dlg.close(); dlg.remove(); });
    dlg.querySelector('#age-no').addEventListener('click', () => { if (App) App.exitApp(); });
  }
  // open after the page's own windows so it is on top of them
  window.addEventListener('load', () => setTimeout(show, 120));
})();
