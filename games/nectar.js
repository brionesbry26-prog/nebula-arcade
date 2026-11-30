/*
 * Neon Nectar — classic 3×3, 5 lines.
 * Cocktail Wilds double a line win (two wilds ×4). Every winning spin adds a drop to the Nectar Meter,
 * which is saved between visits; a full meter (15 drops) or 3 Punch symbols start Happy Hour:
 * 8 free spins where an extra wild lands every spin and all wins are tripled.
 */
(function (root, factory) {
  const g = factory(root.SlotKit || require('../arcade/slotkit.js'));
  if (typeof module === 'object' && module.exports) module.exports = g;
  else (root.ArcadeGames = root.ArcadeGames || {})[g.id] = g;
})(typeof self !== 'undefined' ? self : this, function (K) {
  'use strict';
  const LINES = [[1, 1, 1], [0, 0, 0], [2, 2, 2], [0, 1, 2], [2, 1, 0]];
  // pays for three in a line, multiples of the total bet
  const SYMS = [
    { id: 'seven', icon: '7️⃣', tint: '#ff3f6a', w: 3, pay: 7.5 },
    { id: 'heart', icon: '💜', tint: '#b072ff', w: 5, pay: 3.75 },
    { id: 'grape', icon: '🍇', tint: '#8a5cff', w: 8, pay: 1.88 },
    { id: 'melon', icon: '🍉', tint: '#6bff9e', w: 8, pay: 1.88 },
    { id: 'cherry', icon: '🍒', tint: '#ff4f6d', w: 10, pay: 1.25 },
    { id: 'orange', icon: '🍊', tint: '#ff9a3d', w: 12, pay: 0.75 },
    { id: 'lemon', icon: '🍋', tint: '#ffe95a', w: 12, pay: 0.75 },
  ];
  const WILD = { id: 'wild', icon: '🍸', tint: '#57e3ff', pay: 18.75 };
  const BONUS = { id: 'punch', icon: '🍹', tint: '#ffb36b' };
  const CFG = {
    wildW: 2.4, bonusW: 1.9, meterMax: 25, happySpins: 8, happyMult: 3, retrigger: 4, buyCost: 50, maxWin: 10000,
  };
  const BY = {};
  SYMS.forEach((s) => (BY[s.id] = s));
  BY.wild = WILD;
  BY.punch = BONUS;
  const ITEMS = SYMS.map((s) => ({ id: s.id, weight: s.w })).concat([{ id: 'wild', weight: CFG.wildW }, { id: 'punch', weight: CFG.bonusW }]);
  const ITEMS_NOB = ITEMS.filter((i) => i.id !== 'punch');

  function lineWins(grid) {
    const wins = [];
    LINES.forEach((rows, li) => {
      const cells = rows.map((r, c) => [c, r]);
      const syms = cells.map(([c, r]) => grid[c][r]);
      if (syms.includes('punch')) return;
      const wilds = syms.filter((s) => s === 'wild').length;
      const target = syms.find((s) => s !== 'wild');
      let pay = 0;
      if (wilds === 3) pay = WILD.pay;
      else if (syms.every((s) => s === 'wild' || s === target)) pay = BY[target].pay * Math.pow(2, wilds);
      if (pay > 0) wins.push({ line: li, cells, symbol: wilds === 3 ? 'wild' : target, pay, wilds });
    });
    return wins;
  }

  function play(ctx, phase, session, opts = {}) {
    const rng = ctx.rng, bet = ctx.bet;
    const grid = K.fill(3, 3, () => K.pick(opts.forceBonus ? ITEMS_NOB : ITEMS, rng).id);
    if (opts.forceBonus) [0, 1, 2].forEach((c) => (grid[c][Math.floor(rng() * 3)] = 'punch'));
    const events = [{ t: 'spin', grid: K.clone(grid) }];
    if (phase === 'free') {
      // Happy Hour: one extra wild every spin
      const spots = [];
      grid.forEach((col, c) => col.forEach((x, r) => { if (x !== 'wild' && x !== 'punch') spots.push([c, r]); }));
      if (spots.length) {
        const [c, r] = spots[Math.floor(rng() * spots.length)];
        grid[c][r] = 'wild';
        events.push({ t: 'set', cells: [[c, r, 'wild']], fx: 'transform', msg: 'Happy Hour wild!' });
      }
    }
    const wins = lineWins(grid);
    const mult = phase === 'free' ? CFG.happyMult : 1;
    let win = 0;
    if (wins.length) {
      const base = K.round2(wins.reduce((a, w) => a + w.pay, 0) * bet);
      win = K.round2(base * mult);
      events.push({
        t: 'wins', amount: base,
        items: wins.map((w) => ({ cells: w.cells, line: w.cells, amount: K.round2(w.pay * bet), label: `Line ${w.line + 1} · ${BY[w.symbol].icon}${w.wilds && w.wilds < 3 ? ` ×${Math.pow(2, w.wilds)}` : ''}` })),
      });
      if (mult > 1) events.push({ t: 'multiply', base, mult, result: win });
    }
    const bonus = K.count(grid, (x) => x === 'punch');
    let award = null;
    const persist = ctx.persist;
    if (phase === 'base') {
      if (win > 0 && !opts.forceBonus) {
        persist.drops = Math.min(CFG.meterMax, (persist.drops || 0) + 1);
        events.push({ t: 'hud', key: 'drops', value: `${persist.drops} / ${CFG.meterMax}`, meter: persist.drops / CFG.meterMax });
      }
      if (bonus.n >= 3) {
        events.push({ t: 'scatter', cells: bonus.cells });
        award = { type: 'trigger', spins: CFG.happySpins, tier: 'big', title: 'HAPPY HOUR', sub: `${CFG.happySpins} spins · extra wild every spin · all wins ×${CFG.happyMult}` };
      } else if ((persist.drops || 0) >= CFG.meterMax) {
        persist.drops = 0;
        events.push({ t: 'hud', key: 'drops', value: `0 / ${CFG.meterMax}`, meter: 0 });
        award = { type: 'trigger', spins: CFG.happySpins, tier: 'mega', title: 'HAPPY HOUR', sub: `Nectar Meter full! ${CFG.happySpins} spins · all wins ×${CFG.happyMult}` };
      }
    } else if (bonus.n >= 3) {
      events.push({ t: 'scatter', cells: bonus.cells });
      award = { type: 'retrigger', spins: CFG.retrigger, scatters: bonus.n };
    }
    return { events, totalWin: win, award };
  }

  return {
    id: 'nectar',
    name: 'Neon Nectar',
    tagline: '3×3 classic · 5 lines · Nectar Meter',
    theme: { edge: '#d4ff4f', edge2: '#ff5fb7', bg1: '#2a1060', bg2: '#0c0626', music: 1.08 },
    cols: 3, rows: 3,
    bets: [0.5, 1, 2, 5, 10, 20, 50, 100],
    maxWin: CFG.maxWin,
    spinIcons: SYMS.map((s) => s.icon).concat([WILD.icon]),
    describe(cell) { const s = BY[cell]; return { icon: s.icon, tint: s.tint, label: s.id, frame: cell === 'wild' ? 'neon' : null }; },
    idleGrid(rng) { return K.fill(3, 3, () => K.pick(ITEMS_NOB, rng).id); },
    baseHud(ctx) {
      const d = ctx.persist.drops || 0;
      return [{ key: 'drops', label: 'Nectar Meter', value: `${d} / ${CFG.meterMax}`, meter: d / CFG.meterMax }];
    },
    buys() { return [{ id: 'happy', label: 'Buy Happy Hour', cost: CFG.buyCost, icon: '🍹', desc: `${CFG.happySpins} Happy Hour spins: an extra wild every spin and all wins ×${CFG.happyMult}.` }]; },
    baseSpin(ctx) { return play(ctx, 'base', null); },
    buy(id, ctx) { return play(ctx, 'base', null, { forceBonus: true }); },
    startFeature(award) { return { kind: 'free', remaining: award.spins, played: 0, totalWin: 0, data: {}, label: 'Happy Hour Spins' }; },
    featureSpin(session, ctx) {
      session.remaining -= 1;
      session.played += 1;
      const res = play(ctx, 'free', session);
      if (res.award) session.remaining += res.award.spins;
      return res;
    },
    featureHud() { return [{ key: 'hh', label: 'All wins', value: '×' + CFG.happyMult }]; },
    rules(fmt, bet) {
      const rows = SYMS.concat([WILD]).map((s) => `<tr><td class="ico">${s.icon}</td><td>${s.id}</td><td class="num">${fmt(s.pay * bet)}</td></tr>`).join('');
      return `
        <h3>How it plays</h3>
        <p>3 reels, 3 rows and 5 lines (3 across, 2 diagonals). Three matching symbols on a line pay.</p>
        <h3>🍸 Cocktail Wild</h3><p>Substitutes for any symbol except 🍹. One wild on a line doubles its win, two wilds multiply it by 4, three wilds pay ${fmt(WILD.pay * bet)}.</p>
        <h3>Nectar Meter</h3><p>Every winning spin adds one drop. At ${CFG.meterMax} drops the meter empties and Happy Hour starts. The meter is saved in this browser, so your drops wait for you.</p>
        <h3>🍹 Happy Hour</h3><p>3 Punch symbols anywhere also start Happy Hour: ${CFG.happySpins} spins where one extra wild lands every spin and all wins are multiplied by ${CFG.happyMult}.
        3 Punch symbols during Happy Hour add ${CFG.retrigger} spins.</p>
        <h3>Buy Happy Hour — ${CFG.buyCost}× bet</h3>
        <h3>Paytable (bet ${fmt(bet)})</h3>
        <table><thead><tr><th></th><th>Symbol</th><th class="num">3 in a line</th></tr></thead><tbody>${rows}</tbody></table>
        <p>Maximum win ${CFG.maxWin.toLocaleString()}× bet.</p>`;
    },
  };
});
