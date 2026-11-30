/*
 * 15 slot games built with the slot factory (games/factory.js). Each has its own theme and rule set.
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
      maxWin: 5000, tune: { pay: 1.777, fs: 5.769, sc: 0.747, buy: 83 },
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
      expandFs: true, maxWin: 5000, tune: { pay: 1.799, fs: 1.885, sc: 0.753, buy: 54 },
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
      maxWin: 5000, tune: { pay: 2.702, fs: 0.456, sc: 1.27, buy: 55 },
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
      maxWin: 5000, tune: { pay: 0.871, fs: 7.539, sc: 0.901, buy: 61 },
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
      mystery: { icon: '📦', w: 4 }, maxWin: 5000, tune: { pay: 0.796, fs: 8.168, sc: 0.893, buy: 65 },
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
      maxWin: 8000, tune: { pay: 0.206, fs: 5.383, sc: 0.651, buy: 65 },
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
      maxWin: 5000, tune: { pay: 1.666, fs: 2.707, sc: 0.961, buy: 69 },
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
      maxWin: 8000, tune: { pay: 0.628, fs: 4.942, sc: 0.839, buy: 67 },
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
      maxWin: 5000, tune: { pay: 0.73, fs: 1, sc: 2.689, buy: 32 },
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
      maxWin: 5000, tune: { pay: 1.598, fs: 5.055, sc: 1.195, buy: 79 },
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
      maxWin: 2500, tune: { pay: 0.732, fs: 11.142, sc: 1.765, buy: 64 },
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
      wildReelsFs: { chance: 0.4 }, maxWin: 5000, tune: { pay: 2.258, fs: 1.962, sc: 0.866, buy: 65 },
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
      respin2: true, maxWin: 5000, tune: { pay: 0.551, fs: 7.952, sc: 0.483, buy: 59 },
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
      twin: { chance: 0.3, fsChance: 1 }, maxWin: 5000, tune: { pay: 0.752, fs: 3.83, sc: 0.943, buy: 55 },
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
      maxWin: 5000, tune: { pay: 0.014, fs: 2.25, sc: 0.399, buy: 79 },
    },
  ];
});
