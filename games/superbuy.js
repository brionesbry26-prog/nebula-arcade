/*
 * Adds a Super Buy to any slot engine that only has a normal buy.
 * Super Buy = the same bonus as the normal buy, but every win in it is doubled, at twice the price
 * (so the average return stays the same). Engines that already have a super/premium buy are left alone.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ArcadeSuperBuy = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const X = 2;
  const hasSuper = (list) => list.some((b) => b.super || b.id === 'super' || b.id === 'premium');

  function ensure(G) {
    if (!G || G.__superBuy || !G.buys) return G;
    const probe = G.buys({});
    if (!probe.length || hasSuper(probe)) return G;
    G.__superBuy = true;
    const { buys, buy, startFeature, featureSpin, rules } = G;
    G.buys = function (ctx) {
      const list = buys.call(G, ctx);
      const first = list[0];
      return list.concat({ id: 'super', super: true, label: 'Super Buy', cost: Math.round(first.cost * X), icon: '💎', disabled: first.disabled,
        desc: `${first.desc} In the Super version every win is doubled (× ${X}).` });
    };
    G.buy = function (id, ctx) {
      if (id !== 'super') return buy.call(G, id, ctx);
      const res = buy.call(G, buys.call(G, ctx)[0].id, ctx);
      if (res.award) res.award = Object.assign({}, res.award, { super: true, tier: 'super', title: 'SUPER ' + res.award.title, sub: `Every win × ${X}` });
      return res;
    };
    G.startFeature = function (award, ctx) {
      const s = startFeature.call(G, award, ctx);
      if (award && award.super) { s.superX = X; s.label = 'Super ' + (s.label || 'Free Spins'); }
      return s;
    };
    G.featureSpin = function (s, ctx) {
      const res = featureSpin.call(G, s, ctx);
      if (s.superX && res.totalWin > 0) {
        const base = res.totalWin;
        res.totalWin = Math.round(base * s.superX * 100) / 100;
        res.events.push({ t: 'multiply', base, mult: s.superX, result: res.totalWin });
      }
      return res;
    };
    G.rules = function (fmt, bet, ctx) {
      const first = buys.call(G, ctx || {})[0];
      return rules.call(G, fmt, bet, ctx) + `<h3>Super Buy — ${Math.round(first.cost * X)}× bet</h3><p>The same bonus as “${first.label}”, but every win in it is multiplied by ${X}.</p>`;
    };
    return G;
  }
  return { ensure, X };
});
