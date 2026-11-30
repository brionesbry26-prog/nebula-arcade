/* Comet Hi-Lo — page logic. Maths in games/hilo.js. */
(() => {
  'use strict';
  const H = window.HiLoMath;
  const A = Arcade.page({
    id: 'hilo', name: 'Comet Hi-Lo', tagline: 'Higher or lower? Cash out whenever you like', accent: '#ef4444', accent2: '#facc15', musicRate: 0.98,
    rules: () => `
      <h3>How it plays</h3><p>Press <b>Start</b> to pay your bet and draw a card. Guess whether the next card will be <b>higher or the same</b>, or <b>lower or the same</b>.
      Each right guess multiplies your round; each button shows its chance and its multiplier. A wrong guess ends the round and the bet is lost.</p>
      <h3>Cash out</h3><p>After at least one right guess, press <b>Cash out</b> to collect bet × round multiplier. A round stops automatically at ×${H.MAX_MULT.toLocaleString()}.</p>
      <h3>Skips</h3><p>You can skip up to 3 cards per round without guessing. Skipping never changes your multiplier.</p>
      <h3>The cards</h3><p>Ace is low (1) and King is high (13). Every card is equally likely and the deck never runs out. Each guess returns about ${Math.round(H.TARGET * 100)}% on average.</p>
      <h3>Keys</h3><p>↑ higher · ↓ lower · S skip · Enter start or cash out. An unfinished round is saved and waits for you.</p>`,
  });
  const { $, fmt } = A;
  const BETS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
  const s = A.data.settings;
  const st = { betIndex: Number.isInteger(s.betIndex) ? s.betIndex : 3, round: A.data.round || null, busy: false };
  const bet = () => (st.round ? st.round.bet : BETS[st.betIndex]);
  const potential = () => (st.round ? Math.round(st.round.bet * st.round.mult * 100) / 100 : 0);

  function cardHtml(c) {
    return `<span class="corner tl">${c.label}<br>${c.suit}</span><span class="big">${c.suit}</span><span class="corner br">${c.label}<br>${c.suit}</span>`;
  }
  function showCard(c) {
    const f = $('front');
    f.className = 'face front' + (c.red ? ' red' : '');
    f.innerHTML = cardHtml(c);
  }
  async function flipTo(c) {
    const pc = $('pcard');
    pc.classList.add('flip');
    await new Promise((r) => setTimeout(r, 230));
    showCard(c);
    pc.classList.remove('flip');
    A.tone(520, 0, 0.06, 'sine', 0.06);
    await new Promise((r) => setTimeout(r, 300));
  }
  function trail() {
    $('trail').innerHTML = st.round ? st.round.trail.map((c) => `<span class="mini ${c.red ? 'red' : ''} ${c.lose ? 'lose' : ''}">${c.label}${c.suit}</span>`).join('') : '';
  }

  function paint() {
    const r = st.round;
    $('bet').textContent = fmt(BETS[st.betIndex]);
    $('bet-down').disabled = !!r || st.betIndex === 0;
    $('bet-up').disabled = !!r || st.betIndex === BETS.length - 1;
    $('mult').textContent = '×' + (r ? r.mult.toFixed(2) : '1.00');
    $('potential').textContent = fmt(potential());
    for (const dir of ['hi', 'lo']) {
      const b = $(dir);
      if (!r) { b.disabled = true; $(dir + '-odds').textContent = '—'; $(dir + '-pay').textContent = ''; continue; }
      const p = H.chance(r.card.rank, dir), m = H.payout(r.card.rank, dir);
      b.disabled = st.busy || m === 0;
      $(dir + '-odds').textContent = Math.round(p * 100) + '% chance';
      $(dir + '-pay').textContent = m ? '×' + m.toFixed(2) : 'no gain';
    }
    const go = $('start');
    go.classList.toggle('cashout', !!r && r.guesses > 0);
    if (!r) { go.textContent = 'Start'; go.disabled = st.busy; }
    else if (r.guesses === 0) { go.textContent = 'Make a guess'; go.disabled = true; }
    else { go.textContent = 'Cash out ' + fmt(potential()); go.disabled = st.busy; }
    $('skip').disabled = !r || st.busy || r.skips <= 0;
    $('skip').textContent = r ? `Skip card (${r.skips})` : 'Skip card';
    $('best').textContent = 'Best ×' + (A.data.best || 1).toFixed(2);
    s.betIndex = st.betIndex;
    A.data.round = st.round;
    A.save();
  }

  async function start() {
    if (st.busy) return;
    if (st.round) return cashOut();
    const b = BETS[st.betIndex];
    if (!(await A.needCoins(b))) return;
    Wallet.add(-b);
    st.busy = true;
    const card = H.draw();
    st.round = { bet: b, mult: 1, guesses: 0, skips: 3, card, trail: [card] };
    paint();
    await flipTo(card);
    $('message').textContent = 'Higher or lower?';
    st.busy = false;
    trail();
    paint();
  }

  async function guess(dir) {
    const r = st.round;
    if (!r || st.busy) return;
    const m = H.payout(r.card.rank, dir);
    if (!m) return;
    st.busy = true;
    paint();
    const next = H.draw();
    await flipTo(next);
    if (H.wins(r.card.rank, next.rank, dir)) {
      r.mult = Math.min(H.MAX_MULT, Math.round(r.mult * m * 100) / 100);
      r.guesses++;
      r.card = next;
      r.trail.push(next);
      A.tone(660 + Math.min(r.guesses, 10) * 40, 0, 0.12, 'triangle', 0.1);
      $('message').innerHTML = `Right! Round is now <b>×${r.mult.toFixed(2)}</b>`;
      st.busy = false;
      trail();
      paint();
      if (r.mult >= H.MAX_MULT) await cashOut();
    } else {
      r.trail.push(Object.assign({}, next, { lose: true }));
      trail();
      $('pcard').parentElement.classList.remove('shake');
      void $('pcard').offsetWidth;
      $('pcard').parentElement.classList.add('shake');
      A.tone(180, 0, 0.3, 'sawtooth', 0.08);
      $('message').innerHTML = `${next.label}${next.suit} — not this time. The round is over.`;
      A.record({ bet: r.bet, win: 0, detail: `Lost after ${r.guesses} right guess${r.guesses === 1 ? '' : 'es'}` });
      $('last-win').textContent = fmt(0);
      st.round = null;
      st.busy = false;
      paint();
    }
  }

  async function skip() {
    const r = st.round;
    if (!r || st.busy || r.skips <= 0) return;
    st.busy = true;
    r.skips--;
    const next = H.draw();
    await flipTo(next);
    r.card = next;
    r.trail.push(next);
    st.busy = false;
    trail();
    paint();
  }

  async function cashOut() {
    const r = st.round;
    if (!r || r.guesses === 0 || st.busy) return;
    const win = potential();
    Wallet.add(win);
    if (r.mult >= 10) { A.sample('jackpot', { vol: 0.8 }); A.confetti(50); } else A.sample('coins', { vol: 0.7, maxDur: 1.6 });
    A.data.best = Math.max(A.data.best || 1, r.mult);
    A.record({ bet: r.bet, win, detail: `Cashed out at ×${r.mult.toFixed(2)} (${r.guesses} right)` });
    $('last-win').textContent = fmt(win);
    $('message').innerHTML = `Cashed out <b>${fmt(win)}</b> at ×${r.mult.toFixed(2)}`;
    st.round = null;
    paint();
  }

  $('start').addEventListener('click', start);
  $('hi').addEventListener('click', () => guess('hi'));
  $('lo').addEventListener('click', () => guess('lo'));
  $('skip').addEventListener('click', skip);
  $('bet-down').addEventListener('click', () => { if (!st.round && st.betIndex > 0) { st.betIndex--; paint(); } });
  $('bet-up').addEventListener('click', () => { if (!st.round && st.betIndex < BETS.length - 1) { st.betIndex++; paint(); } });
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowUp') { e.preventDefault(); guess('hi'); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); guess('lo'); }
    else if (e.key === 'Enter') { e.preventDefault(); start(); }
    else if (e.key.toLowerCase() === 's') skip();
  });

  if (st.round) {
    // an unfinished round from last time
    showCard(st.round.card);
    $('pcard').classList.remove('flip');
    $('message').textContent = 'Welcome back — your round is still going.';
    trail();
  }
  paint();
  window.__hilo = { st, guess, start, cashOut };
})();
