/*
 * Game mascots — an original 3D-style character for every game, drawn as SVG (no image files).
 * Mascot.svg(id)            → SVG markup for that game's character
 * Mascot.mount(el, id)      → puts the character in el and returns { react(mood) }
 *   moods: 'idle' | 'win' | 'big' | 'bonus' | 'lose'
 */
(function () {
  'use strict';
  // [body colour, belly/accent colour, headwear emoji, eye style, name]
  const CAST = {
    gumdrop: ['#8b5cf6', '#f0abfc', '🪐', 'round', 'Gummo'], comet: ['#f43f5e', '#fecdd3', '🍒', 'happy', 'Cherry Comet'],
    frosty: ['#38bdf8', '#e0f2fe', '🧣', 'sleepy', 'Frostbite'], mochi: ['#fb923c', '#ffedd5', '🏮', 'happy', 'Momo'],
    reef: ['#14b8a6', '#ccfbf1', '🐚', 'round', 'Coral'], nectar: ['#a3e635', '#ecfccb', '🍹', 'wink', 'Zesty'],
    volcano: ['#ef4444', '#fed7aa', '🌋', 'brave', 'Magma'], garden: ['#4ade80', '#fef9c3', '🌻', 'happy', 'Sprout'],
    clover: ['#22c55e', '#dcfce7', '🎩', 'wink', 'Lucky'], scroll: ['#f59e0b', '#fef3c7', '👑', 'brave', 'Sunny Ra'],
    pearls: ['#dc2626', '#fde68a', '🐉', 'brave', 'Pearl Dragon'], trail: ['#d97706', '#fed7aa', '🤠', 'brave', 'Dusty'],
    mine: ['#a78bfa', '#ede9fe', '⛑️', 'round', 'Digger'], aurora: ['#22d3ee', '#cffafe', '❄️', 'sleepy', 'Aurora'],
    bloom: ['#16a34a', '#fbcfe8', '🌺', 'happy', 'Bloom'], storm: ['#6366f1', '#e0e7ff', '⚡', 'brave', 'Volt'],
    carnival: ['#ec4899', '#fde68a', '🎪', 'wink', 'Bingo'], rails: ['#eab308', '#fef9c3', '🚂', 'happy', 'Nugget'],
    retro: ['#dc2626', '#fee2e2', '🎰', 'round', 'Seven'], pirate: ['#0ea5e9', '#e0f2fe', '🏴‍☠️', 'brave', 'Cap'],
    starburst: ['#8b5cf6', '#ddd6fe', '🌟', 'round', 'Nova'], twins: ['#ec4899', '#dbeafe', '💍', 'happy', 'Gemmy'],
    orbit: ['#06b6d4', '#fbcfe8', '🛸', 'round', 'Orbi'], treasure: ['#f59e0b', '#fef3c7', '🗝️', 'wink', 'Goldie'],
    forge: ['#f97316', '#e5e7eb', '🔨', 'brave', 'Titan'], harvest: ['#65a30d', '#fef9c3', '👒', 'happy', 'Farmer Fay'],
    bounty: ['#b45309', '#fde68a', '🤠', 'brave', 'Marshal'], lantern: ['#e11d48', '#ffe4e6', '🎐', 'sleepy', 'Lumi'],
    plinko: ['#f97316', '#ffedd5', '☄️', 'round', 'Bounce'], hilo: ['#ef4444', '#fee2e2', '🃏', 'wink', 'Ace'],
    mines: ['#10b981', '#d1fae5', '⛏️', 'brave', 'Gemma'], keno: ['#6366f1', '#e0e7ff', '🎱', 'round', 'Lotto'],
    wheel: ['#ec4899', '#fce7f3', '🎯', 'happy', 'Spinny'], lwheel: ['#ec4899', '#fce7f3', '🎯', 'happy', 'Spinny'],
    scratch: ['#f59e0b', '#fef3c7', '🎫', 'wink', 'Scratchy'], dice: ['#06b6d4', '#cffafe', '🎲', 'round', 'Dicey'],
    baccarat: ['#0f766e', '#ccfbf1', '🎩', 'brave', 'Monsieur B'], blackjack: ['#1f2937', '#e5e7eb', '🕶️', 'brave', 'Jack'],
    roulette: ['#b91c1c', '#fee2e2', '🌹', 'wink', 'Rosa'],
  };
  const DEFAULT = ['#7c5cff', '#ede9fe', '⭐', 'round', 'Neo'];
  const shade = (hex, f) => {
    const n = parseInt(hex.slice(1), 16);
    const ch = (v) => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f))));
    return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => ch(v).toString(16).padStart(2, '0')).join('');
  };
  let uid = 0;

  function eyes(style) {
    const pupil = (x) => `<circle cx="${x}" cy="94" r="7" fill="#111827"/><circle cx="${x + 2.5}" cy="91" r="2.6" fill="#fff"/>`;
    const white = (x) => `<ellipse cx="${x}" cy="94" rx="12" ry="13" fill="#fff"/>`;
    const lid = (x) => `<rect class="m-lid" x="${x - 13}" y="80" width="26" height="28" rx="12" fill="currentColor"/>`;
    if (style === 'happy') return [76, 124].map((x) => `<path d="M${x - 11} 97 Q${x} 82 ${x + 11} 97" stroke="#111827" stroke-width="6" fill="none" stroke-linecap="round"/>`).join('');
    if (style === 'sleepy') return [76, 124].map((x) => `${white(x)}${pupil(x)}<path d="M${x - 13} 90 Q${x} 84 ${x + 13} 90 L${x + 13} 80 L${x - 13} 80Z" fill="currentColor"/>${lid(x)}`).join('');
    if (style === 'wink') return `${white(76)}${pupil(76)}${lid(76)}<path d="M113 96 Q124 86 135 96" stroke="#111827" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    if (style === 'brave') return [76, 124].map((x, i) => `${white(x)}${pupil(x)}${lid(x)}<path d="M${x - 14} ${i ? 76 : 80} L${x + 14} ${i ? 80 : 76}" stroke="#111827" stroke-width="5" stroke-linecap="round"/>`).join('');
    return [76, 124].map((x) => `${white(x)}${pupil(x)}${lid(x)}`).join('');
  }

  function svg(id) {
    const [body, belly, hat, eyeStyle, name] = CAST[id] || DEFAULT;
    const k = 'm' + uid++;
    return `<svg class="mascot-svg" viewBox="0 0 200 230" role="img" aria-label="${name}, the ${id} mascot" style="color:${body}">
      <defs>
        <radialGradient id="${k}b" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="${shade(body, 0.45)}"/><stop offset="0.55" stop-color="${body}"/><stop offset="1" stop-color="${shade(body, -0.45)}"/></radialGradient>
        <radialGradient id="${k}y" cx="45%" cy="35%" r="70%"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${belly}"/></radialGradient>
        <radialGradient id="${k}s" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="rgba(0,0,0,.45)"/><stop offset="1" stop-color="rgba(0,0,0,0)"/></radialGradient>
      </defs>
      <ellipse class="m-shadow" cx="100" cy="214" rx="58" ry="11" fill="url(#${k}s)"/>
      <g class="m-body">
        <ellipse cx="44" cy="150" rx="15" ry="22" fill="url(#${k}b)" class="m-arm m-arm-l"/>
        <ellipse cx="156" cy="150" rx="15" ry="22" fill="url(#${k}b)" class="m-arm m-arm-r"/>
        <ellipse cx="72" cy="200" rx="20" ry="12" fill="${shade(body, -0.35)}"/>
        <ellipse cx="128" cy="200" rx="20" ry="12" fill="${shade(body, -0.35)}"/>
        <path d="M100 40 C150 40 170 80 170 128 C170 180 140 205 100 205 C60 205 30 180 30 128 C30 80 50 40 100 40Z" fill="url(#${k}b)"/>
        <ellipse cx="100" cy="158" rx="44" ry="38" fill="url(#${k}y)" opacity=".92"/>
        <ellipse cx="70" cy="62" rx="22" ry="11" fill="#fff" opacity=".35" transform="rotate(-25 70 62)"/>
        <g class="m-face">
          ${eyes(eyeStyle)}
          <ellipse cx="58" cy="116" rx="10" ry="6" fill="#fb7185" opacity=".55"/>
          <ellipse cx="142" cy="116" rx="10" ry="6" fill="#fb7185" opacity=".55"/>
          <path class="m-mouth" d="M84 118 Q100 134 116 118" stroke="#111827" stroke-width="5" fill="none" stroke-linecap="round"/>
          <ellipse class="m-mouth-open" cx="100" cy="124" rx="11" ry="9" fill="#7f1d1d"/>
        </g>
        <text class="m-hat" x="100" y="46" font-size="58" text-anchor="middle" dominant-baseline="middle">${hat}</text>
      </g>
    </svg>`;
  }

  function mount(el, id) {
    el.classList.add('mascot');
    el.innerHTML = svg(id);
    let t = null;
    return {
      react(mood) {
        el.classList.remove('m-win', 'm-big', 'm-bonus', 'm-lose');
        void el.offsetWidth;
        if (mood && mood !== 'idle') el.classList.add('m-' + mood);
        clearTimeout(t);
        t = setTimeout(() => el.classList.remove('m-win', 'm-big', 'm-bonus', 'm-lose'), mood === 'bonus' ? 2600 : 1600);
      },
    };
  }

  const name = (id) => (CAST[id] || DEFAULT)[4];
  window.Mascot = { svg, mount, name, CAST };
})();
