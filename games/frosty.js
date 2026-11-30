/*
 * Frosty Fortune — 5×3, 15 lines, classic spinning reels.
 * Frost Wilds expand to fill their reel (when that makes a win) and get a random multiplier.
 * Multipliers of wilds on the same line add up. Two modes: Blizzard (Free Spins more often) and
 * Glacier (Free Spins rarer, bigger multipliers). Expanded wilds stay for the whole Free Spins round.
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
  ];
  const SYMS = [
    { id: 'bear', icon: '🐻‍❄️', tint: '#d8f3ff', w: 3, pays: { 3: 0.7, 4: 2.64, 5: 7.04 } },
    { id: 'penguin', icon: '🐧', tint: '#7bd3ff', w: 5, pays: { 3: 0.44, 4: 1.41, 5: 3.52 } },
    { id: 'owl', icon: '🦉', tint: '#c9a27a', w: 5, pays: { 3: 0.44, 4: 1.41, 5: 3.52 } },
    { id: 'fox', icon: '🦊', tint: '#ff9a3d', w: 7, pays: { 3: 0.26, 4: 0.7, 5: 1.76 } },
    { id: 'snowman', icon: '⛄', tint: '#ffffff', w: 7, pays: { 3: 0.26, 4: 0.7, 5: 1.76 } },
    { id: 'gem', icon: '💠', tint: '#57e3ff', w: 10, pays: { 3: 0.09, 4: 0.26, 5: 0.53 } },
    { id: 'mitten', icon: '🧤', tint: '#ff5fb7', w: 10, pays: { 3: 0.09, 4: 0.26, 5: 0.53 } },
    { id: 'cocoa', icon: '☕', tint: '#a8693f', w: 11, pays: { 3: 0.07, 4: 0.22, 5: 0.44 } },
    { id: 'flake', icon: '🔹', tint: '#6b7bff', w: 11, pays: { 3: 0.07, 4: 0.22, 5: 0.44 } },
  ];
  const WILD = { id: 'wild', icon: '❄️', tint: '#9ef0ff', pays: { 3: 0.7, 4: 2.64, 5: 7.04 } };
  const SCATTER = { id: 'scatter', icon: '🏔️', tint: '#b8e4ff' };
  const MODES = {
    blizzard: {
      name: 'Blizzard', desc: 'Free Spins come more often; multipliers are smaller.',
      scatterW: 3.5, wildW: 1.5, fsWildW: 0.6,
      mults: [{ v: 2, weight: 30 }, { v: 3, weight: 24 }, { v: 4, weight: 16 }, { v: 5, weight: 12 }, { v: 6, weight: 8 }, { v: 8, weight: 5 }, { v: 10, weight: 3 }, { v: 15, weight: 1.5 }, { v: 25, weight: 0.5 }],
      buy: 27, premium: 136,
    },
    glacier: {
      name: 'Glacier', desc: 'Free Spins are rarer; multipliers are much bigger.',
      scatterW: 2.8, wildW: 1.5, fsWildW: 0.6,
      mults: [{ v: 2, weight: 18 }, { v: 3, weight: 16 }, { v: 5, weight: 14 }, { v: 8, weight: 12 }, { v: 10, weight: 10 }, { v: 15, weight: 8 }, { v: 25, weight: 6 }, { v: 50, weight: 3 }, { v: 100, weight: 1 }],
      buy: 60, premium: 310,
    },
  };
  const CFG = { fsSpins: 10, retrigger: 5, fsScatterW: 1.6, premiumCost: 280, maxWin: 10000, scatterReels: [0, 2, 4] };
  const PAYS = {};
  const BY = {};
  SYMS.concat([WILD]).forEach((s) => { PAYS[s.id] = s.pays; BY[s.id] = s; });
  BY.scatter = SCATTER;

  const symOf = (cell) => cell.split(':')[0];
  const isWild = (cell) => symOf(cell) === 'wild';
  const isScatter = (cell) => cell === 'scatter';
  const multOf = (cell) => { const p = cell.split(':'); return p[0] === 'wild' && p[1] ? Number(p[1]) : 0; };
  const mode = (ctx) => MODES[ctx.mode] || MODES.blizzard;

  function reelItems(c, m, phase) {
    const items = SYMS.map((s) => ({ id: s.id, weight: s.w }));
    items.push({ id: 'wild', weight: phase === 'base' ? m.wildW : m.fsWildW });
    if (CFG.scatterReels.includes(c)) items.push({ id: 'scatter', weight: phase === 'base' ? m.scatterW : CFG.fsScatterW });
    return items;
  }

  function lineWins(grid) {
    return K.evalLines(grid, LINES, { symOf, isWild, isScatter, pays: PAYS, multOf });
  }

  /** Expand every wild reel that takes part in a win once expanded. Returns expanded columns. */
  function expandWilds(grid, ctx, sticky) {
    const m = mode(ctx);
    const cand = [];
    for (let c = 0; c < 5; c++) if (!sticky[c] && grid[c].some((x) => isWild(x)) && !grid[c].includes('scatter')) cand.push(c);
    if (!cand.length) return [];
    const trial = K.clone(grid);
    cand.forEach((c) => (trial[c] = ['wild:1', 'wild:1', 'wild:1']));
    const wins = lineWins(trial);
    const used = cand.filter((c) => wins.some((w) => w.cells.some(([x]) => x === c)));
    const table = sticky.fs ? m.mults : MODES.blizzard.mults;
    return used.map((c) => {
      const v = K.pick(table, ctx.rng).v;
      grid[c] = [`wild:${v}`, `wild:${v}`, `wild:${v}`];
      return { col: c, mult: v };
    });
  }

  function play(ctx, phase, session, opts = {}) {
    const rng = ctx.rng, bet = ctx.bet, m = mode(ctx);
    const sticky = session ? session.data.sticky : [null, null, null, null, null];
    sticky.fs = !!session;
    const grid = K.fill(5, 3, (c, r) => (sticky[c] ? sticky[c][r] : K.pick(reelItems(c, m, phase), rng).id));
    if (opts.forceScatters) CFG.scatterReels.forEach((c) => (grid[c][Math.floor(rng() * 3)] = 'scatter'));
    if (opts.forceWild) {
      const free = [0, 1, 2, 3, 4].filter((c) => !sticky[c]);
      const c = free[Math.floor(rng() * free.length)];
      grid[c][Math.floor(rng() * 3)] = 'wild';
    }
    const hold = sticky.map((s, c) => (s ? c : -1)).filter((c) => c >= 0);
    const events = [{ t: 'spin', grid: K.clone(grid), holdCols: hold }];
    const expanded = expandWilds(grid, ctx, sticky);
    if (opts.forceWild && !expanded.length) {
      // premium buy: the guaranteed wild always expands
      const c = grid.findIndex((col, i) => !sticky[i] && col.some(isWild) && !col.includes('scatter'));
      const v = K.pick(m.mults, rng).v;
      grid[c] = [`wild:${v}`, `wild:${v}`, `wild:${v}`];
      expanded.push({ col: c, mult: v });
    }
    expanded.forEach((e) => {
      events.push({ t: 'set', cells: [0, 1, 2].map((r) => [e.col, r, grid[e.col][r]]), fx: 'expand', msg: `Frost Wild expands with x${e.mult}!` });
      if (session) sticky[e.col] = grid[e.col].slice();
    });
    const wins = lineWins(grid);
    let win = 0;
    if (wins.length) {
      win = K.round2(wins.reduce((a, w) => a + w.value, 0) * bet);
      events.push({
        t: 'wins', amount: win,
        items: wins.map((w) => ({ cells: w.cells, line: w.cells, amount: K.round2(w.value * bet), label: `Line ${w.line + 1} · ${w.count}× ${BY[w.symbol].icon}${w.mult ? ` × x${w.mult}` : ''}` })),
      });
    }
    let award = null;
    const scAll = K.count(grid, isScatter);
    if (phase !== 'base' && scAll.n >= 3) {
      events.push({ t: 'scatter', cells: scAll.cells });
      award = { type: 'retrigger', spins: CFG.retrigger, scatters: scAll.n };
    }
    if (phase === 'base') {
      const sc = scAll;
      if (sc.n >= 3) {
        events.push({ t: 'scatter', cells: sc.cells });
        award = { type: 'trigger', spins: CFG.fsSpins, tier: ctx.mode === 'glacier' ? 'super' : 'big', scatters: 3, title: `${CFG.fsSpins} FREE SPINS`, sub: `${m.name} mode · expanded wilds stay for the whole round`, premium: !!opts.premium };
      }
    }
    return { events, totalWin: win, award };
  }

  return {
    _cfg: CFG, _modes: MODES,
    id: 'frosty',
    name: 'Frosty Fortune',
    tagline: '5×3 · 15 lines · expanding multiplier wilds',
    theme: { edge: '#57e3ff', edge2: '#d8f3ff', bg1: '#0f3a6e', bg2: '#0b1430', music: 0.96 },
    cols: 5, rows: 3,
    bets: [0.3, 1, 2, 5, 10, 20, 50, 100],
    maxWin: CFG.maxWin,
    modes: Object.entries(MODES).map(([id, m]) => ({ id, name: m.name, desc: m.desc })),
    spinIcons: SYMS.map((s) => s.icon).concat([WILD.icon]),
    describe(cell) {
      const s = BY[symOf(cell)];
      const v = multOf(cell);
      return { icon: s.icon, tint: s.tint, badge: v > 1 ? 'x' + v : null, frame: v ? 'ice' : null, cls: v ? 'expanded' : '', label: s.id };
    },
    idleGrid(rng) { return K.fill(5, 3, () => K.pick(SYMS.map((s) => ({ id: s.id, weight: s.w })), rng).id); },
    buys(ctx) {
      const m = mode(ctx);
      return [
        { id: 'fs', label: 'Buy Free Spins', cost: m.buy, icon: '🏔️', desc: `${CFG.fsSpins} Free Spins in ${m.name} mode.` },
        { id: 'premium', label: 'Premium Buy', cost: m.premium, icon: '❄️', desc: `${CFG.fsSpins} Free Spins with a Frost Wild guaranteed to expand on the first free spin.` },
      ];
    },
    baseSpin(ctx) { return play(ctx, 'base', null); },
    buy(id, ctx) { return play(ctx, 'base', null, { forceScatters: true, premium: id === 'premium' }); },
    startFeature(award) {
      return { kind: 'free', remaining: award.spins, played: 0, totalWin: 0, data: { sticky: [null, null, null, null, null], premium: !!award.premium }, label: 'Free Spins Left' };
    },
    featureSpin(session, ctx) {
      session.remaining -= 1;
      session.played += 1;
      const forceWild = session.data.premium && session.played === 1;
      const res = play(ctx, 'free', session, { forceWild });
      if (res.award) session.remaining += res.award.spins;
      return res;
    },
    featureHud(session) {
      const s = session.data.sticky.filter(Boolean);
      return [{ key: 'sticky', label: 'Sticky Wilds', value: s.length ? s.map((col) => 'x' + multOf(col[0])).join(' + ') : '—' }];
    },
    rules(fmt, bet, ctx) {
      const m = mode(ctx);
      const rows = SYMS.concat([WILD]).map((s) => `<tr><td class="ico">${s.icon}</td><td>${s.id}</td>${[3, 4, 5].map((n) => `<td class="num">${fmt(s.pays[n] * bet)}</td>`).join('')}</tr>`).join('');
      const list = (mm) => mm.mults.map((x) => 'x' + x.v).join(', ');
      return `
        <h3>How it plays</h3>
        <p>5 reels, 3 rows and 15 fixed lines. Wins pay left to right from the first reel; only the highest win per line is paid.</p>
        <h3>❄️ Expanding Frost Wild</h3>
        <p>Substitutes for every symbol except 🏔️. When a Frost Wild lands and expanding it would make a win, it fills its whole reel and gets a random multiplier.
        If a line passes through more than one expanded wild, their multipliers add together. In the base game multipliers come from the Blizzard list in both modes.</p>
        <h3>Modes</h3>
        <ul><li><b>Blizzard</b>: Free Spins more often. Multipliers: ${list(MODES.blizzard)}.</li>
        <li><b>Glacier</b>: Free Spins rarer. Multipliers: ${list(MODES.glacier)}.</li></ul>
        <p>You are playing <b>${m.name}</b>.</p>
        <h3>🏔️ Free Spins</h3>
        <p>🏔️ lands on reels 1, 3 and 5. 3 of them award ${CFG.fsSpins} Free Spins. Every wild that expands during the round
        stays on its reel, with its multiplier, until the round ends. 3 🏔️ during Free Spins add ${CFG.retrigger} more spins.</p>
        <h3>Buy</h3>
        <ul><li>Buy Free Spins: ${MODES.blizzard.buy}× bet in Blizzard, ${MODES.glacier.buy}× bet in Glacier.</li>
        <li>Premium Buy: ${MODES.blizzard.premium}× bet in Blizzard, ${MODES.glacier.premium}× bet in Glacier. A Frost Wild is guaranteed to expand on the first free spin.</li></ul>
        <h3>Paytable (bet ${fmt(bet)})</h3>
        <table><thead><tr><th></th><th>Symbol</th><th class="num">3</th><th class="num">4</th><th class="num">5</th></tr></thead><tbody>${rows}</tbody></table>
        <p>Maximum win ${CFG.maxWin.toLocaleString()}× bet: when a Free Spins round reaches it, the round ends and the win is paid.</p>`;
    },
  };
});
