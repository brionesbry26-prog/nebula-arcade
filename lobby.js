/* Nebula Arcade lobby */
(() => {
  'use strict';
  const GAMES = [
    { id: 'gumdrop', name: 'Gumdrop Galaxy', url: 'play.html?g=gumdrop', badge: 'Featured', cats: ['slots', 'new'], tags: ['Line-up pays', 'Free Spins'], art: ['🪐', '🟣', '🌈'], color: '#8b5cf6' },
    { id: 'plinko', name: 'Meteor Plinko', url: 'plinko.html', badge: 'New', cats: ['arcade', 'new'], tags: ['Drop & bounce', '3 risk levels'], art: ['☄️', '⚪', '🎯'], color: '#f97316' },
    { id: 'hilo', name: 'Comet Hi-Lo', url: 'hilo.html', badge: 'New', cats: ['arcade', 'new'], tags: ['Cards', 'Cash out any time'], art: ['🃏', '⬆️', '⬇️'], color: '#ef4444' },
    { id: 'comet', name: 'Comet Cherries', url: 'play.html?g=comet', cats: ['slots'], tags: ['20 lines', 'Framed wilds'], art: ['🍒', '☄️', '⭐'], color: '#f43f5e' },
    { id: 'frosty', name: 'Frosty Fortune', url: 'play.html?g=frosty', cats: ['slots'], tags: ['Expanding wilds', '2 modes'], art: ['❄️', '🐻‍❄️', '🏔️'], color: '#38bdf8' },
    { id: 'mochi', name: 'Moonlit Mochi', url: 'play.html?g=mochi', cats: ['slots'], tags: ['Pays anywhere', 'Lantern multipliers'], art: ['🍡', '🏮', '🌕'], color: '#fb923c' },
    { id: 'reef', name: 'Pixel Reef', url: 'play.html?g=reef', cats: ['slots'], tags: ['Cluster pays', 'Coral Spots'], art: ['🐠', '🐙', '🪸'], color: '#14b8a6' },
    { id: 'nectar', name: 'Neon Nectar', url: 'play.html?g=nectar', cats: ['slots'], tags: ['Classic 3×3', 'Nectar Meter'], art: ['🍹', '🍸', '7️⃣'], color: '#a3e635' },
    { id: 'volcano', name: 'Volcano Vault', url: 'play.html?g=volcano', cats: ['slots'], tags: ['Hold & respin', 'Jackpots'], art: ['🌋', '🪙', '💎'], color: '#ef4444' },
    { id: 'garden', name: 'Cloud Garden', url: 'play.html?g=garden', cats: ['slots'], tags: ['Shifting ways', 'Climbing multiplier'], art: ['🌻', '🌈', '☁️'], color: '#4ade80' },
  ];
  const TITLES = { all: 'All games', slots: 'Slots', arcade: 'Arcade', new: 'New' };
  const state = { cat: 'all', q: '' };
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function card(g) {
    return `<a class="game-card" href="${g.url}" style="--c:${g.color}">
      <div class="thumb" aria-hidden="true"><span class="t0">${g.art[0]}</span><span class="t1">${g.art[1]}</span><span class="t2">${g.art[2]}</span>${g.badge ? `<span class="gbadge">${esc(g.badge)}</span>` : ''}</div>
      <div class="info"><h3>${esc(g.name)}</h3><div class="chips">${g.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div></div>
      <span class="play" aria-hidden="true">▶</span>
    </a>`;
  }
  function render() {
    const q = state.q.trim().toLowerCase();
    const list = GAMES.filter((g) => (state.cat === 'all' || g.cats.includes(state.cat)) && (!q || (g.name + ' ' + g.tags.join(' ')).toLowerCase().includes(q)));
    $('games').innerHTML = list.map(card).join('');
    $('empty').hidden = list.length > 0;
    $('grid-title').textContent = q ? `Results for “${state.q.trim()}”` : TITLES[state.cat];
  }
  document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => {
    state.cat = b.dataset.cat;
    document.querySelectorAll('.tab').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    render();
  }));
  ['search', 'search-m'].forEach((id) => $(id).addEventListener('input', (e) => {
    state.q = e.target.value;
    render();
  }));

  Wallet.mountBalance($('nav-balance'));
  const addCoins = () => Wallet.openDeposit();
  $('nav-deposit').addEventListener('click', addCoins);
  $('hero-deposit').addEventListener('click', addCoins);

  render();
})();
