// Tunes every factory game in games/catalog.js and writes the results back into its `tune` line.
//  1. feature frequency (scatter / coin / wheel weight)  → about 1 in TARGET_FREQ spins
//  2. pay scale                                          → total return about TARGET_RTP
//  3. buy price                                          → average bought-feature value / TARGET_RTP
// Run: node tests/tune-catalog.js [gameId]
'use strict';
const fs = require('fs');
const path = require('path');
const K = require('../arcade/slotkit.js');
const F = require('../games/factory.js');
const FILE = path.join(__dirname, '../games/catalog.js');
const TARGET_RTP = 0.95, TARGET_FREQ = 190;
const only = process.argv[2];

function featureValue(G, award, ctx) {
  const s = G.startFeature(award, ctx);
  let w = 0, guard = 0;
  while (s.remaining > 0 && guard++ < 3000) {
    w += G.featureSpin(s, ctx).totalWin;
    if (w >= G.maxWin) return G.maxWin;
  }
  return w;
}
function sim(cfg, N, seed) {
  const G = F.make(cfg);
  const ctx = { bet: 1, rng: K.mulberry32(seed), persist: {} };
  let base = 0, feat = 0, trig = 0;
  for (let i = 0; i < N; i++) {
    const r = G.baseSpin(ctx);
    base += Math.min(r.totalWin, G.maxWin);
    if (r.award && r.award.type === 'trigger') { trig++; feat += featureValue(G, r.award, ctx); }
  }
  return { rtp: (base + feat) / N, base: base / N, feat: feat / N, freq: trig ? N / trig : Infinity };
}
function buyValue(cfg, M, seed, which = 0) {
  const G = F.make(cfg);
  const ctx = { bet: 1, rng: K.mulberry32(seed), persist: {} };
  const id = G.buys(ctx)[which].id;
  let tot = 0;
  for (let i = 0; i < M; i++) {
    const r = G.buy(id, ctx);
    let w = r.totalWin;
    if (r.award) w += featureValue(G, r.award, ctx);
    tot += Math.min(w, G.maxWin);
  }
  return tot / M;
}

let src = fs.readFileSync(FILE, 'utf8');
const list = require('../games/catalog.js');
const BASE_SHARE = 0.63; // the rest of TARGET_RTP comes from features
for (const cfg of list) {
  if (only && cfg.id !== only) continue;
  const t = cfg.tune = { pay: 1, fs: 1, sc: 1, buy: 100, superBuy: 300 };
  const minN = cfg.hold ? cfg.hold.trigger : cfg.wheel ? cfg.wheel.trigger : Math.min(...cfg.scatter.triggers.map((x) => x.n));
  const k = cfg.hold ? 4 : minN; // how steeply frequency follows the weight
  for (let it = 0; it < 4; it++) {
    const r = sim(cfg, 20000, 11 + it);
    if (!isFinite(r.freq)) { t.sc *= 1.6; continue; }
    t.sc *= Math.pow(r.freq / TARGET_FREQ, 1 / k);
  }
  const N2 = cfg.orbs ? 120000 : 40000; // high-variance features need more spins
  for (let it = 0; it < 3; it++) {
    const r = sim(cfg, N2, 101 + it);
    if (cfg.wheel) { t.pay *= TARGET_RTP / r.rtp; continue; } // wheel prizes land in the spin itself
    t.pay *= BASE_SHARE / r.base;
    t.fs *= (TARGET_RTP - BASE_SHARE) / Math.max(r.feat, 1e-6);
  }
  const final = sim(cfg, cfg.orbs ? 150000 : 60000, 777);
  t.buy = Math.max(10, Math.round(buyValue(cfg, 2500, 99) / TARGET_RTP));
  t.superBuy = Math.max(t.buy * 2, Math.round(buyValue(cfg, 2000, 98, 1) / TARGET_RTP));
  for (const key of ['pay', 'fs', 'sc']) t[key] = Number(t[key].toPrecision(4));
  console.log(`${cfg.id.padEnd(10)} RTP ${(final.rtp * 100).toFixed(1)}%  base ${(final.base * 100).toFixed(1)}%  feature ${(final.feat * 100).toFixed(1)}%  1 in ${Math.round(final.freq)}  →  pay ${t.pay}  fs ${t.fs}  sc ${t.sc}  buy ${t.buy}  super ${t.superBuy}`);
  const re = new RegExp("(id: '" + cfg.id + "', name:" + String.raw`[\s\S]*?tune: \{ )[^}]*?( \})`);
  if (!re.test(src)) throw new Error('could not find tune line for ' + cfg.id);
  src = src.replace(re, `$1pay: ${t.pay}, fs: ${t.fs}, sc: ${t.sc}, buy: ${t.buy}, superBuy: ${t.superBuy}$2`);
}
fs.writeFileSync(FILE, src);
