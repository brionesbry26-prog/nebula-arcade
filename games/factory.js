/*
 * Slot factory — builds a full game engine (same interface as the hand-written engines) from a config.
 * Mechanics that a config can switch on:
 *   pay:        'lines' | 'ways' | 'cluster' | 'anywhere'
 *   cascade:    winning symbols burst and new ones fall; cascadeMult adds +1 per cascade (optionally kept in Free Spins)
 *   wild:       mults (random multiplier on wilds), stickyFs (wilds stay during Free Spins), walking (wilds step left with free respins)
 *   mystery:    mystery boxes reveal into one random symbol
 *   expandFs:   a special symbol is picked for Free Spins and expands to fill its reels
 *   wildReelsFs:random whole reels turn wild during Free Spins
 *   twin:       neighbouring reels spin linked and show identical symbols
 *   orbs:       multiplier symbols summed at the end of a spin (added up across Free Spins if fsAccumulate)
 *   multReel:   an extra reel of multipliers applied to the spin win
 *   strike:     lightning randomly strikes winning symbols with multipliers
 *   collect:    a collector symbol collects the cash values of all coins on screen
 *   hold:       6+ coins start a hold-and-respin bonus with jackpots
 *   wheel:      3 bonus symbols spin a prize wheel (coins or Free Spins)
 *   respin2:    one scatter short of Free Spins gives a respin with the scatters held
 * Scatter Free Spins (triggers by count, retrigger adds spins) and Buy Free Spins come with every config.
 */
