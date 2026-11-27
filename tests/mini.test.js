// Maths checks for Meteor Plinko and Comet Hi-Lo. Run: node tests/mini.test.js
'use strict';
const assert = require('node:assert/strict');
const P = require('../games/plinko.js');
const H = require('../games/hilo.js');
let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('  ok  ' + name); };

for (const n of P.ROWS) for (const r of Object.keys(P.RISKS)) {
  test(`plinko ${n} rows ${r}: symmetric, ${n + 1} buckets, return 94–99%`, () => {
    const t = P.TABLES[n][r];
    assert.equal(t.mult.length, n + 1);
    assert.deepEqual(t.mult, t.mult.slice().reverse());
    assert.ok(t.rtp > 0.94 && t.rtp < 0.99, 'rtp ' + t.rtp);
  });
}
test('plinko drop lands in a valid bucket and the sim matches the table', () => {
  let sum = 0, N = 200000;
  for (let i = 0; i < N; i++) { const d = P.drop(16); assert.ok(d.bucket >= 0 && d.bucket <= 16); sum += P.TABLES[16].medium.mult[d.bucket]; }
  assert.ok(Math.abs(sum / N - P.TABLES[16].medium.rtp) < 0.03);
});
test('hi-lo: sure guesses pay nothing (A higher, K lower)', () => { assert.equal(H.payout(1, 'hi'), 0); assert.equal(H.payout(13, 'lo'), 0); });
test('hi-lo: every guess returns at most 97%', () => {
  for (let r = 1; r <= 13; r++) for (const d of ['hi', 'lo']) { const m = H.payout(r, d); if (m) assert.ok(m * H.chance(r, d) <= H.TARGET + 1e-9); }
});
test('hi-lo: same rank wins both ways', () => { assert.ok(H.wins(7, 7, 'hi')); assert.ok(H.wins(7, 7, 'lo')); assert.ok(!H.wins(7, 6, 'hi')); assert.ok(!H.wins(7, 8, 'lo')); });
test('hi-lo: draws cover all 13 ranks', () => { const seen = new Set(); for (let i = 0; i < 5000; i++) seen.add(H.draw().rank); assert.equal(seen.size, 13); });
console.log(`\n${passed} tests passed`);
