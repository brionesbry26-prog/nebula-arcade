/*
 * Moonlit Mochi — 6×5 pay-anywhere tumbling slot.
 * Lantern multipliers land in the base game and Free Spins. Base: lanterns on the grid when the tumbles end
 * are added and multiply the win. Free Spins: lantern values are added to a round multiplier that keeps growing
 * for the whole feature and multiplies every winning spin that lands a new lantern.
 */
(function (root, factory) {
  const g = factory(root.SlotKit || require('../arcade/slotkit.js'));
  if (typeof module === 'object' && module.exports) module.exports = g;
  else (root.ArcadeGames = root.ArcadeGames || {})[g.id] = g;
})(typeof self !== 'undefined' ? self : this, function (K) {
  'use strict';
  // pays for 8–9 / 10–11 / 12+ of a kind anywhere, multiples of the bet
  const SYMS = [
    { id: 'dango', icon: '🍡', tint: '#ff8fd0', w: 4, pays: [9.84, 24.6, 49.2] },
    { id: 'riceball', icon: '🍙', tint: '#f2f2f2', w: 6, pays: [4.92, 12.3, 24.6] },
    { id: 'mooncake', icon: '🥮', tint: '#e0a050', w: 8, pays: [3.28, 6.56, 16.4] },
    { id: 'tea', icon: '🍵', tint: '#7ed36b', w: 9, pays: [2.46, 4.1, 9.84] },
    { id: 'chime', icon: '🎐', tint: '#7bd3ff', w: 10, pays: [1.64, 2.46, 6.56] },
    { id: 'blossom', icon: '🌸', tint: '#ffb3d9', w: 12, pays: [0.98, 1.97, 4.92] },
    { id: 'peach', icon: '🍑', tint: '#ffab7a', w: 13, pays: [0.66, 1.31, 3.28] },
    { id: 'naruto', icon: '🍥', tint: '#ff9ab8', w: 14, pays: [0.49, 0.98, 2.46] },
    { id: 'cracker', icon: '🍘', tint: '#c98a4a', w: 15, pays: [0.33, 0.66, 1.64] },
  ];
  const SCATTER = { id: 'moon', icon: '🌕', tint: '#ffe58a' };
  const LANTERN = { id: 'lantern', icon: '🏮', tint: '#ff4f3d' };
  const LANTERN_VALUES = [
    { v: 2, weight: 300 }, { v: 3, weight: 220 }, { v: 4, weight: 160 }, { v: 5, weight: 120 }, { v: 6, weight: 80 },
    { v: 8, weight: 55 }, { v: 10, weight: 40 }, { v: 12, weight: 25 }, { v: 15, weight: 18 }, { v: 20, weight: 10 },
    { v: 25, weight: 6 }, { v: 50, weight: 3 }, { v: 100, weight: 1 }, { v: 200, weight: 0.3 },
  ];
  const CFG = {
    scatterW: 1.7, lanternW: 0.9, fsLanternW: 11,
    scatterPays: [{ n: 6, pay: 60 }, { n: 5, pay: 6 }, { n: 4, pay: 3 }],
    fs: [{ n: 6, spins: 16 }, { n: 5, spins: 14 }, { n: 4, spins: 12 }],
    retrigger: { n: 3, spins: 4 },
    ante: { cost: 1.25, factor: 1.25 }, buyCost: 80, maxWin: 10000,
  };
  const BY = {};
  SYMS.forEach((s) => (BY[s.id] = s));
  BY.moon = SCATTER;
  BY.lantern = LANTERN;

  const symOf = (cell) => cell.split(':')[0];
  const lanternOf = (cell) => (symOf(cell) === 'lantern' ? Number(cell.split(':')[1]) : 0);
  const special = (cell) => cell === 'moon' || symOf(cell) === 'lantern';

  function items(phase, ante, noScatter) {
    const list = SYMS.map((s) => ({ id: s.id, weight: s.w }));
    if (!noScatter) list.push({ id: 'moon', weight: CFG.scatterW * (ante ? CFG.ante.factor : 1) });
    list.push({ id: 'lantern', weight: phase === 'base' ? CFG.lanternW : CFG.fsLanternW });
    return list;
  }
  function cellFor(rng, list) {
    const id = K.pick(list, rng).id;
    return id === 'lantern' ? 'lantern:' + K.pick(LANTERN_VALUES, rng).v : id;
  }
  function payFor(sym, n) {
    const s = BY[sym];
    if (!s || !s.pays || n < 8) return 0;
    return n >= 12 ? s.pays[2] : n >= 10 ? s.pays[1] : s.pays[0];
  }

  function play(ctx, phase, session, forceScatters) {
    const rng = ctx.rng, bet = ctx.bet;
    const list = items(phase, ctx.ante && phase === 'base', !!forceScatters);
    let grid = K.fill(6, 5, () => cellFor(rng, list));
    if (forceScatters) {
      const cells = [];
      for (let c = 0; c < 6; c++) for (let r = 0; r < 5; r++) cells.push([c, r]);
      cells.sort(() => rng() - 0.5).slice(0, forceScatters).forEach(([c, r]) => (grid[c][r] = 'moon'));
    }
    const events = [{ t: 'drop', grid: K.clone(grid) }];
    let tumbleWin = 0;
    for (let guard = 0; guard < 80; guard++) {
      const counts = {};
      grid.forEach((col) => col.forEach((cell) => { if (!special(cell)) counts[cell] = (counts[cell] || 0) + 1; }));
      const wins = Object.entries(counts).map(([sym, n]) => ({ sym, n, pay: payFor(sym, n) })).filter((w) => w.pay > 0);
      if (!wins.length) break;
      const winSyms = new Set(wins.map((w) => w.sym));
      const cells = [];
      grid.forEach((col, c) => col.forEach((cell, r) => { if (winSyms.has(cell)) cells.push([c, r]); }));
      const stepWin = K.round2(wins.reduce((a, w) => a + w.pay, 0) * bet);
      tumbleWin = K.round2(tumbleWin + stepWin);
      events.push({ t: 'wins', amount: stepWin, items: wins.map((w) => ({ cells: cells.filter(([c, r]) => grid[c][r] === w.sym), amount: K.round2(w.pay * bet), label: `${w.n}× ${BY[w.sym].icon}` })) });
      events.push({ t: 'pop', cells });
      grid = K.tumble(grid, cells, () => cellFor(rng, list)).grid;
      events.push({ t: 'tumble', grid: K.clone(grid), removed: cells });
    }
    const lanterns = K.count(grid, (x) => lanternOf(x) > 0).cells;
    const values = lanterns.map(([c, r]) => lanternOf(grid[c][r]));
    const sum = values.reduce((a, b) => a + b, 0);
    let win = tumbleWin;
    if (tumbleWin > 0 && sum > 0) {
      if (session) {
        session.data.mult += sum;
        events.push({ t: 'collect', cells: lanterns, values, target: 'mult', total: session.data.mult });
        win = K.round2(tumbleWin * session.data.mult);
        events.push({ t: 'multiply', base: tumbleWin, mult: session.data.mult, result: win });
      } else {
        events.push({ t: 'collect', cells: lanterns, values, target: 'spin', total: sum });
        win = K.round2(tumbleWin * sum);
        events.push({ t: 'multiply', base: tumbleWin, mult: sum, result: win });
      }
    }
    const sc = K.count(grid, (x) => x === 'moon');
    const sp = CFG.scatterPays.find((p) => sc.n >= p.n);
    if (sp) {
      const pay = K.round2(sp.pay * bet);
      win = K.round2(win + pay);
      events.push({ t: 'scatter', cells: sc.cells, amount: pay, label: `${sc.n} Moons pay ${pay}` });
    }
    let award = null;
    if (phase === 'base') {
      const f = CFG.fs.find((x) => sc.n >= x.n);
      if (f) award = { type: 'trigger', spins: f.spins, tier: sc.n >= 5 ? 'mega' : 'big', scatters: sc.n, title: `${f.spins} FREE SPINS`, sub: `${sc.n} Full Moons rose` };
    } else if (sc.n >= CFG.retrigger.n) {
      award = { type: 'retrigger', spins: CFG.retrigger.spins, scatters: sc.n };
    }
    return { events, totalWin: win, award };
  }

  return {
    id: 'mochi',
    name: 'Moonlit Mochi',
    tagline: '6×5 · pays anywhere · growing lantern multiplier',
    theme: { edge: '#ff8f5a', edge2: '#ffe58a', bg1: '#4a1450', bg2: '#140a2e', music: 0.92 },
    cols: 6, rows: 5,
    bets: [0.4, 1, 2, 5, 10, 20, 50, 100],
    maxWin: CFG.maxWin,
    ante: { cost: CFG.ante.cost, name: 'Ante', desc: '2× Free Spins chance' },
    spinIcons: SYMS.map((s) => s.icon),
    describe(cell) {
      const s = BY[symOf(cell)];
      const v = lanternOf(cell);
      return { icon: s.icon, tint: s.tint, badge: v ? 'x' + v : null, frame: v ? 'lantern' : null, label: s.id };
    },
    idleGrid(rng) { return K.fill(6, 5, () => cellFor(rng, items('base', false, true).filter((i) => i.id !== 'lantern'))); },
    buys(ctx) {
      return [{ id: 'fs', label: 'Buy Free Spins', cost: CFG.buyCost, icon: '🌕', desc: 'Lands 4–6 Full Moons: 12, 14 or 16 Free Spins.', disabled: ctx.ante ? 'Off while Ante is on' : '' }];
    },
    baseSpin(ctx) { return play(ctx, 'base', null); },
    buy(id, ctx) { return play(ctx, 'base', null, K.pick([{ n: 4, weight: 78 }, { n: 5, weight: 18 }, { n: 6, weight: 4 }], ctx.rng).n); },
    startFeature(award) { return { kind: 'free', remaining: award.spins, played: 0, totalWin: 0, data: { mult: 0 }, label: 'Free Spins Left' }; },
    featureSpin(session, ctx) {
      session.remaining -= 1;
      session.played += 1;
      const res = play(ctx, 'free', session);
      if (res.award) session.remaining += res.award.spins;
      return res;
    },
    featureHud(session) { return [{ key: 'mult', label: 'Round Multiplier', value: session.data.mult ? 'x' + session.data.mult : '—' }]; },
    rules(fmt, bet) {
      const rows = SYMS.map((s) => `<tr><td class="ico">${s.icon}</td><td>${s.id}</td>${s.pays.map((p) => `<td class="num">${fmt(p * bet)}</td>`).join('')}</tr>`).join('');
      return `
        <h3>How it plays</h3>
        <p>6 columns × 5 rows. 8 or more of the same symbol anywhere on the grid pay. Winning symbols burst and new ones tumble in until there are no more wins.</p>
        <h3>🏮 Lantern multipliers</h3>
        <p>Lanterns can land on any column in the base game and Free Spins, each with a value from x2 to x200. They stay until the tumbles end.
        In the base game, all lanterns on the grid are added and multiply the spin's win.</p>
        <h3>🌕 Full Moon scatter</h3>
        <p>Pays anywhere: 4 → ${fmt(3 * bet)}, 5 → ${fmt(6 * bet)}, 6+ → ${fmt(60 * bet)}. 4 Moons award 12 Free Spins, 5 award 14, 6 or more award 16.</p>
        <h3>Free Spins</h3>
        <p>Whenever a spin with a win lands lanterns, their values are added to the <b>Round Multiplier</b>, and that spin's win is multiplied by the whole Round Multiplier.
        The Round Multiplier never resets during the feature. 3 or more Moons add ${CFG.retrigger.spins} more spins.</p>
        <h3>Ante — ${CFG.ante.cost}× bet</h3><p>More Moons land, so Free Spins come about twice as often. Buy Free Spins is off while Ante is on.</p>
        <h3>Buy Free Spins — ${CFG.buyCost}× bet</h3>
        <h3>Paytable (bet ${fmt(bet)})</h3>
        <table><thead><tr><th></th><th>Symbol</th><th class="num">8–9</th><th class="num">10–11</th><th class="num">12+</th></tr></thead><tbody>${rows}</tbody></table>
        <p>Maximum win ${CFG.maxWin.toLocaleString()}× bet.</p>`;
    },
  };
});
