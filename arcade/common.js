/*
 * Helpers for the non-slot arcade games (Plinko, Hi-Lo): page chrome, sound + music, saving,
 * history, rules and coin checks. Uses the shared wallet (wallet.js) and styles (base.css).
 */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function page(opt) {
    const KEY = 'arcade.game.' + opt.id;
    const data = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } })();
    data.settings = Object.assign({ sound: true, music: true }, data.settings || {});
    data.history = data.history || [];
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* storage blocked */ } };

    document.title = opt.name + ' — Nebula Arcade';
    document.documentElement.style.setProperty('--accent', opt.accent);
    document.documentElement.style.setProperty('--accent-2', opt.accent2 || '#2dd4bf');
    const header = document.createElement('header');
    header.className = 'topbar';
    header.innerHTML = `
      <a class="icon-btn back" href="index.html" aria-label="Back to lobby" title="Lobby">←</a>
      <div class="title"><h1>${esc(opt.name)}</h1><p>${esc(opt.tagline)}</p></div>
      <div class="tools">
        <button id="btn-rules" class="icon-btn" type="button" title="Rules" aria-label="Rules">?</button>
        <button id="btn-history" class="icon-btn" type="button" title="History" aria-label="History">≡</button>
        <button id="btn-sound" class="icon-btn" type="button"></button>
        <button id="btn-music" class="icon-btn" type="button"></button>
      </div>
      <div class="coins"><span class="coins-label">Coins</span><b id="balance">0.00</b>
        <button id="btn-deposit" class="coins-add" type="button" aria-label="Get more coins" title="Get more coins">+</button></div>`;
    document.body.prepend(header);
    document.body.insertAdjacentHTML('beforeend', `
      <p class="fine">For entertainment only. Coins are free, have no cash value and can't be bought or cashed out. Progress is saved in this browser.</p>
      <div id="confetti" class="confetti" aria-hidden="true"></div>
      <dialog id="rules" class="sheet"><form method="dialog"><button class="close" aria-label="Close">✕</button></form><div id="rules-body"></div></dialog>
      <dialog id="history" class="sheet"><form method="dialog"><button class="close" aria-label="Close">✕</button></form><div id="history-body"></div></dialog>`);

    // ---------- loading splash + mascot (arcade/mascot.js, if loaded) ----------
    let mascot = { react() {} };
    if (window.Mascot) {
      document.body.insertAdjacentHTML('beforeend', `<div id="page-mascot" class="page-mascot" aria-hidden="true"></div>
        <div id="splash" class="splash" role="status" aria-label="Loading ${esc(opt.name)}"><div class="splash-inner">
          <div id="splash-mascot" class="splash-mascot"></div><h2>${esc(opt.name)}</h2>
          <div class="splash-max">${opt.maxWin ? `WIN UP TO <b>${opt.maxWin.toLocaleString('en-US')}×</b>` : ''}</div>
          <div class="splash-bar"><i></i></div><p>${esc(opt.tagline)}</p></div></div>`);
      mascot = Mascot.mount($('page-mascot'), opt.mascot || opt.id);
      Mascot.mount($('splash-mascot'), opt.mascot || opt.id);
      setTimeout(() => { $('splash').classList.add('gone'); setTimeout(() => $('splash').remove(), 600); }, 1500);
    }

    // ---------- audio: generated in the browser (arcade/sound.js), no audio files ----------
    const snd = ArcadeSound.create({ sound: () => data.settings.sound, music: () => data.settings.music, musicRate: opt.musicRate || 1 });
    const sample = (name, o) => snd.play(name, o);
    const tone = (f, at, dur, type, vol) => snd.tone(f, at, dur, type, vol);

    function paintTools() {
      const sb = $('btn-sound'), mb = $('btn-music');
      sb.textContent = data.settings.sound ? '🔊' : '🔇'; sb.title = sb.ariaLabel = 'Sound ' + (data.settings.sound ? 'on' : 'off');
      mb.textContent = '♫'; mb.classList.toggle('off', !data.settings.music); mb.title = mb.ariaLabel = 'Music ' + (data.settings.music ? 'on' : 'off');
    }
    $('btn-sound').addEventListener('click', () => { data.settings.sound = !data.settings.sound; paintTools(); save(); });
    $('btn-music').addEventListener('click', () => { data.settings.music = !data.settings.music; if (data.settings.music) snd.startMusic(); else snd.stopMusic(); paintTools(); save(); });
    paintTools();

    // ---------- coins ----------
    Wallet.mountBalance($('balance'));
    $('btn-deposit').addEventListener('click', async () => { const v = await Wallet.openDeposit(); if (v) sample('coins', { maxDur: 1.5 }); });
    async function needCoins(amount) {
      if (Wallet.balance() >= amount) return true;
      await Wallet.openDeposit(`You need ${fmt(amount)} coins for that, but you have ${fmt(Wallet.balance())}. Watch an ad for more coins.`, amount);
      return Wallet.balance() >= amount;
    }

    // ---------- history & rules ----------
    function record(entry) {
      mascot.react(entry.win >= entry.bet * 10 ? 'big' : entry.win > entry.bet ? 'win' : entry.win > 0 ? 'idle' : 'lose');
      data.history.unshift(Object.assign({ at: Date.now() }, entry)); data.history = data.history.slice(0, 50); save();
    }
    $('btn-history').addEventListener('click', () => {
      const rows = data.history.map((h) => `<tr><td>${new Date(h.at).toLocaleString()}</td><td>${esc(h.detail || '')}</td><td class="num">${fmt(h.bet)}</td><td class="num ${h.win > 0 ? 'pos' : ''}">${fmt(h.win)}</td></tr>`).join('');
      $('history-body').innerHTML = `<h2>History</h2><p>Your last ${data.history.length} rounds in ${esc(opt.name)}, saved in this browser.</p>
        ${rows ? `<div class="table-scroll"><table><thead><tr><th>When</th><th>Result</th><th class="num">Bet</th><th class="num">Win</th></tr></thead><tbody>${rows}</tbody></table></div><p><button id="clear-history" class="btn-secondary small" type="button">Clear history</button></p>` : '<p>No rounds yet.</p>'}`;
      $('history').showModal();
      const c = $('clear-history');
      if (c) c.addEventListener('click', () => { data.history = []; save(); $('history').close(); });
    });
    $('btn-rules').addEventListener('click', () => {
      $('rules-body').innerHTML = `<h2>${esc(opt.name)} — Rules</h2>${opt.rules()}
        <h3>Good to know</h3><ul><li>This game is for entertainment only. Coins are free and have no cash value; nothing can be bought or cashed out.</li>
        <li>Everyone starts with 10,000 free coins. When you run low, tap <b>+</b> next to your coins to watch an ad for more. Your coins, settings and history are saved in this browser.</li></ul>`;
      $('rules').showModal();
    });

    function confetti(n) {
      const box = $('confetti');
      const colors = [opt.accent, opt.accent2 || '#2dd4bf', '#ffffff', '#f5b941'];
      for (let i = 0; i < n; i++) {
        const p = document.createElement('i');
        p.style.left = Math.random() * 100 + 'vw';
        p.style.background = colors[i % colors.length];
        p.style.setProperty('--t', 1.8 + Math.random() * 2 + 's');
        p.style.setProperty('--delay', Math.random() * 0.6 + 's');
        p.style.setProperty('--dx', (Math.random() - 0.5) * 180 + 'px');
        p.style.setProperty('--rot', (Math.random() - 0.5) * 1080 + 'deg');
        box.appendChild(p);
      }
      setTimeout(() => box.replaceChildren(), 4500);
    }

    return { data, save, fmt, esc, $, sample, tone, needCoins, record, confetti, mascot };
  }

  window.Arcade = { page, fmt, esc };
})();
