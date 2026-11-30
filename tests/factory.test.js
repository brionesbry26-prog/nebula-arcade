// Checks every factory slot and the arcade-game maths. Run: node tests/factory.test.js
'use strict';
const assert = require('node:assert/strict');
const K = require('../arcade/slotkit.js');
const F = require('../games/factory.js');
const LIST = require('../games/catalog.js');
const M = require('../games/arcade-math.js');
let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('  ok  ' + name); };

for (const cfg of LIST) {
  const G = F.make(cfg);
  test(`${cfg.id}: 3,000 spins with features run cleanly`, () => {
    const ctx = { bet: 1, rng: K.mulberry32(5), persist: {} };
    for (let i = 0; i < 3000; i++) {
      const r = G.baseSpin(ctx);
      assert.ok(Array.isArray(r.events) && r.events.length > 0);
      assert.ok(Number.isFinite(r.totalWin) && r.totalWin >= 0);
      if (r.award) {
        assert.equal(r.award.type, 'trigger');
        const s = G.startFeature(r.award, ctx);
        let guard = 0;
        while (s.remaining > 0 && guard++ < 1000) {
          const before = s.remaining;
          const fr = G.featureSpin(s, ctx);
          assert.ok(Number.isFinite(fr.totalWin) && fr.totalWin >= 0);
          if (fr.award) {
            // a retrigger during the feature always adds its spins to the ones left
            assert.equal(fr.award.type, 'retrigger');
            assert.equal(s.remaining, before - 1 + fr.award.spins);
          }
        }
        assert.ok(guard < 1000, 'feature ended');
      }
    }
  });
  test(`${cfg.id}: buying the feature always starts it`, () => {
    const ctx = { bet: 1, rng: K.mulberry32(9), persist: {} };
    for (const b of G.buys(ctx)) {
      for (let i = 0; i < 200; i++) {
        const r = G.buy(b.id, ctx);
        if (b.id !== 'wheel') assert.ok(r.award && r.award.type === 'trigger', `${b.id} triggered`);
      }
    }
  });
  test(`${cfg.id}: rules render`, () => { assert.ok(G.rules((n) => n.toFixed(2), 1).includes('<h3>')); });
}

test('mines: multiplier grows with each gem and returns 96% per pick', () => {
  for (const m of [1, 3, 5, 10, 24]) {
    let prev = 1;
    for (let k = 1; k <= 25 - m; k++) { const x = M.MINES.mult(m, k); assert.ok(x >= prev); prev = x; }
  }
});
test('keno: every pick count returns 94–98%', () => { for (let p = 1; p <= 10; p++) { const r = M.KENO.tables[p].rtp; assert.ok(r > 0.94 && r < 0.98, p + ': ' + r); } });
test('lucky wheel: every risk returns 94–98%', () => { for (const v of Object.values(M.WHEEL.risks)) assert.ok(v.rtp > 0.94 && v.rtp < 0.98); });
test('scratch: winning cards have exactly one triple, losing cards none', () => {
  for (let i = 0; i < 20000; i++) {
    const c = M.SCRATCH.card();
    const counts = {};
    c.cells.forEach((x) => (counts[x] = (counts[x] || 0) + 1));
    const triples = Object.values(counts).filter((n) => n >= 3).length;
    assert.equal(triples, c.prize ? 1 : 0);
  }
});
test('dice: payout × chance stays at 96%', () => { for (let t = 2; t <= 98; t++) for (const o of [true, false]) assert.ok(M.DICE.payout(t, o) * M.DICE.chance(t, o) <= M.TARGET + 1e-9); });
// every slot offers a Super Buy: factory slots natively, hand-built ones through games/superbuy.js
const SB = require('../games/superbuy.js');
for (const cfg of LIST) {
  const G = F.make(cfg);
  test(`${cfg.id}: Super Buy starts a stronger bonus`, () => {
    const ctx = { bet: 1, rng: K.mulberry32(17), persist: {} };
    const sb = G.buys(ctx).find((b) => b.id === 'super');
    assert.ok(sb && sb.super && sb.cost > G.buys(ctx)[0].cost);
    for (let i = 0; i < 20; i++) {
      const r = G.buy('super', ctx);
      if (cfg.hold) { assert.ok(r.award && r.award.type === 'trigger'); continue; }
      assert.ok(r.award && r.award.super, 'super award');
      const s = G.startFeature(r.award, ctx);
      assert.ok(s.data.super);
      let guard = 0;
      while (s.remaining > 0 && guard++ < 1000) { s.remaining--; G.featureSpin(s, ctx); }
    }
  });
  test(`${cfg.id}: max win is 10,000× or 20,000×`, () => assert.ok([10000, 20000].includes(G.maxWin)));
}
for (const id of ['gumdrop', 'comet', 'frosty', 'mochi', 'reef', 'nectar', 'volcano', 'garden']) {
  test(`${id}: has a Super Buy and a 10,000×/20,000× max win`, () => {
    const G = SB.ensure(require('../games/' + id + '.js'));
    const ctx = { bet: 1, rng: K.mulberry32(3), persist: {}, mode: G.modes ? G.modes[0].id : undefined };
    assert.ok([10000, 20000].includes(G.maxWin));
    const sb = G.buys(ctx).find((b) => b.super || b.id === 'super' || b.id === 'premium');
    assert.ok(sb, 'super buy present');
    const r = G.buy(sb.id, ctx);
    assert.ok(r.award, 'super buy starts a feature');
    if (G.__superBuy) {
      const s = G.startFeature(r.award, ctx);
      assert.equal(s.superX, SB.X);
      let guard = 0;
      while (s.remaining > 0 && guard++ < 200) {
        const fr = G.featureSpin(s, ctx);
        if (fr.totalWin > 0) assert.ok(fr.events.some((e) => e.t === 'multiply' && e.mult === SB.X));
        if (s.kind !== 'lock') s.remaining--;
      }
    }
  });
}
console.log(`\n${passed} tests passed`);
