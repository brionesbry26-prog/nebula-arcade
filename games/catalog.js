/*
 * 20 slot games built with the slot factory (games/factory.js). Each has its own theme and rule set.
 * `tune` values (pay scale, scatter/feature frequency, buy price) are set by tests/tune-catalog.js.
 */
(function (root, factory) {
  const list = factory();
  if (typeof module === 'object' && module.exports) module.exports = list;
  else {
    root.ArcadeGames = root.ArcadeGames || {};
    list.forEach((cfg) => (root.ArcadeGames[cfg.id] = root.ArcadeFactory.make(cfg)));
    root.ArcadeCatalog = list;
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const L = (v) => v.map(([value, weight]) => ({ v: value, weight }));
  return [
    {
      id: 'clover', name: 'Lucky Clover', tagline: '5×3 · 20 lines · sticky wilds in Free Spins',
      theme: { edge: '#22c55e', edge2: '#facc15', music: 1.02 }, cols: 5, rows: 3, pay: 'lines', lines: 20,
      symbols: [
        { id: 'pot', icon: '💰', tint: '#facc15', w: 3, pays: [1, 3, 10] }, { id: 'horseshoe', icon: '🧲', tint: '#94a3b8', w: 5, pays: [0.6, 2, 6] },
        { id: 'hat', icon: '🎩', tint: '#16a34a', w: 6, pays: [0.5, 1.5, 4] }, { id: 'rainbow', icon: '🌈', tint: '#f472b6', w: 8, pays: [0.3, 0.8, 2.5] },
        { id: 'beer', icon: '🍺', tint: '#f59e0b', w: 10, pays: [0.2, 0.5, 1.5] }, { id: 'mushroom', icon: '🍄', tint: '#ef4444', w: 12, pays: [0.1, 0.3, 1] },
      ],
      wild: { icon: '🍀', tint: '#22c55e', w: 1.6, fsW: 1.1, reels: [1, 2, 3], stickyFs: true, pays: [1, 3, 10] },
      scatter: { icon: '🪙', name: 'gold coins', w: 1.5, fsW: 1.3, triggers: [{ n: 3, spins: 8, tier: 'big' }, { n: 4, spins: 12, tier: 'big' }, { n: 5, spins: 15, tier: 'mega' }], retrigger: { n: 3, spins: 5 } },
      maxWin: 10000, tune: { pay: 1.777, fs: 5.769, sc: 0.7469, buy: 83, superBuy: 497 },
    },
    {
      id: 'scroll', name: 'Sun Scroll', tagline: '5×3 · 10 lines · expanding symbol Free Spins',
      theme: { edge: '#f59e0b', edge2: '#fde68a', music: 0.94 }, cols: 5, rows: 3, pay: 'lines', lines: 10,
      symbols: [
        { id: 'pharaoh', icon: '🗿', tint: '#fbbf24', w: 3, pays: [2, 8, 30] }, { id: 'scarab', icon: '🪲', tint: '#10b981', w: 5, pays: [1, 4, 15] },
        { id: 'eye', icon: '👁️', tint: '#60a5fa', w: 6, pays: [0.8, 3, 10] }, { id: 'ankh', icon: '☥', tint: '#f59e0b', w: 9, pays: [0.4, 1.2, 4] },
        { id: 'urn', icon: '🏺', tint: '#c2410c', w: 11, pays: [0.3, 0.8, 2.5] }, { id: 'palm', icon: '🌴', tint: '#22c55e', w: 13, pays: [0.2, 0.6, 2] },
      ],
      wild: { icon: '☀️', tint: '#facc15', w: 1.4, pays: [2, 8, 30] },
      scatter: { icon: '📜', name: 'scrolls', w: 1.6, fsW: 1.4, triggers: [{ n: 3, spins: 10, tier: 'big' }, { n: 4, spins: 10, tier: 'big' }, { n: 5, spins: 12, tier: 'mega' }], retrigger: { n: 3, spins: 10 } },
      expandFs: true, maxWin: 10000, tune: { pay: 1.799, fs: 1.891, sc: 0.7589, buy: 52, superBuy: 159 },
    },
    {
      id: 'pearls', name: 'Dragon Pearls', tagline: '5×3 · 25 lines · Pearl Hold & Respin · 4 jackpots',
      theme: { edge: '#ef4444', edge2: '#fde047', music: 0.96 }, cols: 5, rows: 3, pay: 'lines', lines: 25,
      symbols: [
        { id: 'dragon', icon: '🐉', tint: '#ef4444', w: 3, pays: [1, 3, 8] }, { id: 'lantern', icon: '🏮', tint: '#f97316', w: 5, pays: [0.5, 1.5, 4] },
        { id: 'fan', icon: '🪭', tint: '#f472b6', w: 7, pays: [0.4, 1, 3] }, { id: 'koi', icon: '🎏', tint: '#38bdf8', w: 9, pays: [0.25, 0.6, 2] },
        { id: 'tea', icon: '🍵', tint: '#84cc16', w: 11, pays: [0.15, 0.4, 1] }, { id: 'bamboo', icon: '🎋', tint: '#22c55e', w: 12, pays: [0.1, 0.3, 0.8] },
      ],
      wild: { icon: '🀄', tint: '#ef4444', w: 1.8, reels: [1, 2, 3], pays: [1, 3, 8] },
      scatter: false,
      hold: { icon: '🔴', title: 'PEARL RESPIN', w: 5.5, tuneSc: true, trigger: 6, respins: 3, respinChance: 0.08, values: L([[1, 300], [2, 220], [3, 150], [5, 100], [8, 50], [10, 30], [15, 15], ['MINI', 8], ['MINOR', 2.5], ['MAJOR', 0.5]]) },
      maxWin: 10000, tune: { pay: 2.702, fs: 0.4556, sc: 1.27, buy: 55, superBuy: 110 },
    },
    {
      id: 'trail', name: 'Dusty Trail', tagline: '5×3 · 20 lines · walking wilds with free respins',
      theme: { edge: '#d97706', edge2: '#fcd34d', music: 0.98 }, cols: 5, rows: 3, pay: 'lines', lines: 20,
      symbols: [
        { id: 'sheriff', icon: '🤠', tint: '#d97706', w: 3, pays: [1, 4, 12] }, { id: 'horse', icon: '🐎', tint: '#a16207', w: 5, pays: [0.6, 2, 6] },
        { id: 'cactus', icon: '🌵', tint: '#16a34a', w: 7, pays: [0.4, 1.2, 3] }, { id: 'boot', icon: '🥾', tint: '#92400e', w: 9, pays: [0.25, 0.6, 2] },
        { id: 'bag', icon: '💰', tint: '#facc15', w: 11, pays: [0.15, 0.4, 1.2] }, { id: 'bottle', icon: '🍾', tint: '#22c55e', w: 12, pays: [0.1, 0.3, 1] },
      ],
      wild: { icon: '⭐', tint: '#fbbf24', w: 1.2, fsW: 1.8, reels: [1, 2, 3, 4], walking: true, pays: [1, 4, 12] },
      scatter: { icon: '🌄', name: 'sunsets', w: 1.4, fsW: 1.2, triggers: [{ n: 3, spins: 10, tier: 'big' }, { n: 4, spins: 15, tier: 'mega' }, { n: 5, spins: 20, tier: 'mega' }], retrigger: { n: 3, spins: 5 } },
      maxWin: 10000, tune: { pay: 0.9071, fs: 9.042, sc: 0.7952, buy: 94, superBuy: 416 },
    },
    {
      id: 'mine', name: 'Mystery Mine', tagline: '5×3 · 243 ways · mystery boxes',
      theme: { edge: '#a78bfa', edge2: '#fbbf24', music: 1.0 }, cols: 5, rows: 3, pay: 'ways',
      symbols: [
        { id: 'diamond', icon: '💎', tint: '#60a5fa', w: 3, pays: [0.5, 1.5, 5] }, { id: 'gold', icon: '🥇', tint: '#facc15', w: 5, pays: [0.3, 1, 3] },
        { id: 'cart', icon: '🛒', tint: '#94a3b8', w: 7, pays: [0.2, 0.6, 2] }, { id: 'lamp', icon: '🔦', tint: '#fbbf24', w: 9, pays: [0.15, 0.4, 1.2] },
        { id: 'pick', icon: '⛏️', tint: '#a8a29e', w: 11, pays: [0.1, 0.25, 0.8] }, { id: 'rock', icon: '🪨', tint: '#78716c', w: 12, pays: [0.08, 0.2, 0.6] },
      ],
      wild: { icon: '🧨', tint: '#ef4444', w: 1.2, reels: [1, 2, 3] },
      scatter: { icon: '🗝️', name: 'keys', w: 1.5, fsW: 1.3, triggers: [{ n: 3, spins: 10, tier: 'big' }, { n: 4, spins: 15, tier: 'big' }, { n: 5, spins: 20, tier: 'mega' }], retrigger: { n: 3, spins: 5 } },
      mystery: { icon: '📦', w: 4 }, maxWin: 10000, tune: { pay: 0.7956, fs: 8.168, sc: 0.8933, buy: 65, superBuy: 282 },
    },
    {
      id: 'aurora', name: 'Arctic Aurora', tagline: '5×4 · 1,024 ways · multiplier wilds',
      theme: { edge: '#22d3ee', edge2: '#a78bfa', music: 0.92 }, cols: 5, rows: 4, pay: 'ways',
      symbols: [
        { id: 'whale', icon: '🐋', tint: '#38bdf8', w: 3, pays: [0.4, 1, 3] }, { id: 'seal', icon: '🦭', tint: '#94a3b8', w: 5, pays: [0.25, 0.6, 2] },
        { id: 'igloo', icon: '🛖', tint: '#e2e8f0', w: 7, pays: [0.15, 0.4, 1.2] }, { id: 'fish', icon: '🐟', tint: '#60a5fa', w: 9, pays: [0.1, 0.25, 0.8] },
        { id: 'snow', icon: '❄️', tint: '#bae6fd', w: 11, pays: [0.06, 0.15, 0.5] }, { id: 'ice', icon: '🧊', tint: '#67e8f9', w: 12, pays: [0.05, 0.12, 0.4] },
      ],
      wild: { icon: '🌌', tint: '#a78bfa', w: 1.1, fsW: 1.6, reels: [1, 2, 3], mults: L([[2, 60], [3, 30], [5, 10]]) },
      scatter: { icon: '🧭', name: 'compasses', w: 1.3, fsW: 1.2, triggers: [{ n: 3, spins: 12, tier: 'big' }, { n: 4, spins: 15, tier: 'big' }, { n: 5, spins: 20, tier: 'mega' }], retrigger: { n: 3, spins: 5 } },
      maxWin: 20000, tune: { pay: 0.2061, fs: 5.383, sc: 0.6506, buy: 65, superBuy: 251 },
    },
    {
      id: 'bloom', name: 'Jungle Bloom', tagline: '6×6 cluster pays · cascade multiplier',
      theme: { edge: '#16a34a', edge2: '#f472b6', music: 1.04 }, cols: 6, rows: 6, pay: 'cluster', min: 5, cascade: true, cascadeMult: { fsPersist: true },
      buckets: [5, 6, 7, 9, 12, 15],
      symbols: [
        { id: 'parrot', icon: '🦜', tint: '#22c55e', w: 5, pays: [1, 1.5, 2.5, 5, 12, 30] }, { id: 'tiger', icon: '🐯', tint: '#f97316', w: 7, pays: [0.6, 1, 1.6, 3, 7, 18] },
        { id: 'frog', icon: '🐸', tint: '#4ade80', w: 9, pays: [0.4, 0.6, 1, 2, 4, 10] }, { id: 'hibiscus', icon: '🌺', tint: '#f472b6', w: 11, pays: [0.3, 0.4, 0.7, 1.4, 3, 7] },
        { id: 'leaf', icon: '🍃', tint: '#22c55e', w: 12, pays: [0.2, 0.3, 0.5, 1, 2, 5] }, { id: 'banana', icon: '🍌', tint: '#facc15', w: 13, pays: [0.15, 0.25, 0.4, 0.8, 1.5, 4] },
      ],
      wild: { icon: '🌿', tint: '#16a34a', w: 1.0 },
      scatter: { icon: '🌸', name: 'blossoms', w: 0.55, fsW: 0.45, triggers: [{ n: 3, spins: 10, tier: 'big' }, { n: 4, spins: 12, tier: 'big' }, { n: 5, spins: 15, tier: 'mega' }], retrigger: { n: 3, spins: 5 } },
      maxWin: 10000, tune: { pay: 1.666, fs: 2.707, sc: 0.9611, buy: 69, superBuy: 306 },
    },
    {
      id: 'storm', name: 'Storm Striker', tagline: '5×3 · 25 lines · lightning multipliers',
      theme: { edge: '#6366f1', edge2: '#facc15', music: 1.06 }, cols: 5, rows: 3, pay: 'lines', lines: 25,
      symbols: [
        { id: 'bolt', icon: '⚡', tint: '#facc15', w: 3, pays: [1, 3, 10] }, { id: 'tornado', icon: '🌪️', tint: '#94a3b8', w: 5, pays: [0.5, 1.5, 5] },
        { id: 'cloud', icon: '⛈️', tint: '#64748b', w: 7, pays: [0.4, 1, 3] }, { id: 'rainbow', icon: '🌈', tint: '#f472b6', w: 9, pays: [0.25, 0.6, 2] },
        { id: 'drop', icon: '💧', tint: '#38bdf8', w: 11, pays: [0.15, 0.4, 1] }, { id: 'umbrella', icon: '☂️', tint: '#a78bfa', w: 12, pays: [0.1, 0.3, 0.8] },
      ],
      wild: { icon: '🌩️', tint: '#818cf8', w: 1.5, reels: [1, 2, 3], pays: [1, 3, 10] },
      scatter: { icon: '🌀', name: 'storm eyes', w: 1.4, fsW: 1.2, triggers: [{ n: 3, spins: 10, tier: 'big' }, { n: 4, spins: 12, tier: 'big' }, { n: 5, spins: 15, tier: 'mega' }], retrigger: { n: 3, spins: 5 } },
      strike: { chance: 0.25, fsChance: 0.6, values: L([[2, 50], [3, 25], [5, 15], [10, 7], [25, 2.5], [50, 0.5]]) },
      maxWin: 20000, tune: { pay: 0.6282, fs: 4.942, sc: 0.8395, buy: 67, superBuy: 236 },
    },
    {
      id: 'carnival', name: 'Carnival Wheel', tagline: '5×3 · 20 lines · prize wheel bonus',
      theme: { edge: '#ec4899', edge2: '#facc15', music: 1.08 }, cols: 5, rows: 3, pay: 'lines', lines: 20,
      symbols: [
        { id: 'ticket', icon: '🎟️', tint: '#f472b6', w: 3, pays: [1, 3, 10] }, { id: 'balloon', icon: '🎈', tint: '#ef4444', w: 5, pays: [0.5, 1.5, 5] },
        { id: 'popcorn', icon: '🍿', tint: '#fbbf24', w: 7, pays: [0.4, 1, 3] }, { id: 'cotton', icon: '🍭', tint: '#f9a8d4', w: 9, pays: [0.25, 0.6, 2] },
        { id: 'duck', icon: '🦆', tint: '#facc15', w: 11, pays: [0.15, 0.4, 1] }, { id: 'pin', icon: '🎯', tint: '#ef4444', w: 12, pays: [0.1, 0.3, 0.8] },
      ],
      wild: { icon: '🤡', tint: '#ec4899', w: 1.5, reels: [1, 2, 3], pays: [1, 3, 10] },
      scatter: false,
      wheel: { icon: '🎡', w: 1.6, trigger: 3, reels: [0, 2, 4], segments: [
        { label: '20×', type: 'coins', v: 20, weight: 26 }, { label: '40×', type: 'coins', v: 40, weight: 20 }, { label: '8 FS', type: 'spins', v: 8, weight: 16 },
        { label: '100×', type: 'coins', v: 100, weight: 10 }, { label: '30×', type: 'coins', v: 30, weight: 24 }, { label: '12 FS', type: 'spins', v: 12, weight: 8 },
        { label: '250×', type: 'coins', v: 250, weight: 4 }, { label: '50×', type: 'coins', v: 50, weight: 16 }] },
      maxWin: 10000, tune: { pay: 0.7656, fs: 1, sc: 2.689, buy: 32, superBuy: 64 },
    },
    {
      id: 'rails', name: 'Gold Rush Rails', tagline: '5×3 · 20 lines · coin collector',
      theme: { edge: '#eab308', edge2: '#38bdf8', music: 0.97 }, cols: 5, rows: 3, pay: 'lines', lines: 20,
      symbols: [
        { id: 'train', icon: '🚂', tint: '#ef4444', w: 3, pays: [1, 3, 10] }, { id: 'nugget', icon: '🥇', tint: '#facc15', w: 5, pays: [0.5, 1.5, 5] },
        { id: 'pan', icon: '🍳', tint: '#a8a29e', w: 7, pays: [0.4, 1, 3] }, { id: 'lantern', icon: '🏮', tint: '#f97316', w: 9, pays: [0.25, 0.6, 2] },
        { id: 'map', icon: '🗺️', tint: '#84cc16', w: 11, pays: [0.15, 0.4, 1] }, { id: 'shovel', icon: '🪏', tint: '#78716c', w: 12, pays: [0.1, 0.3, 0.8] },
      ],
      wild: { icon: '🛤️', tint: '#eab308', w: 1.4, reels: [1, 2, 3], pays: [1, 3, 10] },
      scatter: { icon: '🎫', name: 'tickets', w: 1.4, fsW: 1.2, reels: [0, 1, 2, 3], triggers: [{ n: 3, spins: 10, tier: 'big' }, { n: 4, spins: 15, tier: 'mega' }], retrigger: { n: 3, spins: 5 } },
      collect: { icon: '🪙', collectorIcon: '🧲', coinW: 3.2, fsCoinW: 5, w: 1.3, fsW: 3, values: L([[1, 300], [2, 220], [3, 150], [5, 90], [10, 40], [25, 10], [50, 3]]) },
      maxWin: 10000, tune: { pay: 1.598, fs: 5.055, sc: 1.195, buy: 79, superBuy: 266 },
    },
    {
      id: 'retro', name: 'Retro Sevens', tagline: '3×3 · 5 lines · multiplier reel',
      theme: { edge: '#dc2626', edge2: '#fde047', music: 1.1 }, cols: 4, rows: 3, pay: 'lines', lines: 5,
      symbols: [
        { id: 'seven', icon: '7️⃣', tint: '#ef4444', w: 3, pays: [10, 0, 0] }, { id: 'bar', icon: '🟥', tint: '#dc2626', w: 5, pays: [5, 0, 0] },
        { id: 'bell', icon: '🔔', tint: '#facc15', w: 7, pays: [3, 0, 0] }, { id: 'plum', icon: '🫐', tint: '#6366f1', w: 9, pays: [2, 0, 0] },
        { id: 'orange', icon: '🍊', tint: '#f97316', w: 10, pays: [1.5, 0, 0] }, { id: 'cherry', icon: '🍒', tint: '#ef4444', w: 11, pays: [1, 0, 0] },
      ],
      wild: { icon: '🎰', tint: '#fde047', w: 1.2, pays: [15, 0, 0] },
      scatter: { icon: '💫', name: 'stars', w: 1.2, fsW: 1.0, reels: [0, 1, 2], triggers: [{ n: 3, spins: 8, tier: 'big' }], retrigger: { n: 3, spins: 4 } },
      multReel: { values: L([[1, 60], [2, 22], [3, 10], [5, 5], [10, 2.5], [25, 0.5]]) },
      maxWin: 10000, tune: { pay: 0.7319, fs: 11.14, sc: 1.765, buy: 64, superBuy: 144 },
    },
    {
      id: 'pirate', name: 'Pirate Cove', tagline: '5×3 · 20 lines · wild reels in Free Spins',
      theme: { edge: '#0ea5e9', edge2: '#fbbf24', music: 0.95 }, cols: 5, rows: 3, pay: 'lines', lines: 20,
      symbols: [
        { id: 'captain', icon: '🏴‍☠️', tint: '#1f2937', w: 3, pays: [1, 3, 10] }, { id: 'ship', icon: '⛵', tint: '#0ea5e9', w: 5, pays: [0.5, 1.5, 5] },
        { id: 'parrot', icon: '🦜', tint: '#22c55e', w: 7, pays: [0.4, 1, 3] }, { id: 'chest', icon: '🧰', tint: '#b45309', w: 9, pays: [0.25, 0.6, 2] },
        { id: 'rum', icon: '🍶', tint: '#f59e0b', w: 11, pays: [0.15, 0.4, 1] }, { id: 'hook', icon: '🪝', tint: '#94a3b8', w: 12, pays: [0.1, 0.3, 0.8] },
      ],
      wild: { icon: '☠️', tint: '#e5e7eb', w: 1.4, reels: [1, 2, 3], pays: [1, 3, 10] },
      scatter: { icon: '🗺️', name: 'treasure maps', w: 1.4, fsW: 1.2, triggers: [{ n: 3, spins: 10, tier: 'big' }, { n: 4, spins: 12, tier: 'big' }, { n: 5, spins: 15, tier: 'mega' }], retrigger: { n: 3, spins: 5 } },
      wildReelsFs: { chance: 0.4 }, maxWin: 10000, tune: { pay: 2.222, fs: 1.946, sc: 0.8584, buy: 62, superBuy: 215 },
    },
    {
      id: 'starburst', name: 'Star Scatter', tagline: '5×3 · every symbol pays anywhere · respin',
      theme: { edge: '#8b5cf6', edge2: '#22d3ee', music: 1.05 }, cols: 5, rows: 3, pay: 'anywhere', buckets: [5, 6, 7, 8, 10],
      symbols: [
        { id: 'comet', icon: '☄️', tint: '#f97316', w: 4, pays: [2, 4, 8, 20, 60] }, { id: 'planet', icon: '🪐', tint: '#fbbf24', w: 6, pays: [1, 2, 4, 10, 30] },
        { id: 'moon', icon: '🌙', tint: '#fde68a', w: 8, pays: [0.6, 1.2, 2.5, 6, 15] }, { id: 'ufo', icon: '🛸', tint: '#a3e635', w: 10, pays: [0.4, 0.8, 1.5, 4, 10] },
        { id: 'rocket', icon: '🚀', tint: '#ef4444', w: 12, pays: [0.3, 0.6, 1, 2.5, 6] },
      ],
      wild: { icon: '🌟', tint: '#facc15', w: 0.8 },
      scatter: { icon: '🔭', name: 'telescopes', w: 1.4, fsW: 1.2, triggers: [{ n: 3, spins: 10, tier: 'big' }, { n: 4, spins: 15, tier: 'mega' }], retrigger: { n: 3, spins: 5 } },
      respin2: true, maxWin: 10000, tune: { pay: 0.5508, fs: 7.952, sc: 0.4826, buy: 59, superBuy: 200 },
    },
    {
      id: 'twins', name: 'Twin Gems', tagline: '5×3 · 243 ways · twin linked reels',
      theme: { edge: '#ec4899', edge2: '#60a5fa', music: 1.0 }, cols: 5, rows: 3, pay: 'ways',
      symbols: [
        { id: 'ruby', icon: '♦️', tint: '#ef4444', w: 3, pays: [0.5, 1.5, 5] }, { id: 'sapphire', icon: '🔷', tint: '#3b82f6', w: 5, pays: [0.3, 1, 3] },
        { id: 'emerald', icon: '💚', tint: '#22c55e', w: 7, pays: [0.2, 0.6, 2] }, { id: 'topaz', icon: '🔶', tint: '#f59e0b', w: 9, pays: [0.15, 0.4, 1.2] },
        { id: 'amethyst', icon: '💜', tint: '#a855f7', w: 11, pays: [0.1, 0.25, 0.8] }, { id: 'pearl', icon: '⚪', tint: '#e5e7eb', w: 12, pays: [0.08, 0.2, 0.6] },
      ],
      wild: { icon: '💍', tint: '#fbbf24', w: 1.0, reels: [1, 2, 3] },
      scatter: { icon: '👑', name: 'crowns', w: 1.4, fsW: 1.2, triggers: [{ n: 3, spins: 10, tier: 'big' }, { n: 4, spins: 15, tier: 'big' }, { n: 5, spins: 20, tier: 'mega' }], retrigger: { n: 3, spins: 5 } },
      twin: { chance: 0.3, fsChance: 1 }, maxWin: 10000, tune: { pay: 0.7506, fs: 3.742, sc: 0.8302, buy: 70, superBuy: 303 },
    },
    {
      id: 'orbit', name: 'Orbit Orbs', tagline: '6×5 pays anywhere · cascades · orb multipliers',
      theme: { edge: '#06b6d4', edge2: '#f472b6', music: 1.03 }, cols: 6, rows: 5, pay: 'anywhere', cascade: true, buckets: [8, 10, 12],
      symbols: [
        { id: 'saturn', icon: '🪐', tint: '#fbbf24', w: 5, pays: [10, 25, 50] }, { id: 'earth', icon: '🌍', tint: '#22c55e', w: 7, pays: [5, 12, 25] },
        { id: 'sun', icon: '🌞', tint: '#facc15', w: 9, pays: [3, 6, 15] }, { id: 'moon', icon: '🌝', tint: '#fde68a', w: 11, pays: [2, 4, 10] },
        { id: 'star', icon: '⭐', tint: '#facc15', w: 13, pays: [1, 2, 6] }, { id: 'comet', icon: '☄️', tint: '#f97316', w: 15, pays: [0.5, 1, 3] },
      ],
      scatter: { icon: '🛰️', name: 'satellites', w: 1.6, fsW: 1.3, triggers: [{ n: 4, spins: 10, tier: 'big' }, { n: 5, spins: 12, tier: 'big' }, { n: 6, spins: 15, tier: 'mega' }], retrigger: { n: 3, spins: 5 } },
      orbs: { icon: '🔮', w: 0.9, fsW: 1.1, fsAccumulate: true, values: L([[2, 300], [3, 200], [4, 120], [5, 80], [8, 40], [10, 20], [15, 8], [25, 3], [50, 1]]) },
      maxWin: 10000, tune: { pay: 0.01344, fs: 2.206, sc: 0.3941, buy: 75, superBuy: 335 },
    },
    {
      id: 'treasure', name: 'Treasure Tide', tagline: '6×5 pays anywhere · tumbles · coin meter',
      theme: { edge: '#f59e0b', edge2: '#22d3ee', music: 1.01 }, cols: 6, rows: 5, pay: 'anywhere', cascade: true, buckets: [8, 10, 12],
      symbols: [
        { id: 'crown', icon: '👑', tint: '#facc15', w: 5, pays: [10, 25, 50] }, { id: 'chest', icon: '🧰', tint: '#b45309', w: 7, pays: [5, 12, 25] },
        { id: 'goblet', icon: '🏆', tint: '#fbbf24', w: 9, pays: [3, 6, 15] }, { id: 'compass', icon: '🧭', tint: '#38bdf8', w: 11, pays: [2, 4, 10] },
        { id: 'shell', icon: '🐚', tint: '#f9a8d4', w: 13, pays: [1, 2, 6] }, { id: 'starfish', icon: '⭐', tint: '#fb923c', w: 15, pays: [0.5, 1, 3] },
      ],
      scatter: { icon: '🗝️', name: 'golden keys', w: 1.6, fsW: 1.3, triggers: [{ n: 4, spins: 10, tier: 'big' }, { n: 5, spins: 12, tier: 'big' }, { n: 6, spins: 15, tier: 'mega' }], retrigger: { n: 3, spins: 5 } },
      overlay: { chance: 0.035, fsChance: 0.06, values: L([[1, 300], [2, 200], [3, 120], [5, 70], [10, 30], [25, 8], [50, 2], [100, 0.5], ['x2', 20], ['x3', 8], ['x5', 2]]) },
      maxWin: 10000, tune: { pay: 0.03514, fs: 1.9, sc: 0.3268, buy: 58, superBuy: 255 },
    },
    {
      id: 'forge', name: 'Titan Forge', tagline: '6×5 pays anywhere · tumbles · 4 multiplier levels',
      theme: { edge: '#f97316', edge2: '#94a3b8', music: 0.95 }, cols: 6, rows: 5, pay: 'anywhere', cascade: true, buckets: [8, 10, 12],
      symbols: [
        { id: 'hammer', icon: '🔨', tint: '#f97316', w: 5, pays: [10, 25, 50] }, { id: 'shield', icon: '🛡️', tint: '#94a3b8', w: 7, pays: [5, 12, 25] },
        { id: 'helm', icon: '⛑️', tint: '#ef4444', w: 9, pays: [3, 6, 15] }, { id: 'anvil', icon: '⚒️', tint: '#64748b', w: 11, pays: [2, 4, 10] },
        { id: 'ingot', icon: '🧱', tint: '#fbbf24', w: 13, pays: [1, 2, 6] }, { id: 'ember', icon: '🔥', tint: '#fb923c', w: 15, pays: [0.5, 1, 3] },
      ],
      scatter: { icon: '⚙️', name: 'cogs', w: 1.6, fsW: 1.3, triggers: [{ n: 4, spins: 10, tier: 'big' }, { n: 5, spins: 12, tier: 'big' }, { n: 6, spins: 15, tier: 'mega' }], retrigger: { n: 3, spins: 5 } },
      orbs: { icon: '💥', w: 0.6, fsW: 1.0, values: L([[2, 300], [3, 200], [4, 120], [5, 80], [10, 25], [25, 4], [50, 1], [100, 0.2]]),
        levels: [
          { min: 0, values: L([[2, 300], [3, 200], [5, 100], [10, 30], [25, 6], [50, 1.5], [100, 0.3]]) },
          { min: 6, values: L([[8, 300], [10, 200], [15, 80], [25, 25], [50, 5], [100, 1]]) },
          { min: 11, values: L([[15, 300], [20, 150], [25, 80], [50, 15], [100, 2]]) },
          { min: 15, values: L([[50, 300], [75, 60], [100, 20]]) },
        ] },
      maxWin: 20000, tune: { pay: 0.01697, fs: 2.272, sc: 0.3688, buy: 72, superBuy: 427 },
    },
    {
      id: 'harvest', name: 'Harvest Haul', tagline: '5×4 · 1,024 ways · money respins with Add, Multiply & Collect',
      theme: { edge: '#65a30d', edge2: '#facc15', music: 1.04 }, cols: 5, rows: 4, pay: 'ways',
      symbols: [
        { id: 'tractor', icon: '🚜', tint: '#16a34a', w: 3, pays: [0.4, 1, 3] }, { id: 'cow', icon: '🐄', tint: '#e5e7eb', w: 5, pays: [0.25, 0.6, 2] },
        { id: 'barn', icon: '🛖', tint: '#dc2626', w: 7, pays: [0.15, 0.4, 1.2] }, { id: 'corn', icon: '🌽', tint: '#facc15', w: 9, pays: [0.1, 0.25, 0.8] },
        { id: 'carrot', icon: '🥕', tint: '#f97316', w: 11, pays: [0.06, 0.15, 0.5] }, { id: 'apple', icon: '🍎', tint: '#ef4444', w: 12, pays: [0.05, 0.12, 0.4] },
      ],
      wild: { icon: '🌾', tint: '#eab308', w: 1.1, reels: [1, 2, 3] },
      scatter: false,
      hold: { icon: '💵', title: 'MONEY RESPIN', w: 3.2, tuneSc: true, trigger: 6, respins: 3, respinChance: 0.06, modChance: 0.025, modifiers: true,
        values: L([[1, 300], [2, 220], [3, 150], [5, 100], [8, 50], [10, 30], [15, 15], [25, 5], [50, 1]]) },
      maxWin: 10000, tune: { pay: 0.6576, fs: 0.5343, sc: 1.495, buy: 74, superBuy: 148 },
    },
    {
      id: 'bounty', name: 'Bounty Canyon', tagline: '6 reels · 3-4-5-5-4-3 · gold frames · doubling multiplier to x1024',
      theme: { edge: '#b45309', edge2: '#fde047', music: 0.97 }, cols: 6, rows: 5, heights: [3, 4, 5, 5, 4, 3], pay: 'ways', cascade: true,
      cascadeMult: { mode: 'double', start: 1, fsStart: 8, max: 1024 },
      frames: { reels: [2, 3], chance: 0.12, fsChance: 0.18 },
      symbols: [
        { id: 'marshal', icon: '🤠', tint: '#d97706', w: 3, pays: [0.5, 1, 2.5, 5] }, { id: 'stallion', icon: '🐎', tint: '#a16207', w: 5, pays: [0.3, 0.6, 1.5, 3] },
        { id: 'revolver', icon: '🔫', tint: '#94a3b8', w: 7, pays: [0.2, 0.4, 1, 2] }, { id: 'badge', icon: '🎖️', tint: '#facc15', w: 9, pays: [0.12, 0.25, 0.6, 1.2] },
        { id: 'cactus', icon: '🌵', tint: '#16a34a', w: 11, pays: [0.08, 0.15, 0.4, 0.8] }, { id: 'skull', icon: '🐂', tint: '#e7e5e4', w: 12, pays: [0.06, 0.12, 0.3, 0.6] },
        { id: 'boot', icon: '🥾', tint: '#92400e', w: 12, pays: [0.05, 0.1, 0.25, 0.5] }, { id: 'lasso', icon: '➰', tint: '#d6d3d1', w: 13, pays: [0.05, 0.1, 0.25, 0.5] },
        { id: 'whisky', icon: '🥃', tint: '#f59e0b', w: 13, pays: [0.04, 0.08, 0.2, 0.4] }, { id: 'hatb', icon: '👢', tint: '#78350f', w: 14, pays: [0.04, 0.08, 0.2, 0.4] },
      ],
      wild: { icon: '⭐', tint: '#fbbf24', w: 0.6, reels: [1, 2, 3, 4] },
      scatter: { icon: '💰', name: 'bounty bags', w: 1.2, fsW: 1.0, triggers: [{ n: 3, spins: 10, tier: 'big' }, { n: 4, spins: 12, tier: 'big' }, { n: 5, spins: 14, tier: 'mega' }, { n: 6, spins: 16, tier: 'mega' }], retrigger: { n: 3, spins: 5 } },
      maxWin: 20000, tune: { pay: 0.9675, fs: 0.8511, sc: 1.135, buy: 66, superBuy: 199 },
    },
    {
      id: 'lantern', name: 'Lantern Nights', tagline: '5×5 · 3,125 ways · lantern symbols double the multiplier to x1024',
      theme: { edge: '#e11d48', edge2: '#fbbf24', music: 0.93 }, cols: 5, rows: 5, pay: 'ways', cascade: true,
      cascadeMult: { mode: 'chime', start: 1, fsStart: 8, max: 1024 },
      chime: { chance: 0.03, fsChance: 0.05 },
      symbols: [
        { id: 'koi', icon: '🎏', tint: '#f43f5e', w: 3, pays: [0.3, 0.8, 2] }, { id: 'crane', icon: '🦢', tint: '#f1f5f9', w: 5, pays: [0.2, 0.5, 1.2] },
        { id: 'fan', icon: '🪭', tint: '#f472b6', w: 7, pays: [0.12, 0.3, 0.8] }, { id: 'tea', icon: '🍵', tint: '#84cc16', w: 9, pays: [0.08, 0.2, 0.5] },
        { id: 'blossom', icon: '🌸', tint: '#fbcfe8', w: 11, pays: [0.05, 0.12, 0.3] }, { id: 'moon', icon: '🌙', tint: '#fde68a', w: 12, pays: [0.04, 0.1, 0.25] },
        { id: 'drum', icon: '🥁', tint: '#dc2626', w: 13, pays: [0.04, 0.08, 0.2] }, { id: 'kite', icon: '🪁', tint: '#38bdf8', w: 13, pays: [0.03, 0.08, 0.2] },
        { id: 'dumpling', icon: '🥟', tint: '#fef3c7', w: 14, pays: [0.03, 0.06, 0.15] }, { id: 'envelope', icon: '🧧', tint: '#ef4444', w: 14, pays: [0.03, 0.06, 0.15] },
      ],
      wild: { icon: '🐉', tint: '#ef4444', w: 0.7, reels: [1, 2, 3] },
      scatter: { icon: '🎆', name: 'fireworks', w: 1.0, fsW: 0.9, triggers: [{ n: 3, spins: 10, tier: 'big' }, { n: 4, spins: 12, tier: 'big' }, { n: 5, spins: 15, tier: 'mega' }], retrigger: { n: 3, spins: 5 } },
      maxWin: 20000, tune: { pay: 1.174, fs: 1.085, sc: 1.106, buy: 78, superBuy: 266 },
    },
  ];
});
