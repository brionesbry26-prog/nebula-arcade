/*
 * Comet Hi-Lo — maths. Cards A(1)…K(13), drawn with replacement (every card equally likely).
 * "Higher or same" wins when the next rank ≥ current; "Lower or same" wins when it is ≤ current.
 * Each correct guess multiplies the round by TARGET / chance, so every guess returns TARGET on average.
 */
(function (root, factory) {
  const m = factory();
  if (typeof module === 'object' && module.exports) module.exports = m;
  else root.HiLoMath = m;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const TARGET = 0.97;
  const MAX_MULT = 5000;
  const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const SUITS = [{ s: '♠', red: false }, { s: '♥', red: true }, { s: '♦', red: true }, { s: '♣', red: false }];

  const chance = (rank, dir) => (dir === 'hi' ? (14 - rank) / 13 : rank / 13);
  /** Multiplier for a guess, or 0 when the guess cannot lose (nothing to gain). */
  function payout(rank, dir) {
    const p = chance(rank, dir);
    return p >= 1 ? 0 : Math.floor((TARGET / p) * 100) / 100;
  }
  function draw(rng = Math.random) {
    const rank = 1 + Math.floor(rng() * 13);
    const suit = SUITS[Math.floor(rng() * 4)];
    return { rank, label: RANKS[rank - 1], suit: suit.s, red: suit.red };
  }
  const wins = (from, to, dir) => (dir === 'hi' ? to >= from : to <= from);
  return { TARGET, MAX_MULT, RANKS, chance, payout, draw, wins };
});
