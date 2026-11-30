/*
 * Maths for the arcade games: Mines, Keno, Lucky Wheel, Scratch Card, Dice.
 * Every game returns about TARGET of the stake on average (shown in each game's rules).
 */
(function (root, factory) {
  const m = factory();
  if (typeof module === 'object' && module.exports) module.exports = m;
  else root.ArcadeMath = m;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const TARGET = 0.96;
  const nice = (x) => (x >= 100 ? Math.round(x) : x >= 10 ? Math.round(x * 2) / 2 : x >= 1 ? Math.round(x * 10) / 10 : Math.round(x * 100) / 100);
  const choose = (n, k) => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return r; };

  // ---------- Mines: 25 tiles, pick safe tiles, cash out any time ----------
  const MINES = {
    tiles: 25,
    /** multiplier after `safe` safe picks with `mines` mines */
    mult(mines, safe) {
      let fair = 1;
      for (let i = 0; i < safe; i++) fair *= (25 - i) / (25 - mines - i);
      return safe === 0 ? 1 : Math.floor(fair * TARGET * 100) / 100;
    },
  };

  // ---------- Keno: 40 numbers, 10 drawn, pick 1–10 ----------
  const KENO = { pool: 40, draw: 10, tables: {} };
  for (let p = 1; p <= 10; p++) {
    const prob = [];
    for (let h = 0; h <= p; h++) prob.push((choose(p, h) * choose(KENO.pool - p, KENO.draw - h)) / choose(KENO.pool, KENO.draw));
    const minHit = Math.max(1, Math.ceil(p * 0.45));
    const raw = prob.map((pr, h) => (h >= minHit && pr > 0 ? Math.pow(pr, -0.62) : 0));
    // scale to TARGET, cap the top prize at 5,000×, then rescale the rest to make up the difference
    let scale = TARGET / raw.reduce((a, v, h) => a + v * prob[h], 0);
    for (let it = 0; it < 6; it++) {
      const capped = raw.map((v) => Math.min(5000, v * scale));
      const ev = capped.reduce((a, v, h) => a + v * prob[h], 0);
      scale *= TARGET / ev;
    }
    const pay = raw.map((v) => (v ? nice(Math.min(5000, v * scale)) : 0));
    KENO.tables[p] = { pay, prob, rtp: pay.reduce((a, v, h) => a + v * prob[h], 0) };
  }

  // ---------- Lucky Wheel: 20 segments, three risk levels ----------
  const WHEEL = { risks: {} };
  const rawWheel = {
    low: [1.5, 1.2, 1.2, 0, 1.5, 1.2, 1.2, 1.5, 0, 1.2, 1.5, 1.2, 1.2, 0, 1.5, 1.2, 2, 1.2, 1.2, 0],
    medium: [0, 1.5, 0, 2, 0, 1.5, 0, 3, 0, 1.5, 0, 2, 0, 1.5, 0, 4, 0, 1.5, 0, 2],
    high: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 19],
  };
  for (const [id, segs] of Object.entries(rawWheel)) {
    const ev = segs.reduce((a, v) => a + v, 0) / segs.length;
    const mult = segs.map((v) => (v ? nice((v * TARGET) / ev) : 0));
    WHEEL.risks[id] = { mult, rtp: mult.reduce((a, v) => a + v, 0) / mult.length };
  }

  // ---------- Scratch Card: match 3 of 9 to win that prize ----------
  const SCRATCH = {
    symbols: ['🍒', '🍋', '🔔', '⭐', '💎', '7️⃣', '🍀', '👑'],
    // prize (× ticket) and its chance
    prizes: [
      { v: 1, p: 0.14 }, { v: 2, p: 0.08 }, { v: 3, p: 0.05 }, { v: 5, p: 0.03 },
      { v: 10, p: 0.012 }, { v: 25, p: 0.004 }, { v: 100, p: 0.0008 }, { v: 500, p: 0.00008 },
    ],
  };
  SCRATCH.rtp = SCRATCH.prizes.reduce((a, x) => a + x.v * x.p, 0);
  {
    const k = TARGET / SCRATCH.rtp; // scale the chances so the card returns TARGET
    SCRATCH.prizes.forEach((x) => (x.p *= k));
    SCRATCH.rtp = SCRATCH.prizes.reduce((a, x) => a + x.v * x.p, 0);
  }
  /** a 9-cell card: exactly three of one symbol when it wins, never three of a kind when it loses */
  SCRATCH.card = function (rng = Math.random) {
    let r = rng(), prize = null;
    for (const x of SCRATCH.prizes) { if (r < x.p) { prize = x; break; } r -= x.p; }
    const syms = SCRATCH.symbols;
    const cells = [];
    if (prize) {
      const idx = SCRATCH.prizes.indexOf(prize);
      const winSym = syms[idx % syms.length];
      for (let i = 0; i < 3; i++) cells.push(winSym);
      const others = syms.filter((s) => s !== winSym);
      const counts = {};
      while (cells.length < 9) { const s = others[Math.floor(rng() * others.length)]; if ((counts[s] || 0) < 2) { counts[s] = (counts[s] || 0) + 1; cells.push(s); } }
    } else {
      const counts = {};
      while (cells.length < 9) { const s = syms[Math.floor(rng() * syms.length)]; if ((counts[s] || 0) < 2) { counts[s] = (counts[s] || 0) + 1; cells.push(s); } }
    }
    for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
    return { cells, prize: prize ? prize.v : 0, symbol: prize ? syms[SCRATCH.prizes.indexOf(prize) % syms.length] : null };
  };

  // ---------- Dice: roll 0.00–99.99, over or under a target ----------
  const DICE = {
    chance(target, over) { return over ? (100 - target) / 100 : target / 100; },
    payout(target, over) { const c = DICE.chance(target, over); return c <= 0 ? 0 : Math.floor((TARGET / c) * 100) / 100; },
    roll(rng = Math.random) { return Math.floor(rng() * 10000) / 100; },
    wins(roll, target, over) { return over ? roll > target : roll < target; },
  };

  return { TARGET, MINES, KENO, WHEEL, SCRATCH, DICE, choose };
});
