/*
 * SlotKit — pure helpers shared by the Nebula Arcade game engines (no DOM).
 * Works in the browser (window.SlotKit) and in Node (require).
 * Grids are arrays of columns: grid[col][row], row 0 at the top. Columns may differ in height.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SlotKit = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pick(items, rng) {
    let total = 0;
    for (const it of items) total += it.weight;
    let r = rng() * total;
    for (const it of items) {
      r -= it.weight;
      if (r < 0) return it;
    }
    return items[items.length - 1];
  }

  const round2 = (x) => Math.round(x * 100) / 100;
  const clone = (g) => g.map((c) => c.slice());
  const key = (c, r) => c + ',' + r;

  /** Fill a grid. heights: number (same for all) or array per column. cellFn(c, r) -> cell. */
  function fill(cols, heights, cellFn) {
    const g = [];
    for (let c = 0; c < cols; c++) {
      const h = Array.isArray(heights) ? heights[c] : heights;
      const col = [];
      for (let r = 0; r < h; r++) col.push(cellFn(c, r));
      g.push(col);
    }
    return g;
  }

  /**
   * Remove cells and let the rest fall; new cells come from refill(c, r).
   * Returns { grid, newCells } where newCells are the refilled positions.
   */
  function tumble(grid, removedCells, refill) {
    const removed = new Set(removedCells.map(([c, r]) => key(c, r)));
    const next = [];
    const newCells = [];
    for (let c = 0; c < grid.length; c++) {
      const kept = [];
      for (let r = 0; r < grid[c].length; r++) if (!removed.has(key(c, r))) kept.push(grid[c][r]);
      const missing = grid[c].length - kept.length;
      const col = [];
      for (let r = 0; r < missing; r++) {
        col.push(refill(c, r));
        newCells.push([c, r]);
      }
      next.push(col.concat(kept));
    }
    return { grid: next, newCells };
  }

  /**
   * Payline evaluation.
   * lines: array of row indexes per reel. symOf(cell) -> symbol id. isWild(cell). pays[sym][count] -> multiple of total bet.
   * multOf(cell) optional: wild multipliers on a line are added together (0 = none).
   * Only the highest win per line is paid.
   */
  function evalLines(grid, lines, { symOf, isWild, isScatter, pays, minCount = 3, multOf }) {
    const wins = [];
    lines.forEach((rows, li) => {
      const cells = rows.map((r, c) => [c, r]);
      const syms = cells.map(([c, r]) => grid[c][r]);
      // run of wilds from the left
      let wildRun = 0;
      while (wildRun < syms.length && isWild(syms[wildRun])) wildRun++;
      const target = syms.find((s) => !isWild(s));
      let best = null;
      const consider = (sym, count) => {
        if (!sym || count < minCount || !pays[sym] || !pays[sym][count]) return;
        let mult = 0;
        if (multOf) for (let i = 0; i < count; i++) mult += multOf(syms[i]);
        const base = pays[sym][count];
        const value = base * (mult > 0 ? mult : 1);
        if (!best || value > best.value) best = { line: li, symbol: sym, count, base, mult, value, cells: cells.slice(0, count) };
      };
      if (target && !isScatter(target)) {
        const tsym = symOf(target);
        let n = 0;
        while (n < syms.length && (isWild(syms[n]) || symOf(syms[n]) === tsym)) n++;
        consider(tsym, n);
      }
      if (wildRun >= minCount) consider(symOf(syms[0]), wildRun);
      if (best) wins.push(best);
    });
    return wins;
  }

  /** Orthogonally connected clusters of the same symbol (wilds join any cluster). */
  function clusters(grid, { symOf, isWild, skip, minSize }) {
    const seen = new Set();
    const out = [];
    for (let c = 0; c < grid.length; c++)
      for (let r = 0; r < grid[c].length; r++) {
        const cell = grid[c][r];
        if (seen.has(key(c, r)) || isWild(cell) || skip(cell)) continue;
        const sym = symOf(cell);
        const stack = [[c, r]];
        const members = [];
        const local = new Set([key(c, r)]);
        while (stack.length) {
          const [x, y] = stack.pop();
          members.push([x, y]);
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx, ny = y + dy;
            if (nx < 0 || nx >= grid.length || ny < 0 || ny >= grid[nx].length) continue;
            const k = key(nx, ny);
            if (local.has(k)) continue;
            const n = grid[nx][ny];
            if (isWild(n) || (!skip(n) && symOf(n) === sym)) {
              local.add(k);
              stack.push([nx, ny]);
            }
          }
        }
        members.forEach(([x, y]) => { if (!isWild(grid[x][y])) seen.add(key(x, y)); });
        if (members.length >= minSize) out.push({ symbol: sym, cells: members });
      }
    return out;
  }

  /** Ways-to-win: symbol on consecutive reels from the left, any row; ways = product of matches per reel. */
  function evalWays(grid, { symOf, isWild, isScatter, pays, minCount = 3 }) {
    const wins = [];
    const first = new Set();
    for (const cell of grid[0]) if (!isScatter(cell) && !isWild(cell)) first.add(symOf(cell));
    for (const sym of first) {
      let ways = 1;
      const cells = [];
      let reels = 0;
      for (let c = 0; c < grid.length; c++) {
        const hits = [];
        grid[c].forEach((cell, r) => { if (isWild(cell) || symOf(cell) === sym) hits.push([c, r]); });
        if (!hits.length) break;
        ways *= hits.length;
        cells.push(...hits);
        reels++;
      }
      const p = pays[sym] && pays[sym][Math.min(reels, pays[sym].length - 1)];
      if (reels >= minCount && p) wins.push({ symbol: sym, reels, ways, base: p, value: p * ways, cells });
    }
    return wins;
  }

  function count(grid, test) {
    let n = 0;
    const cells = [];
    grid.forEach((col, c) => col.forEach((cell, r) => { if (test(cell)) { n++; cells.push([c, r]); } }));
    return { n, cells };
  }

  function uniqueCells(list) {
    const m = new Map();
    for (const [c, r] of list) m.set(key(c, r), [c, r]);
    return [...m.values()];
  }

  return { mulberry32, pick, round2, clone, key, fill, tumble, evalLines, clusters, evalWays, count, uniqueCells };
});