(function (root, factory) {
  const m = factory(root.SlotKit || require('../arcade/slotkit.js'));
  if (typeof module === 'object' && module.exports) module.exports = m;
  else root.ArcadeFactory = m;
})(typeof self !== 'undefined' ? self : this, function (K) {
  'use strict';
  const LINES5 = [
    [1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [2, 2, 2, 2, 2], [0, 1, 2, 1, 0], [2, 1, 0, 1, 2], [0, 0, 1, 2, 2], [2, 2, 1, 0, 0],
    [1, 0, 0, 0, 1], [1, 2, 2, 2, 1], [0, 1, 1, 1, 0], [2, 1, 1, 1, 2], [1, 0, 1, 2, 1], [1, 2, 1, 0, 1], [0, 1, 0, 1, 0],
    [2, 1, 2, 1, 2], [1, 1, 0, 1, 1], [1, 1, 2, 1, 1], [0, 2, 0, 2, 0], [2, 0, 2, 0, 2], [0, 2, 2, 2, 0], [2, 0, 0, 0, 2],
    [1, 0, 2, 0, 1], [1, 2, 0, 2, 1], [0, 0, 2, 0, 0], [2, 2, 0, 2, 2],
  ];
  const LINES3 = [[1, 1, 1], [0, 0, 0], [2, 2, 2], [0, 1, 2], [2, 1, 0]];
  const JACKPOTS = { MINI: 15, MINOR: 40, MAJOR: 150, GRAND: 1000 };

  function make(cfg) {
    const T = Object.assign({ pay: 1, fs: 1, sc: 1, buy: 100, superBuy: 300 }, cfg.tune || {});
    const SUPER = 2.5; // Super Free Spins pay feature wins × SUPER (except level-based games, which start higher)
    const cols = cfg.cols, rows = cfg.rows;
    const payCols = cfg.multReel ? cols - 1 : cols;
    const lines = cfg.pay === 'lines' ? (payCols === 3 ? LINES3 : LINES5).slice(0, cfg.lines || 20) : null;
    const BY = {};
    cfg.symbols.forEach((s) => (BY[s.id] = s));
    const W = cfg.wild ? Object.assign({ id: 'wild', icon: '🃏', tint: '#f5b941', w: 2 }, cfg.wild) : null;
    const S = Object.assign({ icon: '⭐', tint: '#facc15', w: 1.4, triggers: [{ n: 3, spins: 10, tier: 'big' }, { n: 4, spins: 12, tier: 'big' }, { n: 5, spins: 15, tier: 'mega' }], retrigger: { n: 3, spins: 5 } }, cfg.scatter || {});
    S.triggers = S.triggers.slice().sort((a, b) => b.n - a.n);
    const minTrigger = Math.min(...S.triggers.map((t) => t.n));
    const maxTrigger = Math.max(...S.triggers.map((t) => t.n));
    const maxSpins = Math.max(...S.triggers.map((t) => t.spins), cfg.wheel ? 12 : 0);
    if (W) BY.wild = W;
    BY.scatter = { id: 'scatter', icon: S.icon, tint: S.tint };
    BY.blank = { id: 'blank', icon: '', tint: '#1a1d26' };
    BY.mystery = { id: 'mystery', icon: (cfg.mystery && cfg.mystery.icon) || '❓', tint: '#a78bfa' };
    BY.coin = { id: 'coin', icon: (cfg.hold && cfg.hold.icon) || (cfg.collect && cfg.collect.icon) || '🪙', tint: '#facc15' };
    BY.collector = { id: 'collector', icon: (cfg.collect && cfg.collect.collectorIcon) || '🧲', tint: '#38bdf8' };
    BY.orb = { id: 'orb', icon: (cfg.orbs && cfg.orbs.icon) || '🔮', tint: '#22d3ee' };
    BY.mult = { id: 'mult', icon: '✖️', tint: '#f472b6' };
    BY.bonus = { id: 'bonus', icon: (cfg.wheel && cfg.wheel.icon) || '🎡', tint: '#fb7185' };
    BY.add = { id: 'add', icon: '➕', tint: '#22c55e' };
    BY.multm = { id: 'multm', icon: '✴️', tint: '#f472b6' };
    BY.collectm = { id: 'collectm', icon: '🧺', tint: '#38bdf8' };

    const bare = (x) => x.replace(/[!^]|~.*$/g, '');
    const symOf = (x) => bare(x).split(':')[0];
    const hasGold = (x) => x.includes('!');
    const hasChime = (x) => x.includes('^');
    const overlayOf = (x) => { const i = x.indexOf('~'); return i < 0 ? null : x.slice(i + 1); };
    const valOf = (x) => { const v = x.split(':')[1]; return v === undefined ? 0 : JACKPOTS[v] || Number(v); };
    const isWild = (x) => symOf(x) === 'wild';
    const isSpecial = (x) => ['scatter', 'blank', 'mystery', 'coin', 'collector', 'orb', 'mult', 'bonus', 'add', 'multm', 'collectm'].includes(symOf(x));
    const isPaying = (id) => cfg.symbols.some((s) => s.id === id);
    // progressive orb levels (Free Spins): which value table is live right now
    let orbTable = cfg.orbs ? cfg.orbs.values : null;
    const levelOf = (n) => { let L = 0; (cfg.orbs && cfg.orbs.levels || []).forEach((lv, i) => { if (n >= lv.min) L = i; }); return L; };
    const pays = (sym) => (BY[sym] && BY[sym].pays) || null;

    function items(c, phase, opts = {}) {
      const fs = phase !== 'base';
      const list = cfg.symbols.map((s) => ({ id: s.id, weight: s.w }));
      if (W && (!W.reels || W.reels.includes(c))) list.push({ id: 'wild', weight: fs && W.fsW !== undefined ? W.fsW : W.w });
      if (!opts.noScatter && (!S.reels || S.reels.includes(c))) list.push({ id: 'scatter', weight: (fs ? S.fsW !== undefined ? S.fsW : S.w : S.w) * T.sc });
      if (cfg.mystery) list.push({ id: 'mystery', weight: cfg.mystery.w });
      if (cfg.orbs) list.push({ id: 'orb', weight: fs ? cfg.orbs.fsW : cfg.orbs.w });
      if (cfg.hold && !opts.noCoin) list.push({ id: 'coin', weight: cfg.hold.w * (cfg.hold.tuneSc ? T.sc : 1) });
      if (cfg.collect) { list.push({ id: 'coin', weight: fs ? cfg.collect.fsCoinW : cfg.collect.coinW }); if (c === cols - 1) list.push({ id: 'collector', weight: fs ? cfg.collect.fsW : cfg.collect.w }); }
      if (cfg.wheel && !opts.noBonus && (!cfg.wheel.reels || cfg.wheel.reels.includes(c))) list.push({ id: 'bonus', weight: cfg.wheel.w * T.sc });
      return list;
    }
    function cell(c, r, phase, rng, opts) {
      if (cfg.multReel && c === cols - 1) return 'mult:' + K.pick(cfg.multReel.values, rng).v;
      const id = K.pick(items(c, phase, opts), rng).id;
      if (id === 'wild' && W.mults) return 'wild:' + K.pick(W.mults, rng).v;
      if (id === 'orb') return 'orb:' + K.pick(phase !== 'base' && orbTable ? orbTable : cfg.orbs.values, rng).v;
      if (id === 'coin') return 'coin:' + K.pick((cfg.hold || cfg.collect).values, rng).v;
      if (!isPaying(id)) return id;
      const fs = phase !== 'base';
      let out = id;
      if (cfg.frames && cfg.frames.reels.includes(c) && rng() < (fs ? cfg.frames.fsChance || cfg.frames.chance : cfg.frames.chance)) out += '!';
      if (cfg.chime && (!cfg.chime.reels || cfg.chime.reels.includes(c)) && rng() < (fs ? cfg.chime.fsChance || cfg.chime.chance : cfg.chime.chance)) out += '^';
      if (cfg.overlay && rng() < (fs ? cfg.overlay.fsChance : cfg.overlay.chance)) out += '~' + K.pick(cfg.overlay.values, rng).v;
      return out;
    }
    const heights = () => (cfg.heights ? cfg.heights.slice() : Array(cols).fill(rows));

    // ---------- evaluation ----------
    function evaluate(grid, phase, session) {
      const g = cfg.multReel ? grid.slice(0, payCols) : grid;
      if (cfg.pay === 'lines') {
        return K.evalLines(g, lines, { symOf, isWild, isScatter: isSpecial, pays: linePays(), multOf: (x) => (isWild(x) ? valOf(x) : 0) })
          .map((w) => ({ cells: w.cells, line: w.cells, value: w.value, label: `Line ${w.line + 1} · ${w.count}× ${BY[w.symbol].icon}${w.mult ? ` × x${w.mult}` : ''}` }));
      }
      if (cfg.pay === 'ways') {
        return K.evalWays(g, { symOf, isWild, isScatter: isSpecial, pays: waysPays() }).map((w) => {
          const mult = W && W.mults ? w.cells.reduce((a, [c, r]) => a + (isWild(g[c][r]) ? valOf(g[c][r]) : 0), 0) : 0;
          return { cells: w.cells, value: w.value * (mult || 1), label: `${w.reels} reels · ${w.ways} way${w.ways > 1 ? 's' : ''} ${BY[w.symbol].icon}${mult ? ` × x${mult}` : ''}` };
        });
      }
      if (cfg.pay === 'cluster') {
        return K.clusters(g, { symOf, isWild, skip: isSpecial, minSize: cfg.min }).map((cl) => ({ cells: cl.cells, value: bucketPay(cl.symbol, cl.cells.length), label: `${cl.cells.length}× ${BY[cl.symbol].icon}` }));
      }
      // anywhere
      const counts = {};
      g.forEach((col, c) => col.forEach((x, r) => { if (!isSpecial(x) && !isWild(x)) (counts[symOf(x)] = counts[symOf(x)] || []).push([c, r]); }));
      const wilds = [];
      g.forEach((col, c) => col.forEach((x, r) => { if (isWild(x)) wilds.push([c, r]); }));
      return Object.entries(counts).map(([sym, cells]) => ({ sym, cells: cells.concat(wilds) }))
        .filter((w) => bucketPay(w.sym, w.cells.length) > 0)
        .map((w) => ({ cells: w.cells, value: bucketPay(w.sym, w.cells.length), label: `${w.cells.length}× ${BY[w.sym].icon}` }));
    }
    let LP = null, WP = null;
    function linePays() {
      if (LP) return LP;
      LP = {};
      cfg.symbols.forEach((s) => { LP[s.id] = { 3: s.pays[0] * T.pay, 4: s.pays[1] * T.pay, 5: s.pays[2] * T.pay }; });
      if (W && W.pays) LP.wild = { 3: W.pays[0] * T.pay, 4: W.pays[1] * T.pay, 5: W.pays[2] * T.pay };
      if (payCols === 3) Object.values(LP).forEach((p) => { p[3] = p[3]; });
      return LP;
    }
    function waysPays() {
      if (WP) return WP;
      WP = {};
      cfg.symbols.forEach((s) => { WP[s.id] = [0, 0, 0].concat(s.pays.map((p) => p * T.pay)); });
      return WP;
    }
    function bucketPay(sym, n) {
      let i = -1;
      cfg.buckets.forEach((b, k) => { if (n >= b) i = k; });
      return i < 0 ? 0 : BY[sym].pays[Math.min(i, BY[sym].pays.length - 1)] * T.pay;
    }

    // ---------- one spin ----------
    function play(ctx, phase, session, opts = {}) {
      const rng = ctx.rng, fs = phase !== 'base';
      // feature wins are scaled by T.fs (tuned so bonuses carry a fair share of the return)
      const d = session ? session.data : {};
      const bet = fs ? ctx.bet * T.fs * (d.super && !(cfg.orbs && cfg.orbs.levels) ? SUPER : 1) : ctx.bet;
      if (cfg.orbs && cfg.orbs.levels) orbTable = fs ? cfg.orbs.levels[levelOf(d.collected || 0)].values : cfg.orbs.values;
      let grid = K.fill(cols, heights(), (c, r) => cell(c, r, phase, rng, { noScatter: !!opts.force, noBonus: !!opts.force, noCoin: !!opts.forceCoins }));
      // sticky wilds from earlier free spins
      if (fs && d.sticky) d.sticky.forEach(([c, r, x]) => (grid[c][r] = x));
      if (opts.force) {
        const reels = (S.reels || [...Array(payCols).keys()]).slice().sort(() => rng() - 0.5).slice(0, opts.force);
        reels.forEach((c) => (grid[c][Math.floor(rng() * grid[c].length)] = 'scatter'));
      }
      if (opts.forceCoins) {
        const all = [];
        for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) all.push([c, r]);
        all.sort(() => rng() - 0.5).slice(0, opts.forceCoins).forEach(([c, r]) => (grid[c][r] = 'coin:' + K.pick(cfg.hold.values, rng).v));
      }
      const hold = fs && d.sticky ? d.sticky.map(([c, r]) => [c, r]) : [];
      const events = [{ t: cfg.cascade ? 'drop' : 'spin', grid: K.clone(grid), holdCells: hold }];

      // mystery boxes reveal into one symbol
      const myst = K.count(grid, (x) => x === 'mystery');
      if (myst.n) {
        const pick = K.pick(cfg.symbols.map((s) => ({ id: s.id, weight: s.w })), rng).id;
        myst.cells.forEach(([c, r]) => (grid[c][r] = pick));
        events.push({ t: 'set', cells: myst.cells.map(([c, r]) => [c, r, pick]), fx: 'transform', msg: `Mystery reveals ${BY[pick].icon}!` });
      }
      // twin reels: neighbours show the same symbols
      if (cfg.twin && rng() < (fs ? cfg.twin.fsChance : cfg.twin.chance)) {
        const len = fs && rng() < 0.35 ? 3 : 2;
        const start = Math.floor(rng() * (payCols - len + 1));
        const src = grid[start].map((x) => (x === 'scatter' ? cfg.symbols[0].id : x));
        const cells = [];
        for (let c = start; c < start + len; c++) for (let r = 0; r < rows; r++) { if (grid[c][r] === 'scatter') continue; grid[c][r] = src[r]; cells.push([c, r, src[r]]); }
        events.push({ t: 'set', cells, fx: 'expand', msg: `${len === 3 ? 'Triple' : 'Twin'} reels linked!` });
      }
      // random wild reels in Free Spins
      if (fs && cfg.wildReelsFs && rng() < cfg.wildReelsFs.chance) {
        const n = 1 + (rng() < 0.3 ? 1 : 0) + (rng() < 0.08 ? 1 : 0);
        const reels = [...Array(payCols).keys()].sort(() => rng() - 0.5).slice(0, n);
        const cells = [];
        reels.forEach((c) => { for (let r = 0; r < rows; r++) { if (grid[c][r] === 'scatter') continue; grid[c][r] = 'wild'; cells.push([c, r, 'wild']); } });
        events.push({ t: 'set', cells, fx: 'expand', msg: `${n} wild reel${n > 1 ? 's' : ''}!` });
      }
      // Free Spins special symbol expands to fill its reels (only when it lands on 3+ reels)
      if (fs && cfg.expandFs && d.special) {
        const reelsWith = [];
        for (let c = 0; c < payCols; c++) if (grid[c].includes(d.special)) reelsWith.push(c);
        if (reelsWith.length >= 3) {
          const cells = [];
          reelsWith.forEach((c) => { for (let r = 0; r < rows; r++) { if (grid[c][r] === 'scatter') continue; grid[c][r] = d.special; cells.push([c, r, d.special]); } });
          events.push({ t: 'set', cells, fx: 'expand', msg: `${BY[d.special].icon} expands!` });
        }
      }
      // sticky wilds remember their spots
      if (fs && W && W.stickyFs) {
        d.sticky = d.sticky || [];
        const known = new Set(d.sticky.map(([c, r]) => c + ',' + r));
        grid.forEach((col, c) => col.forEach((x, r) => { if (isWild(x) && !known.has(c + ',' + r)) d.sticky.push([c, r, x]); }));
      }

      const CM = cfg.cascadeMult;
      const CMODE = CM ? CM.mode || 'add' : null;
      let win = 0, mult = 1;
      if (CM) mult = CMODE === 'add' ? (fs && CM.fsPersist ? d.mult || 1 : 1) : fs ? CM.fsStart || 1 : CM.start || 1;
      if (CM && CMODE !== 'add') events.push({ t: 'hud', key: 'mult', value: 'x' + mult });
      let meter = cfg.overlay ? (fs ? d.meter || 0 : 0) : 0;
      let winsSeen = 0;
      const struck = [];
      for (let guard = 0; guard < 60; guard++) {
        const wins = evaluate(grid, phase, session);
        if (!wins.length) break;
        winsSeen++;
        const m = cfg.cascadeMult ? mult : 1;
        const stepWin = K.round2(wins.reduce((a, w) => a + w.value, 0) * bet * m);
        win = K.round2(win + stepWin);
        events.push({ t: 'wins', amount: stepWin, items: wins.map((w) => ({ cells: w.cells, line: w.line, amount: K.round2(w.value * bet * m), label: w.label + (m > 1 ? ` × x${m}` : '') })) });
        const winCells = K.uniqueCells(wins.flatMap((w) => w.cells));
        // coin overlays on winning symbols go into the meter (cash adds, xN multiplies)
        if (cfg.overlay) {
          const ov = winCells.filter(([c, r]) => overlayOf(grid[c][r]));
          const cash = ov.filter(([c, r]) => !overlayOf(grid[c][r]).startsWith('x'));
          const multsHit = ov.filter(([c, r]) => overlayOf(grid[c][r]).startsWith('x'));
          if (cash.length) {
            const vals = cash.map(([c, r]) => Number(overlayOf(grid[c][r])));
            meter = K.round2(meter + vals.reduce((a, b) => a + b, 0));
            events.push({ t: 'collect', cells: cash, values: vals, labels: vals.map((v) => v + '×'), target: 'meter', total: meter, unit: 'cash' });
          }
          multsHit.forEach(([c, r]) => {
            const m = Number(overlayOf(grid[c][r]).slice(1));
            if (meter > 0) { meter = K.round2(meter * m); events.push({ t: 'msg', text: `Meter × ${m}!` }, { t: 'hud', key: 'meter', value: meter + '×', pulse: true }); }
          });
        }
        // chimes in a win double the multiplier (the first one starts it at x2)
        if (CMODE === 'chime') {
          const ch = winCells.filter(([c, r]) => hasChime(grid[c][r])).length;
          for (let i = 0; i < ch; i++) mult = Math.min(CM.max || 1024, mult === 1 ? 2 : mult * 2);
        }
        if (!cfg.cascade) break;
        const gold = winCells.filter(([c, r]) => hasGold(grid[c][r]));
        const cells = winCells.filter(([c, r]) => !(fs && W && W.stickyFs && isWild(grid[c][r])) && !hasGold(grid[c][r]));
        events.push({ t: 'pop', cells });
        if (gold.length) {
          gold.forEach(([c, r]) => (grid[c][r] = 'wild'));
          events.push({ t: 'set', cells: gold.map(([c, r]) => [c, r, 'wild']), fx: 'transform', msg: 'Gold frames turn wild!' });
        }
        grid = K.tumble(grid, cells, (c, r) => cell(c, r, phase, rng, {})).grid;
        events.push({ t: 'tumble', grid: K.clone(grid), removed: cells });
        if (CM) {
          if (CMODE === 'add') { mult += 1; if (fs && CM.fsPersist) d.mult = mult; }
          else if (CMODE === 'double') mult = Math.min(CM.max || 1024, mult * 2);
          events.push({ t: 'hud', key: 'mult', value: 'x' + mult, pulse: true });
        }
      }
      if (CM && !fs) events.push({ t: 'hud', key: 'mult', value: 'x' + (CMODE === 'add' ? 1 : CM.start || 1) });
      // the meter pays at the end of a base spin; in Free Spins it keeps growing until the round ends
      if (cfg.overlay) {
        if (!fs && meter > 0) {
          const pay = K.round2(meter * bet * T.pay);
          events.push({ t: 'tally', cells: [], amounts: [pay], total: pay, title: 'METER', add: true });
          win = K.round2(win + pay);
          events.push({ t: 'hud', key: 'meter', value: '0×' });
        }
        if (fs) { d.meter = meter; events.push({ t: 'hud', key: 'meter', value: meter + '×' }); }
      }

      // walking wilds: every wild steps one reel left and the rest respin, until the wilds walk off
      if (W && W.walking) {
        for (let step = 0; step < cols; step++) {
          const walkers = [];
          grid.forEach((col, c) => col.forEach((x, r) => { if (isWild(x) && c > 0) walkers.push([c - 1, r, x]); }));
          if (!walkers.length) break;
          const next = K.fill(cols, heights(), (c, r) => cell(c, r, phase, rng, { noScatter: true, noBonus: true }).replace(/^wild(:\d+)?$/, cfg.symbols[cfg.symbols.length - 1].id));
          // scatters that already landed stay where they are
          const kept = [];
          grid.forEach((col, c) => col.forEach((x, r) => { if (x === 'scatter') { next[c][r] = x; kept.push([c, r]); } }));
          walkers.forEach(([c, r, x]) => { if (next[c][r] !== 'scatter') next[c][r] = x; });
          grid = next;
          events.push({ t: 'msg', text: 'Walking wild respin' }, { t: 'spin', grid: K.clone(grid), holdCells: walkers.map(([c, r]) => [c, r]).concat(kept) });
          const wins = evaluate(grid, phase, session);
          if (wins.length) {
            const stepWin = K.round2(wins.reduce((a, w) => a + w.value, 0) * bet);
            win = K.round2(win + stepWin);
            events.push({ t: 'wins', amount: stepWin, items: wins.map((w) => ({ cells: w.cells, line: w.line, amount: K.round2(w.value * bet), label: w.label })) });
          }
        }
      }

      // lightning strike: random multipliers on winning spins
      if (cfg.strike && win > 0 && rng() < (fs ? cfg.strike.fsChance : cfg.strike.chance)) {
        const n = 1 + Math.floor(rng() * 3);
        const cellsAll = [];
        grid.forEach((col, c) => col.forEach((_, r) => cellsAll.push([c, r])));
        const hit = cellsAll.sort(() => rng() - 0.5).slice(0, n);
        const values = hit.map(() => K.pick(cfg.strike.values, rng).v);
        const sum = values.reduce((a, b) => a + b, 0);
        events.push({ t: 'set', cells: [], fx: 'transform', msg: '⚡ Lightning strikes!' });
        events.push({ t: 'collect', cells: hit, values, target: 'spin', total: sum });
        events.push({ t: 'multiply', base: win, mult: sum, result: K.round2(win * sum) });
        win = K.round2(win * sum);
        struck.push(...hit);
      }
      // multiplier orbs
      if (cfg.orbs) {
        const orbs = K.count(grid, (x) => symOf(x) === 'orb').cells;
        if (fs && cfg.orbs.levels && orbs.length) {
          const before = levelOf(d.collected || 0);
          d.collected = (d.collected || 0) + orbs.length;
          const after = levelOf(d.collected);
          events.push({ t: 'hud', key: 'level', value: `Level ${after + 1} · ${d.collected}`, pulse: true });
          if (after > before) events.push({ t: 'msg', text: `Level up! Multipliers now x${cfg.orbs.levels[after].values[0].v}–x${cfg.orbs.levels[after].values[cfg.orbs.levels[after].values.length - 1].v}` });
        }
        const values = orbs.map(([c, r]) => valOf(grid[c][r]));
        const sum = values.reduce((a, b) => a + b, 0);
        if (win > 0 && sum > 0) {
          if (fs && cfg.orbs.fsAccumulate) {
            d.orb = (d.orb || 0) + sum;
            events.push({ t: 'collect', cells: orbs, values, target: 'mult', total: d.orb });
            events.push({ t: 'multiply', base: win, mult: d.orb, result: K.round2(win * d.orb) });
            win = K.round2(win * d.orb);
          } else {
            events.push({ t: 'collect', cells: orbs, values, target: 'spin', total: sum });
            events.push({ t: 'multiply', base: win, mult: sum, result: K.round2(win * sum) });
            win = K.round2(win * sum);
          }
        }
      }
      // multiplier reel (middle row of the last reel)
      if (cfg.multReel) {
        const m = valOf(grid[cols - 1][Math.floor(rows / 2)]);
        if (win > 0 && m > 1) {
          events.push({ t: 'collect', cells: [[cols - 1, Math.floor(rows / 2)]], values: [m], target: 'spin', total: m });
          events.push({ t: 'multiply', base: win, mult: m, result: K.round2(win * m) });
          win = K.round2(win * m);
        }
      }
      // cash collector
      if (cfg.collect) {
        const collectors = K.count(grid, (x) => x === 'collector').cells;
        const coins = K.count(grid, (x) => symOf(x) === 'coin').cells;
        if (collectors.length && coins.length) {
          const values = coins.map(([c, r]) => valOf(grid[c][r]));
          const total = K.round2(values.reduce((a, b) => a + b, 0) * bet * collectors.length * T.pay);
          events.push({ t: 'scatter', cells: collectors });
          events.push({ t: 'tally', cells: coins, amounts: values.map((v) => K.round2(v * bet * collectors.length * T.pay)), total, title: 'COLLECT' });
          win = K.round2(win + total);
        }
      }

      // one scatter short? a respin with the scatters held
      let sc = K.count(grid, (x) => x === 'scatter');
      if (cfg.respin2 && !fs && sc.n === minTrigger - 1) {
        const held = sc.cells;
        const heldSet = new Set(held.map(([c, r]) => c + ',' + r));
        const next = K.fill(cols, heights(), (c, r) => (heldSet.has(c + ',' + r) ? 'scatter' : cell(c, r, phase, rng, { noBonus: true })));
        grid = next;
        events.push({ t: 'msg', text: 'Scatter respin!' }, { t: 'spin', grid: K.clone(grid), holdCells: held });
        const wins = evaluate(grid, phase, session);
        if (wins.length) {
          const stepWin = K.round2(wins.reduce((a, w) => a + w.value, 0) * bet);
          win = K.round2(win + stepWin);
          events.push({ t: 'wins', amount: stepWin, items: wins.map((w) => ({ cells: w.cells, line: w.line, amount: K.round2(w.value * bet), label: w.label })) });
        }
        sc = K.count(grid, (x) => x === 'scatter');
      }

      let award = null;
      // prize wheel
      if (cfg.wheel && !fs) {
        const b = K.count(grid, (x) => x === 'bonus');
        if (b.n >= cfg.wheel.trigger) {
          events.push({ t: 'scatter', cells: b.cells });
          const segs = cfg.wheel.segments;
          const idx = segs.indexOf(K.pick(segs, rng));
          const seg = segs[idx];
          events.push({ t: 'wheel', segments: segs.map((s) => s.label), index: idx, label: seg.label });
          if (seg.type === 'coins') {
            const pay = K.round2(seg.v * bet * T.pay);
            win = K.round2(win + pay);
            events.push({ t: 'msg', text: `Wheel prize ${seg.label}` });
          } else award = { type: 'trigger', spins: seg.v, tier: seg.v >= 15 ? 'mega' : 'big', title: `${seg.v} FREE SPINS`, sub: 'Won on the prize wheel' };
        }
      }
      // hold and respin
      if (cfg.hold && !fs) {
        const coins = K.count(grid, (x) => symOf(x) === 'coin');
        if (coins.n >= cfg.hold.trigger) {
          events.push({ t: 'scatter', cells: coins.cells });
          award = { type: 'trigger', spins: cfg.hold.respins, tier: 'lock', title: cfg.hold.title || 'HOLD & RESPIN', sub: `${coins.n} coins locked · new coins reset the respins`, coins: coins.cells.map(([c, r]) => [c, r, grid[c][r]]) };
        }
      }
      // scatter Free Spins
      if (!award && cfg.scatter !== false) {
        if (!fs) {
          const t = S.triggers.find((x) => sc.n >= x.n);
          if (t) {
            events.push({ t: 'scatter', cells: sc.cells });
            award = { type: 'trigger', spins: t.spins, tier: t.tier, scatters: sc.n, title: `${t.spins} FREE SPINS`, sub: `${sc.n} ${S.name || 'scatters'}` };
          }
        } else if (S.retrigger && sc.n >= S.retrigger.n) {
          events.push({ t: 'scatter', cells: sc.cells });
          award = { type: 'retrigger', spins: S.retrigger.spins, scatters: sc.n };
        }
      }
      return { events, totalWin: win, award };
    }

    // ---------- hold & respin feature ----------
    function holdSpin(session, ctx) {
      const rng = ctx.rng, bet = ctx.bet * T.fs, H = cfg.hold;
      session.remaining -= 1;
      session.played += 1;
      const locked = session.data.locked;
      const holdCells = [];
      const grid = locked.map((col, c) => col.map((x, r) => {
        if (x) { holdCells.push([c, r]); return x; }
        const p = rng();
        if (p < H.respinChance) return 'coin:' + K.pick(H.values, rng).v;
        if (H.modifiers && p < H.respinChance + H.modChance) return K.pick([{ id: 'add', weight: 5 }, { id: 'multm', weight: 3 }, { id: 'collectm', weight: 2 }], rng).id;
        return 'blank';
      }));
      const events = [{ t: 'spin', grid: K.clone(grid), holdCells }];
      const fresh = [];
      grid.forEach((col, c) => col.forEach((x, r) => { if (!locked[c][r] && x !== 'blank') { locked[c][r] = x; fresh.push([c, r]); } }));
      // modifiers: ADD (value to every coin), MULTIPLY (2–5 coins × 2–5), COLLECT (sum of all coins) — then each becomes a coin
      if (H.modifiers) {
        const order = ['add', 'multm', 'collectm'];
        const coinsNow = () => { const out = []; locked.forEach((col, c) => col.forEach((x, r) => { if (x && symOf(x) === 'coin') out.push([c, r]); })); return out; };
        fresh.sort((a, b) => order.indexOf(symOf(grid[a[0]][a[1]])) - order.indexOf(symOf(grid[b[0]][b[1]])));
        fresh.forEach(([c, r]) => {
          const kind = symOf(grid[c][r]);
          if (kind === 'coin') return;
          const coins = coinsNow();
          let becomes = 1, msg = '';
          if (kind === 'add') {
            const v = K.pick(H.values, rng).v;
            coins.forEach(([x, y]) => (locked[x][y] = 'coin:' + K.round2(valOf(locked[x][y]) + v)));
            becomes = v; msg = `➕ Adds ${v}× to every coin!`;
          } else if (kind === 'multm') {
            const m = K.pick([{ v: 2, weight: 50 }, { v: 3, weight: 30 }, { v: 4, weight: 14 }, { v: 5, weight: 6 }], rng).v;
            const pickN = Math.min(coins.length, 2 + Math.floor(rng() * 4));
            coins.sort(() => rng() - 0.5).slice(0, pickN).forEach(([x, y]) => (locked[x][y] = 'coin:' + K.round2(valOf(locked[x][y]) * m)));
            becomes = m; msg = `✴️ Multiplies ${pickN} coins × ${m}!`;
          } else if (kind === 'collectm') {
            becomes = K.round2(coins.reduce((a, [x, y]) => a + valOf(locked[x][y]), 0)) || 1;
            msg = `🧺 Collects ${becomes}×!`;
          }
          locked[c][r] = 'coin:' + becomes;
          grid[c][r] = locked[c][r];
          events.push({ t: 'set', cells: coinsNow().map(([x, y]) => [x, y, locked[x][y]]), fx: 'transform', msg });
        });
      }
      if (fresh.length) {
        session.remaining = H.respins;
        events.push({ t: 'set', cells: fresh.map(([c, r]) => [c, r, locked[c][r]]), fx: 'lock', msg: `${fresh.length} new symbol${fresh.length > 1 ? 's' : ''} — respins reset!` });
        fresh.forEach(([c, r]) => { const v = grid[c][r].split(':')[1]; if (JACKPOTS[v]) events.push({ t: 'jackpot', name: v, amount: K.round2(JACKPOTS[v] * bet) }); });
      }
      const full = locked.every((col) => col.every(Boolean));
      if (full) session.remaining = 0;
      let win = 0;
      if (session.remaining <= 0) {
        const cells = [], amounts = [];
        locked.forEach((col, c) => col.forEach((x, r) => { if (x) { cells.push([c, r]); amounts.push(K.round2(valOf(x) * bet * T.pay)); } }));
        win = K.round2(amounts.reduce((a, b) => a + b, 0));
        events.push({ t: 'tally', cells, amounts, total: win, title: H.title || 'HOLD & RESPIN' });
        if (full) { const g = K.round2(JACKPOTS.GRAND * bet); events.push({ t: 'jackpot', name: 'GRAND', amount: g }); win = K.round2(win + g); }
      }
      return { events, totalWin: win, award: null };
    }

    // ---------- rules text ----------
    function rules(fmt, bet) {
      const P = [];
      const mech = {
        lines: `${payCols} reels × ${rows} rows with ${lines ? lines.length : 0} fixed lines. Wins pay left to right from the first reel; only the highest win per line is paid.`,
        ways: `${payCols} reels × ${rows} rows, ${Math.pow(rows, payCols).toLocaleString()} ways. A symbol pays when it lands on adjacent reels from the left, in any row.`,
        cluster: `${cols}×${rows} grid. Groups of ${cfg.min}+ matching symbols touching up, down, left or right pay.`,
        anywhere: `${cols}×${rows} grid. ${(cfg.buckets || [0])[0]} or more of the same symbol anywhere on the screen pay.`,
      };
      P.push(`<h3>How it plays</h3><p>${mech[cfg.pay]}${cfg.cascade ? ' Winning symbols burst and new ones cascade in until there are no more wins.' : ''}</p>`);
      if (W) P.push(`<h3>${W.icon} Wild</h3><p>Substitutes for every paying symbol${W.reels ? ` and lands on reels ${W.reels.map((c) => c + 1).join(', ')}` : ''}.${W.mults ? ` Each wild carries a multiplier (${W.mults.map((m) => 'x' + m.v).join(', ')}); multipliers in the same win add up.` : ''}${W.stickyFs ? ' During Free Spins every wild sticks in place until the round ends.' : ''}${W.walking ? ' Whenever a wild is on screen it walks one reel to the left and the other symbols respin for free, until every wild has walked off the reels.' : ''}</p>`);
      if (cfg.mystery) P.push(`<h3>${BY.mystery.icon} Mystery</h3><p>After the reels stop, every mystery box opens into the same random symbol.</p>`);
      if (cfg.twin) P.push(`<h3>Twin reels</h3><p>Two neighbouring reels can link up and show identical symbols. During Free Spins it happens more often and sometimes three reels link.</p>`);
      if (cfg.cascadeMult) {
        const CMo = cfg.cascadeMult.mode || 'add';
        if (CMo === 'add') P.push(`<h3>Cascade multiplier</h3><p>Each cascade adds +1 to the win multiplier.${cfg.cascadeMult.fsPersist ? ' In Free Spins it never resets.' : ''}</p>`);
        if (CMo === 'double') P.push(`<h3>Doubling multiplier</h3><p>Every spin starts at x${cfg.cascadeMult.start || 1}. After each winning cascade the multiplier doubles, up to x${cfg.cascadeMult.max || 1024}. Every free spin starts at x${cfg.cascadeMult.fsStart || 1}.</p>`);
        if (CMo === 'chime') P.push(`<h3>Lantern multiplier</h3><p>Symbols with a lantern that take part in a win double the multiplier (the first one starts it at x2), up to x${cfg.cascadeMult.max || 1024}. Every free spin starts at x${cfg.cascadeMult.fsStart || 1}.</p>`);
      }
      if (cfg.frames) P.push(`<h3>Gold frames</h3><p>Symbols on reels ${cfg.frames.reels.map((c) => c + 1).join(' and ')} can land in a gold frame. A framed symbol in a win turns into a wild on the next cascade instead of bursting.</p>`);
      if (cfg.overlay) P.push(`<h3>🪙 Coin meter</h3><p>Coins can sit on top of symbols, worth ${cfg.overlay.values.filter((v) => !String(v.v).startsWith('x')).map((v) => v.v + '×').join(', ')} the bet, or multipliers (${cfg.overlay.values.filter((v) => String(v.v).startsWith('x')).map((v) => v.v).join(', ')}). When a symbol with a coin is part of a win, cash coins add to the meter and multiplier coins multiply it. The meter pays at the end of a spin; in Free Spins it keeps growing and pays when the round ends.</p>`);
      if (cfg.orbs && cfg.orbs.levels) P.push(`<h3>Forge levels</h3><p>In Free Spins every multiplier symbol is collected. ${cfg.orbs.levels.map((lv, i) => `Level ${i + 1}${lv.min ? ` (after ${lv.min})` : ''}: x${lv.values[0].v}–x${lv.values[lv.values.length - 1].v}`).join('; ')}.</p>`);
      if (cfg.hold && cfg.hold.modifiers) P.push(`<h3>Respin modifiers</h3><p>During respins these can land: ➕ Add (adds a value to every coin), ✴️ Multiply (2–5 coins × 2–5), 🧺 Collect (collects every coin). Each then turns into a coin.</p>`);
      if (cfg.orbs) P.push(`<h3>${BY.orb.icon} Multiplier orbs</h3><p>Orbs (${cfg.orbs.values.map((v) => 'x' + v.v).join(', ')}) on screen at the end of a winning spin add up and multiply the win.${cfg.orbs.fsAccumulate ? ' In Free Spins they add to a total that keeps growing.' : ''}</p>`);
      if (cfg.multReel) P.push(`<h3>Multiplier reel</h3><p>The last reel shows multipliers. The one in the middle row multiplies every win of the spin.</p>`);
      if (cfg.strike) P.push(`<h3>⚡ Lightning</h3><p>On a winning spin, lightning can strike 1–3 spots with multipliers (${cfg.strike.values.map((v) => 'x' + v.v).join(', ')}) that add up and multiply the win.</p>`);
      if (cfg.collect) P.push(`<h3>${BY.collector.icon} Collector</h3><p>Coins show cash values. A collector on the last reel collects every coin on screen.</p>`);
      if (cfg.hold) P.push(`<h3>${BY.coin.icon} ${cfg.hold.title || 'Hold & Respin'}</h3><p>${cfg.hold.trigger}+ coins lock in place and give ${cfg.hold.respins} respins; each new coin locks and resets the respins. All coins pay at the end. Jackpots: MINI ${fmt(JACKPOTS.MINI * bet)}, MINOR ${fmt(JACKPOTS.MINOR * bet)}, MAJOR ${fmt(JACKPOTS.MAJOR * bet)}, GRAND ${fmt(JACKPOTS.GRAND * bet)} (fill the screen).</p>`);
      if (cfg.wheel) P.push(`<h3>${BY.bonus.icon} Prize wheel</h3><p>${cfg.wheel.trigger} bonus symbols spin the wheel: ${cfg.wheel.segments.map((s) => s.label).join(', ')}.</p>`);
      if (cfg.wildReelsFs) P.push(`<h3>Wild reels</h3><p>During Free Spins, 1–3 whole reels can turn wild.</p>`);
      if (cfg.expandFs) P.push(`<h3>Expanding symbol</h3><p>Free Spins pick a special symbol. When it lands on 3 or more reels, it expands to fill them before wins are paid.</p>`);
      if (cfg.respin2) P.push(`<h3>Scatter respin</h3><p>Landing one scatter short of Free Spins gives a free respin with the scatters held.</p>`);
      if (cfg.scatter !== false) {
        const trig = S.triggers.slice().sort((a, b) => a.n - b.n).map((t) => `${t.n}${t === S.triggers[0] ? '+' : ''} → ${t.spins}`).join(', ');
        P.push(`<h3>${S.icon} Free Spins</h3><p>Scatters anywhere${S.reels ? ` (reels ${S.reels.map((c) => c + 1).join(', ')})` : ''}: ${trig} Free Spins. ${S.retrigger ? `${S.retrigger.n}+ scatters during Free Spins add ${S.retrigger.spins} spins to the ones you have left.` : ''}</p>`);
      }
      P.push(`<h3>Buy — ${T.buy}× bet · Super Buy — ${T.superBuy}× bet</h3><p>Super Buy starts a stronger bonus: ${cfg.hold ? `${cfg.hold.trigger + 3} coins already locked` : cfg.orbs && cfg.orbs.levels ? 'Free Spins that start at level 3' : `Super Free Spins with every win × ${SUPER}`}.</p>`);
      const head = cfg.pay === 'lines' ? '<th class="num">3</th><th class="num">4</th><th class="num">5</th>' : cfg.pay === 'ways' ? cfg.symbols[0].pays.map((_, i) => `<th class="num">${i + 3}</th>`).join('') : cfg.buckets.map((b, i) => `<th class="num">${b}${i === cfg.buckets.length - 1 ? '+' : ''}</th>`).join('');
      const rowsHtml = cfg.symbols.map((s) => `<tr><td class="ico">${s.icon}</td>${s.pays.map((p) => `<td class="num">${fmt(p * bet * T.pay)}</td>`).join('')}</tr>`).join('');
      P.push(`<h3>Paytable (bet ${fmt(bet)}${cfg.pay === 'ways' ? ', per way' : ''})</h3><div class="table-scroll"><table><thead><tr><th></th>${head}</tr></thead><tbody>${rowsHtml}</tbody></table></div><p>Maximum win ${cfg.maxWin.toLocaleString()}× bet.</p>`);
      return P.join('');
    }

    return {
      id: cfg.id,
      name: cfg.name,
      tagline: cfg.tagline,
      theme: cfg.theme,
      cols, rows,
      bets: cfg.bets || [0.2, 0.5, 1, 2, 5, 10, 20, 50],
      maxWin: cfg.maxWin || 5000,
      _cfg: cfg,
      spinIcons: cfg.symbols.map((s) => s.icon),
      describe(x) {
        const s = symOf(x), b = BY[s] || BY.blank;
        const v = x.split(':')[1];
        let badge = null, frame = null, cls = '';
        if (s === 'wild') { frame = 'rainbow'; if (v) badge = 'x' + v; }
        if (s === 'coin') { frame = 'lava'; badge = JACKPOTS[v] ? v : 'x' + v; if (JACKPOTS[v]) cls = 'jackpot'; }
        if (s === 'orb') { frame = 'ice'; badge = 'x' + v; }
        if (s === 'mult') { badge = 'x' + v; cls = 'mult-reel'; }
        if (s === 'collector' || s === 'bonus' || s === 'add' || s === 'multm' || s === 'collectm') frame = 'star';
        if (s === 'blank') cls = 'blank';
        if (hasGold(x)) frame = 'gold';
        if (hasChime(x)) { frame = 'chime'; badge = '🏮'; }
        const ov = overlayOf(x);
        if (ov) { badge = ov.startsWith('x') ? ov : ov + '×'; frame = frame || 'lava'; }
        return { icon: s === 'mult' ? '' : b.icon, tint: b.tint, badge, frame, cls, label: s };
      },
      idleGrid(rng) { return K.fill(cols, heights(), (c, r) => (cfg.multReel && c === cols - 1 ? 'mult:' + cfg.multReel.values[0].v : K.pick(cfg.symbols.map((s) => ({ id: s.id, weight: s.w })), rng).id)); },
      buys(ctx) {
        const off = ctx && ctx.ante ? 'Off while Ante is on' : '';
        const superBuy = { id: 'super', super: true, label: 'Super Buy', cost: T.superBuy, icon: '💎', disabled: off,
          desc: cfg.hold ? `Starts the feature with ${cfg.hold.trigger + 3} coins locked.` : cfg.orbs && cfg.orbs.levels ? `Free Spins that start at level 3 (multipliers x${cfg.orbs.levels[2].values[0].v}+).` : `${maxSpins} Super Free Spins: every win × ${SUPER}.` };
        if (cfg.hold && cfg.scatter === false) return [{ id: 'hold', label: 'Buy Respins', cost: T.buy, icon: BY.coin.icon, desc: `Starts the feature with ${cfg.hold.trigger} coins locked.`, disabled: off }, superBuy];
        if (cfg.wheel && cfg.scatter === false) return [{ id: 'wheel', label: 'Buy Wheel Spin', cost: T.buy, icon: BY.bonus.icon, desc: 'Spins the prize wheel straight away.', disabled: off }, superBuy];
        return [{ id: 'fs', label: 'Buy Free Spins', cost: T.buy, icon: S.icon, desc: `Lands ${minTrigger}+ scatters for Free Spins.`, disabled: off }, superBuy];
      },
      baseSpin(ctx) { return play(ctx, 'base', null); },
      buy(id, ctx) {
        if (id === 'super') {
          if (cfg.hold) return play(ctx, 'base', null, { forceCoins: cfg.hold.trigger + 3 });
          const res = cfg.scatter === false ? { events: [{ t: 'msg', text: 'Super Buy' }], totalWin: 0, award: null } : play(ctx, 'base', null, { force: maxTrigger });
          const spins = cfg.orbs && cfg.orbs.levels ? (res.award ? res.award.spins : maxSpins) : maxSpins;
          res.award = { type: 'trigger', spins, tier: 'super', super: true, title: `${spins} SUPER FREE SPINS`, sub: cfg.orbs && cfg.orbs.levels ? 'Starting at level 3' : `Every win × ${SUPER}` };
          return res;
        }
        if (id === 'hold') return play(ctx, 'base', null, { forceCoins: cfg.hold.trigger });
        if (id === 'wheel') {
          // spin the wheel until it gives something (coins or spins) — always does
          const res = play(ctx, 'base', null, {});
          const segs = cfg.wheel.segments, rng = ctx.rng, idx = segs.indexOf(K.pick(segs, rng)), seg = segs[idx];
          res.events.push({ t: 'wheel', segments: segs.map((s) => s.label), index: idx, label: seg.label });
          if (seg.type === 'coins') res.totalWin = K.round2(res.totalWin + seg.v * ctx.bet * T.pay);
          else res.award = { type: 'trigger', spins: seg.v, tier: seg.v >= 15 ? 'mega' : 'big', title: `${seg.v} FREE SPINS`, sub: 'Won on the prize wheel' };
          return res;
        }
        const n = K.pick(S.triggers.slice().sort((a, b) => a.n - b.n).map((t, i) => ({ n: t.n, weight: [78, 18, 4][i] || 2 })), ctx.rng).n;
        return play(ctx, 'base', null, { force: n });
      },
      startFeature(a, ctx) {
        if (a.coins) {
          const locked = Array.from({ length: cols }, () => Array(rows).fill(null));
          a.coins.forEach(([c, r, x]) => (locked[c][r] = x));
          return { kind: 'lock', remaining: cfg.hold.respins, played: 0, totalWin: 0, data: { locked }, label: 'Respins Left' };
        }
        const data = { mult: 1, orb: 0, sticky: [], meter: 0, collected: 0, super: !!a.super };
        if (a.super && cfg.orbs && cfg.orbs.levels) data.collected = cfg.orbs.levels[2].min;
        if (cfg.expandFs) data.special = K.pick(cfg.symbols.map((s) => ({ id: s.id, weight: 1 })), (ctx && ctx.rng) || Math.random).id;
        return { kind: 'free', remaining: a.spins, played: 0, totalWin: 0, data, label: 'Free Spins Left' };
      },
      featureSpin(session, ctx) {
        if (session.kind === 'lock') return holdSpin(session, ctx);
        session.remaining -= 1;
        session.played += 1;
        const res = play(ctx, 'free', session);
        if (res.award && res.award.type === 'retrigger') session.remaining += res.award.spins;
        // the Free Spins coin meter pays when the round ends
        if (cfg.overlay && session.remaining <= 0 && session.data.meter > 0) {
          const pay = K.round2(session.data.meter * ctx.bet * T.fs * T.pay * (session.data.super ? SUPER : 1));
          res.events.push({ t: 'tally', cells: [], amounts: [pay], total: pay, title: 'METER', add: true });
          res.totalWin = K.round2(res.totalWin + pay);
          session.data.meter = 0;
        }
        return res;
      },
      featureGrid(session) { return session.kind === 'lock' ? session.data.locked.map((col) => col.map((x) => x || 'blank')) : null; },
      featureHud(session, bet) {
        const d = session.data;
        if (session.kind === 'lock') {
          let n = 0, v = 0;
          d.locked.forEach((col) => col.forEach((x) => { if (x) { n++; v += valOf(x); } }));
          return [{ key: 'coins', label: 'Coins', value: `${n} / ${cols * rows}` }, { key: 'value', label: 'Coin Value', value: (v * bet * T.pay * T.fs).toFixed(2) }];
        }
        const out = [];
        if (cfg.cascadeMult && cfg.cascadeMult.fsPersist) out.push({ key: 'mult', label: 'Multiplier', value: 'x' + (d.mult || 1) });
        if (cfg.orbs && cfg.orbs.fsAccumulate) out.push({ key: 'mult', label: 'Orb Total', value: d.orb ? 'x' + d.orb : '—' });
        if (cfg.expandFs) out.push({ key: 'special', label: 'Expanding', value: BY[d.special].icon });
        if (cfg.cascadeMult && cfg.cascadeMult.mode && cfg.cascadeMult.mode !== 'add') out.push({ key: 'mult', label: 'Multiplier', value: 'x' + (cfg.cascadeMult.fsStart || 1) });
        if (cfg.overlay) out.push({ key: 'meter', label: 'Coin Meter', value: (d.meter || 0) + '×' });
        if (cfg.orbs && cfg.orbs.levels) out.push({ key: 'level', label: 'Forge', value: `Level ${levelOf(d.collected || 0) + 1} · ${d.collected || 0}` });
        if (d.super) out.push({ key: 'super', label: 'Super', value: cfg.orbs && cfg.orbs.levels ? 'Level 3 start' : '× ' + SUPER });
        if (W && W.stickyFs) out.push({ key: 'sticky', label: 'Sticky Wilds', value: String((d.sticky || []).length) });
        return out;
      },
      baseHud() {
        const out = [];
        if (cfg.cascadeMult) out.push({ key: 'mult', label: 'Multiplier', value: 'x' + (cfg.cascadeMult.mode && cfg.cascadeMult.mode !== 'add' ? cfg.cascadeMult.start || 1 : 1) });
        if (cfg.overlay) out.push({ key: 'meter', label: 'Coin Meter', value: '0×' });
        return out;
      },
      rules,
    };
  }

  return { make, LINES5, LINES3, JACKPOTS };
});
