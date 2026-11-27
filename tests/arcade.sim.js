// Simulates every arcade game engine: checks for errors and prints return-to-player.
// Run: node tests/arcade.sim.js [spins] [gameId]
'use strict';
const K = require('../arcade/slotkit.js');
const IDS = ['gumdrop', 'comet', 'frosty', 'mochi', 'reef', 'nectar', 'volcano', 'garden'];
const N = Number(process.argv[2] || 40000);
const only = process.argv[3];

function runFeature(G, award, ctx) {
  const s = G.startFeature(award, ctx);
  const cap = G.maxWin * ctx.bet;
  let guard = 0;
  while (s.remaining > 0 && guard++ < 2000) {
    const r = G.featureSpin(s, ctx);
    if (!Array.isArray(r.events)) throw new Error('events missing');
    s.totalWin = K.round2(s.totalWin + r.totalWin);
    if (s.totalWin >= cap) { s.totalWin = cap; break; }
  }
  if (guard >= 2000) throw new Error('feature did not end');
  return s.totalWin;
}

for (const id of IDS) {
  if (only && id !== only) continue;
  const G = require(`../games/${id}.js`);
  const modes = G.modes ? G.modes.map((m) => m.id) : [null];
  for (const mode of modes) {
    for (const ante of G.ante ? [false, true] : [false]) {
      const rng = K.mulberry32(42);
      const ctx = { bet: 1, rng, mode, ante, persist: {} };
      const cost = ante ? G.ante.cost : 1;
      let base = 0, feat = 0, trig = 0, max = 0;
      for (let i = 0; i < N; i++) {
        const r = G.baseSpin(ctx);
        let w = Math.min(r.totalWin, G.maxWin);
        if (r.award) { trig++; w = Math.min(G.maxWin, w + runFeature(G, r.award, ctx)); feat += w - Math.min(r.totalWin, G.maxWin); }
        base += Math.min(r.totalWin, G.maxWin);
        max = Math.max(max, w);
      }
      const label = `${id}${mode ? '/' + mode : ''}${ante ? '/ante' : ''}`;
      console.log(`${label.padEnd(18)} RTP ${((base + feat) / N / cost * 100).toFixed(1)}%  (base ${(base / N / cost * 100).toFixed(1)}%, feature ${(feat / N / cost * 100).toFixed(1)}%)  feature 1 in ${trig ? Math.round(N / trig) : '∞'}  max ${max.toFixed(0)}x`);
    }
    // buys
    const rng = K.mulberry32(7);
    const ctx = { bet: 1, rng, mode, ante: false, persist: {} };
    for (const b of G.buys(ctx)) {
      let total = 0;
      const M = Math.max(300, Math.round(N / 40));
      for (let i = 0; i < M; i++) {
        const r = G.buy(b.id, ctx);
        if (!r.award) throw new Error(`${id} buy ${b.id} did not trigger`);
        total += Math.min(G.maxWin, r.totalWin + runFeature(G, r.award, ctx));
      }
      console.log(`   buy ${b.id.padEnd(8)} cost ${String(b.cost).padStart(3)}x  RTP ${(total / M / b.cost * 100).toFixed(1)}%`);
    }
  }
}
