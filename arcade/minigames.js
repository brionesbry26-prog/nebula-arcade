/* Arcade games on arcade.html?g=…: Mines, Keno, Lucky Wheel, Scratch Card, Dice. Maths in games/arcade-math.js. */
(() => {
  'use strict';
  const M = window.ArcadeMath;
  const id = new URLSearchParams(location.search).get('g');
  const BETS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
  const pct = Math.round(M.TARGET * 100);
  const GAMES = {
    mines: { name: 'Gem Mines', tagline: 'Find gems, dodge mines, cash out any time', accent: '#10b981', accent2: '#f43f5e', music: 0.97 },
    keno: { name: 'Cosmic Keno', tagline: 'Pick up to 10 numbers · 10 balls drawn', accent: '#6366f1', accent2: '#facc15', music: 1.03 },
    wheel: { name: 'Lucky Wheel', tagline: 'Spin the wheel · three risk levels', accent: '#ec4899', accent2: '#facc15', music: 1.06 },
    scratch: { name: 'Scratch Star', tagline: 'Scratch 9 spots · match 3 to win', accent: '#f59e0b', accent2: '#38bdf8', music: 1.0 },
    dice: { name: 'Neon Dice', tagline: 'Roll over or under your number', accent: '#06b6d4', accent2: '#a78bfa', music: 1.08 },
  };
  if (!GAMES[id]) { location.replace('index.html'); return; }
  const meta = GAMES[id];
  const app = document.getElementById('app');
  const RULES = {
    mines: () => `<h3>How it plays</h3><p>Choose how many mines hide among 25 tiles, then press <b>Start</b> to pay your bet. Each gem you find raises the multiplier;
      press <b>Cash out</b> whenever you like to collect bet × multiplier. Hit a mine and the round is lost. More mines means bigger multipliers.</p>
      <p>Each pick returns about ${pct}% on average.</p>`,
    keno: () => `<h3>How it plays</h3><p>Pick 1 to 10 numbers from 40, then press <b>Draw</b>. Ten balls are drawn; the more of your numbers they hit, the more you win.
      The pay table updates as you pick.</p><p>Every pick count returns about ${pct}% on average.</p>`,
    wheel: () => `<h3>How it plays</h3><p>Choose a risk level and spin. The wheel has 20 segments; you win your bet × the segment you land on.
      Low risk wins often but small, high risk rarely but big.</p><p>Every risk level returns about ${pct}% on average.</p>`,
    scratch: () => `<h3>How it plays</h3><p>Buy a card for your bet, then scratch the 9 spots (drag across them, or press Reveal all).
      Three matching symbols win that symbol's prize: ${M.SCRATCH.prizes.map((p, i) => `${M.SCRATCH.symbols[i % M.SCRATCH.symbols.length]} ×${p.v}`).join(', ')}.</p>
      <p>About ${Math.round(M.SCRATCH.prizes.reduce((a, x) => a + x.p, 0) * 100)}% of cards win something; cards return about ${pct}% on average.</p>`,
    dice: () => `<h3>How it plays</h3><p>Pick a target number and whether the roll (0.00–99.99) should land <b>over</b> or <b>under</b> it. Lower chances pay more.
      The payout is shown before you roll.</p><p>Every setting returns about ${pct}% on average.</p>`,
  };
  const A = Arcade.page({ id, name: meta.name, tagline: meta.tagline, accent: meta.accent, accent2: meta.accent2, musicRate: meta.music, rules: () => RULES[id]() });
  const { $, fmt } = A;
  const s = A.data.settings;
  let betIndex = Number.isInteger(s.betIndex) ? s.betIndex : 3;
  const bet = () => BETS[betIndex];
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let locked = false; // bet can't change mid-round

  function shell(stageHtml, panelHtml) {
    app.innerHTML = `
      <section class="stage">${stageHtml}<div id="message" class="message" aria-live="polite"></div><div id="recent" class="recent"></div></section>
      <aside class="panel">
        <div class="readout full">
          <div class="stat"><span>Last win</span><b id="last-win">0.00</b></div>
          <div class="stat"><span>Bet</span><div class="stepper"><button id="bet-down" type="button" aria-label="Lower bet">−</button><b id="bet">1.00</b><button id="bet-up" type="button" aria-label="Raise bet">+</button></div></div>
        </div>
        ${panelHtml}
      </aside>`;
    $('bet-down').addEventListener('click', () => { if (!locked && betIndex > 0) { betIndex--; paintBet(); } });
    $('bet-up').addEventListener('click', () => { if (!locked && betIndex < BETS.length - 1) { betIndex++; paintBet(); } });
    paintBet();
  }
  function paintBet() {
    $('bet').textContent = fmt(bet());
    $('bet-down').disabled = locked || betIndex === 0;
    $('bet-up').disabled = locked || betIndex === BETS.length - 1;
    s.betIndex = betIndex;
    A.save();
    if (window.onBet) window.onBet();
  }
  const say = (h) => ($('message').innerHTML = h);
  const recent = [];
  function addRecent(text, good) {
    recent.unshift({ text, good });
    recent.length = Math.min(recent.length, 12);
    $('recent').innerHTML = recent.map((r) => `<span class="${r.good ? 'w' : ''}">${r.text}</span>`).join('');
  }
  function payout(win, detail, b) {
    if (win > 0) Wallet.add(win);
    $('last-win').textContent = fmt(win);
    A.record({ bet: b, win, detail });
    if (win >= b * 10) { A.sample('bigbonus'); A.confetti(50); } else if (win > b) A.sample('coins', { maxDur: 1.4 }); else if (win > 0) A.sample('clink'); else A.sample('lose');
  }
  async function pay(b) {
    if (!(await A.needCoins(b))) return false;
    Wallet.add(-b);
    return true;
  }

  // ---------------- Mines ----------------
  function mines() {
    let mineCount = s.mines || 3, round = null;
    shell(`<div class="mines-board" id="board">${Array.from({ length: 25 }, (_, i) => `<button class="tile" data-i="${i}" type="button" disabled aria-label="Tile ${i + 1}"><span class="tile-in"><span class="tile-front"></span><span class="tile-back"></span></span></button>`).join('')}</div>`,
      `<div class="field full"><span>Mines</span><div class="seg" id="mine-seg">${[1, 3, 5, 10, 24].map((n) => `<button type="button" data-n="${n}">${n}</button>`).join('')}</div></div>
       <div class="readout full"><div class="stat"><span>Multiplier</span><b id="mult">×1.00</b></div><div class="stat"><span>Next gem</span><b id="next">×0</b></div></div>
       <button id="go" class="go full" type="button">Start</button>`);
    const tiles = [...document.querySelectorAll('.tile')];
    function paint() {
      document.querySelectorAll('#mine-seg button').forEach((b) => { b.setAttribute('aria-pressed', String(Number(b.dataset.n) === mineCount)); b.disabled = !!round; });
      const safe = round ? round.safe : 0;
      $('mult').textContent = '×' + M.MINES.mult(mineCount, safe).toFixed(2);
      $('next').textContent = 25 - mineCount - safe > 0 ? '×' + M.MINES.mult(mineCount, safe + 1).toFixed(2) : '—';
      const go = $('go');
      go.classList.toggle('cashout', !!round && safe > 0);
      go.textContent = !round ? 'Start' : safe === 0 ? 'Pick a tile' : 'Cash out ' + fmt(round.bet * M.MINES.mult(mineCount, safe));
      go.disabled = !!round && safe === 0;
      s.mines = mineCount;
      A.save();
    }
    $('mine-seg').addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (b && !round) { mineCount = Number(b.dataset.n); paint(); } });
    async function start() {
      if (round) return cashOut();
      const b = bet();
      if (!(await pay(b))) return;
      const spots = [...Array(25).keys()].sort(() => Math.random() - 0.5).slice(0, mineCount);
      round = { bet: b, mines: new Set(spots), safe: 0, opened: new Set() };
      locked = true; paintBet();
      tiles.forEach((t) => { t.className = 'tile'; t.disabled = false; t.querySelector('.tile-back').textContent = ''; });
      A.sample('thock');
      say('Find the gems. Cash out before you hit a mine!');
      paint();
    }
    function reveal(i, type) {
      const t = tiles[i];
      t.querySelector('.tile-back').textContent = type === 'mine' ? '💣' : '💎';
      t.classList.add('open', type);
      t.disabled = true;
    }
    function endRound(lost) {
      [...Array(25).keys()].forEach((i) => { if (!round.opened.has(i)) { reveal(i, round.mines.has(i) ? 'mine' : 'gem'); tiles[i].classList.add('dim'); } });
      round = null; locked = false; paintBet(); paint();
      if (lost) document.getElementById('board').classList.add('shake'), setTimeout(() => document.getElementById('board').classList.remove('shake'), 500);
    }
    function cashOut() {
      if (!round || !round.safe) return;
      const m = M.MINES.mult(mineCount, round.safe), win = Math.round(round.bet * m * 100) / 100, b = round.bet;
      payout(win, `${mineCount} mines · ${round.safe} gems · ×${m.toFixed(2)}`, b);
      say(`Cashed out <b>${fmt(win)}</b> at ×${m.toFixed(2)}`);
      addRecent('×' + m.toFixed(2), true);
      endRound(false);
    }
    document.getElementById('board').addEventListener('click', (e) => {
      const t = e.target.closest('.tile');
      if (!t || !round) return;
      const i = Number(t.dataset.i);
      if (round.opened.has(i)) return;
      round.opened.add(i);
      if (round.mines.has(i)) {
        reveal(i, 'mine');
        A.sample('lose');
        A.record({ bet: round.bet, win: 0, detail: `${mineCount} mines · hit a mine after ${round.safe} gems` });
        $('last-win').textContent = fmt(0);
        say('💥 Boom — that was a mine. Round over.');
        addRecent('💣', false);
        endRound(true);
        return;
      }
      round.safe++;
      reveal(i, 'gem');
      A.sample('clink', { i: round.safe });
      paint();
      if (round.safe === 25 - mineCount) cashOut();
    });
    $('go').addEventListener('click', start);
    paint();
    say('Choose your mines and press Start.');
  }

  // ---------------- Keno ----------------
  function keno() {
    const picks = new Set(s.kenoPicks || []);
    let busy = false;
    shell(`<div class="keno-board" id="board">${Array.from({ length: 40 }, (_, i) => `<button class="ball" type="button" data-n="${i + 1}">${i + 1}</button>`).join('')}</div>
      <div class="keno-pay" id="paytable"></div>`,
      `<div class="readout full"><div class="stat"><span>Picked</span><b id="picked">0 / 10</b></div><div class="stat"><span>Hits</span><b id="hits">—</b></div></div>
       <div class="row2 full"><button id="quick" class="btn-secondary" type="button">Quick pick</button><button id="clear" class="btn-secondary" type="button">Clear</button></div>
       <button id="go" class="go full" type="button">Draw</button>`);
    const balls = [...document.querySelectorAll('.ball')];
    function paint() {
      balls.forEach((b) => b.classList.toggle('picked', picks.has(Number(b.dataset.n))));
      $('picked').textContent = `${picks.size} / 10`;
      const t = M.KENO.tables[picks.size];
      $('paytable').innerHTML = picks.size ? t.pay.map((p, h) => (p ? `<span><i>${h} hit${h === 1 ? '' : 's'}</i><b>×${p}</b></span>` : '')).join('') : '<span class="muted">Pick numbers to see the pay table.</span>';
      $('go').disabled = busy || !picks.size;
      s.kenoPicks = [...picks];
      A.save();
    }
    document.getElementById('board').addEventListener('click', (e) => {
      const b = e.target.closest('.ball');
      if (!b || busy) return;
      const n = Number(b.dataset.n);
      if (picks.has(n)) picks.delete(n); else if (picks.size < 10) picks.add(n);
      balls.forEach((x) => x.classList.remove('hit', 'drawn'));
      A.sample('thock', { i: picks.size % 6, vol: 0.5 });
      paint();
    });
    $('quick').addEventListener('click', () => { if (busy) return; picks.clear(); while (picks.size < 7) picks.add(1 + Math.floor(Math.random() * 40)); balls.forEach((x) => x.classList.remove('hit', 'drawn')); paint(); });
    $('clear').addEventListener('click', () => { if (busy) return; picks.clear(); balls.forEach((x) => x.classList.remove('hit', 'drawn')); paint(); });
    $('go').addEventListener('click', async () => {
      if (busy || !picks.size) return;
      const b = bet();
      if (!(await pay(b))) return;
      busy = true; locked = true; paintBet(); paint();
      balls.forEach((x) => x.classList.remove('hit', 'drawn'));
      const drawn = [...Array(40).keys()].map((i) => i + 1).sort(() => Math.random() - 0.5).slice(0, 10);
      let hits = 0;
      $('hits').textContent = '0';
      for (const n of drawn) {
        const el = balls[n - 1];
        const hit = picks.has(n);
        el.classList.add(hit ? 'hit' : 'drawn');
        if (hit) { hits++; A.sample('clink', { i: hits }); } else A.sample('thock', { i: 1, vol: 0.4 });
        $('hits').textContent = String(hits);
        await wait(230);
      }
      const m = M.KENO.tables[picks.size].pay[hits];
      const win = Math.round(b * m * 100) / 100;
      payout(win, `${picks.size} picks · ${hits} hits${m ? ' · ×' + m : ''}`, b);
      say(m ? `${hits} hits — ×${m} = <b>${fmt(win)}</b>` : `${hits} hit${hits === 1 ? '' : 's'} — no win this draw.`);
      addRecent(`${hits}/${picks.size}`, m > 0);
      busy = false; locked = false; paintBet(); paint();
    });
    paint();
    say('Pick up to 10 numbers, then Draw.');
  }

  // ---------------- Lucky Wheel ----------------
  function wheel() {
    let risk = M.WHEEL.risks[s.risk] ? s.risk : 'medium', busy = false, angle = 0;
    shell(`<div class="lw-wrap"><div class="lw-pointer">▼</div><div class="lw" id="lw"></div><div class="lw-hub">🎯</div></div>`,
      `<div class="field full"><span>Risk</span><div class="seg" id="risk">${Object.keys(M.WHEEL.risks).map((r) => `<button type="button" data-r="${r}">${r[0].toUpperCase() + r.slice(1)}</button>`).join('')}</div></div>
       <div class="lw-legend full" id="legend"></div>
       <button id="go" class="go full" type="button">Spin</button>`);
    const colorFor = (m) => (m === 0 ? '#1f2533' : m < 1.5 ? '#334155' : m < 2.5 ? meta.accent2 : m < 5 ? meta.accent : '#22c55e');
    function draw() {
      const segs = M.WHEEL.risks[risk].mult, n = segs.length, seg = 360 / n;
      $('lw').style.background = `conic-gradient(${segs.map((m, i) => `${colorFor(m)} ${i * seg}deg ${(i + 1) * seg - 0.6}deg, #0b0d12 ${(i + 1) * seg - 0.6}deg ${(i + 1) * seg}deg`).join(',')})`;
      $('lw').innerHTML = segs.map((m, i) => `<span style="transform: rotate(${i * seg + seg / 2}deg)"><b>${m ? '×' + m : '0'}</b></span>`).join('');
      const uniq = [...new Set(segs)].sort((a, b) => a - b);
      $('legend').innerHTML = uniq.map((m) => `<span><i style="background:${colorFor(m)}"></i>×${m} · ${segs.filter((x) => x === m).length}/20</span>`).join('');
      document.querySelectorAll('#risk button').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.r === risk)); b.disabled = busy; });
      s.risk = risk;
      A.save();
    }
    $('risk').addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (b && !busy) { risk = b.dataset.r; draw(); } });
    $('go').addEventListener('click', async () => {
      if (busy) return;
      const b = bet();
      if (!(await pay(b))) return;
      busy = true; locked = true; paintBet(); draw();
      $('go').disabled = true;
      const segs = M.WHEEL.risks[risk].mult, n = segs.length, seg = 360 / n;
      const idx = Math.floor(Math.random() * n);
      const target = 360 - (idx * seg + seg / 2) + (Math.random() - 0.5) * seg * 0.6;
      angle = angle - (angle % 360) + 360 * 5 + target;
      $('lw').style.transform = `rotate(${angle}deg)`;
      let k = 0;
      const tick = setInterval(() => { if (k++ < 28) A.sample('thock', { i: k % 6, vol: 0.35 }); }, 115);
      await wait(4100);
      clearInterval(tick);
      const m = segs[idx], win = Math.round(b * m * 100) / 100;
      payout(win, `${risk} risk · ×${m}`, b);
      say(m ? `Landed on ×${m} → <b>${fmt(win)}</b>` : 'Landed on 0 — spin again!');
      addRecent('×' + m, m >= 1);
      busy = false; locked = false; paintBet(); draw();
      $('go').disabled = false;
    });
    draw();
    say('Choose a risk level and spin.');
  }

  // ---------------- Scratch Card ----------------
  function scratch() {
    let card = null, revealed = 0, busy = false;
    shell(`<div class="sc-card" id="card"><div class="sc-grid" id="grid">${Array.from({ length: 9 }, (_, i) => `<div class="sc-cell" data-i="${i}"><span class="sc-sym"></span><canvas width="120" height="120"></canvas></div>`).join('')}</div>
      <div class="sc-prizes">${M.SCRATCH.prizes.map((p, i) => `<span>${M.SCRATCH.symbols[i % M.SCRATCH.symbols.length]}${M.SCRATCH.symbols[i % M.SCRATCH.symbols.length]}${M.SCRATCH.symbols[i % M.SCRATCH.symbols.length]} <b>×${p.v}</b></span>`).join('')}</div></div>`,
      `<button id="go" class="go full" type="button">Buy card</button>
       <button id="reveal" class="btn-secondary full" type="button" disabled>Reveal all</button>`);
    const cells = [...document.querySelectorAll('.sc-cell')];
    function cover(cv) {
      const g = cv.getContext('2d');
      g.globalCompositeOperation = 'source-over';
      const grd = g.createLinearGradient(0, 0, 120, 120);
      grd.addColorStop(0, '#9ca3af'); grd.addColorStop(0.5, '#e5e7eb'); grd.addColorStop(1, '#6b7280');
      g.fillStyle = grd; g.fillRect(0, 0, 120, 120);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.font = 'bold 40px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('★', 60, 62);
    }
    cells.forEach((c) => cover(c.querySelector('canvas')));
    function scratchAt(cv, x, y) {
      const g = cv.getContext('2d');
      g.globalCompositeOperation = 'destination-out';
      g.beginPath(); g.arc(x, y, 18, 0, Math.PI * 2); g.fill();
    }
    function cleared(cv) {
      const d = cv.getContext('2d').getImageData(0, 0, 120, 120).data;
      let clear = 0;
      for (let i = 3; i < d.length; i += 16) if (d[i] === 0) clear++;
      return clear / (d.length / 16) > 0.5;
    }
    function open(cell) {
      if (cell.classList.contains('open')) return;
      cell.classList.add('open');
      revealed++;
      A.sample('clink', { i: revealed });
      if (revealed === 9) finish();
    }
    function finish() {
      const b = card.bet, win = Math.round(b * card.prize * 100) / 100;
      if (card.prize) cells.forEach((c, i) => { if (card.cells[i] === card.symbol) c.classList.add('win'); });
      payout(win, card.prize ? `Matched ${card.symbol} · ×${card.prize}` : 'No match', b);
      say(card.prize ? `Three ${card.symbol} — ×${card.prize} = <b>${fmt(win)}</b>` : 'No match this time.');
      addRecent(card.prize ? '×' + card.prize : '—', card.prize > 0);
      card = null; locked = false; paintBet();
      $('go').disabled = false; $('reveal').disabled = true;
    }
    let down = false;
    function onMove(e) {
      if (!down || !card) return;
      const cv = e.target.closest('canvas');
      if (!cv) return;
      const r = cv.getBoundingClientRect();
      scratchAt(cv, ((e.clientX - r.left) / r.width) * 120, ((e.clientY - r.top) / r.height) * 120);
      if (Math.random() < 0.15) A.tone(1800 + Math.random() * 600, 0, 0.02, 'sine', 0.015);
      if (cleared(cv)) open(cv.parentElement);
    }
    const grid = document.getElementById('grid');
    grid.addEventListener('pointerdown', (e) => { down = true; onMove(e); });
    grid.addEventListener('pointermove', onMove);
    addEventListener('pointerup', () => (down = false));
    $('go').addEventListener('click', async () => {
      if (card || busy) return;
      const b = bet();
      if (!(await pay(b))) return;
      card = Object.assign(M.SCRATCH.card(), { bet: b });
      revealed = 0; locked = true; paintBet();
      cells.forEach((c, i) => { c.classList.remove('open', 'win'); c.querySelector('.sc-sym').textContent = card.cells[i]; cover(c.querySelector('canvas')); });
      document.getElementById('card').classList.remove('deal'); void document.getElementById('card').offsetWidth; document.getElementById('card').classList.add('deal');
      A.sample('thock');
      $('go').disabled = true; $('reveal').disabled = false;
      say('Scratch the spots — drag across them.');
    });
    $('reveal').addEventListener('click', async () => {
      if (!card) return;
      $('reveal').disabled = true;
      for (const c of cells) { if (!card) break; if (!c.classList.contains('open')) { open(c); await wait(120); } }
    });
    say('Buy a card to start scratching.');
  }

  // ---------------- Dice ----------------
  function dice() {
    let target = s.target || 50, over = s.over !== false, busy = false;
    shell(`<div class="dice-stage"><div class="dice-roll" id="roll">50.00</div>
        <div class="dice-bar" id="bar"><i id="fill"></i><b id="marker"></b><span id="thumb"></span></div>
        <div class="dice-scale"><span>0</span><span>25</span><span>50</span><span>75</span><span>100</span></div></div>`,
      `<div class="field full"><span>Target <b id="tval">50</b></span><input id="target" type="range" min="2" max="98" step="1" /></div>
       <div class="field full"><span>Roll</span><div class="seg" id="dir"><button type="button" data-o="0">Under</button><button type="button" data-o="1">Over</button></div></div>
       <div class="readout full"><div class="stat"><span>Chance</span><b id="chance">50%</b></div><div class="stat"><span>Payout</span><b id="payout">×1.92</b></div></div>
       <button id="go" class="go full" type="button">Roll</button>`);
    function paint() {
      $('target').value = target;
      $('tval').textContent = target;
      document.querySelectorAll('#dir button').forEach((b) => { b.setAttribute('aria-pressed', String((b.dataset.o === '1') === over)); b.disabled = busy; });
      $('target').disabled = busy;
      $('chance').textContent = Math.round(M.DICE.chance(target, over) * 100) + '%';
      $('payout').textContent = '×' + M.DICE.payout(target, over).toFixed(2);
      $('fill').style.left = over ? target + '%' : '0';
      $('fill').style.width = (over ? 100 - target : target) + '%';
      $('thumb').style.left = target + '%';
      Object.assign(s, { target, over });
      A.save();
    }
    $('target').addEventListener('input', (e) => { target = Number(e.target.value); paint(); });
    $('dir').addEventListener('click', (e) => { const b = e.target.closest('[data-o]'); if (b && !busy) { over = b.dataset.o === '1'; paint(); } });
    $('go').addEventListener('click', async () => {
      if (busy) return;
      const b = bet();
      if (!(await pay(b))) return;
      busy = true; locked = true; paintBet(); paint();
      $('go').disabled = true;
      const result = M.DICE.roll();
      const el = $('roll');
      el.classList.remove('win', 'lose');
      const t0 = performance.now();
      await new Promise((res) => {
        const tick = (now) => {
          const p = Math.min(1, (now - t0) / 900);
          el.textContent = (p < 1 ? Math.random() * 100 : result).toFixed(2);
          if (p < 1) { if (Math.random() < 0.3) A.sample('thock', { i: Math.floor(Math.random() * 6), vol: 0.3 }); requestAnimationFrame(tick); } else res();
        };
        requestAnimationFrame(tick);
      });
      $('marker').style.left = result + '%';
      $('marker').classList.remove('show'); void $('marker').offsetWidth; $('marker').classList.add('show');
      const ok = M.DICE.wins(result, target, over);
      const m = M.DICE.payout(target, over), win = ok ? Math.round(b * m * 100) / 100 : 0;
      el.classList.add(ok ? 'win' : 'lose');
      payout(win, `${over ? 'Over' : 'Under'} ${target} · rolled ${result.toFixed(2)}`, b);
      say(ok ? `Rolled ${result.toFixed(2)} — win <b>${fmt(win)}</b>` : `Rolled ${result.toFixed(2)} — not this time.`);
      addRecent(result.toFixed(2), ok);
      busy = false; locked = false; paintBet(); paint();
      $('go').disabled = false;
    });
    paint();
    say('Set your target and roll.');
  }

  ({ mines, keno, wheel, scratch, dice })[id]();
})();
