/*
 * Gumdrop Galaxy — 6×6 "line-up" game with cascades.
 * 4 or more matching gumdrops in a straight row or column pay. A line of 5+ leaves a Rainbow wild behind.
 * Planet scatters: exactly 4 → 10 Free Spins, 5 or more → 12 (never both). During Free Spins 3+ Planets add 5 spins.
 * Free Spins have an Orbit multiplier that grows by +1 for every Rainbow made and lasts the whole round.
 * Super Buy: 10 Super Free Spins with the Orbit multiplier starting at x5 and growing +2 per Rainbow.
 */
(function (root, factory) {
  const g = factory(root.SlotKit || require('../arcade/slotkit.js'));
  if (typeof module === 'object' && module.exports) module.exports = g;
  else (root.ArcadeGames = root.ArcadeGames || {})[g.id] = g;
})(typeof self !== 'undefined' ? self : this, function (K) {
  'use strict';
  const N = 6;
  // pays for a line of 4 / 5 / 6, multiples of the bet
  const SYMS = [
    { id: 'star', icon: '⭐', tint: '#facc15', w: 5, pays: [3, 9, 30] },
    { id: 'moon', icon: '🌙', tint: '#fde68a', w: 7, pays: [2, 6, 20] },
    { id: 'purple', icon: '🟣', tint: '#a855f7', w: 12, pays: [1, 3, 10] },
    { id: 'blue', icon: '🔵', tint: '#3b82f6', w: 14, pays: [0.7, 2, 7] },
    { id: 'green', icon: '🟢', tint: '#22c55e', w: 16, pays: [0.5, 1.5, 5] },
    { id: 'red', icon: '🔴', tint: '#ef4444', w: 18, pays: [0.4, 1.2, 4] },
  ];
  const WILD = { id: 'wild', icon: '🌈', tint: '#c084fc' };
  const PLANET = { id: 'planet', icon: '🪐', tint: '#fbbf24' };
  const CFG = {
    wildW: 1.0, fsWildW: 5.5, planetW: 1.25, fsPlanetW: 1.1, minRun: 4,
    // the one place Free Spins awards are decided
    triggers: [{ min: 5, max: Infinity, spins: 12, tier: 'mega' }, { min: 4, max: 4, spins: 10, tier: 'big' }],
    retrigger: { min: 3, spins: 5 },
    orbit: { free: { start: 2, step: 3 }, super: { start: 15, step: 5 }, cap: 500 },
    ante: { cost: 1.25, factor: 1.25 }, buyCost: 100, superCost: 360, superSpins: 10, maxWin: 20000, payScale: 2.4,
  };
  const BY = {};
  SYMS.forEach((s) => (BY[s.id] = s));
  BY.wild = WILD;
  BY.planet = PLANET;
  const isWild = (x) => x === 'wild';
  const isPlanet = (x) => x === 'planet';
  const items = (planetW, wildW = CFG.wildW) => SYMS.map((s) => ({ id: s.id, weight: s.w })).concat([{ id: 'wild', weight: wildW }]).concat(planetW ? [{ id: 'planet', weight: planetW }] : []);

  /** One award at most. phase: 'base' | 'free' | 'super'. */
  function award(n, phase) {
    if (phase !== 'base') return n >= CFG.retrigger.min ? { type: 'retrigger', spins: CFG.retrigger.spins, scatters: n } : null;
    const t = CFG.triggers.find((x) => n >= x.min && n <= x.max);
    return t ? { type: 'trigger', spins: t.spins, tier: t.tier, scatters: n } : null;
  }

  /** Straight runs of 4+ (rows and columns). Wilds join any run; each run is counted once per symbol. */
  function findRuns(grid) {
    const runs = [];
    const seen = new Set();
    const lines = [];
    for (let r = 0; r < N; r++) lines.push(grid.map((col, c) => [c, r]));
    for (let c = 0; c < N; c++) lines.push(grid[c].map((_, r) => [c, r]));
    for (const line of lines) {
      const syms = line.map(([c, r]) => grid[c][r]);
      const present = new Set(syms.filter((s) => !isWild(s) && !isPlanet(s)));
      for (const sym of present) {
        let i = 0;
        while (i < syms.length) {
          if (syms[i] !== sym && !isWild(syms[i])) { i++; continue; }
          let j = i;
          while (j < syms.length && (syms[j] === sym || isWild(syms[j]))) j++;
          const seg = line.slice(i, j);
          if (seg.length >= CFG.minRun && syms.slice(i, j).includes(sym)) {
            const k = sym + '|' + seg.map((p) => p.join(',')).join(';');
            if (!seen.has(k)) { seen.add(k); runs.push({ symbol: sym, cells: seg }); }
          }
          i = j;
        }
      }
    }
    return runs;
  }
  const payFor = (sym, len) => BY[sym].pays[Math.min(len, 6) - 4] * CFG.payScale;

  function play(ctx, phase, session, forcePlanets) {
    const rng = ctx.rng, bet = ctx.bet;
    const planetW = forcePlanets ? 0 : phase === 'base' ? CFG.planetW * (ctx.ante ? CFG.ante.factor : 1) : CFG.fsPlanetW;
    const list = items(planetW, phase === 'base' ? CFG.wildW : CFG.fsWildW);
    let grid = K.fill(N, N, () => K.pick(list, rng).id);
    if (forcePlanets) {
      const cells = [];
      for (let c = 0; c < N; c++) for (let r = 0; r < N; r++) cells.push([c, r]);
      cells.sort(() => rng() - 0.5).slice(0, forcePlanets).forEach(([c, r]) => (grid[c][r] = 'planet'));
    }
    const orbit = session ? CFG.orbit[session.mode] : null;
    const events = [{ t: 'drop', grid: K.clone(grid) }];
    let win = 0;
    for (let guard = 0; guard < 60; guard++) {
      const runs = findRuns(grid);
      if (!runs.length) break;
      const mult = session ? session.data.mult : 1;
      const itemsOut = runs.map((r) => ({ cells: r.cells, line: r.cells, amount: K.round2(payFor(r.symbol, r.cells.length) * bet * mult), label: `${r.cells.length} in a line ${BY[r.symbol].icon}${mult > 1 ? ` × x${mult}` : ''}` }));
      const stepWin = K.round2(itemsOut.reduce((a, it) => a + it.amount, 0));
      win = K.round2(win + stepWin);
      events.push({ t: 'wins', amount: stepWin, items: itemsOut });
      // lines of 5+ leave a Rainbow wild at their middle cell
      const makers = new Map();
      runs.filter((r) => r.cells.length >= 5).forEach((r) => {
        const [c, rr] = r.cells[Math.floor(r.cells.length / 2)];
        makers.set(c + ',' + rr, [c, rr]);
      });
      const all = K.uniqueCells(runs.flatMap((r) => r.cells));
      const removed = all.filter(([c, r]) => !makers.has(c + ',' + r));
      events.push({ t: 'pop', cells: removed });
      if (makers.size) {
        const made = [...makers.values()];
        made.forEach(([c, r]) => (grid[c][r] = 'wild'));
        events.push({ t: 'set', cells: made.map(([c, r]) => [c, r, 'wild']), fx: 'transform', msg: `Rainbow wild${made.length > 1 ? 's' : ''} created!` });
        if (session) {
          session.data.mult = Math.min(CFG.orbit.cap, session.data.mult + orbit.step * made.length);
          events.push({ t: 'hud', key: 'mult', value: 'x' + session.data.mult, pulse: true });
        }
      }
      grid = K.tumble(grid, removed, () => K.pick(list, rng).id).grid;
      events.push({ t: 'tumble', grid: K.clone(grid), removed });
    }
    const sc = K.count(grid, isPlanet);
    const a = award(sc.n, phase);
    if (a) {
      events.push({ t: 'scatter', cells: sc.cells });
      if (a.type === 'trigger') Object.assign(a, { title: `${a.spins} FREE SPINS`, sub: `${sc.n} Planet scatters${a.tier === 'mega' ? ' · maximum award' : ''}` });
    }
    return { events, totalWin: win, award: a };
  }

  return {
    _cfg: CFG, award, findRuns,
    id: 'gumdrop',
    name: 'Gumdrop Galaxy',
    tagline: '6×6 line-up pays · Rainbow wilds · Planet Free Spins',
    theme: { edge: '#8b5cf6', edge2: '#facc15', music: 1 },
    cols: N, rows: N,
    bets: [0.5, 1, 2, 5, 10, 20, 50, 100],
    maxWin: CFG.maxWin,
    ante: { cost: CFG.ante.cost, name: 'Ante', desc: '2× Free Spins chance' },
    spinIcons: SYMS.map((s) => s.icon),
    describe(cell) { const s = BY[cell]; return { icon: s.icon, tint: s.tint, label: s.id, frame: cell === 'wild' ? 'rainbow' : null }; },
    idleGrid(rng) {
      // a calm starting board with no lines
      for (let t = 0; t < 50; t++) {
        const g = K.fill(N, N, () => K.pick(items(0).filter((i) => i.id !== 'wild'), rng).id);
        if (!findRuns(g).length) return g;
      }
      return K.fill(N, N, (c, r) => SYMS[(c * 3 + r) % SYMS.length].id);
    },
    buys(ctx) {
      const off = ctx.ante ? 'Off while Ante is on' : '';
      return [
        { id: 'fs', label: 'Buy Free Spins', cost: CFG.buyCost, icon: '🪐', desc: 'Lands 4–6 Planets: exactly 4 gives 10 Free Spins, 5 or more gives 12.', disabled: off },
        { id: 'super', label: 'Super Buy', cost: CFG.superCost, icon: '🌈', desc: `${CFG.superSpins} Super Free Spins: the Orbit multiplier starts at x${CFG.orbit.super.start} and grows +${CFG.orbit.super.step} per Rainbow.`, disabled: off },
      ];
    },
    baseSpin(ctx) { return play(ctx, 'base', null); },
    buy(id, ctx) {
      if (id === 'super') {
        return { events: [{ t: 'msg', text: 'Super Buy' }], totalWin: 0, award: { type: 'trigger', spins: CFG.superSpins, tier: 'super', title: `${CFG.superSpins} SUPER FREE SPINS`, sub: `Orbit multiplier starts at x${CFG.orbit.super.start}`, mode: 'super' } };
      }
      return play(ctx, 'base', null, K.pick([{ n: 4, weight: 72 }, { n: 5, weight: 22 }, { n: 6, weight: 6 }], ctx.rng).n);
    },
    startFeature(a) {
      const mode = a.mode === 'super' ? 'super' : 'free';
      return { kind: 'free', mode, remaining: a.spins, played: 0, totalWin: 0, data: { mult: CFG.orbit[mode].start }, label: mode === 'super' ? 'Super Free Spins' : 'Free Spins Left' };
    },
    featureSpin(session, ctx) {
      session.remaining -= 1;
      session.played += 1;
      const res = play(ctx, session.mode, session);
      if (res.award) session.remaining += res.award.spins;
      return res;
    },
    featureHud(session) { return [{ key: 'mult', label: 'Orbit Multiplier', value: 'x' + session.data.mult }]; },
    rules(fmt, bet) {
      const rows = SYMS.map((s) => `<tr><td class="ico">${s.icon}</td><td>${s.id}</td>${s.pays.map((p) => `<td class="num">${fmt(p * bet * CFG.payScale)}</td>`).join('')}</tr>`).join('');
      return `
        <h3>How it plays</h3>
        <p>6×6 grid. Four or more of the same gumdrop in a straight <b>row or column</b> pay; longer lines pay more, and every line on the grid is paid.
        Winning gumdrops pop and new ones cascade in until there are no more lines.</p>
        <h3>🌈 Rainbow wild</h3><p>Joins any line as any gumdrop. A line of 5 or more leaves a Rainbow behind in its middle cell. Rainbows can also land on their own.</p>
        <h3>🪐 Planet scatter — Free Spins</h3>
        <table><thead><tr><th>Planets on the grid after cascades</th><th class="num">Free Spins</th></tr></thead>
        <tbody><tr><td>0–3</td><td class="num">none</td></tr><tr><td>Exactly 4</td><td class="num">10</td></tr><tr><td>5 or more</td><td class="num">12</td></tr></tbody></table>
        <ul><li>Only one award per spin: 10 and 12 are never given together.</li>
        <li>The 10 and 12 awards each have their own announcement, celebration and sound.</li>
        <li>The same table applies to Buy Free Spins.</li>
        <li>During Free Spins or Super Free Spins, 3 or more Planets add <b>5 spins</b> to the spins you have left.</li></ul>
        <h3>Orbit multiplier</h3><p>Free Spins start at x${CFG.orbit.free.start} and every Rainbow created adds +${CFG.orbit.free.step}. The multiplier never resets during the round and applies to every line.</p>
        <h3>Super Buy — ${CFG.superCost}× bet</h3><p>A separate feature: always ${CFG.superSpins} Super Free Spins, Orbit multiplier from x${CFG.orbit.super.start}, +${CFG.orbit.super.step} per Rainbow.</p>
        <h3>Buy Free Spins — ${CFG.buyCost}× bet</h3>
        <h3>Ante — ${CFG.ante.cost}× bet</h3><p>More Planets land, so Free Spins come about twice as often. Both buys are off while Ante is on.</p>
        <h3>Paytable (bet ${fmt(bet)})</h3>
        <table><thead><tr><th></th><th>Gumdrop</th><th class="num">4</th><th class="num">5</th><th class="num">6</th></tr></thead><tbody>${rows}</tbody></table>
        <p>Maximum win ${CFG.maxWin.toLocaleString()}× bet.</p>`;
    },
  };
});
