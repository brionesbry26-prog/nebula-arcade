/*
 * Comet Cherries — 5×3, 20 fixed lines, cascading wins.
 * Stardust-framed symbols (reels 2–4) that are part of a win turn into Comet Wilds on the next cascade,
 * and any multiplier on them is collected. The spin's win is multiplied by the multipliers collected.
 */
(function (root, factory) {
  const g = factory(root.SlotKit || require('../arcade/slotkit.js'));
  if (typeof module === 'object' && module.exports) module.exports = g;
  else (root.ArcadeGames = root.ArcadeGames || {})[g.id] = g;
})(typeof self !== 'undefined' ? self : this, function (K) {
  'use strict';
  const LINES = [
    [1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [2, 2, 2, 2, 2], [0, 1, 2, 1, 0], [2, 1, 0, 1, 2],
    [0, 0, 1, 2, 2], [2, 2, 1, 0, 0], [1, 0, 0, 0, 1], [1, 2, 2, 2, 1], [0, 1, 1, 1, 0],
    [2, 1, 1, 1, 2], [1, 0, 1, 2, 1], [1, 2, 1, 0, 1], [0, 1, 0, 1, 0], [2, 1, 2, 1, 2],
    [1, 1, 0, 1, 1], [1, 1, 2, 1, 1], [0, 2, 0, 2, 0], [2, 0, 2, 0, 2], [0, 2, 2, 2, 0],
  ];
  // pays: multiples of the total bet for 3/4/5 in a row from the left
  const SYMS = [
    { id: 'seven', icon: '7️⃣', tint: '#ff4f6d', w: 3, pays: { 3: 0.67, 4: 2.23, 5: 6.7 } },
    { id: 'star', icon: '⭐', tint: '#ffd25a', w: 5, pays: { 3: 0.45, 4: 1.34, 5: 4.46 } },
    { id: 'bell', icon: '🔔', tint: '#ffb36b', w: 7, pays: { 3: 0.28, 4: 0.84, 5: 2.79 } },
    { id: 'melon', icon: '🍉', tint: '#6bff9e', w: 9, pays: { 3: 0.23, 4: 0.56, 5: 1.67 } },
    { id: 'grape', icon: '🍇', tint: '#b072ff', w: 10, pays: { 3: 0.17, 4: 0.45, 5: 1.4 } },
    { id: 'orange', icon: '🍊', tint: '#ff9a3d', w: 12, pays: { 3: 0.11, 4: 0.28, 5: 0.84 } },
    { id: 'lemon', icon: '🍋', tint: '#ffe95a', w: 13, pays: { 3: 0.08, 4: 0.23, 5: 0.67 } },
    { id: 'cherry', icon: '🍒', tint: '#ff3f6a', w: 14, pays: { 3: 0.08, 4: 0.2, 5: 0.56 } },
  ];
  const WILD = { id: 'wild', icon: '☄️', tint: '#ffd25a', w: 2.4, pays: { 3: 0.67, 4: 2.23, 5: 6.7 } };
  const SCATTER = { id: 'scatter', icon: '🌠', tint: '#b072ff' };
  const MULTS = [
    { v: 2, weight: 30 }, { v: 3, weight: 22 }, { v: 5, weight: 15 }, { v: 8, weight: 10 }, { v: 10, weight: 8 },
    { v: 15, weight: 5 }, { v: 25, weight: 3 }, { v: 50, weight: 1.5 }, { v: 100, weight: 0.5 },
  ];
  const CFG = {
    frameChance: 0.12, frameMultChance: 0.35, fsFrameChance: 0.24, fsFrameMultChance: 0.75, scatterWeight: 1.6, featureScatterWeight: 1.4,
    fs: { min: 3, base: 12, perExtra: 2 }, buyCost: 80, maxWin: 10000,
  };
  const PAYS = {};
  const BY = {};
  SYMS.concat([WILD]).forEach((s) => { PAYS[s.id] = s.pays; BY[s.id] = s; });
  BY.scatter = SCATTER;

  const symOf = (cell) => { const p = cell.split(':'); return p[0] === 'f' ? p[1] : p[0]; };
  const isWild = (cell) => symOf(cell) === 'wild';
  const isScatter = (cell) => cell === 'scatter';
  const isFramed = (cell) => cell.startsWith('f:');
  const frameMult = (cell) => { const p = cell.split(':'); return p[0] === 'f' && p[2] ? Number(p[2]) : 0; };
  const reel = (scw) => SYMS.map((s) => ({ id: s.id, weight: s.w })).concat([{ id: 'wild', weight: WILD.w }, { id: 'scatter', weight: scw }]);
  const REEL_BASE = reel(CFG.scatterWeight);
  const REEL_FS = reel(CFG.featureScatterWeight);
  const REEL_NOSCAT = reel(0);

  function cellFor(c, rng, items, fs) {
    const id = K.pick(items, rng).id;
    if (c >= 1 && c <= 3 && id !== 'wild' && id !== 'scatter' && rng() < (fs ? CFG.fsFrameChance : CFG.frameChance)) {
      return rng() < (fs ? CFG.fsFrameMultChance : CFG.frameMultChance) ? `f:${id}:${K.pick(MULTS, rng).v}` : `f:${id}`;
    }
    return id;
  }

  function play(ctx, phase, session, forceScatters) {
    const rng = ctx.rng, bet = ctx.bet;
    const items = phase === 'base' ? REEL_BASE : REEL_FS;
    const fs = phase !== 'base';
    let grid = K.fill(5, 3, (c) => cellFor(c, rng, forceScatters ? REEL_NOSCAT : items, fs));
    if (forceScatters) {
      const cols = [0, 1, 2, 3, 4].sort(() => rng() - 0.5).slice(0, forceScatters);
      cols.forEach((c) => (grid[c][Math.floor(rng() * 3)] = 'scatter'));
    }
    const events = [{ t: 'spin', grid: K.clone(grid) }];
    let tumbleWin = 0, collected = 0;
    for (let guard = 0; guard < 60; guard++) {
      const wins = K.evalLines(grid, LINES, { symOf, isWild, isScatter, pays: PAYS });
      if (!wins.length) break;
      const stepWin = K.round2(wins.reduce((a, w) => a + w.value, 0) * bet);
      tumbleWin = K.round2(tumbleWin + stepWin);
      events.push({
        t: 'wins', amount: stepWin,
        items: wins.map((w) => ({ cells: w.cells, line: w.cells, amount: K.round2(w.value * bet), label: `Line ${w.line + 1} · ${w.count}× ${BY[w.symbol].icon}` })),
      });
      const winCells = K.uniqueCells(wins.flatMap((w) => w.cells));
      const framed = winCells.filter(([c, r]) => isFramed(grid[c][r]));
      const multCells = framed.filter(([c, r]) => frameMult(grid[c][r]) > 0);
      if (multCells.length) {
        const values = multCells.map(([c, r]) => frameMult(grid[c][r]));
        const sum = values.reduce((a, b) => a + b, 0);
        collected += sum;
        if (session) session.data.mult += sum;
        events.push({ t: 'collect', cells: multCells, values, target: session ? 'mult' : 'spin', total: session ? session.data.mult : collected });
      }
      const removed = winCells.filter(([c, r]) => !isFramed(grid[c][r]));
      events.push({ t: 'pop', cells: removed });
      if (framed.length) {
        framed.forEach(([c, r]) => (grid[c][r] = 'wild'));
        events.push({ t: 'set', cells: framed.map(([c, r]) => [c, r, 'wild']), fx: 'transform', msg: 'Framed symbols turn into Comet Wilds!' });
      }
      const tb = K.tumble(grid, removed, (c) => cellFor(c, rng, items, fs));
      grid = tb.grid;
      events.push({ t: 'tumble', grid: K.clone(grid), removed });
    }
    let win = tumbleWin;
    const mult = session ? session.data.mult : collected;
    if (tumbleWin > 0 && collected > 0) {
      win = K.round2(tumbleWin * mult);
      events.push({ t: 'multiply', base: tumbleWin, mult, result: win });
    }
    const sc = K.count(grid, isScatter);
    let award = null;
    if (sc.n >= CFG.fs.min) {
      const spins = CFG.fs.base + CFG.fs.perExtra * (sc.n - CFG.fs.min);
      events.push({ t: 'scatter', cells: sc.cells });
      award = phase === 'base'
        ? { type: 'trigger', spins, tier: sc.n > CFG.fs.min ? 'mega' : 'big', scatters: sc.n, title: `${spins} FREE SPINS`, sub: `${sc.n} Shooting Stars landed` }
        : { type: 'retrigger', spins, scatters: sc.n };
    }
    return { events, totalWin: win, award };
  }

  return {
    _cfg: CFG,
    id: 'comet',
    name: 'Comet Cherries',
    tagline: '5×3 · 20 lines · cascades · framed wilds',
    theme: { edge: '#ff4f6d', edge2: '#ffd25a', bg1: '#4a0f2e', bg2: '#140a2e', music: 1.04 },
    cols: 5, rows: 3,
    bets: [0.4, 1, 2, 5, 10, 20, 50, 100],
    maxWin: CFG.maxWin,
    spinIcons: SYMS.map((s) => s.icon).concat([WILD.icon]),
    describe(cell) {
      const s = BY[symOf(cell)];
      const m = frameMult(cell);
      return { icon: s.icon, tint: s.tint, frame: isFramed(cell) ? 'star' : null, badge: m ? 'x' + m : null, label: s.id };
    },
    idleGrid(rng) { return K.fill(5, 3, (c) => cellFor(c, rng, REEL_NOSCAT)); },
    buys() {
      return [{ id: 'fs', label: 'Buy Free Spins', cost: CFG.buyCost, icon: '🌠', desc: 'Lands 3–5 Shooting Stars: 12, 14 or 16 Free Spins.' }];
    },
    baseSpin(ctx) { return play(ctx, 'base', null); },
    buy(id, ctx) {
      const n = K.pick([{ n: 3, weight: 80 }, { n: 4, weight: 16 }, { n: 5, weight: 4 }], ctx.rng).n;
      return play(ctx, 'base', null, n);
    },
    startFeature(award) {
      return { kind: 'free', remaining: award.spins, played: 0, totalWin: 0, data: { mult: 0 }, label: 'Free Spins Left' };
    },
    featureSpin(session, ctx) {
      session.remaining -= 1;
      session.played += 1;
      const res = play(ctx, 'free', session);
      if (res.award) session.remaining += res.award.spins;
      return res;
    },
    featureHud(session) { return [{ key: 'mult', label: 'Collected Multiplier', value: session.data.mult ? 'x' + session.data.mult : '—' }]; },
    rules(fmt, bet) {
      const rows = SYMS.concat([WILD]).map((s) => `<tr><td class="ico">${s.icon}</td><td>${s.id}</td>${[3, 4, 5].map((n) => `<td class="num">${fmt(s.pays[n] * bet)}</td>`).join('')}</tr>`).join('');
      return `
        <h3>How it plays</h3>
        <p>5 reels, 3 rows and 20 fixed lines. Wins pay left to right from the first reel. Only the highest win per line is paid; wins on different lines are added.
        Winning symbols burst and the symbols above cascade down; cascades continue until there are no more wins.</p>
        <h3>☄️ Comet Wild</h3><p>Substitutes for every symbol except the 🌠 Shooting Star.</p>
        <h3>Stardust frames</h3>
        <p>Symbols on reels 2, 3 and 4 can land inside a glowing frame. A framed symbol that is part of a win does not burst: it turns into a Comet Wild on the next cascade.
        Some framed symbols carry a multiplier (x2 to x100). When they are part of a win the multiplier is collected, and the spin's total win is multiplied by everything collected.</p>
        <h3>🌠 Free Spins</h3>
        <p>3 Shooting Stars anywhere award ${CFG.fs.base} Free Spins, +${CFG.fs.perExtra} for each extra star. Multipliers collected during Free Spins add up and stay for the whole feature;
        a free spin that collects a new multiplier pays its win × the feature total. Free Spins can be retriggered.</p>
        <h3>Buy Free Spins — ${CFG.buyCost}× bet</h3>
        <h3>Paytable (bet ${fmt(bet)})</h3>
        <table><thead><tr><th></th><th>Symbol</th><th class="num">3</th><th class="num">4</th><th class="num">5</th></tr></thead><tbody>${rows}</tbody></table>
        <p>Maximum win ${CFG.maxWin.toLocaleString()}× bet: when reached, the spin or feature ends.</p>`;
    },
  };
});
