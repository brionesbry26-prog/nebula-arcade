/* Nebula Arcade lobby */
(() => {
  'use strict';
  const GAMES = [
    { id: 'gumdrop', name: 'Gumdrop Galaxy', url: 'play.html?g=gumdrop', badge: 'Featured', cats: ['slots'], tags: ['Line-up pays', 'Free Spins'], art: ['🪐', '🟣', '🌈'], color: '#8b5cf6' },
    { id: 'treasure', name: 'Treasure Tide', url: 'play.html?g=treasure', badge: 'New', cats: ['slots', 'new'], tags: ['Coin meter', 'Tumbles'], art: ['🗝️', '👑', '🪙'], color: '#f59e0b', max: 10000 },
    { id: 'forge', name: 'Titan Forge', url: 'play.html?g=forge', badge: 'New', cats: ['slots', 'new'], tags: ['4 multiplier levels', 'Tumbles'], art: ['🔨', '💥', '🛡️'], color: '#f97316', max: 20000 },
    { id: 'harvest', name: 'Harvest Haul', url: 'play.html?g=harvest', badge: 'New', cats: ['slots', 'new', 'hold'], tags: ['Money respins', 'Add · Multiply · Collect'], art: ['💵', '🚜', '🌽'], color: '#65a30d', max: 10000 },
    { id: 'bounty', name: 'Bounty Canyon', url: 'play.html?g=bounty', badge: 'New', cats: ['slots', 'new'], tags: ['Gold frames', 'x1024 multiplier'], art: ['💰', '🤠', '🌵'], color: '#b45309', max: 20000 },
    { id: 'lantern', name: 'Lantern Nights', url: 'play.html?g=lantern', badge: 'New', cats: ['slots', 'new'], tags: ['Lantern doubling', 'x1024 multiplier'], art: ['🏮', '🐉', '🎆'], color: '#e11d48', max: 20000 },
    { id: 'blackjack', name: 'Blackjack 21', url: 'table.html?g=blackjack', badge: 'New', cats: ['table', 'new'], tags: ['Hit · Stand · Double', 'Blackjack pays 3:2'], art: ['🂡', '♠️', '♥️'], color: '#1f2937' },
    { id: 'baccarat', name: 'Royal Baccarat', url: 'table.html?g=baccarat', badge: 'New', cats: ['table', 'new'], tags: ['Player · Banker · Tie', 'Classic rules'], art: ['🃏', '♦️', '♣️'], color: '#0f766e' },
    { id: 'roulette', name: 'Ruby Roulette', url: 'table.html?g=roulette', badge: 'New', cats: ['table', 'new'], tags: ['European wheel', 'Inside & outside bets'], art: ['🎡', '🔴', '⚫'], color: '#b91c1c' },
    { id: 'clover', name: 'Lucky Clover', url: 'play.html?g=clover', badge: 'New', cats: ['slots', 'new'], tags: ['20 lines', 'Sticky wilds'], art: ['🍀', '💰', '🌈'], color: '#22c55e' },
    { id: 'scroll', name: 'Sun Scroll', url: 'play.html?g=scroll', badge: 'New', cats: ['slots', 'new'], tags: ['10 lines', 'Expanding symbol'], art: ['📜', '🗿', '☀️'], color: '#f59e0b' },
    { id: 'pearls', name: 'Dragon Pearls', url: 'play.html?g=pearls', badge: 'New', cats: ['slots', 'new', 'hold'], tags: ['Hold & respin', '4 jackpots'], art: ['🐉', '🔴', '🏮'], color: '#ef4444' },
    { id: 'trail', name: 'Dusty Trail', url: 'play.html?g=trail', badge: 'New', cats: ['slots', 'new'], tags: ['Walking wilds', 'Respins'], art: ['🤠', '⭐', '🌵'], color: '#d97706' },
    { id: 'mine', name: 'Mystery Mine', url: 'play.html?g=mine', badge: 'New', cats: ['slots', 'new'], tags: ['243 ways', 'Mystery boxes'], art: ['📦', '💎', '⛏️'], color: '#a78bfa' },
    { id: 'aurora', name: 'Arctic Aurora', url: 'play.html?g=aurora', badge: 'New', cats: ['slots', 'new'], tags: ['1,024 ways', 'Multiplier wilds'], art: ['🌌', '🐋', '❄️'], color: '#22d3ee' },
    { id: 'bloom', name: 'Jungle Bloom', url: 'play.html?g=bloom', badge: 'New', cats: ['slots', 'new'], tags: ['Cluster pays', 'Cascade multiplier'], art: ['🦜', '🌺', '🐯'], color: '#16a34a' },
    { id: 'storm', name: 'Storm Striker', url: 'play.html?g=storm', badge: 'New', cats: ['slots', 'new'], tags: ['25 lines', 'Lightning multipliers'], art: ['⚡', '🌩️', '🌪️'], color: '#6366f1' },
    { id: 'carnival', name: 'Carnival Wheel', url: 'play.html?g=carnival', badge: 'New', cats: ['slots', 'new'], tags: ['20 lines', 'Prize wheel'], art: ['🎡', '🎈', '🎟️'], color: '#ec4899' },
    { id: 'rails', name: 'Gold Rush Rails', url: 'play.html?g=rails', badge: 'New', cats: ['slots', 'new'], tags: ['Coin collector', 'Free Spins'], art: ['🚂', '🧲', '🪙'], color: '#eab308' },
    { id: 'retro', name: 'Retro Sevens', url: 'play.html?g=retro', badge: 'New', cats: ['slots', 'new', 'classic'], tags: ['Classic 3×3', 'Multiplier reel'], art: ['7️⃣', '🎰', '🍒'], color: '#dc2626' },
    { id: 'pirate', name: 'Pirate Cove', url: 'play.html?g=pirate', badge: 'New', cats: ['slots', 'new'], tags: ['20 lines', 'Wild reels'], art: ['⛵', '☠️', '🦜'], color: '#0ea5e9' },
    { id: 'starburst', name: 'Star Scatter', url: 'play.html?g=starburst', badge: 'New', cats: ['slots', 'new'], tags: ['Pays anywhere', 'Scatter respin'], art: ['☄️', '🌟', '🪐'], color: '#8b5cf6' },
    { id: 'twins', name: 'Twin Gems', url: 'play.html?g=twins', badge: 'New', cats: ['slots', 'new'], tags: ['243 ways', 'Twin reels'], art: ['💍', '♦️', '🔷'], color: '#ec4899' },
    { id: 'orbit', name: 'Orbit Orbs', url: 'play.html?g=orbit', badge: 'New', cats: ['slots', 'new'], tags: ['Pays anywhere', 'Orb multipliers'], art: ['🔮', '🪐', '🌍'], color: '#06b6d4' },
    { id: 'mines', name: 'Gem Mines', url: 'arcade.html?g=mines', badge: 'New', cats: ['arcade', 'new'], tags: ['Pick tiles', 'Cash out any time'], art: ['💎', '💣', '⛏️'], color: '#10b981' },
    { id: 'keno', name: 'Cosmic Keno', url: 'arcade.html?g=keno', badge: 'New', cats: ['arcade', 'new'], tags: ['Pick 1–10', '10 balls drawn'], art: ['🎱', '🔢', '✨'], color: '#6366f1' },
    { id: 'lwheel', name: 'Lucky Wheel', url: 'arcade.html?g=wheel', badge: 'New', cats: ['arcade', 'new'], tags: ['Spin to win', '3 risk levels'], art: ['🎯', '🎡', '⭐'], color: '#ec4899' },
    { id: 'scratch', name: 'Scratch Star', url: 'arcade.html?g=scratch', badge: 'New', cats: ['arcade', 'new'], tags: ['Scratch card', 'Match 3'], art: ['🎫', '🪙', '⭐'], color: '#f59e0b' },
    { id: 'dice', name: 'Neon Dice', url: 'arcade.html?g=dice', badge: 'New', cats: ['arcade', 'new'], tags: ['Over or under', 'Pick your odds'], art: ['🎲', '📈', '✨'], color: '#06b6d4' },
    { id: 'plinko', name: 'Meteor Plinko', url: 'plinko.html', cats: ['arcade'], tags: ['Drop & bounce', '3 risk levels'], art: ['☄️', '⚪', '🎯'], color: '#f97316' },
    { id: 'hilo', name: 'Comet Hi-Lo', url: 'hilo.html', cats: ['arcade'], tags: ['Cards', 'Cash out any time'], art: ['🃏', '⬆️', '⬇️'], color: '#ef4444' },
    { id: 'comet', name: 'Comet Cherries', url: 'play.html?g=comet', cats: ['slots'], tags: ['20 lines', 'Framed wilds'], art: ['🍒', '☄️', '⭐'], color: '#f43f5e' },
    { id: 'frosty', name: 'Frosty Fortune', url: 'play.html?g=frosty', cats: ['slots'], tags: ['Expanding wilds', '2 modes'], art: ['❄️', '🐻‍❄️', '🏔️'], color: '#38bdf8' },
    { id: 'mochi', name: 'Moonlit Mochi', url: 'play.html?g=mochi', cats: ['slots'], tags: ['Pays anywhere', 'Lantern multipliers'], art: ['🍡', '🏮', '🌕'], color: '#fb923c' },
    { id: 'reef', name: 'Pixel Reef', url: 'play.html?g=reef', cats: ['slots'], tags: ['Cluster pays', 'Coral Spots'], art: ['🐠', '🐙', '🪸'], color: '#14b8a6' },
    { id: 'nectar', name: 'Neon Nectar', url: 'play.html?g=nectar', cats: ['slots', 'classic'], tags: ['Classic 3×3', 'Nectar Meter'], art: ['🍹', '🍸', '7️⃣'], color: '#a3e635' },
    { id: 'volcano', name: 'Volcano Vault', url: 'play.html?g=volcano', cats: ['slots', 'hold'], tags: ['Hold & respin', 'Jackpots'], art: ['🌋', '🪙', '💎'], color: '#ef4444' },
    { id: 'garden', name: 'Cloud Garden', url: 'play.html?g=garden', cats: ['slots'], tags: ['Shifting ways', 'Climbing multiplier'], art: ['🌻', '🌈', '☁️'], color: '#4ade80' },
  ];
  const TITLES = { all: 'All games', slots: 'Slots', table: 'Table games', arcade: 'Arcade', hold: 'Hold & Win', classic: 'Classic', new: 'New' };
  const state = { cat: 'all', q: '' };
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function card(g) {
    return `<a class="game-card" href="${g.url}" style="--c:${g.color}">
      <div class="thumb" aria-hidden="true">${window.Mascot ? `<span class="t0 tm">${Mascot.svg(g.id)}</span>` : `<span class="t0">${g.art[0]}</span>`}<span class="t1">${g.art[1]}</span><span class="t2">${g.art[2]}</span>${g.badge ? `<span class="gbadge">${esc(g.badge)}</span>` : ''}${g.max ? `<span class="gmax">${g.max.toLocaleString('en-US')}×</span>` : ''}</div>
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
