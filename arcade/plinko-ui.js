/* Meteor Plinko — page logic. Maths in games/plinko.js. */
(() => {
  'use strict';
  const P = window.PlinkoMath;
  const A = Arcade.page({
    id: 'plinko', name: 'Meteor Plinko', tagline: 'Drop meteors through the pegs · 3 risk levels', accent: '#f97316', accent2: '#38bdf8', musicRate: 1.06,
    rules: () => `
      <h3>How it plays</h3><p>Each drop costs your bet. The meteor falls through the pegs, bouncing left or right at every row with equal chance,
      and lands in a bucket at the bottom. You win your bet × that bucket's multiplier.</p>
      <h3>Risk and rows</h3><p><b>Low</b> risk keeps most buckets near your bet. <b>High</b> risk makes the middle buckets pay very little and the edge buckets pay a lot.
      More rows spread the results further. Every combination returns about ${Math.round(P.TARGET * 100)}% of what is dropped on average.</p>
      <h3>Current buckets</h3><p>${P.TABLES[st.rows][st.risk].mult.map((m) => '×' + m).join(' · ')}</p>
      <h3>Auto</h3><p>Auto ×10 and Auto ×50 drop that many meteors one after another. Tap again to stop.</p>`,
  });
  const { $, fmt } = A;
  const BETS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
  const s = A.data.settings;
  const st = {
    betIndex: Number.isInteger(s.betIndex) ? s.betIndex : 3,
    risk: P.RISKS[s.risk] ? s.risk : 'medium',
    rows: P.ROWS.includes(s.rows) ? s.rows : 12,
    inFlight: 0,
    auto: 0,
    recent: [],
  };
  const bet = () => BETS[st.betIndex];
  const board = $('board');
  let pegEls = [];

  function geometry() {
    const n = st.rows, sx = 1 / (n + 3), y0 = 0.07, y1 = 0.82;
    return { n, sx, y0, sy: (y1 - y0) / (n - 1) };
  }
  function build() {
    board.querySelectorAll('.peg').forEach((p) => p.remove());
    const g = geometry();
    pegEls = [];
    const frag = document.createDocumentFragment();
    for (let i = 0; i < g.n; i++) {
      const row = [];
      for (let j = 0; j < i + 3; j++) {
        const p = document.createElement('i');
        p.className = 'peg';
        p.style.left = (0.5 + (j - (i + 2) / 2) * g.sx) * 100 + '%';
        p.style.top = (g.y0 + i * g.sy) * 100 + '%';
        frag.appendChild(p);
        row.push(p);
      }
      pegEls.push(row);
    }
    board.appendChild(frag);
    const t = P.TABLES[g.n][st.risk];
    $('buckets').style.setProperty('--bf', (92 / (g.n + 3) / 2.6).toFixed(2) + 'cqw');
    $('buckets').innerHTML = t.mult.map((m, k) => {
      const tier = m >= 20 ? 'top' : m >= 3 ? 'hi' : m >= 1 ? 'mid' : '';
      return `<div class="bucket ${tier}" style="left:${(0.5 + (k - g.n / 2) * g.sx) * 100}%;width:${g.sx * 92}%">${m < 1 ? String(m).replace(/^0/, '') : m}</div>`;
    }).join('');
  }

  function paint() {
    $('bet').textContent = fmt(bet());
    $('risk').innerHTML = Object.entries(P.RISKS).map(([id, r]) => `<button type="button" data-risk="${id}" aria-pressed="${st.risk === id}" ${st.inFlight ? 'disabled' : ''}>${r.name}</button>`).join('');
    $('rows').innerHTML = P.ROWS.map((n) => `<button type="button" data-rows="${n}" aria-pressed="${st.rows === n}" ${st.inFlight ? 'disabled' : ''}>${n}</button>`).join('');
    $('bet-down').disabled = st.inFlight > 0 || st.betIndex === 0;
    $('bet-up').disabled = st.inFlight > 0 || st.betIndex === BETS.length - 1;
    $('auto').textContent = st.auto ? `Stop (${st.auto})` : 'Auto ×10';
    $('auto50').textContent = st.auto ? `Stop (${st.auto})` : 'Auto ×50';
    $('recent').innerHTML = st.recent.map((r) => `<span class="${r >= 1 ? 'w' : ''}">×${r}</span>`).join('');
    Object.assign(s, { betIndex: st.betIndex, risk: st.risk, rows: st.rows });
    A.save();
  }

  async function dropOne() {
    const b = bet();
    if (!(await A.needCoins(b))) { st.auto = 0; paint(); return false; }
    Wallet.add(-b);
    st.inFlight++;
    paint();
    const g = geometry();
    const { path, bucket } = P.drop(g.n);
    const rect = board.getBoundingClientRect();
    const W = rect.width, H = rect.height, size = 0.032 * W;
    const pt = (x, y) => `translate(${x * W - size / 2}px, ${y * H - size / 2}px)`;
    const frames = [{ transform: pt(0.5 + (Math.random() - 0.5) * 0.01, 0.0) }];
    let k = 0;
    path.forEach((dir, i) => {
      frames.push({ transform: pt(0.5 + (k - i / 2) * g.sx, g.y0 + i * g.sy - 0.022), easing: 'ease-in' });
      k += dir;
    });
    frames.push({ transform: pt(0.5 + (bucket - g.n / 2) * g.sx, 0.9) });
    const m = document.createElement('i');
    m.className = 'meteor';
    board.appendChild(m);
    const perRow = 120;
    const dur = g.n * perRow + 260;
    // flash each peg the meteor touches
    k = 0;
    path.forEach((dir, i) => {
      const peg = pegEls[i] && pegEls[i][k + 1];
      const at = (dur * (i + 1)) / frames.length;
      setTimeout(() => { if (peg) { peg.classList.remove('hit'); void peg.offsetWidth; peg.classList.add('hit'); } A.tone(700 + i * 30, 0, 0.04, 'sine', 0.025); }, at);
      k += dir;
    });
    await m.animate(frames, { duration: dur, easing: 'linear', fill: 'forwards' }).finished.catch(() => {});
    m.remove();
    const mult = P.TABLES[g.n][st.risk].mult[bucket];
    const win = Math.round(b * mult * 100) / 100;
    if (win > 0) Wallet.add(win);
    const el = $('buckets').children[bucket];
    if (el) { el.classList.remove('land'); void el.offsetWidth; el.classList.add('land'); }
    if (mult >= 20) { A.sample('jackpot', { vol: 0.8 }); A.confetti(50); } else if (mult >= 2) A.sample('coins', { vol: 0.6, maxDur: 1.2 }); else A.tone(400 + mult * 200, 0, 0.12);
    $('last-win').textContent = fmt(win);
    $('message').innerHTML = `×${mult} → <b>${fmt(win)}</b>`;
    st.recent.unshift(mult);
    st.recent = st.recent.slice(0, 14);
    A.record({ bet: b, win, detail: `${st.rows} rows · ${P.RISKS[st.risk].name} · ×${mult}` });
    st.inFlight--;
    paint();
    return true;
  }

  async function autoDrop(n) {
    if (st.auto) { st.auto = 0; paint(); return; }
    st.auto = n;
    paint();
    while (st.auto > 0) {
      if (!(await A.needCoins(bet()))) break;
      dropOne();
      st.auto--;
      paint();
      await new Promise((r) => setTimeout(r, 280));
    }
    st.auto = 0;
    paint();
  }

  $('drop').addEventListener('click', () => dropOne());
  $('auto').addEventListener('click', () => autoDrop(10));
  $('auto50').addEventListener('click', () => autoDrop(50));
  $('bet-down').addEventListener('click', () => { if (st.betIndex > 0) { st.betIndex--; paint(); } });
  $('bet-up').addEventListener('click', () => { if (st.betIndex < BETS.length - 1) { st.betIndex++; paint(); } });
  $('risk').addEventListener('click', (e) => { const b = e.target.closest('[data-risk]'); if (b && !st.inFlight) { st.risk = b.dataset.risk; build(); paint(); } });
  $('rows').addEventListener('click', (e) => { const b = e.target.closest('[data-rows]'); if (b && !st.inFlight) { st.rows = Number(b.dataset.rows); build(); paint(); } });
  document.addEventListener('keydown', (e) => { if (e.code === 'Space' && e.target === document.body && !document.querySelector('dialog[open]')) { e.preventDefault(); dropOne(); } });

  build();
  paint();
  window.__plinko = { st, dropOne };
})();
