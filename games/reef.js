/*
 * Pixel Reef — 7×7 cluster pays (5+ touching symbols), cascading.
 * Every cell where a cluster bursts gets a bubble mark; a second burst on a marked cell turns it into a x2
 * Coral Spot, and every later burst doubles it (up to x128). A cluster's win is multiplied by the sum of the
 * Coral Spots under it. Spots reset each base spin and stay for the whole Free Spins round.
 */
(function (root, factory) {
  const g = factory(root.SlotKit || require('../arcade/slotkit.js'));
  if (typeof module === 'object' && module.exports) module.exports = g;
  else (root.ArcadeGames = root.ArcadeGames || {})[g.id] = g;
})(typeof self !== 'undefined' ? self : this, function (K) {
  'use strict';
  const N = 7;
  // cluster pays by size bucket: 5, 6, 7, 8-9, 10-11, 12-14, 15+ (multiples of the bet)
  const BUCKETS = [5, 6, 7, 8, 10, 12, 15];
  const SYMS = [
    { id: 'dolphin', icon: '🐬', tint: '#57b8ff', w: 5, pays: [2.69, 4.03, 6.72, 13.44, 26.88, 67.2, 161.28] },
    { id: 'octopus', icon: '🐙', tint: '#ff6fa8', w: 7, pays: [1.61, 2.69, 4.3, 8.06, 16.13, 40.32, 94.08] },
    { id: 'puffer', icon: '🐡', tint: '#ffd25a', w: 9, pays: [1.08, 1.61, 2.69, 5.38, 10.75, 26.88, 67.2] },
    { id: 'crab', icon: '🦀', tint: '#ff5a3d', w: 11, pays: [0.81, 1.08, 1.88, 3.76, 8.06, 18.82, 40.32] },
    { id: 'fish', icon: '🐠', tint: '#ffab3d', w: 12, pays: [0.54, 0.81, 1.34, 2.69, 5.38, 13.44, 26.88] },
    { id: 'shell', icon: '🐚', tint: '#ffd9c9', w: 13, pays: [0.4, 0.67, 1.08, 2.15, 4.03, 10.75, 21.5] },
    { id: 'jelly', icon: '🪼', tint: '#c9a2ff', w: 14, pays: [0.27, 0.54, 0.81, 1.61, 3.23, 8.06, 16.13] },
  ];
  const WILD = { id: 'wild', icon: '🫧', tint: '#bff4ff' };
  const SCATTER = { id: 'coral', icon: '🪸', tint: '#ff7a8a' };
  const CFG = {
    wildW: 1.2, fsWildW: 2.6, scatterW: 0.42, fsScatterW: 0.36, maxSpot: 128,
    fs: [{ n: 5, spins: 15 }, { n: 4, spins: 12 }, { n: 3, spins: 10 }], retrigger: { n: 3, spins: 5 },
    buyCost: 72, maxWin: 10000,
  };
  const BY = {};
  SYMS.forEach((s) => (BY[s.id] = s));
  BY.wild = WILD;
  BY.coral = SCATTER;

  const isWild = (x) => x === 'wild';
  const isScatter = (x) => x === 'coral';
  const symOf = (x) => x;
  const list = (scw, ww = CFG.wildW) => SYMS.map((s) => ({ id: s.id, weight: s.w })).concat([{ id: 'wild', weight: ww }, { id: 'coral', weight: scw }]);
  const L_BASE = list(CFG.scatterW), L_FS = list(CFG.fsScatterW, CFG.fsWildW), L_NOSC = list(0);

  function payFor(sym, n) {
    let i = -1;
    BUCKETS.forEach((b, k) => { if (n >= b) i = k; });
    return i < 0 ? 0 : BY[sym].pays[i];
  }
  const emptySpots = () => Array.from({ length: N }, () => Array(N).fill(0));

  function play(ctx, phase, session, forceScatters) {
    const rng = ctx.rng, bet = ctx.bet;
    const items = forceScatters ? L_NOSC : phase === 'base' ? L_BASE : L_FS;
    let grid = K.fill(N, N, () => K.pick(items, rng).id);
    if (forceScatters) {
      const cells = [];
      for (let c = 0; c < N; c++) for (let r = 0; r < N; r++) cells.push([c, r]);
      cells.sort(() => rng() - 0.5).slice(0, forceScatters).forEach(([c, r]) => (grid[c][r] = 'coral'));
    }
    // spots: 0 = none, 1 = bubble mark, >=2 = multiplier
    const spots = session ? session.data.spots : emptySpots();
    const events = [{ t: 'drop', grid: K.clone(grid) }, { t: 'spots', spots: spots.map((c) => c.slice()) }];
    let win = 0;
    for (let guard = 0; guard < 80; guard++) {
      const found = K.clusters(grid, { symOf, isWild, skip: isScatter, minSize: 5 });
      if (!found.length) break;
      let stepWin = 0;
      const items2 = found.map((cl) => {
        const mult = cl.cells.reduce((a, [c, r]) => a + (spots[c][r] >= 2 ? spots[c][r] : 0), 0);
        const base = payFor(cl.symbol, cl.cells.length);
        const amount = K.round2(base * bet * (mult || 1));
        stepWin += amount;
        return { cells: cl.cells, amount, label: `${cl.cells.length}× ${BY[cl.symbol].icon}${mult ? ` × x${mult}` : ''}` };
      });
      stepWin = K.round2(stepWin);
      win = K.round2(win + stepWin);
      events.push({ t: 'wins', amount: stepWin, items: items2 });
      const cells = K.uniqueCells(found.flatMap((cl) => cl.cells));
      cells.forEach(([c, r]) => {
        const s = spots[c][r];
        spots[c][r] = s === 0 ? 1 : s === 1 ? 2 : Math.min(CFG.maxSpot, s * 2);
      });
      events.push({ t: 'pop', cells });
      events.push({ t: 'spots', spots: spots.map((c) => c.slice()), cells });
      grid = K.tumble(grid, cells, () => K.pick(items, rng).id).grid;
      events.push({ t: 'tumble', grid: K.clone(grid), removed: cells });
    }
    const sc = K.count(grid, isScatter);
    let award = null;
    if (phase === 'base') {
      const f = CFG.fs.find((x) => sc.n >= x.n);
      if (f) {
        events.push({ t: 'scatter', cells: sc.cells });
        award = { type: 'trigger', spins: f.spins, tier: sc.n >= 4 ? 'mega' : 'big', scatters: sc.n, title: `${f.spins} FREE SPINS`, sub: `${sc.n} Coral Scatters · Coral Spots stay all round` };
      }
    } else if (sc.n >= CFG.retrigger.n) {
      events.push({ t: 'scatter', cells: sc.cells });
      award = { type: 'retrigger', spins: CFG.retrigger.spins, scatters: sc.n };
    }
    return { events, totalWin: win, award };
  }

  return {
    id: 'reef',
    name: 'Pixel Reef',
    tagline: '7×7 · cluster pays · doubling Coral Spots',
    theme: { edge: '#2ad4b0', edge2: '#57b8ff', bg1: '#0e4a5e', bg2: '#081a30', music: 1.0 },
    cols: N, rows: N,
    bets: [0.2, 0.5, 1, 2, 5, 10, 20, 50],
    maxWin: CFG.maxWin,
    hasSpots: true,
    spinIcons: SYMS.map((s) => s.icon),
    describe(cell) { const s = BY[cell]; return { icon: s.icon, tint: s.tint, label: s.id }; },
    idleGrid(rng) { return K.fill(N, N, () => K.pick(L_NOSC.filter((i) => i.id !== 'wild'), rng).id); },
    buys() { return [{ id: 'fs', label: 'Buy Free Spins', cost: CFG.buyCost, icon: '🪸', desc: 'Lands 3–5 Coral Scatters: 10, 12 or 15 Free Spins.' }]; },
    baseSpin(ctx) { return play(ctx, 'base', null); },
    buy(id, ctx) { return play(ctx, 'base', null, K.pick([{ n: 3, weight: 75 }, { n: 4, weight: 20 }, { n: 5, weight: 5 }], ctx.rng).n); },
    startFeature(award) { return { kind: 'free', remaining: award.spins, played: 0, totalWin: 0, data: { spots: emptySpots() }, label: 'Free Spins Left' }; },
    featureSpin(session, ctx) {
      session.remaining -= 1;
      session.played += 1;
      const res = play(ctx, 'free', session);
      if (res.award) session.remaining += res.award.spins;
      return res;
    },
    featureHud(session) {
      let best = 0, n = 0;
      session.data.spots.forEach((col) => col.forEach((v) => { if (v >= 2) { n++; best = Math.max(best, v); } }));
      return [{ key: 'spots', label: 'Coral Spots', value: n ? `${n} · best x${best}` : '—' }];
    },
    rules(fmt, bet) {
      const head = BUCKETS.map((b, i) => `<th class="num">${i === BUCKETS.length - 1 ? b + '+' : BUCKETS[i + 1] - b > 1 ? `${b}–${BUCKETS[i + 1] - 1}` : b}</th>`).join('');
      const rows = SYMS.map((s) => `<tr><td class="ico">${s.icon}</td>${s.pays.map((p) => `<td class="num">${fmt(p * bet)}</td>`).join('')}</tr>`).join('');
      return `
        <h3>How it plays</h3>
        <p>7×7 grid. A cluster of 5 or more of the same symbol touching up, down, left or right pays. Winning clusters burst and new symbols fall in until there are no more clusters.</p>
        <h3>🫧 Bubble Wild</h3><p>Joins any cluster as any symbol except 🪸.</p>
        <h3>Coral Spots</h3>
        <p>The first time a cluster bursts on a cell, the cell gets a bubble mark. The next burst there turns it into a <b>x2 Coral Spot</b>, and every burst after that doubles it, up to x${CFG.maxSpot}.
        A winning cluster is multiplied by the sum of all Coral Spots it covers. Spots clear at the start of each base spin.</p>
        <h3>🪸 Free Spins</h3>
        <p>3 Coral Scatters award 10 Free Spins, 4 award 12, 5 or more award 15. Coral Spots do not clear between free spins, so they keep growing all round.
        3 or more Coral Scatters during the round add ${CFG.retrigger.spins} spins.</p>
        <h3>Buy Free Spins — ${CFG.buyCost}× bet</h3>
        <h3>Paytable (bet ${fmt(bet)}) — cluster size</h3>
        <div class="table-scroll"><table><thead><tr><th></th>${head}</tr></thead><tbody>${rows}</tbody></table></div>
        <p>Maximum win ${CFG.maxWin.toLocaleString()}× bet.</p>`;
    },
  };
});
