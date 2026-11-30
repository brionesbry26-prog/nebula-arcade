/*
 * Nebula Arcade game shell — one screen that runs any engine in games/*.js.
 * The engine produces results as a list of animation events; the shell plays them, handles the
 * wallet, bets, buys, autoplay, sound/music, rules, history and saves everything in localStorage.
 */
(() => {
  'use strict';
  const K = window.SlotKit;
  const params = new URLSearchParams(location.search);
  const G = (window.ArcadeGames || {})[params.get('g')];
  if (!G) { document.body.innerHTML = '<p style="color:#fff;padding:20px">Game not found. <a href="index.html" style="color:#57e3ff">Back to lobby</a></p>'; return; }
  if (window.ArcadeSuperBuy) ArcadeSuperBuy.ensure(G);

  const BETS = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
  G.bets = BETS;
  const SPEEDS = [{ name: 'Normal', f: 1 }, { name: 'Quick', f: 0.6 }, { name: 'Turbo', f: 0.3 }];
  const SAVE_KEY = 'arcade.game.' + G.id;
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- saved state ----------
  const saved = (() => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); } catch (e) { return {}; } })();
  const st = {
    betIndex: Math.min(BETS.length - 1, saved.settings?.betIndex ?? 3),
    mode: saved.settings?.mode || (G.modes ? G.modes[0].id : null),
    ante: !!saved.settings?.ante && !!G.ante,
    speed: saved.settings?.speed || 0,
    sound: saved.settings?.sound !== false,
    music: saved.settings?.music !== false,
    persist: saved.persist || {},
    history: saved.history || [],
    session: null, // { s, bet, mode, ante }
    busy: false,
    shownRemaining: 0,
    auto: { left: 0, stop: false, skip: true, stopOnFeature: false },
  };
  function save() {
    const data = {
      settings: { betIndex: st.betIndex, mode: st.mode, ante: st.ante, speed: st.speed, sound: st.sound, music: st.music },
      persist: st.persist,
      history: st.history.slice(0, 40),
      session: st.session,
    };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) { /* storage full or blocked */ }
  }
  const bet = () => (st.session ? st.session.bet : G.bets[st.betIndex]);
  const spinCost = () => K.round2(G.bets[st.betIndex] * (st.ante && G.ante ? G.ante.cost : 1));
  const speed = () => SPEEDS[st.speed].f;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms * speed()));
  const raw = (ms) => new Promise((r) => setTimeout(r, ms));
  const autoOn = () => st.auto.left > 0;
  const ctx = () => ({ bet: bet(), rng: Math.random, mode: st.session ? st.session.mode : st.mode, ante: st.session ? st.session.ante : st.ante, persist: st.persist });

  // ---------- page ----------
  const th = G.theme;
  document.title = G.name + ' — Nebula Arcade';
  document.documentElement.style.setProperty('--edge', th.edge);
  document.documentElement.style.setProperty('--edge2', th.edge2);
    document.documentElement.style.setProperty('--aspect', G.cols / G.rows);
  document.body.innerHTML = `
  <header class="topbar">
    <a class="icon-btn back" href="index.html" aria-label="Back to lobby" title="Lobby">←</a>
    <div class="title"></div>
    <div class="tools">
      <button id="btn-rules" class="icon-btn" type="button" title="Rules" aria-label="Rules">?</button>
      <button id="btn-history" class="icon-btn" type="button" title="History" aria-label="History">≡</button>
      <button id="btn-sound" class="icon-btn" type="button"></button>
      <button id="btn-music" class="icon-btn" type="button"></button>
      <button id="btn-speed" class="pill-btn" type="button"></button>
    </div>
    <div class="coins"><span class="coins-label">Coins</span><b id="balance">0.00</b>
      <button id="btn-deposit" class="coins-add" type="button" aria-label="Get more coins" title="Get more coins">+</button></div>
  </header>
  <main class="layout">
    <section class="play">
      <div id="info" class="info-strip" hidden></div>
      <section class="board-wrap">
        <div id="board" class="board g-${G.id}" role="grid" aria-label="${G.cols} by ${G.rows} reels"></div>
        <svg id="paylines" class="paylines" aria-hidden="true"></svg>
        <div id="spin-mult" class="spin-mult" hidden>x0</div>
        <div id="reveal" class="reveal" hidden><div id="reveal-top" class="reveal-top"></div><div id="reveal-sub" class="reveal-sub"></div></div>
      </section>
      <div id="message" class="message" aria-live="polite">Place your bets!</div>
    </section>
    <aside class="panel">
      <div class="readout">
        <div class="stat"><span id="win-label">Win</span><b id="last-win">0.00</b></div>
        <div class="stat bet"><span>Bet</span><b id="bet">0.00</b></div>
      </div>
      <div id="cost-line" class="cost-line"></div>
      <div id="modes" class="modes" hidden></div>
      <div id="buys" class="buys"></div>
      <div class="spin-row">
        <button id="bet-down" class="round-btn" type="button" aria-label="Lower bet">−</button>
        <button id="btn-spin" class="spin" type="button" aria-label="Spin"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M38 17a16 16 0 0 0-28.6 1.5M10 31a16 16 0 0 0 28.6-1.5" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="M39.5 7.5v10h-10M8.5 40.5v-10h10" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Spin</span></button>
        <button id="bet-up" class="round-btn" type="button" aria-label="Raise bet">+</button>
      </div>
      <nav class="bottombar" aria-label="Game controls">
        <a id="bb-lobby" href="index.html" aria-label="Back to lobby" title="Lobby"><b>←</b><span>Lobby</span></a>
        <button id="bb-rules" type="button" aria-label="Rules" title="Rules"><b>i</b><span>Info</span></button>
        <button id="btn-auto" type="button" aria-label="Autoplay" title="Autoplay"><b>⟳</b><span id="auto-label">Auto</span></button>
        <button id="bb-speed" type="button" aria-label="Speed" title="Speed"><b id="speed-icon">»</b><span id="speed-label">Normal</span></button>
        <button id="bb-bet" type="button" aria-label="Choose bet" title="Choose bet"><b>🪙</b><span>Bet</span></button>
        <button id="bb-menu" type="button" aria-label="Menu" title="Menu"><b>☰</b><span>Menu</span></button>
      </nav>
      <div class="credit-line"><span>COINS <b id="credit">0.00</b><button id="credit-add" class="credit-add" type="button" aria-label="Get more coins" title="Get more coins">+</button></span><span>BET <b id="credit-bet">0.00</b></span></div>
    </aside>
  </main>
  <p class="fine game-fine"><span class="long">For entertainment only. Coins are free, have no cash value and can't be bought or cashed out. Progress is saved in this browser.</span><span class="short">For entertainment only · free coins, no cash value</span></p>
  <div id="splash" class="splash" role="status" aria-label="Loading ${esc(G.name)}">
    <div class="splash-inner">
      <h2>${esc(G.name)}</h2>
      <div class="splash-max">WIN UP TO <b>${G.maxWin.toLocaleString('en-US')}×</b></div>
      <div class="splash-bar"><i></i></div>
      <p>${esc(G.tagline)}</p>
    </div>
  </div>
  <div id="announce" class="announce" hidden></div>
  <div id="banner" class="banner" hidden></div>
  <div id="confetti" class="confetti" aria-hidden="true"></div>
  <div id="coins" class="coin-layer" aria-hidden="true"></div>
  <div id="fx" class="fx" aria-hidden="true"></div>
  <dialog id="rules" class="sheet"><form method="dialog"><button class="close" aria-label="Close">✕</button></form><div id="rules-body"></div></dialog>
  <dialog id="history" class="sheet"><form method="dialog"><button class="close" aria-label="Close">✕</button></form><div id="history-body"></div></dialog>
  <dialog id="confirm" class="modal buy-modal"><form method="dialog">
    <div id="confirm-icon" class="modal-icon"></div><h2 id="confirm-title"></h2>
    <div class="cost-plate"><span>Cost</span><b id="confirm-cost"></b></div>
    <p id="confirm-text"></p>
    <div class="modal-actions"><button value="cancel" class="btn btn-cancel">Cancel</button><button value="ok" id="confirm-ok" class="btn btn-start">Start</button></div>
  </form></dialog>
  <dialog id="autoplay" class="modal auto-modal"><form method="dialog">
    <button class="close" value="cancel" aria-label="Close">✕</button>
    <h2>Autoplay settings</h2>
    <div class="auto-toggles">
      <label class="tick"><input id="auto-turbo" type="checkbox" /><i></i><span>Turbo<br />spin</span></label>
      <label class="tick"><input id="auto-quick" type="checkbox" /><i></i><span>Quick<br />spin</span></label>
      <label class="tick"><input id="auto-skip" type="checkbox" checked /><i></i><span>Skip<br />screens</span></label>
    </div>
    <div class="auto-count-title">Number of autospins</div>
    <div class="auto-slider"><input id="auto-range" type="range" min="0" max="8" step="1" value="5" aria-label="Number of autospins" /><b id="auto-n">100</b></div>
    <label class="tick wide"><input id="auto-stop-feature" type="checkbox" /><i></i><span>Stop when a feature is won</span></label>
    <button id="auto-start" value="start" class="btn btn-start big">Start autoplay (100)</button>
  </form></dialog>
  <dialog id="bet-picker" class="modal bet-modal"><form method="dialog">
    <button class="close" value="cancel" aria-label="Close">✕</button>
    <h2>Choose your bet</h2>
    <div id="bet-grid" class="bet-grid"></div>
  </form></dialog>
  <dialog id="menu" class="modal menu-modal"><form method="dialog">
    <button class="close" value="cancel" aria-label="Close">✕</button>
    <h2>Menu</h2>
    <div class="menu-grid">
      <button type="button" id="m-sound"></button>
      <button type="button" id="m-music"></button>
      <button type="button" id="m-history">≡ History</button>
      <button type="button" id="m-rules">i Rules</button>
      <a href="index.html">← Lobby</a>
    </div>
  </form></dialog>`;
  const board = $('board');

  // ---------- audio: all generated in the browser (arcade/sound.js), no audio files ----------
  const snd = ArcadeSound.create({ sound: () => st.sound, music: () => st.music, musicRate: th.music || 1 });
  const sample = (name, o) => snd.play(name, o);
  const tone = (f, at, dur, type, vol) => snd.tone(f, at, dur, type, vol);
  const startMusic = () => snd.startMusic();
  const stopMusic = () => snd.stopMusic();
  const N = (s) => 523.25 * Math.pow(2, s / 12);
  const SFX = {
    spin() { snd.play('reel'); },
    stop(i) { snd.play('thock', { i }); },
    land() { snd.play('thock', { i: 2, vol: 0.6 }); },
    win(i) { snd.play('marimba', { m: 72 + Math.min(i, 8) * 2 }); snd.play('chime', { vol: 0.5 }); },
    pop(i) { snd.play('pop', { rate: 1 + Math.min(i, 6) * 0.08 }); },
    collect(i) { snd.play('clink', { i }); },
    coins(sec) { snd.play('coins', { maxDur: sec }); },
    magic() { snd.play('chime'); },
    scatter() { snd.play('bell', { vol: 0.7, f: 1046 }); },
    jackpot(rate = 1) { snd.play('bonus', { rate }); },
    mega() { snd.play('bigbonus'); },
    retrigger() { snd.play('retrigger'); },
  };

  // ---------- board ----------
  let colEls = [];
  let cellEls = []; // [c][r]
  function ensureColumns(heights) {
    const same = colEls.length === heights.length && heights.every((h, c) => cellEls[c].length === h);
    if (same) return;
    board.innerHTML = '';
    colEls = [];
    cellEls = [];
    heights.forEach((h, c) => {
      const col = document.createElement('div');
      col.className = 'reel';
      const list = [];
      for (let r = 0; r < h; r++) {
        const el = document.createElement('div');
        el.className = 'cell';
        el.setAttribute('role', 'gridcell');
        el.innerHTML = '<span class="spot" hidden></span><span class="sym"></span><span class="badge" hidden></span>';
        col.appendChild(el);
        list.push(el);
      }
      board.appendChild(col);
      colEls.push(col);
      cellEls.push(list);
    });
  }
  function paint(el, cell, extra = '') {
    const d = G.describe(cell);
    el.className = 'cell' + (d.frame ? ' frame-' + d.frame : '') + (d.cls ? ' ' + d.cls : '') + (extra ? ' ' + extra : '');
    el.style.setProperty('--tint', d.tint || '#ff5fb7');
    el.querySelector('.sym').textContent = d.icon;
    const b = el.querySelector('.badge');
    b.hidden = !d.badge;
    if (d.badge) { b.textContent = d.badge; b.dataset.tier = FX.badgeTier(d.badge); }
    el.setAttribute('aria-label', (d.label || '') + (d.badge ? ' ' + d.badge : ''));
  }
  let currentGrid = null;
  function renderGrid(grid, anim) {
    ensureColumns(grid.map((c) => c.length));
    currentGrid = K.clone(grid);
    grid.forEach((col, c) => col.forEach((cell, r) => {
      const el = cellEls[c][r];
      paint(el, cell);
      if (anim === 'drop') {
        el.style.setProperty('--d', (c * 0.045 + (col.length - 1 - r) * 0.035) * speed() + 's');
        void el.offsetWidth;
        el.classList.add('drop');
      }
    }));
  }
  function renderTumble(grid, removed) {
    const rem = new Set(removed.map(([c, r]) => c + ',' + r));
    let longest = 0;
    renderGrid(grid, 'none');
    grid.forEach((col, c) => {
      const h = col.length;
      let gone = 0;
      for (let r = 0; r < h; r++) if (rem.has(c + ',' + r)) gone++;
      if (!gone) return;
      const pitch = h > 1 ? cellEls[c][1].getBoundingClientRect().top - cellEls[c][0].getBoundingClientRect().top : cellEls[c][0].offsetHeight;
      const keptOld = [];
      for (let r = 0; r < h; r++) if (!rem.has(c + ',' + r)) keptOld.push(r);
      for (let r = 0; r < h; r++) {
        const el = cellEls[c][r];
        void el.offsetWidth;
        if (r < gone) {
          const delay = (0.25 + (gone - 1 - r) * 0.09 + c * 0.05) * speed();
          el.style.setProperty('--d', delay + 's');
          el.classList.add('drop');
          longest = Math.max(longest, (0.78 * speed() + delay) * 1000);
        } else {
          const shift = r - keptOld[r - gone];
          if (shift <= 0) continue;
          const dur = (0.6 + 0.08 * shift) * speed(), delay = ((h - r) * 0.03 + c * 0.05) * speed();
          el.style.setProperty('--fy', -shift * pitch + 'px');
          el.style.setProperty('--td', dur + 's');
          el.style.setProperty('--d', delay + 's');
          el.classList.add('tumble');
          longest = Math.max(longest, (dur + delay) * 1000);
        }
      }
    });
    return longest;
  }
  /** Classic reel spin: cells blur through random symbols, then each reel stops left to right. */
  async function spinReels(grid, holdCols = [], holdCells = []) {
    ensureColumns(grid.map((c) => c.length));
    const held = new Set(holdCells.map(([c, r]) => c + ',' + r));
    holdCols.forEach((c) => grid[c].forEach((_, r) => held.add(c + ',' + r)));
    const spinning = [];
    grid.forEach((col, c) => col.forEach((_, r) => {
      if (held.has(c + ',' + r)) { paint(cellEls[c][r], grid[c][r], 'held'); return; }
      const el = cellEls[c][r];
      el.className = 'cell spinning';
      el.querySelector('.badge').hidden = true;
      spinning.push([c, r]);
    }));
    const icons = G.spinIcons;
    const timer = setInterval(() => {
      for (const [c, r] of spinning) {
        const el = cellEls[c][r];
        if (el.classList.contains('spinning')) el.querySelector('.sym').textContent = icons[Math.floor(Math.random() * icons.length)];
      }
    }, 70);
    SFX.spin();
    const cols = grid.length;
    for (let c = 0; c < cols; c++) {
      await raw((c === 0 ? 240 : 120) * speed());
      grid[c].forEach((cell, r) => {
        if (held.has(c + ',' + r)) return;
        const el = cellEls[c][r];
        paint(el, cell, 'land');
      });
      SFX.stop(c);
    }
    clearInterval(timer);
    currentGrid = K.clone(grid);
    await raw(260 * speed());
  }
  function cellsEl(list) { return list.map(([c, r]) => cellEls[c] && cellEls[c][r]).filter(Boolean); }
  function clearMarks() {
    cellEls.flat().forEach((el) => el.classList.remove('win', 'pop', 'scatter-hit', 'mult-hit'));
    $('paylines').innerHTML = '';
  }
  function centerOf(el) { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  const LINE_COLORS = ['#ffd25a', '#57e3ff', '#ff5fb7', '#6bff9e', '#b072ff', '#ff9a3d'];
  function drawLines(lines) {
    const svg = $('paylines');
    const box = board.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    svg.innerHTML = lines.map((cells, i) => {
      const pts = cells.map(([c, r]) => { const p = centerOf(cellEls[c][r]); return `${(p.x - box.left).toFixed(1)},${(p.y - box.top).toFixed(1)}`; }).join(' ');
      return `<polyline points="${pts}" stroke="${LINE_COLORS[i % LINE_COLORS.length]}" />`;
    }).join('');
  }
  function renderSpots(spots, changed) {
    const ch = new Set((changed || []).map(([c, r]) => c + ',' + r));
    spots.forEach((col, c) => col.forEach((v, r) => {
      const el = cellEls[c] && cellEls[c][r];
      if (!el) return;
      const s = el.querySelector('.spot');
      s.hidden = !v;
      s.className = 'spot' + (v === 1 ? ' mark' : v >= 2 ? ' mult' : '') + (ch.has(c + ',' + r) ? ' grow' : '');
      s.textContent = v >= 2 ? 'x' + v : '';
    }));
  }

  // ---------- HUD ----------
  function infoItems() {
    if (st.session) {
      const s = st.session.s;
      return [{ key: 'remaining', label: s.label || 'Free Spins Left', value: String(st.shownRemaining) }]
        .concat(G.featureHud ? G.featureHud(s, bet()) : [])
        .concat([{ key: 'fwin', label: 'Feature Win', value: fmt(s.totalWin) }]);
    }
    // base strip: keep the latest values the game reported (ways, multiplier…)
    return (G.baseHud ? G.baseHud(ctx()) : []).map((it) => (hudCache[it.key] && !('meter' in it) ? Object.assign({}, it, { value: hudCache[it.key] }) : it));
  }
  const hudCache = {};
  function renderInfo() {
    const items = infoItems();
    const el = $('info');
    el.hidden = !items.length;
    el.classList.toggle('feature', !!st.session);
    el.style.setProperty('--n', items.length);
    el.innerHTML = items.map((it) => `<div class="info-item" data-key="${it.key}"><span>${esc(it.label)}</span><b>${esc(it.value)}</b>${it.meter !== undefined ? `<i class="meter"><i style="width:${Math.round(it.meter * 100)}%"></i></i>` : ''}</div>`).join('');
  }
  function setInfo(key, value, meter, pulse) {
    if (!st.session) hudCache[key] = value;
    const it = document.querySelector(`.info-item[data-key="${key}"]`);
    if (!it) return;
    it.querySelector('b').textContent = value;
    if (meter !== undefined) { const m = it.querySelector('.meter > i'); if (m) m.style.width = Math.round(meter * 100) + '%'; }
    if (pulse) bump(it.querySelector('b'));
  }
  function bump(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  const say = (html) => ($('message').innerHTML = html);
  function updateHUD() {
    $('balance').textContent = fmt(Wallet.balance());
    $('bet').textContent = fmt(G.bets[st.betIndex]);
    $('credit').textContent = fmt(Wallet.balance());
    $('credit-bet').textContent = fmt(spinCost());
    $('cost-line').textContent = st.ante && G.ante ? `${G.ante.name} on · spin costs ${fmt(spinCost())}` : '';
    const idle = !st.busy && !st.session;
    $('btn-spin').disabled = !idle;
    $('bet-down').disabled = !idle || st.betIndex === 0;
    $('bet-up').disabled = !idle || st.betIndex === G.bets.length - 1;
    const sb = $('btn-sound'), mb = $('btn-music'), sp = $('btn-speed');
    sb.textContent = st.sound ? '🔊' : '🔇'; sb.title = sb.ariaLabel = 'Sound ' + (st.sound ? 'on' : 'off'); sb.setAttribute('aria-pressed', st.sound);
    mb.textContent = '♫'; mb.classList.toggle('off', !st.music); mb.title = mb.ariaLabel = 'Music ' + (st.music ? 'on' : 'off'); mb.setAttribute('aria-pressed', st.music);
    sp.textContent = SPEEDS[st.speed].name; sp.title = 'Speed';
    $('speed-label').textContent = SPEEDS[st.speed].name;
    $('speed-icon').textContent = ['»', '»»', '⚡'][st.speed];
    $('bb-speed').classList.toggle('on', st.speed > 0);
    $('m-sound').textContent = (st.sound ? '🔊 Sound on' : '🔇 Sound off');
    $('m-music').textContent = (st.music ? '♫ Music on' : '♫ Music off');
    $('bb-bet').disabled = !idle;
    document.documentElement.style.setProperty('--speed', speed());
    // buys + ante
    const c = ctx();
    const buys = G.buys(c);
    const buyHtml = buys.map((b) => {
      const off = st.ante ? `Off while ${G.ante.name} is on` : b.disabled || '';
      return `<button class="buy${b.super || b.id === 'super' || b.id === 'premium' ? ' super' : ''}" type="button" data-buy="${b.id}" ${!idle || off ? 'disabled' : ''}><span>${esc(b.label)}</span><small>${off ? esc(off) : fmt(b.cost * G.bets[st.betIndex])}</small></button>`;
    }).join('');
    const anteHtml = G.ante ? `<button id="btn-ante" class="ante" type="button" aria-pressed="${st.ante}" ${idle ? '' : 'disabled'}><span>${esc(G.ante.name)} · bet ${fmt(K.round2(G.bets[st.betIndex] * G.ante.cost))}</span><small>${st.ante ? 'ON' : 'OFF'}</small><em>${esc(G.ante.desc)}</em></button>` : '';
    $('buys').innerHTML = anteHtml + buyHtml;
    if (G.modes) {
      $('modes').hidden = false;
      $('modes').innerHTML = '<span class="modes-label">Mode</span>' + G.modes.map((m) => `<button type="button" data-mode="${m.id}" aria-pressed="${st.mode === m.id}" title="${esc(m.desc)}" ${idle ? '' : 'disabled'}>${esc(m.name)}</button>`).join('') + `<span class="modes-desc">${esc(G.modes.find((m) => m.id === st.mode).desc)}</span>`;
    }
    const auto = $('btn-auto');
    auto.classList.toggle('running', autoOn());
    $('auto-label').textContent = autoOn() ? (st.auto.stop ? 'Stopping' : `Stop ${st.auto.left}`) : 'Auto';
    auto.disabled = autoOn() ? st.auto.stop : !idle;
    board.classList.toggle('in-feature', !!st.session);
    $('win-label').textContent = st.session ? 'Feature Win' : 'Win';
    save();
  }

  // ---------- effects ----------
  function confetti(count) {
    const box = $('confetti');
    const colors = [th.edge, th.edge2, '#ffffff', '#f5b941'];
    for (let i = 0; i < count; i++) {
      const p = document.createElement('i');
      p.style.left = Math.random() * 100 + 'vw';
      p.style.background = colors[i % colors.length];
      p.style.setProperty('--t', 2 + Math.random() * 2.2 + 's');
      p.style.setProperty('--delay', Math.random() * 0.8 + 's');
      p.style.setProperty('--dx', (Math.random() - 0.5) * 200 + 'px');
      p.style.setProperty('--rot', (Math.random() - 0.5) * 1440 + 'deg');
      box.appendChild(p);
    }
    setTimeout(() => box.replaceChildren(), 5200);
  }
  function sparks(x, y, n, colors) {
    const fx = $('fx');
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i');
      s.className = 'spark';
      const a = (Math.PI * 2 * i) / n + Math.random() * 0.4, d = 50 + Math.random() * 90;
      s.style.left = x - 4 + 'px'; s.style.top = y - 4 + 'px';
      s.style.setProperty('--dx', Math.cos(a) * d + 'px'); s.style.setProperty('--dy', Math.sin(a) * d + 'px');
      s.style.setProperty('--c', colors[i % colors.length]);
      fx.appendChild(s);
      setTimeout(() => s.remove(), 1000);
    }
  }
  function countUp(el, from, to, ms, render) {
    return new Promise((resolve) => {
      const dur = Math.max(1, ms * speed()), t0 = performance.now();
      // timer-driven (not requestAnimationFrame) so it also finishes in a background tab
      const tick = () => {
        const p = Math.min(1, (performance.now() - t0) / dur);
        if (el) el.innerHTML = render(p >= 1 ? to : from + (to - from) * (1 - Math.pow(1 - p, 3)));
        if (p < 1) setTimeout(tick, 33); else resolve();
      };
      tick();
    });
  }
  function showCard(tier, html, holdMs, kind) {
    const el = $('announce');
    const k = kind || ({ big: 'freespins', mega: 'mega', super: 'super', lock: 'lock', retrigger: 'retrigger', summary: 'summary' }[tier] || tier);
    el.className = 'announce tier-' + tier + ' kind-' + k;
    el.innerHTML = `<div class="rays"></div><div class="glow"></div><div class="card" role="alertdialog"><div class="emblem">${FX.emblem(k)}</div>${html}<div class="tap">Tap to continue</div></div>`;
    FX.cardBurst(k);
    el.hidden = false;
    const hold = autoOn() && st.auto.skip ? Math.min(holdMs, 1800) : holdMs * Math.max(speed(), 0.6);
    return new Promise((resolve) => {
      let done = false;
      const close = () => { if (done) return; done = true; el.hidden = true; el.removeEventListener('click', close); document.removeEventListener('keydown', key); resolve(); };
      const key = (e) => { if ([' ', 'Enter', 'Escape'].includes(e.key)) { e.preventDefault(); close(); } };
      setTimeout(() => { el.addEventListener('click', close); document.addEventListener('keydown', key); }, 400);
      setTimeout(close, hold);
    });
  }
  function banner(html) {
    const el = $('banner');
    el.innerHTML = html;
    el.hidden = false;
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    return sleep(1900).then(() => (el.hidden = true));
  }

  // ---------- prize wheel ----------
  function spinWheel(segments, index) {
    return new Promise((resolve) => {
      const n = segments.length, seg = 360 / n;
      const colors = [th.edge, '#1f2533', th.edge2, '#2a3142'];
      const wrap = document.createElement('div');
      wrap.className = 'wheel-overlay';
      wrap.innerHTML = `<div class="wheel-box"><div class="wheel-pointer">▼</div>
        <div class="wheel" style="background: conic-gradient(${segments.map((_, i) => `${colors[i % colors.length]} ${i * seg}deg ${(i + 1) * seg}deg`).join(',')})">
        ${segments.map((l, i) => `<span style="transform: rotate(${i * seg + seg / 2}deg)"><b style="${i % 2 === 0 ? '' : 'color:#fff'}">${esc(l)}</b></span>`).join('')}
        <i class="wheel-hub">🎡</i></div><div class="wheel-label">Spinning…</div></div>`;
      document.body.appendChild(wrap);
      const wheel = wrap.querySelector('.wheel');
      SFX.jackpot(1.05);
      const turn = 360 * 5 + (360 - (index * seg + seg / 2));
      requestAnimationFrame(() => requestAnimationFrame(() => { wheel.style.transform = `rotate(${turn}deg)`; }));
      let ticks = 0;
      const tick = setInterval(() => { if (ticks++ < 30) snd.play('thock', { i: ticks % 6, vol: 0.4 }); }, 110);
      setTimeout(() => {
        clearInterval(tick);
        wrap.querySelector('.wheel-label').innerHTML = `<b>${esc(segments[index])}</b>`;
        wrap.classList.add('done');
        snd.play('bell', { f: 988 });
        setTimeout(() => { wrap.remove(); resolve(segments[index]); }, 1500 * Math.max(speed(), 0.6));
      }, 3800);
    });
  }

  // ---------- event player ----------
  async function flyTo(cells, values, targetEl, onEach, labels) {
    for (let i = 0; i < cells.length; i++) {
      const [c, r] = cells[i];
      const from = centerOf(cellEls[c][r]), to = centerOf(targetEl);
      cellEls[c][r].classList.add('mult-hit');
      const f = document.createElement('div');
      f.className = 'flyer ' + FX.tier(values[i]);
      f.textContent = labels ? labels[i] : 'x' + values[i];
      $('fx').appendChild(f);
      const w = f.offsetWidth, h = f.offsetHeight;
      SFX.collect(i);
      const a = f.animate([
        { transform: `translate(${from.x - w / 2}px, ${from.y - h / 2}px) scale(1)`, opacity: 1 },
        { transform: `translate(${(from.x + to.x) / 2 - w / 2}px, ${Math.min(from.y, to.y) - 60 - h / 2}px) scale(1.5)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${to.x - w / 2}px, ${to.y - h / 2}px) scale(.6)`, opacity: 0.2 },
      ], { duration: 650 * speed(), easing: 'cubic-bezier(.5,0,.4,1)', fill: 'forwards' });
      await a.finished.catch(() => {});
      f.remove();
      onEach(i);
      sparks(to.x, to.y, 10, [th.edge2, '#ffffff', th.edge]);
      await sleep(200);
    }
  }

  async function playEvents(events, prefix) {
    let spinWin = 0;
    const showWin = () => ($('last-win').textContent = fmt(prefix + spinWin));
    let winIndex = 0;
    $('spin-mult').hidden = true;
    for (const ev of events) {
      switch (ev.t) {
        case 'spin': clearMarks(); await spinReels(K.clone(ev.grid), ev.holdCols, ev.holdCells); break;
        case 'drop': {
          clearMarks(); renderGrid(ev.grid, 'drop'); SFX.land();
          const longest = (ev.grid.length - 1) * 0.045 + (Math.max(...ev.grid.map((c) => c.length)) - 1) * 0.035 + 0.5;
          await raw(longest * 1000 * speed() + 60);
          break;
        }
        case 'tumble': { $('paylines').innerHTML = ''; const ms = renderTumble(ev.grid, ev.removed); setTimeout(SFX.land, ms * 0.6); await raw(ms + 200 * speed()); break; }
        case 'wins': {
          cellsEl(K.uniqueCells(ev.items.flatMap((i) => i.cells))).forEach((el) => el.classList.add('win'));
          const lines = ev.items.filter((i) => i.line).map((i) => i.line);
          if (lines.length) drawLines(lines);
          spinWin = K.round2(spinWin + ev.amount);
          showWin();
          const labels = ev.items.slice(0, 3).map((i) => `${esc(i.label)} <b>${fmt(i.amount)}</b>`).join(' · ');
          say(labels + (ev.items.length > 3 ? ` · +${ev.items.length - 3} more` : '') + (winIndex ? ` · cascade ${winIndex + 1}` : ''));
          SFX.win(winIndex++);
          await sleep(700);
          break;
        }
        case 'pop': cellsEl(ev.cells).forEach((el) => el.classList.add('pop')); SFX.pop(winIndex); await sleep(260); break;
        case 'set': {
          ev.cells.forEach(([c, r, cell]) => { const el = cellEls[c][r]; paint(el, cell); void el.offsetWidth; el.classList.add('fx-' + ev.fx); });
          if (currentGrid) ev.cells.forEach(([c, r, cell]) => (currentGrid[c][r] = cell));
          if (ev.msg) say(esc(ev.msg));
          if (ev.fx === 'lock') SFX.coins(0.8); else SFX.magic();
          await sleep(ev.fx === 'expand' ? 900 : 650);
          break;
        }
        case 'collect': {
          const target = ev.target === 'spin' ? $('spin-mult') : document.querySelector(`.info-item[data-key="${ev.target}"] b`) || $('spin-mult');
          if (ev.target === 'spin') { target.hidden = false; }
          const cash = ev.unit === 'cash';
          const show = (v) => (cash ? K.round2(v) + '×' : 'x' + v);
          let running = ev.total - ev.values.reduce((a, b) => a + b, 0);
          if (ev.target === 'spin') target.textContent = show(running);
          say(cash ? 'Coins into the meter…' : 'Collecting multipliers…');
          await flyTo(ev.cells, ev.values, target, (i) => { running += ev.values[i]; target.textContent = show(running); bump(target); }, ev.labels);
          break;
        }
        case 'multiply': {
          const rv = $('reveal');
          rv.className = 'reveal mult-show';
          $('reveal-top').innerHTML = FX.orb(ev.mult);
          rv.hidden = false;
          rv.style.animation = 'none'; void rv.offsetWidth; rv.style.animation = '';
          board.classList.remove('flash'); void board.offsetWidth; board.classList.add('flash');
          SFX.magic();
          const c0 = centerOf(rv);
          sparks(c0.x, c0.y, 34, FX.colors(ev.mult));
          FX.burst(c0.x, c0.y, ev.mult);
          await countUp($('reveal-sub'), ev.base, ev.result, 1000, (v) => `${fmt(ev.base)} × ${ev.mult} = <b>${fmt(v)}</b>`);
          spinWin = ev.result;
          showWin();
          say(`Multiplier <b>x${ev.mult}</b>: ${fmt(ev.base)} becomes <b>${fmt(ev.result)}</b>`);
          await sleep(800);
          rv.hidden = true;
          rv.className = 'reveal';
          break;
        }
        case 'scatter': {
          cellsEl(ev.cells).forEach((el) => el.classList.add('scatter-hit'));
          SFX.scatter();
          if (ev.amount) { spinWin = K.round2(spinWin + ev.amount); showWin(); say(`${esc(ev.label.replace(/[\d.]+$/, ''))}<b>${fmt(ev.amount)}</b>`); }
          await sleep(900);
          break;
        }
        case 'spots': renderSpots(ev.spots, ev.cells); if (ev.cells) await sleep(250); break;
        case 'hud': setInfo(ev.key, ev.value, ev.meter, ev.pulse); break;
        case 'jackpot': SFX.jackpot(1.05); confetti(50); await banner(`${esc(ev.name)} JACKPOT<small>+${fmt(ev.amount)}</small>`); break;
        case 'tally': {
          const rv = $('reveal');
          $('reveal-top').textContent = ev.title || 'LAVA LOCK';
          rv.hidden = false;
          let sum = 0;
          for (let i = 0; i < ev.cells.length; i++) {
            const el = cellEls[ev.cells[i][0]][ev.cells[i][1]];
            el.classList.add('mult-hit');
            sum = K.round2(sum + ev.amounts[i]);
            $('reveal-sub').innerHTML = `<b>${fmt(sum)}</b>`;
            tone(N(7 + (i % 12)), 0, 0.12, 'triangle', 0.1);
            await sleep(160);
          }
          if (!ev.cells.length) { $('reveal-sub').innerHTML = `<b>${fmt(ev.total)}</b>`; tone(N(12), 0, 0.3, 'triangle', 0.12); await sleep(700); }
          spinWin = ev.add ? K.round2(spinWin + ev.total) : ev.total;
          showWin();
          SFX.coins(2);
          await sleep(900);
          rv.hidden = true;
          break;
        }
        case 'msg': say(esc(ev.text)); break;
        case 'wheel': {
          const prize = await spinWheel(ev.segments, ev.index);
          say(`Wheel: <b>${esc(prize)}</b>`);
          break;
        }
        default: break;
      }
    }
    $('spin-mult').hidden = true;
    return spinWin;
  }

  // ---------- rounds ----------
  function record(type, betAmount, win, cost) {
    st.history.unshift({ at: Date.now(), type, bet: betAmount, cost, win });
    st.history = st.history.slice(0, 40);
  }
  // 3D gold coins: a fountain from the reels that falls with gravity, each coin flipping as it flies
  function coinRain(n, from) {
    const layer = $('coins');
    const r = (from || board).getBoundingClientRect();
    const ox = r.left + r.width / 2, oy = r.top + r.height * 0.55;
    const H = innerHeight, W = innerWidth;
    const count = Math.min(n, W < 500 ? 34 : 60);
    for (let i = 0; i < count; i++) {
      const c = document.createElement('i');
      c.className = 'coin';
      const size = 22 + Math.random() * 18;
      c.style.width = c.style.height = size + 'px';
      layer.appendChild(c);
      const vx = (Math.random() - 0.5) * W * 0.9;         // px/s sideways
      const vy = -(H * 0.9 + Math.random() * H * 0.6);     // px/s upwards
      const g = H * 2.4;                                   // gravity px/s²
      const T = (-vy + Math.sqrt(vy * vy + 2 * g * (H - oy + 80))) / g; // time to leave the bottom
      const frames = [];
      const steps = 14;
      const flips = 2 + Math.random() * 4;
      for (let k = 0; k <= steps; k++) {
        const t = (T * k) / steps;
        frames.push({ transform: `translate(${(ox + vx * t - size / 2).toFixed(1)}px, ${(oy + vy * t + 0.5 * g * t * t - size / 2).toFixed(1)}px) rotateY(${(k / steps) * flips * 360}deg) rotateZ(${(k / steps) * 90 * Math.sign(vx)}deg)` });
      }
      const a = c.animate(frames, { duration: T * 1000, delay: Math.random() * 450, easing: 'linear', fill: 'both' });
      a.onfinish = () => c.remove();
      setTimeout(() => c.remove(), T * 1000 + 1200);
    }
  }
  async function bigWin(win, b) {
    const x = win / b;
    if (x < 15) return;
    const tier = x >= 100 ? 'EPIC WIN' : x >= 40 ? 'MEGA WIN' : 'BIG WIN';
    SFX.coins(4);
    if (x >= 40) SFX.mega(); else SFX.jackpot(1.1);
    coinRain(x >= 40 ? 60 : 36);
    const p = showCard(x >= 40 ? 'mega' : 'big', `<div class="badge">${tier}</div><div class="count roll" id="bw">0.00</div><div class="label">${x.toFixed(1)}× bet</div>`, 4400, x >= 100 ? 'epicwin' : x >= 40 ? 'megawin' : 'bigwin');
    countUp($('bw'), 0, win, 2000, (v) => fmt(v));
    await p;
  }

  /** Scatter symbols lift off the reels and fly to the middle of the screen. */
  async function flyScatters() {
    const hits = [...document.querySelectorAll('.cell.scatter-hit')];
    if (!hits.length) return;
    const cx = innerWidth / 2, cy = innerHeight / 2;
    const anims = hits.map((el, i) => {
      const from = centerOf(el);
      const f = document.createElement('div');
      f.className = 'fly-sym';
      f.textContent = el.querySelector('.sym').textContent;
      $('fx').appendChild(f);
      return f.animate([
        { transform: `translate(${from.x}px, ${from.y}px) translate(-50%, -50%) scale(1) rotateY(0deg)`, opacity: 1 },
        { transform: `translate(${(from.x + cx) / 2}px, ${Math.min(from.y, cy) - 80}px) translate(-50%, -50%) scale(1.6) rotateY(180deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${cx}px, ${cy}px) translate(-50%, -50%) scale(0.4) rotateY(360deg)`, opacity: 0 },
      ], { duration: 900 * Math.max(speed(), 0.6), delay: i * 70, easing: 'cubic-bezier(.45,0,.35,1)', fill: 'forwards' }).finished.then(() => f.remove()).catch(() => f.remove());
    });
    SFX.scatter();
    await Promise.all(anims);
  }

  async function runBase(result, cost, type) {
    const b = G.bets[st.betIndex];
    const cap = G.maxWin * b;
    await playEvents(result.events, 0);
    let win = Math.min(result.totalWin, cap);
    $('last-win').textContent = fmt(win);
    mascot.react(win >= b * 15 ? 'big' : win > 0 ? 'win' : result.award ? 'bonus' : 'idle');
    if (win > 0) {
      Wallet.add(win);
      const parts = `Spin won <b>${fmt(win)}</b>`;
      say(result.totalWin >= cap ? `Maximum win reached! ${parts}` : parts);
      SFX.coins(win >= b * 10 ? 3.5 : 1.8);
    } else if (!result.award) say('No win this time.');
    record(type, b, win, cost);
    updateHUD();
    await bigWin(win, b);
    if (result.award && result.award.type === 'trigger') {
      if (autoOn() && st.auto.stopOnFeature) st.auto.stop = true;
      const s = G.startFeature(result.award, ctx());
      st.session = { s, bet: b, mode: st.mode, ante: st.ante, award: result.award };
      st.shownRemaining = s.remaining;
      save();
      updateHUD();
      renderInfo();
      await announceFeature(result.award);
      await runFeature();
    }
  }

  /** Bonus intro: scatters fly in, the screen dims, a 3D card flips in and the spin count rolls up, with a bell. */
  async function announceFeature(a) {
    const tier = a.tier || 'big';
    mascot.react('bonus');
    board.classList.add('dim');
    await flyScatters();
    if (tier === 'mega') { SFX.mega(); coinRain(30); confetti(60); } else if (tier === 'super') { SFX.jackpot(0.9); confetti(40); } else { SFX.jackpot(1); confetti(45); }
    const p = showCard(tier, `<div class="badge">${tier === 'mega' ? 'MEGA BONUS' : tier === 'super' ? 'SUPER BONUS' : tier === 'lock' ? 'BONUS' : 'BONUS'}</div>
      <div class="kicker">${esc(a.sub || '')}</div><div class="count roll" id="fs-count">0</div><div class="label">${esc(a.title)}</div>`, tier === 'mega' ? 5200 : 4200);
    countUp($('fs-count'), 0, a.spins, 900, (v) => String(Math.round(v)));
    await p;
    board.classList.remove('dim');
    board.classList.remove('feature-enter');
    void board.offsetWidth;
    board.classList.add('feature-enter');
  }

  /** Retrigger: extra spins are added to the ones left, with their own bell and card. */
  async function announceRetrigger(award, from, to) {
    mascot.react('bonus');
    SFX.retrigger();
    confetti(36);
    const p = showCard('retrigger', `<div class="badge">BONUS RETRIGGERED</div>
      <div class="kicker">${award.scatters ? award.scatters + ' scatters landed' : 'Extra spins'}</div>
      <div class="count roll" id="rt-count">+0</div><div class="label">${esc((st.session && st.session.s.label) || 'Free Spins')}</div>
      <div class="sub">Added to your spins: <b id="rt-left">${from}</b> → <b>${to}</b> left</div>`, 3200);
    countUp($('rt-count'), 0, award.spins, 700, (v) => '+' + Math.round(v));
    countUp($('rt-left'), from, to, 900, (v) => String(Math.round(v)));
    await p;
  }

  async function runFeature(resumed) {
    const S = st.session;
    const s = S.s;
    const cap = G.maxWin * S.bet;
    if (resumed) await showCard('summary', `<div class="kicker">Welcome back</div><div class="count">${s.remaining}</div><div class="label">${esc(s.label || 'Free Spins')} to go</div><div class="sub">Feature win so far ${fmt(s.totalWin)}</div>`, 3500);
    const startGrid = G.featureGrid ? G.featureGrid(s) : null;
    if (startGrid) renderGrid(startGrid, 'none');
    renderInfo();
    $('last-win').textContent = fmt(s.totalWin);
    while (s.remaining > 0 && !s.done) {
      st.shownRemaining = s.remaining - 1;
      renderInfo();
      bump(document.querySelector('.info-item[data-key="remaining"] b'));
      const before = s.totalWin;
      const res = G.featureSpin(s, ctx());
      await playEvents(res.events, before);
      s.totalWin = K.round2(s.totalWin + res.totalWin);
      if (s.totalWin >= cap) { s.totalWin = cap; s.done = true; say('Maximum win reached — the feature ends.'); }
      st.shownRemaining = s.remaining;
      renderInfo();
      $('last-win').textContent = fmt(s.totalWin);
      if (res.award && (res.award.type === 'retrigger' || res.award.type === 'trigger') && !s.done) {
        // spins were already added by the engine; show the old → new count
        const from = Math.max(0, s.remaining - res.award.spins);
        st.shownRemaining = from;
        renderInfo();
        await announceRetrigger(res.award, from, s.remaining);
        st.shownRemaining = s.remaining;
        renderInfo();
        bump(document.querySelector('.info-item[data-key="remaining"] b'));
      }
      save();
      await sleep(350);
    }
    if (s.totalWin > 0) { SFX.coins(0); coinRain(40); }
    const sum = showCard('summary', `<div class="badge">FEATURE COMPLETE</div><div class="count roll" id="sum-count">0.00</div><div class="label">TOTAL WIN</div><div class="sub">${s.played} spins · ${(s.totalWin / S.bet).toFixed(1)}× bet</div>`, 4400);
    countUp($('sum-count'), 0, s.totalWin, 1600, (v) => fmt(v));
    await sum;
    Wallet.add(s.totalWin);
    record('feature', S.bet, s.totalWin, 0);
    say(`Feature paid <b>${fmt(s.totalWin)}</b>`);
    st.session = null;
    save();
    renderInfo();
    if (startGrid) renderGrid(G.idleGrid(Math.random), 'none');
  }

  async function guarded(fn) {
    if (st.busy) return;
    st.busy = true;
    updateHUD();
    try { await fn(); } finally { st.busy = false; updateHUD(); renderInfo(); }
  }

  async function needFunds(amount) {
    if (Wallet.balance() >= amount) return true;
    await Wallet.openDeposit(`You need ${fmt(amount)} coins for that, but you have ${fmt(Wallet.balance())} coins. Watch an ad for more coins.`, amount);
    updateHUD();
    return false;
  }

  async function oneSpin() {
    const cost = spinCost();
    Wallet.add(-cost);
    $('last-win').textContent = fmt(0);
    updateHUD();
    say('Good luck!');
    await runBase(G.baseSpin(ctx()), cost, 'spin');
  }
  async function spin() {
    if (st.busy || st.session) return;
    if (!(await needFunds(spinCost()))) return;
    guarded(oneSpin);
  }
  function startAutoplay(n) {
    if (st.busy || st.session) return;
    st.auto = { left: n, stop: false, skip: $('auto-skip').checked, stopOnFeature: $('auto-stop-feature').checked };
    guarded(async () => {
      try {
        while (st.auto.left > 0 && !st.auto.stop && Wallet.balance() >= spinCost()) {
          await oneSpin();
          st.auto.left -= 1;
          updateHUD();
          if (st.auto.left > 0) await sleep(250);
        }
        if (st.auto.left > 0 && Wallet.balance() < spinCost()) say('Autoplay stopped: balance too low for the next spin.');
      } finally { st.auto.left = 0; st.auto.stop = false; }
    });
  }
  function confirmBuy(b) {
    const cost = K.round2(b.cost * G.bets[st.betIndex]);
    const dlg = $('confirm');
    $('confirm-icon').textContent = b.icon || '🎁';
    $('confirm-title').textContent = b.label + '?';
    $('confirm-text').textContent = `${b.desc} Tap Start to begin at your current bet of ${fmt(G.bets[st.betIndex])}.`;
    $('confirm-cost').textContent = fmt(cost);
    $('confirm-ok').textContent = 'Start';
    dlg.returnValue = '';
    dlg.showModal();
    return new Promise((res) => {
      // answer as soon as a button is pressed (or Esc closes the dialog)
      let done = false;
      const finish = (ok) => { if (done) return; done = true; dlg.removeEventListener('click', onClick); res(ok); };
      const onClick = (e) => { const b = e.target.closest('button[value]'); if (b) finish(b.value === 'ok'); };
      dlg.addEventListener('click', onClick);
      dlg.addEventListener('close', () => finish(dlg.returnValue === 'ok'), { once: true });
    });
  }
  async function buy(id) {
    if (st.busy || st.session) return;
    const b = G.buys(ctx()).find((x) => x.id === id);
    if (!b || b.disabled || st.ante) return;
    const cost = K.round2(b.cost * G.bets[st.betIndex]);
    if (!(await needFunds(cost))) return;
    if (!(await confirmBuy(b))) return;
    if (st.busy || Wallet.balance() < cost) return;
    guarded(async () => {
      Wallet.add(-cost);
      $('last-win').textContent = fmt(0);
      updateHUD();
      say(`${esc(b.label)}…`);
      await runBase(G.buy(id, ctx()), cost, 'buy');
    });
  }

  // ---------- rules & history ----------
  function openRules() {
    $('rules-body').innerHTML = `<h2>${esc(G.name)} — Rules</h2>${G.rules(fmt, G.bets[st.betIndex], ctx())}
      <h3>Controls</h3><ul>
      <li><b>Bet −/+</b> changes the total bet (${G.bets.map(fmt).join(', ')}).</li>
      <li><b>Speed</b> cycles Normal, Quick and Turbo. <b>Auto</b> opens the autoplay settings (10–1,000 spins, turbo/quick, skip screens); tap it again to stop. <b>Bet</b> lists every bet size.</li>
      <li><b>Sound</b> and <b>Music</b> switch effects and background music. Space starts a spin.</li>
      <li>Buys always ask you to confirm the cost first. Everyone starts with ${fmt(Wallet.START)} free coins; when you run low (under ${Wallet.LOW} coins), tap <b>+</b> next to your coins to watch an ad for more.</li>
      <li>Your settings, history, ${G.baseHud ? 'meters, ' : ''}and any unfinished feature are saved in this browser.</li></ul>
      <p>Free Spins and other feature wins are paid when the feature ends. This game is for entertainment only: coins are free, have no cash value and can't be bought or cashed out.</p>`;
    $('rules').showModal();
  }
  function openHistory() {
    const rows = st.history.map((h) => `<tr><td>${new Date(h.at).toLocaleString()}</td><td>${h.type === 'feature' ? 'Feature' : h.type === 'buy' ? 'Buy' : 'Spin'}</td><td class="num">${h.cost ? fmt(h.cost) : '—'}</td><td class="num ${h.win > 0 ? 'pos' : ''}">${fmt(h.win)}</td></tr>`).join('');
    $('history-body').innerHTML = `<h2>History</h2><p>Your last ${st.history.length} rounds in ${esc(G.name)}, saved in this browser.</p>
      ${rows ? `<div class="table-scroll"><table><thead><tr><th>When</th><th>Type</th><th class="num">Cost</th><th class="num">Win</th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p>No rounds yet.</p>'}
      ${rows ? '<button id="clear-history" class="btn-secondary small" type="button">Clear history</button>' : ''}`;
    $('history').showModal();
    const btn = $('clear-history');
    if (btn) btn.addEventListener('click', () => { st.history = []; save(); openHistory(); });
  }

  // ---------- wiring ----------
  $('btn-spin').addEventListener('click', spin);
  $('bet-down').addEventListener('click', () => { if (!st.busy && !st.session && st.betIndex > 0) { st.betIndex--; updateHUD(); } });
  $('bet-up').addEventListener('click', () => { if (!st.busy && !st.session && st.betIndex < G.bets.length - 1) { st.betIndex++; updateHUD(); } });
  $('buys').addEventListener('click', (e) => {
    const b = e.target.closest('[data-buy]');
    if (b) return buy(b.dataset.buy);
    if (e.target.closest('#btn-ante') && !st.busy && !st.session) { st.ante = !st.ante; updateHUD(); renderInfo(); }
  });
  $('modes').addEventListener('click', (e) => {
    const b = e.target.closest('[data-mode]');
    if (b && !st.busy && !st.session) { st.mode = b.dataset.mode; updateHUD(); }
  });
  $('credit-add').addEventListener('click', () => $('btn-deposit').click());
  $('btn-deposit').addEventListener('click', async () => {
    const v = await Wallet.openDeposit();
    if (v) { updateHUD(); bump($('balance')); const p = centerOf($('balance')); sparks(p.x, p.y, 18, ['#6bff9e', '#ffd25a', '#fff']); SFX.coins(1.6); say(`Ad reward: <b>+${fmt(v)}</b> coins.`); }
  });
  Wallet.onChange(() => ($('balance').textContent = fmt(Wallet.balance())));
  $('btn-rules').addEventListener('click', openRules);
  $('btn-history').addEventListener('click', openHistory);
  $('btn-sound').addEventListener('click', () => { st.sound = !st.sound; updateHUD(); });
  $('btn-music').addEventListener('click', () => { st.music = !st.music; if (st.music) startMusic(); else stopMusic(); updateHUD(); });
  $('btn-speed').addEventListener('click', () => { st.speed = (st.speed + 1) % SPEEDS.length; updateHUD(); });
  const AUTO_COUNTS = [10, 20, 30, 50, 70, 100, 200, 500, 1000];
  const autoN = () => AUTO_COUNTS[Number($('auto-range').value)];
  function paintAuto() {
    $('auto-n').textContent = autoN();
    $('auto-start').textContent = `Start autoplay (${autoN()})`;
    $('auto-range').style.setProperty('--p', (Number($('auto-range').value) / 8) * 100 + '%');
  }
  $('btn-auto').addEventListener('click', () => {
    if (autoOn()) { st.auto.stop = true; updateHUD(); return; }
    if (st.busy || st.session) return;
    $('auto-turbo').checked = st.speed === 2;
    $('auto-quick').checked = st.speed === 1;
    paintAuto();
    $('autoplay').showModal();
  });
  $('auto-range').addEventListener('input', paintAuto);
  $('auto-turbo').addEventListener('change', (e) => { if (e.target.checked) $('auto-quick').checked = false; });
  $('auto-quick').addEventListener('change', (e) => { if (e.target.checked) $('auto-turbo').checked = false; });
  $('auto-start').addEventListener('click', (e) => {
    e.preventDefault();
    st.speed = $('auto-turbo').checked ? 2 : $('auto-quick').checked ? 1 : 0;
    $('autoplay').close();
    updateHUD();
    startAutoplay(autoN());
  });
  // bet picker, menu, bottom bar
  $('bb-rules').addEventListener('click', openRules);
  $('bb-speed').addEventListener('click', () => { st.speed = (st.speed + 1) % SPEEDS.length; updateHUD(); });
  $('bb-bet').addEventListener('click', () => {
    if (st.busy || st.session) return;
    $('bet-grid').innerHTML = G.bets.map((v, i) => `<button type="button" data-bi="${i}" aria-pressed="${i === st.betIndex}">${fmt(v)}</button>`).join('');
    $('bet-picker').showModal();
  });
  $('bet-grid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-bi]');
    if (!b) return;
    st.betIndex = Number(b.dataset.bi);
    $('bet-picker').close();
    updateHUD();
    SFX.click && SFX.click();
  });
  $('bb-menu').addEventListener('click', () => { updateHUD(); $('menu').showModal(); });
  $('m-sound').addEventListener('click', () => { st.sound = !st.sound; updateHUD(); });
  $('m-music').addEventListener('click', () => { st.music = !st.music; if (st.music) startMusic(); else stopMusic(); updateHUD(); });
  $('m-history').addEventListener('click', () => { $('menu').close(); openHistory(); });
  $('m-rules').addEventListener('click', () => { $('menu').close(); openRules(); });
  // tap outside a window to close it
  document.querySelectorAll('dialog.modal:not(#confirm), dialog.sheet').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !st.busy && !st.session && $('announce').hidden && !document.querySelector('dialog[open]') && e.target === document.body) { e.preventDefault(); spin(); }
  });
  window.addEventListener('resize', () => { if (!$('paylines').innerHTML) return; $('paylines').innerHTML = ''; });

  // ---------- mascot & splash ----------
  const mascot = { react() {} };
  setTimeout(() => { $('splash').classList.add('gone'); setTimeout(() => $('splash').remove(), 500); }, 1100);

  // ---------- start ----------
  renderGrid(G.idleGrid(Math.random), 'drop');
  updateHUD();
  renderInfo();
  if (saved.session && saved.session.s && saved.session.s.remaining > 0 && saved.session.bet && saved.session.s.data) {
    // an unfinished feature from last time: carry on where it stopped
    st.session = saved.session;
    st.shownRemaining = st.session.s.remaining;
    updateHUD();
    guarded(() => runFeature(true));
  }
  window.__arcade = { st, G, playEvents, ctx, announceRetrigger, announceFeature, coinRain, showCard };
})();
