/* Table games on table.html?g=…: Blackjack, Baccarat, Roulette. Rules maths in games/table-math.js. */
(() => {
  'use strict';
  const T = window.TableMath;
  const id = new URLSearchParams(location.search).get('g');
  const BETS = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
  const GAMES = {
    blackjack: { name: 'Blackjack 21', tagline: 'Beat the dealer to 21 · blackjack pays 3:2', accent: '#16a34a', accent2: '#facc15', music: 0.96 },
    baccarat: { name: 'Royal Baccarat', tagline: 'Player, Banker or Tie · closest to 9 wins', accent: '#0f766e', accent2: '#fbbf24', music: 0.94 },
    roulette: { name: 'Ruby Roulette', tagline: 'European wheel · single zero', accent: '#b91c1c', accent2: '#facc15', music: 1.0 },
  };
  if (!GAMES[id]) { location.replace('index.html'); return; }
  const meta = GAMES[id];
  const RULES = {
    blackjack: () => `<h3>How it plays</h3><p>Get closer to 21 than the dealer without going over. Number cards count their number, J/Q/K count 10, an Ace counts 1 or 11.</p>
      <ul><li><b>Hit</b> takes another card, <b>Stand</b> keeps your hand, <b>Double</b> doubles your bet on your first two cards and gives you exactly one more card.</li>
      <li>The dealer draws to 16 and stands on every 17.</li><li>Blackjack (Ace + 10-value card) pays 3:2, other wins pay 1:1, equal totals are a push (bet returned).</li>
      <li>Six decks, reshuffled when the shoe runs low. Splitting and insurance aren't offered.</li></ul>`,
    baccarat: () => `<h3>How it plays</h3><p>Tap Player, Banker or Tie to place chips, then <b>Deal</b>. Two hands are dealt; the one closest to 9 wins.
      Cards 2–9 count their number, Ace counts 1, 10/J/Q/K count 0, and only the last digit of the total counts (7 + 8 = 5).</p>
      <ul><li>A third card is drawn for either hand by the standard fixed rules — you never have to decide anything.</li>
      <li>Player pays 1:1, Banker pays 0.95:1, Tie pays 8:1. On a tie, Player and Banker bets are returned.</li><li>Eight decks.</li></ul>`,
    roulette: () => `<h3>How it plays</h3><p>Pick a chip value, tap the board to place chips, then <b>Spin</b>. European wheel with one zero (37 pockets).</p>
      <ul><li>Straight-up number: 35:1</li><li>Dozens (1st/2nd/3rd 12) and columns (2:1): 2:1</li><li>Red/Black, Odd/Even, 1–18/19–36: 1:1 (zero loses these)</li></ul>`,
  };
  const A = Arcade.page({ id, name: meta.name, tagline: meta.tagline, accent: meta.accent, accent2: meta.accent2, musicRate: meta.music, rules: () => RULES[id]() });
  const { $, fmt, esc } = A;
  const s = A.data.settings;
  let betIndex = Number.isInteger(s.betIndex) ? Math.min(s.betIndex, BETS.length - 1) : 3;
  const chip = () => BETS[betIndex];
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const rng = Math.random;
  let busy = false;
  const app = document.getElementById('app');
  app.classList.add('table-layout', 't-' + id);

  function frame(stageHtml, panelHtml) {
    app.innerHTML = `
      <section class="stage"><div class="felt">${stageHtml}</div><div id="message" class="message" aria-live="polite"></div><div id="recent" class="recent"></div></section>
      <aside class="panel">
        <div class="readout full">
          <div class="stat"><span>Last win</span><b id="last-win">0.00</b></div>
          <div class="stat"><span>${id === 'blackjack' ? 'Bet' : 'Chip'}</span><div class="stepper"><button id="bet-down" type="button" aria-label="Lower">−</button><b id="bet">1.00</b><button id="bet-up" type="button" aria-label="Raise">+</button></div></div>
        </div>
        ${panelHtml}
      </aside>`;
    $('bet-down').addEventListener('click', () => { if (!busy && betIndex > 0) { betIndex--; paintBet(); } });
    $('bet-up').addEventListener('click', () => { if (!busy && betIndex < BETS.length - 1) { betIndex++; paintBet(); } });
    paintBet();
  }
  function paintBet() {
    $('bet').textContent = fmt(chip());
    $('bet-down').disabled = busy || betIndex === 0;
    $('bet-up').disabled = busy || betIndex === BETS.length - 1;
    s.betIndex = betIndex; A.save();
    if (paintExtra) paintExtra();
  }
  let paintExtra = null;
  const msg = (html) => { $('message').innerHTML = html; };
  function recent(text, win) {
    const r = $('recent');
    r.insertAdjacentHTML('afterbegin', `<span class="${win ? 'w' : ''}">${esc(text)}</span>`);
    while (r.children.length > 12) r.lastChild.remove();
  }
  function payout(total, staked, detail) {
    $('last-win').textContent = fmt(total);
    if (total > 0) Wallet.add(total);
    if (total > staked) { A.sample(total >= staked * 5 ? 'jackpot' : 'coins', { maxDur: 1.6 }); if (total >= staked * 5) A.confetti(80); }
    else if (total === 0) A.sample('lose');
    A.record({ bet: staked, win: total, detail });
  }

  // ---------- 3D playing cards ----------
  function cardEl(c, up = true) {
    const el = document.createElement('div');
    el.className = 'pcard deal' + (up ? ' up' : '') + (T.isRed(c) ? ' red' : '');
    const r = T.RANKS[c.r - 1], su = T.SUITS[c.s];
    el.innerHTML = `<div class="pc-inner"><div class="pc-face pc-front"><span class="pc-c tl">${r}<i>${su}</i></span><span class="pc-big">${su}</span><span class="pc-c br">${r}<i>${su}</i></span></div><div class="pc-face pc-back"></div></div>`;
    el.setAttribute('aria-label', up ? `${r} of ${['spades', 'hearts', 'diamonds', 'clubs'][c.s]}` : 'face-down card');
    return el;
  }
  async function deal(row, c, up = true) {
    const el = cardEl(c, false);
    row.appendChild(el);
    A.sample('thock', { vol: 0.6 });
    await wait(260);
    if (up) el.classList.add('up');
    await wait(220);
    return el;
  }
  function flip(el) { el.classList.add('up'); A.sample('pop', { vol: 0.5 }); }

  // ================= BLACKJACK =================
  function blackjack() {
    frame(`
      <div class="shoe" aria-hidden="true"></div>
      <div class="hand-label">Dealer <b id="d-total"></b></div><div id="dealer" class="cards"></div>
      <div class="felt-note">BLACKJACK PAYS 3 TO 2 · DEALER STANDS ON ALL 17s</div>
      <div id="player" class="cards"></div><div class="hand-label">You <b id="p-total"></b></div>
      <div id="bet-spot" class="bet-spot"><span id="spot-amt"></span></div>`,
    `<button id="deal" class="go full" type="button">Deal</button>
     <div class="row3 full"><button id="hit" class="btn-secondary" type="button" disabled>Hit</button><button id="stand" class="btn-secondary" type="button" disabled>Stand</button><button id="double" class="btn-secondary" type="button" disabled>Double</button></div>`);
    let shoe = T.shoe(rng, 6);
    const draw = () => { if (shoe.length < 52) { shoe = T.shoe(rng, 6); msg('New shoe shuffled.'); } return shoe.pop(); };
    let round = null;
    const totalText = (cards) => { const v = T.bjValue(cards); return v.soft && v.total < 21 ? `${v.total - 10}/${v.total}` : String(v.total); };
    paintExtra = () => { $('spot-amt').textContent = fmt(round ? round.bet * (round.doubled ? 2 : 1) : chip()); };
    paintExtra();
    function controls() {
      const live = round && round.live;
      $('deal').disabled = busy || live;
      $('hit').disabled = $('stand').disabled = !live || busy;
      $('double').disabled = !live || busy || round.player.length !== 2 || Wallet.balance() < round.bet;
      paintBet();
    }
    $('deal').addEventListener('click', async () => {
      const b = chip();
      if (!(await A.needCoins(b))) return;
      Wallet.add(-b);
      busy = true;
      round = { bet: b, player: [], dealer: [], live: false, doubled: false, hole: null };
      $('dealer').replaceChildren(); $('player').replaceChildren(); $('d-total').textContent = $('p-total').textContent = '';
      $('bet-spot').classList.add('on'); A.sample('clink');
      controls(); msg('');
      round.player.push(draw()); await deal($('player'), round.player[0]);
      round.dealer.push(draw()); await deal($('dealer'), round.dealer[0]);
      round.player.push(draw()); await deal($('player'), round.player[1]);
      round.dealer.push(draw()); round.hole = await deal($('dealer'), round.dealer[1], false);
      $('p-total').textContent = totalText(round.player);
      $('d-total').textContent = totalText([round.dealer[0]]);
      busy = false;
      if (T.isBlackjack(round.player) || T.isBlackjack(round.dealer)) return finish();
      round.live = true; controls(); msg('Hit, stand or double?');
    });
    $('hit').addEventListener('click', async () => {
      busy = true; controls();
      round.player.push(draw()); await deal($('player'), round.player.at(-1));
      $('p-total').textContent = totalText(round.player);
      busy = false;
      if (T.bjValue(round.player).total >= 21) return finish();
      controls();
    });
    $('stand').addEventListener('click', () => finish());
    $('double').addEventListener('click', async () => {
      if (Wallet.balance() < round.bet) return;
      Wallet.add(-round.bet); round.doubled = true; A.sample('clink'); paintExtra();
      busy = true; controls();
      round.player.push(draw()); await deal($('player'), round.player.at(-1));
      $('p-total').textContent = totalText(round.player);
      busy = false;
      finish();
    });
    async function finish() {
      round.live = false; busy = true; controls();
      flip(round.hole); await wait(350);
      $('d-total').textContent = totalText(round.dealer);
      const pv = T.bjValue(round.player).total;
      if (pv <= 21 && !T.isBlackjack(round.player)) {
        while (T.bjValue(round.dealer).total < 17) {
          round.dealer.push(draw()); await deal($('dealer'), round.dealer.at(-1));
          $('d-total').textContent = totalText(round.dealer);
        }
      }
      const r = T.bjSettle(round.player, round.dealer, round.bet, round.doubled);
      const staked = round.bet * (round.doubled ? 2 : 1);
      const words = { blackjack: 'Blackjack! Paid 3:2', win: 'You win!', push: 'Push — bet returned', lose: 'Dealer wins', bust: 'Bust!' }[r.result];
      msg(r.pay > 0 ? `${words} <b>+${fmt(r.pay)}</b>` : words);
      $('bet-spot').classList.remove('on');
      payout(r.pay, staked, `${T.bjValue(round.player).total} vs ${T.bjValue(round.dealer).total} · ${r.result}`);
      recent(`${T.bjValue(round.player).total}–${T.bjValue(round.dealer).total}`, r.pay > staked);
      busy = false; round = null; controls();
    }
    controls();
    msg('Set your bet and press Deal.');
  }

  // ================= BACCARAT =================
  function baccarat() {
    frame(`
      <div class="shoe" aria-hidden="true"></div>
      <div class="bac-hands">
        <div class="bac-hand"><div class="hand-label">Player <b id="p-pt"></b></div><div id="b-player" class="cards"></div></div>
        <div class="bac-hand"><div class="hand-label">Banker <b id="b-pt"></b></div><div id="b-banker" class="cards"></div></div>
      </div>
      <div class="spots">
        <button class="spot" data-k="player" type="button"><span>PLAYER</span><small>1 : 1</small><b data-amt="player"></b></button>
        <button class="spot tie" data-k="tie" type="button"><span>TIE</span><small>8 : 1</small><b data-amt="tie"></b></button>
        <button class="spot" data-k="banker" type="button"><span>BANKER</span><small>0.95 : 1</small><b data-amt="banker"></b></button>
      </div>`,
    `<div class="readout full"><div class="stat"><span>Total bet</span><b id="total">0.00</b></div><div class="stat"><span>Balance after</span><b id="after">0.00</b></div></div>
     <button id="deal" class="go full" type="button">Deal</button>
     <div class="row2 full"><button id="clear" class="btn-secondary" type="button">Clear</button><button id="rebet" class="btn-secondary" type="button">Rebet</button></div>`);
    let shoe = T.shoe(rng, 8);
    const draw = () => { if (shoe.length < 20) shoe = T.shoe(rng, 8); return shoe.pop(); };
    let bets = {}, last = null;
    const total = () => Object.values(bets).reduce((a, b) => a + b, 0);
    paintExtra = () => {
      if (!$('total')) return;
      ['player', 'tie', 'banker'].forEach((k) => { const el = document.querySelector(`[data-amt="${k}"]`); el.textContent = bets[k] ? fmt(bets[k]) : ''; el.parentElement.classList.toggle('has', !!bets[k]); });
      $('total').textContent = fmt(total());
      $('after').textContent = fmt(Wallet.balance() - total());
      $('deal').disabled = busy || total() <= 0;
      $('clear').disabled = busy || total() <= 0;
      $('rebet').disabled = busy || !last;
    };
    document.querySelectorAll('.spot').forEach((b) => b.addEventListener('click', () => {
      if (busy) return;
      if (total() + chip() > Wallet.balance()) { A.needCoins(total() + chip()); return; }
      bets[b.dataset.k] = Math.round(((bets[b.dataset.k] || 0) + chip()) * 100) / 100;
      A.sample('clink'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
      paintExtra();
    }));
    $('clear').addEventListener('click', () => { bets = {}; paintExtra(); });
    $('rebet').addEventListener('click', () => { if (last) { bets = Object.assign({}, last); paintExtra(); } });
    $('deal').addEventListener('click', async () => {
      const t = total();
      if (!(await A.needCoins(t))) return;
      Wallet.add(-t); last = Object.assign({}, bets);
      busy = true; paintBet(); msg('');
      $('b-player').replaceChildren(); $('b-banker').replaceChildren(); $('p-pt').textContent = $('b-pt').textContent = '';
      document.querySelectorAll('.bac-hand').forEach((h) => h.classList.remove('won'));
      const r = T.bacPlay(draw);
      const shown = { player: [], banker: [] };
      for (const [side, i] of r.order) {
        await deal($(side === 'player' ? 'b-player' : 'b-banker'), r[side][i]);
        shown[side].push(r[side][i]);
        $(side === 'player' ? 'p-pt' : 'b-pt').textContent = T.bacPoint(shown[side]);
        if (i === 1 && shown.player.length === 2 && shown.banker.length === 2 && r.order.length > 4) await wait(450);
      }
      if (r.result !== 'tie') document.querySelectorAll('.bac-hand')[r.result === 'player' ? 0 : 1].classList.add('won');
      const pay = T.bacPayout(bets, r.result);
      const name = { player: 'Player wins', banker: 'Banker wins', tie: 'Tie' }[r.result];
      msg(`${r.natural ? 'Natural! ' : ''}${name} ${r.p}–${r.b}${pay > 0 ? ` · <b>+${fmt(pay)}</b>` : ''}`);
      payout(pay, t, `${name} ${r.p}–${r.b}`);
      recent(r.result === 'tie' ? 'T' : r.result === 'player' ? 'P' : 'B', pay > t);
      bets = {}; busy = false; paintBet();
    });
    Wallet.onChange(() => paintExtra && paintExtra());
    paintExtra();
    msg('Tap Player, Banker or Tie to place chips.');
  }

  // ================= ROULETTE =================
  function roulette() {
    const seg = 360 / 37;
    const wedge = (i) => {
      const a0 = (i - 0.5) * seg * Math.PI / 180, a1 = (i + 0.5) * seg * Math.PI / 180;
      const P = (a, r) => `${(100 + r * Math.sin(a)).toFixed(2)} ${(100 - r * Math.cos(a)).toFixed(2)}`;
      const n = T.WHEEL[i], col = { red: '#c0262d', black: '#14161c', green: '#0f8a4b' }[T.colorOf(n)];
      const ta = i * seg;
      return `<path d="M${P(a0, 96)} A96 96 0 0 1 ${P(a1, 96)} L${P(a1, 64)} A64 64 0 0 0 ${P(a0, 64)}Z" fill="${col}" stroke="#d4a64a" stroke-width=".6"/>
        <text x="100" y="15" transform="rotate(${ta.toFixed(2)} 100 100)" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fff">${n}</text>`;
    };
    const wheelSvg = `<svg viewBox="0 0 200 200" class="rw-svg"><defs><radialGradient id="rwhub" cx="40%" cy="35%"><stop offset="0" stop-color="#fde68a"/><stop offset=".6" stop-color="#b7791f"/><stop offset="1" stop-color="#5b3a0a"/></radialGradient>
      <radialGradient id="rwin" cx="50%" cy="50%"><stop offset="0" stop-color="#3b2410"/><stop offset="1" stop-color="#1a0f06"/></radialGradient></defs>
      <circle cx="100" cy="100" r="99" fill="#5b3a0a"/>${T.WHEEL.map((_, i) => wedge(i)).join('')}
      <circle cx="100" cy="100" r="64" fill="url(#rwin)"/><circle cx="100" cy="100" r="22" fill="url(#rwhub)"/>
      ${[0, 1, 2, 3].map((k) => `<rect x="97" y="40" width="6" height="40" rx="3" fill="url(#rwhub)" transform="rotate(${k * 90 + 45} 100 100)"/>`).join('')}</svg>`;
    const num = (n) => `<button class="rb n ${T.colorOf(n)}" data-k="n${n}" type="button">${n}<b data-amt="n${n}"></b></button>`;
    let grid = '';
    for (const row of [3, 2, 1]) for (let c = 0; c < 12; c++) grid += num(c * 3 + row);
    frame(`
      <div class="rw"><div class="rw-tilt"><div id="rw-rot" class="rw-rot">${wheelSvg}</div><div id="rw-ball" class="rw-ball-track"><i class="rw-ball"></i></div><div class="rw-pointer"></div></div>
        <div id="rw-result" class="rw-result" hidden></div></div>
      <div class="rboard">
        <button class="rb zero green" data-k="n0" type="button">0<b data-amt="n0"></b></button>
        <div class="rnums">${grid}</div>
        <div class="rcols">${['c3', 'c2', 'c1'].map((k) => `<button class="rb out" data-k="${k}" type="button">2:1<b data-amt="${k}"></b></button>`).join('')}</div>
        <div class="rdoz">${['d1', 'd2', 'd3'].map((k) => `<button class="rb out" data-k="${k}" type="button">${T.OUTSIDE[k].label}<b data-amt="${k}"></b></button>`).join('')}</div>
        <div class="routs">${['low', 'even', 'red', 'black', 'odd', 'high'].map((k) => `<button class="rb out ${k === 'red' ? 'red' : k === 'black' ? 'black' : ''}" data-k="${k}" type="button">${k === 'red' ? '◆ Red' : k === 'black' ? '◆ Black' : T.OUTSIDE[k].label}<b data-amt="${k}"></b></button>`).join('')}</div>
      </div>`,
    `<div class="readout full"><div class="stat"><span>Total bet</span><b id="total">0.00</b></div><div class="stat"><span>Balance after</span><b id="after">0.00</b></div></div>
     <button id="spin" class="go full" type="button">Spin</button>
     <div class="row2 full"><button id="clear" class="btn-secondary" type="button">Clear</button><button id="rebet" class="btn-secondary" type="button">Rebet</button></div>`);
    let bets = {}, last = null, rot = 0;
    const total = () => Object.values(bets).reduce((a, b) => a + b, 0);
    paintExtra = () => {
      if (!$('total')) return;
      document.querySelectorAll('[data-amt]').forEach((el) => { const v = bets[el.dataset.amt]; el.textContent = v ? (v >= 1000 ? Math.round(v / 100) / 10 + 'k' : v) : ''; el.parentElement.classList.toggle('has', !!v); });
      $('total').textContent = fmt(total());
      $('after').textContent = fmt(Wallet.balance() - total());
      $('spin').disabled = busy || total() <= 0;
      $('clear').disabled = busy || total() <= 0;
      $('rebet').disabled = busy || !last;
    };
    document.querySelectorAll('.rb').forEach((b) => b.addEventListener('click', () => {
      if (busy) return;
      if (total() + chip() > Wallet.balance()) { A.needCoins(total() + chip()); return; }
      bets[b.dataset.k] = Math.round(((bets[b.dataset.k] || 0) + chip()) * 100) / 100;
      A.sample('clink'); paintExtra();
    }));
    $('clear').addEventListener('click', () => { bets = {}; paintExtra(); });
    $('rebet').addEventListener('click', () => { if (last) { bets = Object.assign({}, last); paintExtra(); } });
    $('spin').addEventListener('click', async () => {
      const t = total();
      if (!(await A.needCoins(t))) return;
      Wallet.add(-t); last = Object.assign({}, bets);
      busy = true; paintBet(); msg('No more bets…');
      document.querySelectorAll('.rb.hit').forEach((x) => x.classList.remove('hit'));
      $('rw-result').hidden = true;
      const n = T.rouSpin(rng), idx = T.WHEEL.indexOf(n);
      // wheel turns clockwise several times and stops with pocket idx under the pointer; the ball circles the other way
      const target = -idx * seg;
      rot = rot - (rot % 360) + 360 * 5 + ((target % 360) + 360) % 360;
      $('rw-rot').style.transform = `rotate(${rot}deg)`;
      const ball = $('rw-ball');
      ball.classList.remove('spin'); void ball.offsetWidth; ball.classList.add('spin');
      A.sample('reel', { maxDur: 4 });
      for (let i = 0; i < 9; i++) setTimeout(() => A.tone(900 - i * 60, 0, 0.05, 'triangle', 0.05), 2600 + i * i * 22);
      await wait(4300);
      A.sample('thock');
      const res = $('rw-result');
      res.textContent = n; res.className = 'rw-result ' + T.colorOf(n); res.hidden = false;
      document.querySelectorAll('.rb').forEach((b) => { if (T.rouMult(b.dataset.k, n) > 0) b.classList.add('hit'); });
      const pay = T.rouPayout(bets, n);
      msg(`${n} ${T.colorOf(n).toUpperCase()}${pay > 0 ? ` · <b>+${fmt(pay)}</b>` : ''}`);
      payout(pay, t, `${n} ${T.colorOf(n)}`);
      recent(String(n), pay > t);
      $('recent').firstChild.classList.add('c-' + T.colorOf(n));
      bets = {}; busy = false; paintBet();
    });
    Wallet.onChange(() => paintExtra && paintExtra());
    paintExtra();
    msg('Pick a chip value and tap the board to bet.');
  }

  ({ blackjack, baccarat, roulette })[id]();
})();
