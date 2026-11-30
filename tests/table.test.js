// Checks the table-game maths: node tests/table.test.js
'use strict';
const T = require('../games/table-math.js');
const K = require('../arcade/slotkit.js');
let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) pass++; else { fail++; console.log('FAIL', name); } };
const C = (r, s = 0) => ({ r, s });

// blackjack hand values
ok(T.bjValue([C(1), C(13)]).total === 21 && T.isBlackjack([C(1), C(13)]), 'A+K is blackjack');
ok(T.bjValue([C(1), C(1), C(9)]).total === 21, 'A+A+9 = 21');
ok(T.bjValue([C(1), C(6)]).soft && T.bjValue([C(1), C(6)]).total === 17, 'A+6 soft 17');
ok(T.bjValue([C(10), C(9), C(5)]).total === 24, 'bust total');
ok(T.bjSettle([C(1), C(12)], [C(10), C(9)], 10).pay === 25, 'blackjack pays 3:2');
ok(T.bjSettle([C(1), C(12)], [C(1), C(11)], 10).pay === 10, 'blackjack vs blackjack pushes');
ok(T.bjSettle([C(10), C(8)], [C(10), C(6), C(9)], 10).pay === 20, 'dealer bust pays even money');
ok(T.bjSettle([C(5), C(6), C(10)], [C(10), C(9)], 10, true).pay === 40, 'doubled win pays 2× stake');
ok(T.bjSettle([C(10), C(7)], [C(10), C(7)], 10).pay === 10, 'equal totals push');
ok(T.bjSettle([C(10), C(6), C(9)], [C(10), C(6), C(9)], 10).pay === 0, 'player bust loses even if dealer busts');
// dealer stands on soft 17
ok(T.dealerPlay([C(1), C(6)], () => C(5)).length === 2, 'dealer stands on soft 17');

// blackjack return with basic strategy (no split) ≈ 99%
{
  const rng = K.mulberry32(5);
  let shoe = T.shoe(rng), bet = 0, back = 0;
  const draw = () => { if (shoe.length < 20) shoe = T.shoe(rng); return shoe.pop(); };
  for (let i = 0; i < 200000; i++) {
    const p = [draw(), draw()], d = [draw(), draw()];
    let doubled = false;
    if (!T.isBlackjack(p) && !T.isBlackjack(d)) {
      for (;;) {
        const a = T.bjBasic(p, d[0]);
        if (a === 'stand') break;
        if (a === 'double') { doubled = true; p.push(draw()); break; }
        p.push(draw());
        if (T.bjValue(p).total >= 21) break;
      }
      if (T.bjValue(p).total <= 21) T.dealerPlay(d, draw);
    }
    bet += doubled ? 2 : 1;
    back += T.bjSettle(p, d, 1, doubled).pay;
  }
  const rtp = back / bet;
  console.log('blackjack return', (rtp * 100).toFixed(2) + '%');
  ok(rtp > 0.97 && rtp < 1.01, 'blackjack return in range');
}

// baccarat: outcome frequencies match the known figures (B 45.86%, P 44.62%, T 9.52%)
{
  const rng = K.mulberry32(9);
  let shoe = T.shoe(rng, 8);
  const draw = () => { if (shoe.length < 10) shoe = T.shoe(rng, 8); return shoe.pop(); };
  const n = { player: 0, banker: 0, tie: 0 };
  const N = 300000;
  for (let i = 0; i < N; i++) n[T.bacPlay(draw).result]++;
  console.log('baccarat', Object.entries(n).map(([k, v]) => k + ' ' + (v / N * 100).toFixed(2) + '%').join('  '));
  ok(Math.abs(n.banker / N - 0.4586) < 0.004, 'banker frequency');
  ok(Math.abs(n.player / N - 0.4462) < 0.004, 'player frequency');
  ok(Math.abs(n.tie / N - 0.0952) < 0.003, 'tie frequency');
  ok(T.bacPayout({ player: 10, banker: 5, tie: 2 }, 'tie') === 33, 'tie pays 8:1 and pushes other bets');
  ok(T.bacPayout({ banker: 10 }, 'banker') === 19.5, 'banker pays 0.95:1');
}
// baccarat drawing rules
{
  const seq = (cards) => { const q = cards.map((r) => C(r)); return () => q.shift(); };
  // cards come P1, P2, B1, B2, then third cards. P: 2,3 (5) → draws; B: 4,2 (6), player third = 6 → banker draws
  let r = T.bacPlay(seq([2, 3, 4, 2, 6, 1]));
  ok(r.player.length === 3 && r.banker.length === 3, 'banker 6 draws on player third 6');
  // natural 9 stops
  r = T.bacPlay(seq([4, 5, 1, 2]));
  ok(r.natural && r.player.length === 2 && r.banker.length === 2 && r.result === 'player', 'natural stops the hand');
  // B 3 stands on player third 8
  r = T.bacPlay(seq([1, 1, 1, 2, 8]));
  ok(r.player.length === 3 && r.banker.length === 2, 'banker 3 stands on 8');
}

// roulette
{
  ok(T.WHEEL.length === 37 && new Set(T.WHEEL).size === 37, 'wheel has 37 pockets');
  ok(T.RED.size === 18, '18 red numbers');
  let rtp = 0;
  for (const key of ['n17', 'red', 'black', 'odd', 'even', 'low', 'high', 'd1', 'd2', 'd3', 'c1', 'c2', 'c3']) {
    let back = 0;
    for (let n = 0; n <= 36; n++) back += T.rouMult(key, n);
    rtp = back / 37;
    ok(Math.abs(rtp - 36 / 37) < 1e-9, 'roulette bet ' + key + ' returns 97.3%');
  }
  ok(T.rouPayout({ n0: 1, red: 2 }, 0) === 36, 'zero pays straight-up, outside bets lose');
}

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
