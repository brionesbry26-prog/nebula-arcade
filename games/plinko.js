/*
 * Meteor Plinko — maths. A meteor falls through rows of pegs, bouncing left or right at each one,
 * and lands in a bucket whose multiplier is paid. Bucket tables are built from a shape per risk level
 * and scaled so every rows/risk combination returns about TARGET of the bet on average.
 */
(function (root, factory) {
  const m = factory();
  if (typeof module === 'object' && module.exports) module.exports = m;
  else root.PlinkoMath = m;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const TARGET = 0.97;
  const ROWS = [8, 12, 16];
  const RISKS = {
    low: { name: 'Low', shape: (d) => 0.55 + 2.2 * d * d },
    medium: { name: 'Medium', shape: (d) => 0.3 + 9 * Math.pow(d, 3) },
    high: { name: 'High', shape: (d) => 0.2 + 130 * Math.pow(d, 5) },
  };

  function binom(n) {
    const p = [];
    let c = 1;
    for (let k = 0; k <= n; k++) {
      p.push(c / Math.pow(2, n));
      c = (c * (n - k)) / (k + 1);
    }
    return p;
  }
  const nice = (x) => (x >= 100 ? Math.round(x) : x >= 10 ? Math.round(x * 2) / 2 : x >= 1 ? Math.round(x * 10) / 10 : Math.round(x * 100) / 100);

  const TABLES = {};
  for (const n of ROWS) {
    TABLES[n] = {};
    const p = binom(n);
    for (const [id, r] of Object.entries(RISKS)) {
      const raw = p.map((_, k) => r.shape(Math.abs(k - n / 2) / (n / 2)));
      const ev = raw.reduce((a, v, k) => a + v * p[k], 0);
      const mult = raw.map((v) => nice((v * TARGET) / ev));
      const rtp = mult.reduce((a, v, k) => a + v * p[k], 0);
      TABLES[n][id] = { mult, rtp, prob: p };
    }
  }

  /** Path of one meteor: array of 0/1 (left/right) per row, and the bucket it lands in. */
  function drop(rows, rng = Math.random) {
    const path = [];
    let k = 0;
    for (let i = 0; i < rows; i++) { const b = rng() < 0.5 ? 0 : 1; path.push(b); k += b; }
    return { path, bucket: k };
  }

  return { TARGET, ROWS, RISKS, TABLES, drop };
});
