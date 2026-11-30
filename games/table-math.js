/*
 * Rules maths for the table games (table.html): Blackjack, Baccarat, Roulette.
 * Pure functions — the page (arcade/tables.js) only animates what these decide.
 * Payout functions return the TOTAL coins handed back (stake included), 0 for a loss.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TableMath = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const SUITS = ['♠', '♥', '♦', '♣'];
  const isRed = (c) => c.s === 1 || c.s === 2;

  /** A shuffled shoe of `decks` decks; cards are { r: 1..13, s: 0..3 }. */
  function shoe(rng, decks = 6) {
    const out = [];
    for (let d = 0; d < decks; d++) for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) out.push({ r, s });
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  }

  // ---------- Blackjack: 6 decks, dealer stands on all 17s, blackjack pays 3:2, double on any first two cards ----------
  function bjValue(cards) {
    let total = 0, aces = 0;
    for (const c of cards) { total += c.r === 1 ? 11 : Math.min(10, c.r); if (c.r === 1) aces++; }
    while (total > 21 && aces) { total -= 10; aces--; }
    return { total, soft: aces > 0 };
  }
  const isBlackjack = (cards) => cards.length === 2 && bjValue(cards).total === 21;
  function dealerPlay(hand, draw) {
    while (bjValue(hand).total < 17) hand.push(draw());
    return hand;
  }
  /** Coins returned for one hand. `bet` is the original bet; doubled hands stake 2× bet. */
  function bjSettle(player, dealer, bet, doubled) {
    const stake = bet * (doubled ? 2 : 1);
    const pb = isBlackjack(player) && !doubled, db = isBlackjack(dealer);
    if (pb && db) return { pay: stake, result: 'push' };
    if (pb) return { pay: bet * 2.5, result: 'blackjack' };
    if (db) return { pay: 0, result: 'lose' };
    const p = bjValue(player).total, d = bjValue(dealer).total;
    if (p > 21) return { pay: 0, result: 'bust' };
    if (d > 21 || p > d) return { pay: stake * 2, result: 'win' };
    if (p === d) return { pay: stake, result: 'push' };
    return { pay: 0, result: 'lose' };
  }
  /** Simple basic strategy (hit/stand/double, no split) used by the tests to check the return. */
  function bjBasic(player, up) {
    const { total, soft } = bjValue(player);
    const u = up.r === 1 ? 11 : Math.min(10, up.r);
    const two = player.length === 2;
    if (soft) {
      if (total >= 19) return 'stand';
      if (total === 18) return two && u >= 3 && u <= 6 ? 'double' : u >= 9 ? 'hit' : 'stand';
      if (two && ((total >= 15 && u >= 4 && u <= 6) || (total >= 13 && u >= 5 && u <= 6) || (total === 17 && u === 3))) return 'double';
      return 'hit';
    }
    if (total >= 17) return 'stand';
    if (total >= 13) return u <= 6 ? 'stand' : 'hit';
    if (total === 12) return u >= 4 && u <= 6 ? 'stand' : 'hit';
    if (total === 11) return two ? 'double' : 'hit';
    if (total === 10) return two && u <= 9 ? 'double' : 'hit';
    if (total === 9) return two && u >= 3 && u <= 6 ? 'double' : 'hit';
    return 'hit';
  }

  // ---------- Baccarat: standard drawing rules; Player 1:1, Banker 0.95:1, Tie 8:1 (Player/Banker bets push on a tie) ----------
  const bacCard = (c) => (c.r >= 10 ? 0 : c.r);
  const bacPoint = (cards) => cards.reduce((a, c) => a + bacCard(c), 0) % 10;
  function bacPlay(draw) {
    const player = [draw(), draw()], banker = [draw(), draw()];
    // deal order on the table: P, B, P, B
    const order = [['player', 0], ['banker', 0], ['player', 1], ['banker', 1]];
    let p = bacPoint(player), b = bacPoint(banker);
    if (p < 8 && b < 8) {
      let third = null;
      if (p <= 5) { third = draw(); player.push(third); order.push(['player', 2]); }
      const v = third ? bacCard(third) : null;
      let bankerDraws;
      if (third === null) bankerDraws = b <= 5;
      else if (b <= 2) bankerDraws = true;
      else if (b === 3) bankerDraws = v !== 8;
      else if (b === 4) bankerDraws = v >= 2 && v <= 7;
      else if (b === 5) bankerDraws = v >= 4 && v <= 7;
      else if (b === 6) bankerDraws = v === 6 || v === 7;
      else bankerDraws = false;
      if (bankerDraws) { banker.push(draw()); order.push(['banker', 2]); }
      p = bacPoint(player); b = bacPoint(banker);
    }
    return { player, banker, order, p, b, natural: player.length === 2 && banker.length === 2 && (p >= 8 || b >= 8), result: p > b ? 'player' : b > p ? 'banker' : 'tie' };
  }
  const BAC_PAYS = { player: 2, banker: 1.95, tie: 9 };
  function bacPayout(bets, result) {
    let pay = (bets[result] || 0) * BAC_PAYS[result];
    if (result === 'tie') pay += (bets.player || 0) + (bets.banker || 0);
    return Math.round(pay * 100) / 100;
  }

  // ---------- Roulette: European single zero ----------
  const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
  const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
  const colorOf = (n) => (n === 0 ? 'green' : RED.has(n) ? 'red' : 'black');
  const OUTSIDE = {
    red: { label: 'Red', pays: 2, hit: (n) => RED.has(n) }, black: { label: 'Black', pays: 2, hit: (n) => n > 0 && !RED.has(n) },
    odd: { label: 'Odd', pays: 2, hit: (n) => n > 0 && n % 2 === 1 }, even: { label: 'Even', pays: 2, hit: (n) => n > 0 && n % 2 === 0 },
    low: { label: '1–18', pays: 2, hit: (n) => n >= 1 && n <= 18 }, high: { label: '19–36', pays: 2, hit: (n) => n >= 19 },
    d1: { label: '1st 12', pays: 3, hit: (n) => n >= 1 && n <= 12 }, d2: { label: '2nd 12', pays: 3, hit: (n) => n >= 13 && n <= 24 }, d3: { label: '3rd 12', pays: 3, hit: (n) => n >= 25 },
    c1: { label: '2:1', pays: 3, hit: (n) => n > 0 && n % 3 === 1 }, c2: { label: '2:1', pays: 3, hit: (n) => n > 0 && n % 3 === 2 }, c3: { label: '2:1', pays: 3, hit: (n) => n > 0 && n % 3 === 0 },
  };
  /** key: 'n<number>' for a straight-up bet (pays 35:1) or an OUTSIDE key. Returns the total-return multiplier. */
  function rouMult(key, n) {
    if (key[0] === 'n') return Number(key.slice(1)) === n ? 36 : 0;
    const o = OUTSIDE[key];
    return o && o.hit(n) ? o.pays : 0;
  }
  function rouPayout(bets, n) {
    let pay = 0;
    for (const k in bets) pay += bets[k] * rouMult(k, n);
    return Math.round(pay * 100) / 100;
  }
  const rouSpin = (rng) => Math.floor(rng() * 37);

  return { RANKS, SUITS, isRed, shoe, bjValue, isBlackjack, dealerPlay, bjSettle, bjBasic, bacCard, bacPoint, bacPlay, BAC_PAYS, bacPayout, WHEEL, RED, colorOf, OUTSIDE, rouMult, rouPayout, rouSpin };
});
