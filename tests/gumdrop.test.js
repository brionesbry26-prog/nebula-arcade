// Gumdrop Galaxy rules. Run: node tests/gumdrop.test.js
'use strict';
const assert = require('node:assert/strict');
const K = require('../arcade/slotkit.js');
const G = require('../games/gumdrop.js');
let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('  ok  ' + name); };

console.log('scatter awards');
for (let n = 0; n <= 3; n++) test(`${n} Planets -> no Free Spins`, () => assert.equal(G.award(n, 'base'), null));
test('exactly 4 Planets -> 10 Free Spins', () => assert.deepEqual([G.award(4, 'base').spins, G.award(4, 'base').tier], [10, 'big']));
for (let n = 5; n <= 36; n++) test(`${n} Planets -> 12 Free Spins`, () => assert.deepEqual([G.award(n, 'base').spins, G.award(n, 'base').tier], [12, 'mega']));
for (const phase of ['free', 'super']) {
  for (let n = 0; n <= 2; n++) test(`${phase}: ${n} Planets -> nothing`, () => assert.equal(G.award(n, phase), null));
  for (let n = 3; n <= 8; n++) test(`${phase}: ${n} Planets -> +5 (added, not 10/12)`, () => assert.deepEqual([G.award(n, phase).type, G.award(n, phase).spins], ['retrigger', 5]));
}

console.log('line-up wins');
const empty = () => K.fill(6, 6, (c, r) => ['star', 'moon', 'purple', 'blue', 'green', 'red'][(c + 2 * r) % 6]);
test('a board with no lines has no wins', () => assert.equal(G.findRuns(empty()).length, 0));
test('4 in a row pays', () => { const g = empty(); for (let c = 0; c < 4; c++) g[c][0] = 'red'; const runs = G.findRuns(g); assert.ok(runs.some((r) => r.symbol === 'red' && r.cells.length >= 4)); });
test('4 in a column pays', () => { const g = empty(); for (let r = 1; r < 5; r++) g[2][r] = 'moon'; assert.ok(G.findRuns(g).some((x) => x.symbol === 'moon' && x.cells.every(([c]) => c === 2))); });
test('3 in a row does not pay', () => { const g = empty(); for (let c = 0; c < 3; c++) g[c][5] = 'star'; assert.ok(!G.findRuns(g).some((x) => x.symbol === 'star' && x.cells.length < 4)); });
test('a Rainbow wild completes a line', () => { const g = empty(); g[0][3] = 'blue'; g[1][3] = 'wild'; g[2][3] = 'blue'; g[3][3] = 'blue'; assert.ok(G.findRuns(g).some((x) => x.symbol === 'blue')); });

console.log('features');
test('Super Buy always gives 10 Super Free Spins', () => {
  const r = G.buy('super', { bet: 1, rng: Math.random });
  assert.deepEqual([r.award.spins, r.award.mode], [10, 'super']);
  const s = G.startFeature(r.award);
  assert.equal(s.mode, 'super');
  assert.equal(s.data.mult, G._cfg.orbit.super.start);
});
test('Buy Free Spins always triggers and 10/12 follows the Planet count', () => {
  const rng = K.mulberry32(9);
  for (let i = 0; i < 3000; i++) {
    const r = G.buy('fs', { bet: 1, rng });
    const n = K.count(r.events.filter((e) => e.t === 'drop' || e.t === 'tumble').pop().grid, (x) => x === 'planet').n;
    assert.equal(r.award.spins, n === 4 ? 10 : 12);
  }
});
test('a retrigger adds 5 to the spins left', () => {
  for (let seed = 1; seed < 20000; seed++) {
    const s = G.startFeature({ spins: 10 });
    s.remaining = 3;
    const r = G.featureSpin(s, { bet: 1, rng: K.mulberry32(seed) });
    if (r.award) { assert.equal(s.remaining, 3 - 1 + 5); return; }
  }
  assert.fail('no retrigger found');
});
test('100k base spins: award always matches the Planet count', () => {
  const rng = K.mulberry32(5);
  for (let i = 0; i < 100000; i++) {
    const r = G.baseSpin({ bet: 1, rng, ante: i % 2 === 0 });
    const last = r.events.filter((e) => e.t === 'drop' || e.t === 'tumble').pop().grid;
    const n = K.count(last, (x) => x === 'planet').n;
    assert.equal(r.award ? r.award.spins : null, n === 4 ? 10 : n >= 5 ? 12 : null);
  }
});
console.log(`\n${passed} tests passed`);
