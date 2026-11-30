/*
 * Volcano Vault — 5×3, 20 lines, plus Lava Coins.
 * 6+ Lava Coins start Lava Lock: coins lock in place, 3 respins, every new coin resets the respins to 3.
 * At the end all coin values are paid. Coins can show MINI / MINOR / MAJOR jackpots; filling all 15 cells adds the GRAND.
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
  const SYMS = [
    { id: 'gem', icon: '💎', tint: '#57e3ff', w: 4, pays: { 3: 2.88, 4: 8.64, 5: 23.04 } },
    { id: 'lizard', icon: '🦎', tint: '#6bff9e', w: 6, pays: { 3: 1.44, 4: 4.32, 5: 11.52 } },
    { id: 'chili', icon: '🌶️', tint: '#ff3f3f', w: 8, pays: { 3: 0.86, 4: 2.88, 5: 7.2 } },
    { id: 'fire', icon: '🔥', tint: '#ff9a3d', w: 10, pays: { 3: 0.58, 4: 1.73, 5: 4.32 } },
    { id: 'rock', icon: '🪨', tint: '#9a8a8a', w: 12, pays: { 3: 0.29, 4: 0.86, 5: 2.3 } },
    { id: 'pick', icon: '⛏️', tint: '#c9a27a', w: 12, pays: { 3: 0.29, 4: 0.86, 5: 2.3 } },
  ];
  const WILD = { id: 'wild', icon: '🌋', tint: '#ff5a3d', pays: { 3: 2.88, 4: 8.64, 5: 23.04 } };
  const COIN = { id: 'coin', icon: '🪙', tint: '#ffd25a' };
  const BLANK = { id: 'blank', icon: '', tint: '#1a0d1a' };
  const JACKPOTS = { MINI: 20, MINOR: 50, MAJOR: 250, GRAND: 1000 };
  const COIN_VALUES = [
    { v: '1', weight: 300 }, { v: '2', weight: 220 }, { v: '3', weight: 150 }, { v: '5', weight: 110 }, { v: '8', weight: 60 },
    { v: '10', weight: 40 }, { v: '15', weight: 22 }, { v: '25', weight: 10 },
    { v: 'MINI', weight: 6 }, { v: 'MINOR', weight: 2 }, { v: 'MAJOR', weight: 0.4 },
  ];
  const CFG = { wildW: 2.2, coinW: 6.6, trigger: 6, respins: 3, respinCoin: 0.085, magma: 0.004, buyCost: 86, maxWin: 10000 };
  const PAYS = {};
  const BY = {};
  SYMS.concat([WILD]).forEach((s) => { PAYS[s.id] = s.pays; BY[s.id] = s; });
  BY.coin = COIN;
  BY.blank = BLANK;
  BY.magma = { id: 'magma', icon: '🌋', tint: '#ff3f3f' };

  const symOf = (x) => x.split(':')[0];
  const isWild = (x) => x === 'wild';
  const isCoinLike = (x) => symOf(x) === 'coin' || symOf(x) === 'magma';
  const coinValue = (x) => { const v = x.split(':')[1]; return JACKPOTS[v] || Number(v) || 0; };
  const randomCoin = (rng) => 'coin:' + K.pick(COIN_VALUES, rng).v;
  const reelItems = (c) => SYMS.map((s) => ({ id: s.id, weight: s.w })).concat(c >= 1 && c <= 3 ? [{ id: 'wild', weight: CFG.wildW }] : []).concat([{ id: 'coin', weight: CFG.coinW }]);

  function baseGrid(rng, forceCoins) {
    const g = K.fill(5, 3, (c) => {
      const id = K.pick(forceCoins ? reelItems(c).filter((i) => i.id !== 'coin') : reelItems(c), rng).id;
      return id === 'coin' ? randomCoin(rng) : id;
    });
    if (forceCoins) {
      const cells = [];
      for (let c = 0; c < 5; c++) for (let r = 0; r < 3; r++) cells.push([c, r]);
      cells.sort(() => rng() - 0.5).slice(0, forceCoins).forEach(([c, r]) => (g[c][r] = randomCoin(rng)));
    }
    return g;
  }

  function play(ctx, forceCoins) {
    const rng = ctx.rng, bet = ctx.bet;
    const grid = baseGrid(rng, forceCoins);
    const events = [{ t: 'spin', grid: K.clone(grid) }];
    const wins = K.evalLines(grid, LINES, { symOf, isWild, isScatter: isCoinLike, pays: PAYS });
    let win = 0;
    if (wins.length) {
      win = K.round2(wins.reduce((a, w) => a + w.value, 0) * bet);
      events.push({ t: 'wins', amount: win, items: wins.map((w) => ({ cells: w.cells, line: w.cells, amount: K.round2(w.value * bet), label: `Line ${w.line + 1} · ${w.count}× ${BY[w.symbol].icon}` })) });
    }
    const coins = K.count(grid, isCoinLike);
    let award = null;
    if (coins.n >= CFG.trigger) {
      events.push({ t: 'scatter', cells: coins.cells });
      award = {
        type: 'trigger', spins: CFG.respins, tier: 'lock', title: 'LAVA LOCK', sub: `${coins.n} Lava Coins locked · ${CFG.respins} respins · new coins reset them`,
        coins: coins.cells.map(([c, r]) => [c, r, grid[c][r]]),
      };
    }
    return { events, totalWin: win, award };
  }

  function lockedGrid(locked) {
    return locked.map((col) => col.map((x) => x || 'blank'));
  }

  function tallyResult(session, bet) {
    const cells = [];
    const amounts = [];
    let magma = 0;
    session.data.locked.forEach((col, c) => col.forEach((x, r) => {
      if (!x) return;
      if (symOf(x) === 'magma') { magma++; return; }
      cells.push([c, r]);
      amounts.push(K.round2(coinValue(x) * bet));
    }));
    let total = K.round2(amounts.reduce((a, b) => a + b, 0));
    const full = session.data.locked.every((col) => col.every(Boolean));
    return { cells, amounts, total, magma, full };
  }

  return {
    id: 'volcano',
    name: 'Volcano Vault',
    tagline: '5×3 · 20 lines · Lava Lock respins & jackpots',
    theme: { edge: '#ff5a3d', edge2: '#ffd25a', bg1: '#4a120e', bg2: '#1a0610', music: 0.94 },
    cols: 5, rows: 3,
    bets: [0.4, 1, 2, 5, 10, 20, 50, 100],
    maxWin: CFG.maxWin,
    jackpots: JACKPOTS,
    spinIcons: SYMS.map((s) => s.icon).concat([COIN.icon]),
    describe(cell) {
      const s = BY[symOf(cell)];
      if (symOf(cell) === 'coin') {
        const v = cell.split(':')[1];
        return { icon: s.icon, tint: s.tint, badge: JACKPOTS[v] ? v : 'x' + v, frame: 'lava', cls: JACKPOTS[v] ? 'jackpot' : '', label: 'Lava Coin ' + v };
      }
      if (symOf(cell) === 'magma') return { icon: '🌋', tint: '#ff3f3f', badge: 'x2 ALL', frame: 'lava', label: 'Magma coin' };
      return { icon: s.icon, tint: s.tint, label: s.id, cls: cell === 'blank' ? 'blank' : '' };
    },
    idleGrid(rng) { return K.fill(5, 3, () => K.pick(SYMS.map((s) => ({ id: s.id, weight: s.w })), rng).id); },
    buys() { return [{ id: 'lock', label: 'Buy Lava Lock', cost: CFG.buyCost, icon: '🪙', desc: `Starts Lava Lock with ${CFG.trigger} coins and ${CFG.respins} respins.` }]; },
    baseSpin(ctx) { return play(ctx); },
    buy(id, ctx) { return play(ctx, CFG.trigger); },
    startFeature(award) {
      const locked = [0, 1, 2, 3, 4].map(() => [null, null, null]);
      award.coins.forEach(([c, r, x]) => (locked[c][r] = x));
      return { kind: 'lock', remaining: CFG.respins, played: 0, totalWin: 0, data: { locked }, label: 'Respins Left', noSummaryRetrigger: true };
    },
    featureSpin(session, ctx) {
      const rng = ctx.rng, bet = ctx.bet;
      session.remaining -= 1;
      session.played += 1;
      const locked = session.data.locked;
      const hold = [];
      const grid = locked.map((col, c) => col.map((x, r) => {
        if (x) { hold.push([c, r]); return x; }
        const p = rng();
        if (p < CFG.magma) return 'magma:2';
        if (p < CFG.magma + CFG.respinCoin) return randomCoin(rng);
        return 'blank';
      }));
      const events = [{ t: 'spin', grid: K.clone(grid), holdCells: hold }];
      const fresh = [];
      grid.forEach((col, c) => col.forEach((x, r) => { if (!locked[c][r] && x !== 'blank') { locked[c][r] = x; fresh.push([c, r]); } }));
      if (fresh.length) {
        session.remaining = CFG.respins;
        events.push({ t: 'set', cells: fresh.map(([c, r]) => [c, r, grid[c][r]]), fx: 'lock', msg: `${fresh.length} new coin${fresh.length > 1 ? 's' : ''} locked — respins reset to ${CFG.respins}!` });
        fresh.forEach(([c, r]) => {
          const v = grid[c][r].split(':')[1];
          if (JACKPOTS[v]) events.push({ t: 'jackpot', name: v, amount: K.round2(JACKPOTS[v] * bet) });
        });
      }
      let win = 0;
      const t = tallyResult(session, bet);
      if (t.full) session.remaining = 0;
      if (session.remaining <= 0) {
        events.push({ t: 'tally', cells: t.cells, amounts: t.amounts, total: t.total });
        win = t.total;
        if (t.full) {
          const grand = K.round2(JACKPOTS.GRAND * bet);
          events.push({ t: 'jackpot', name: 'GRAND', amount: grand });
          win = K.round2(win + grand);
        }
        if (t.magma) {
          const mult = Math.pow(2, t.magma);
          events.push({ t: 'multiply', base: win, mult, result: K.round2(win * mult) });
          win = K.round2(win * mult);
        }
      }
      return { events, totalWin: win, award: null };
    },
    featureGrid(session) { return lockedGrid(session.data.locked); },
    featureHud(session, bet) {
      const t = tallyResult(session, bet);
      return [{ key: 'coins', label: 'Coins', value: `${t.cells.length + t.magma} / 15` }, { key: 'value', label: 'Coin Value', value: t.total.toFixed(2) }];
    },
    rules(fmt, bet) {
      const rows = SYMS.concat([WILD]).map((s) => `<tr><td class="ico">${s.icon}</td><td>${s.id}</td>${[3, 4, 5].map((n) => `<td class="num">${fmt(s.pays[n] * bet)}</td>`).join('')}</tr>`).join('');
      return `
        <h3>How it plays</h3>
        <p>5 reels, 3 rows and 20 fixed lines. Wins pay left to right from the first reel; only the highest win per line is paid.</p>
        <h3>🌋 Volcano Wild</h3><p>Lands on reels 2, 3 and 4 and substitutes for every symbol except 🪙.</p>
        <h3>🪙 Lava Lock</h3>
        <p>Lava Coins show a value (x1 to x25 bet) or a jackpot. ${CFG.trigger} or more coins start <b>Lava Lock</b>: the coins lock in place, the other cells clear,
        and you get ${CFG.respins} respins. Every respin that lands a new coin locks it and resets the respins to ${CFG.respins}.
        When the respins run out, every coin is paid. A rare 🌋 Magma coin doubles the whole Lava Lock win.</p>
        <h3>Jackpots</h3>
        <ul><li>MINI ${fmt(JACKPOTS.MINI * bet)}</li><li>MINOR ${fmt(JACKPOTS.MINOR * bet)}</li><li>MAJOR ${fmt(JACKPOTS.MAJOR * bet)}</li>
        <li>GRAND ${fmt(JACKPOTS.GRAND * bet)}: fill all 15 cells during Lava Lock.</li></ul>
        <h3>Buy Lava Lock — ${CFG.buyCost}× bet</h3>
        <h3>Paytable (bet ${fmt(bet)})</h3>
        <table><thead><tr><th></th><th>Symbol</th><th class="num">3</th><th class="num">4</th><th class="num">5</th></tr></thead><tbody>${rows}</tbody></table>
        <p>Maximum win ${CFG.maxWin.toLocaleString()}× bet.</p>`;
    },
  };
});
