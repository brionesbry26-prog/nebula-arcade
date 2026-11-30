/*
 * Cloud Garden — 6 reels with 2–7 rows that change every spin (up to 117,649 ways), cascading wins.
 * Each cascade in a spin raises the win multiplier by +1 (x1, x2, x3 …). In the base game it resets every spin;
 * in Free Spins it never resets for the whole round.
 */
(function (root, factory) {
  const g = factory(root.SlotKit || require('../arcade/slotkit.js'));
  if (typeof module === 'object' && module.exports) module.exports = g;
  else (root.ArcadeGames = root.ArcadeGames || {})[g.id] = g;
})(typeof self !== 'undefined' ? self : this, function (K) {
  'use strict';
  const COLS = 6, MAXR = 7;
  // pays per way for 3/4/5/6 reels (index = reels), multiples of the bet
  const SYMS = [
    { id: 'sunflower', icon: '🌻', tint: '#ffd25a', w: 4, pays: [0, 0, 0, 0.25, 0.5, 1.2, 3] },
    { id: 'tulip', icon: '🌷', tint: '#ff5fb7', w: 5, pays: [0, 0, 0, 0.2, 0.4, 1, 2.5] },
    { id: 'mushroom', icon: '🍄', tint: '#ff4f3d', w: 6, pays: [0, 0, 0, 0.15, 0.3, 0.7, 1.8] },
    { id: 'bee', icon: '🐝', tint: '#ffcf4d', w: 7, pays: [0, 0, 0, 0.12, 0.25, 0.5, 1.2] },
    { id: 'ladybug', icon: '🐞', tint: '#ff3f3f', w: 8, pays: [0, 0, 0, 0.1, 0.2, 0.4, 1] },
    { id: 'clover', icon: '🍀', tint: '#6bff9e', w: 10, pays: [0, 0, 0, 0.05, 0.1, 0.2, 0.5] },
    { id: 'daisy', icon: '🌼', tint: '#fff3a0', w: 10, pays: [0, 0, 0, 0.05, 0.1, 0.2, 0.5] },
    { id: 'sprout', icon: '🌱', tint: '#9dffb9', w: 11, pays: [0, 0, 0, 0.04, 0.08, 0.15, 0.4] },
  ];
  const WILD = { id: 'wild', icon: '🌈', tint: '#b072ff' };
  const SCATTER = { id: 'cloud', icon: '☁️', tint: '#e8f4ff' };
  const CFG = {
    wildW: 1.6, scatterW: 1.25, fsScatterW: 1.0, heights: [{ h: 2, weight: 10 }, { h: 3, weight: 20 }, { h: 4, weight: 24 }, { h: 5, weight: 22 }, { h: 6, weight: 14 }, { h: 7, weight: 10 }],
    fs: { min: 4, base: 12, perExtra: 2 }, retrigger: { min: 3, base: 4, perExtra: 2 }, buyCost: 50, maxWin: 20000, payScale: 0.16,
  };
  const PAYS = {};
  const BY = {};
  SYMS.forEach((s) => { PAYS[s.id] = s.pays; BY[s.id] = s; });
  BY.wild = WILD;
  BY.cloud = SCATTER;
  const symOf = (x) => x;
  const isWild = (x) => x === 'wild';
  const isScatter = (x) => x === 'cloud';
  const items = (c, scw) => SYMS.map((s) => ({ id: s.id, weight: s.w })).concat(c >= 1 && c <= 4 ? [{ id: 'wild', weight: CFG.wildW }] : []).concat(scw ? [{ id: 'cloud', weight: scw }] : []);

  function ways(grid) { return grid.reduce((a, col) => a * col.length, 1); }

  function play(ctx, phase, session, forceScatters) {
    const rng = ctx.rng, bet = ctx.bet;
    const scw = forceScatters ? 0 : phase === 'base' ? CFG.scatterW : CFG.fsScatterW;
    const heights = Array.from({ length: COLS }, () => K.pick(CFG.heights, rng).h);
    let grid = K.fill(COLS, heights, (c) => K.pick(items(c, scw), rng).id);
    if (forceScatters) {
      const cols = [0, 1, 2, 3, 4, 5].sort(() => rng() - 0.5).slice(0, forceScatters);
      cols.forEach((c) => (grid[c][Math.floor(rng() * grid[c].length)] = 'cloud'));
    }
    const events = [{ t: 'drop', grid: K.clone(grid) }, { t: 'hud', key: 'ways', value: ways(grid).toLocaleString() }];
    let mult = session ? session.data.mult : 1;
    let win = 0;
    for (let guard = 0; guard < 60; guard++) {
      const wins = K.evalWays(grid, { symOf, isWild, isScatter, pays: PAYS });
      if (!wins.length) break;
      const base = K.round2(wins.reduce((a, w) => a + w.value, 0) * bet * CFG.payScale);
      const stepWin = K.round2(base * mult);
      win = K.round2(win + stepWin);
      events.push({
        t: 'wins', amount: stepWin, mult,
        items: wins.map((w) => ({ cells: w.cells, amount: K.round2(w.value * bet * CFG.payScale * mult), label: `${w.reels} reels · ${w.ways} way${w.ways > 1 ? 's' : ''} ${BY[w.symbol].icon}${mult > 1 ? ` × x${mult}` : ''}` })),
      });
      const cells = K.uniqueCells(wins.flatMap((w) => w.cells));
      events.push({ t: 'pop', cells });
      grid = K.tumble(grid, cells, (c) => K.pick(items(c, scw), rng).id).grid;
      events.push({ t: 'tumble', grid: K.clone(grid), removed: cells });
      mult += 1;
      if (session) session.data.mult = mult;
      events.push({ t: 'hud', key: 'mult', value: 'x' + mult, pulse: true });
    }
    const sc = K.count(grid, isScatter);
    let award = null;
    if (phase === 'base' && sc.n >= CFG.fs.min) {
      const spins = CFG.fs.base + CFG.fs.perExtra * (sc.n - CFG.fs.min);
      events.push({ t: 'scatter', cells: sc.cells });
      award = { type: 'trigger', spins, tier: sc.n > CFG.fs.min ? 'mega' : 'big', scatters: sc.n, title: `${spins} FREE SPINS`, sub: `${sc.n} Clouds · the multiplier never resets` };
    } else if (phase !== 'base' && sc.n >= CFG.retrigger.min) {
      events.push({ t: 'scatter', cells: sc.cells });
      award = { type: 'retrigger', spins: CFG.retrigger.base + CFG.retrigger.perExtra * (sc.n - CFG.retrigger.min), scatters: sc.n };
    }
    if (!session) events.push({ t: 'hud', key: 'mult', value: 'x1' });
    return { events, totalWin: win, award };
  }

  return {
    id: 'garden',
    name: 'Cloud Garden',
    tagline: '6 reels · up to 117,649 ways · climbing multiplier',
    theme: { edge: '#9dffb9', edge2: '#b072ff', bg1: '#1d4a3a', bg2: '#100c30', music: 1.02 },
    cols: COLS, rows: MAXR,
    bets: [0.2, 0.5, 1, 2, 5, 10, 20, 50],
    maxWin: CFG.maxWin,
    spinIcons: SYMS.map((s) => s.icon),
    describe(cell) { const s = BY[cell]; return { icon: s.icon, tint: s.tint, label: s.id }; },
    idleGrid(rng) { return K.fill(COLS, [4, 5, 6, 6, 5, 4], (c) => K.pick(items(c, 0).filter((i) => i.id !== 'wild'), rng).id); },
    baseHud() { return [{ key: 'ways', label: 'Ways', value: '—' }, { key: 'mult', label: 'Multiplier', value: 'x1' }]; },
    buys() { return [{ id: 'fs', label: 'Buy Free Spins', cost: CFG.buyCost, icon: '☁️', desc: 'Lands 4–6 Clouds: 12, 14 or 16 Free Spins with a multiplier that never resets.' }]; },
    baseSpin(ctx) { return play(ctx, 'base', null); },
    buy(id, ctx) { return play(ctx, 'base', null, K.pick([{ n: 4, weight: 80 }, { n: 5, weight: 16 }, { n: 6, weight: 4 }], ctx.rng).n); },
    startFeature(award) { return { kind: 'free', remaining: award.spins, played: 0, totalWin: 0, data: { mult: 1 }, label: 'Free Spins Left' }; },
    featureSpin(session, ctx) {
      session.remaining -= 1;
      session.played += 1;
      const res = play(ctx, 'free', session);
      if (res.award) session.remaining += res.award.spins;
      return res;
    },
    featureHud(session) { return [{ key: 'mult', label: 'Multiplier', value: 'x' + session.data.mult }]; },
    rules(fmt, bet) {
      const rows = SYMS.map((s) => `<tr><td class="ico">${s.icon}</td>${[3, 4, 5, 6].map((n) => `<td class="num">${fmt(s.pays[n] * bet * CFG.payScale)}</td>`).join('')}</tr>`).join('');
      return `
        <h3>How it plays</h3>
        <p>6 reels. Every spin each reel shows between 2 and 7 symbols, giving up to 117,649 ways to win. A symbol pays when it lands on adjacent reels starting from the leftmost,
        in any row; the win is the pay per way × the number of ways. Winning symbols burst and new ones cascade in.</p>
        <h3>🌈 Rainbow Wild</h3><p>Lands on reels 2–5 and substitutes for every symbol except ☁️.</p>
        <h3>Climbing multiplier</h3><p>The first win of a spin pays x1, and each cascade after it adds +1 to the multiplier. In the base game the multiplier goes back to x1 every spin.</p>
        <h3>☁️ Free Spins</h3><p>${CFG.fs.min} Clouds anywhere award ${CFG.fs.base} Free Spins, +${CFG.fs.perExtra} for each extra Cloud.
        During Free Spins the multiplier <b>never resets</b>; it keeps climbing for the whole round.
        ${CFG.retrigger.min} or more Clouds during the round add ${CFG.retrigger.base} spins (+${CFG.retrigger.perExtra} per extra Cloud).</p>
        <h3>Buy Free Spins — ${CFG.buyCost}× bet</h3>
        <h3>Pay per way (bet ${fmt(bet)})</h3>
        <table><thead><tr><th></th><th class="num">3 reels</th><th class="num">4</th><th class="num">5</th><th class="num">6</th></tr></thead><tbody>${rows}</tbody></table>
        <p>Maximum win ${CFG.maxWin.toLocaleString()}× bet: when reached, the spin or feature ends.</p>`;
    },
  };
});
