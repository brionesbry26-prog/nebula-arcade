/*
 * Visual effects art for the slot screen, all drawn in code (SVG + CSS, arcade/fx.css):
 *  FX.orb(mult)        3D multiplier orb; colour and style change with the size of the multiplier
 *  FX.burst(x, y, m)   shockwave rings + shards at a screen point
 *  FX.tier(v)          'm1'…'m5' for a multiplier value; FX.badgeTier(text) for symbol badges
 *  FX.emblem(kind)     emblem art for bonus / win cards:
 *                      freespins, mega, super, lock, retrigger, summary, bigwin, megawin, epicwin
 *  FX.cardBurst(kind)  particles that fly out behind a card
 */
(function () {
  'use strict';
  let uid = 0;
  const tier = (v) => { v = Number(v) || 0; return v >= 100 ? 'm5' : v >= 25 ? 'm4' : v >= 10 ? 'm3' : v >= 5 ? 'm2' : 'm1'; };
  const PALETTE = {
    m1: ['#bbf7d0', '#22c55e', '#14532d'], m2: ['#bae6fd', '#0ea5e9', '#0c4a6e'], m3: ['#e9d5ff', '#a855f7', '#4c1d95'],
    m4: ['#fecaca', '#ef4444', '#7f1d1d'], m5: ['#fef9c3', '#f59e0b', '#78350f'],
  };
  const colors = (v) => { const p = PALETTE[tier(v)]; return [p[0], p[1], '#ffffff', '#fde68a']; };
  function badgeTier(text) {
    const t = String(text);
    if (/^x\d/i.test(t)) return tier(parseFloat(t.slice(1)));
    if (/^\d+(\.\d+)?×$/.test(t)) return 'coin';
    if (/^(MINI|MINOR|MAJOR|GRAND)/i.test(t)) return 'jp';
    return 'plain';
  }

  function orb(m) {
    const t = tier(m);
    const len = String(m).length;
    return `<div class="orb ${t}" style="--len:${len}">
      <i class="orb-rays"></i><i class="orb-ring"></i><i class="orb-ring r2"></i><i class="orb-ring r3"></i>
      <span class="orb-ball"><i class="orb-shine"></i><b>x${m}</b></span>
      ${t === 'm4' || t === 'm5' ? '<i class="orb-flame"></i>' : ''}
    </div>`;
  }

  function layer() {
    let l = document.getElementById('fx-layer');
    if (!l) { l = document.createElement('div'); l.id = 'fx-layer'; l.className = 'fx-layer'; l.setAttribute('aria-hidden', 'true'); document.body.appendChild(l); }
    return l;
  }
  function burst(x, y, m) {
    const t = tier(m), p = PALETTE[t];
    const b = document.createElement('div');
    b.className = 'fx-burst ' + t;
    b.style.left = x + 'px'; b.style.top = y + 'px';
    b.innerHTML = '<i></i><i></i><i></i>';
    layer().appendChild(b);
    const n = t === 'm5' ? 22 : t === 'm4' ? 18 : 12;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i');
      s.className = 'fx-shard';
      s.style.left = x + 'px'; s.style.top = y + 'px';
      s.style.background = `linear-gradient(${p[0]}, ${p[1]})`;
      layer().appendChild(s);
      const a = (Math.PI * 2 * i) / n + Math.random() * 0.3, d = 90 + Math.random() * 120;
      s.animate([{ transform: 'translate(-50%,-50%) rotate(0deg) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) rotate(${(Math.random() - 0.5) * 720}deg) scale(0.2)`, opacity: 0 }],
      { duration: 700 + Math.random() * 300, easing: 'cubic-bezier(.15,.7,.3,1)', fill: 'forwards' }).onfinish = () => s.remove();
    }
    setTimeout(() => b.remove(), 1100);
  }
  function cardBurst(kind) {
    const glyph = { freespins: '★', mega: '♛', super: '◆', lock: '●', retrigger: '+', summary: '★', bigwin: '●', megawin: '♛', epicwin: '⚡' }[kind] || '★';
    const cx = innerWidth / 2, cy = innerHeight * 0.42;
    for (let i = 0; i < 18; i++) {
      const s = document.createElement('i');
      s.className = 'fx-glyph k-' + kind;
      s.textContent = glyph;
      s.style.left = cx + 'px'; s.style.top = cy + 'px';
      s.style.fontSize = 14 + Math.random() * 18 + 'px';
      layer().appendChild(s);
      const a = Math.random() * Math.PI * 2, d = 140 + Math.random() * Math.min(innerWidth, innerHeight) * 0.45;
      s.animate([{ transform: 'translate(-50%,-50%) scale(0) rotate(0deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.2)', opacity: 1, offset: 0.2 },
        { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(0.6) rotate(${(Math.random() - 0.5) * 540}deg)`, opacity: 0 }],
      { duration: 1300 + Math.random() * 700, delay: 150 + Math.random() * 300, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' }).onfinish = () => s.remove();
    }
  }

  // ---------- emblem art ----------
  function lg(id, stops, x2 = 0, y2 = 1) {
    return `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  }
  const GOLD = [[0, '#fff7c2'], [0.35, '#fcd34d'], [0.7, '#f59e0b'], [1, '#92400e']];
  function emblem(kind) {
    const k = 'e' + uid++;
    const wrap = (defs, body) => `<svg viewBox="0 0 160 160" class="em-svg" aria-hidden="true"><defs>${defs}<filter id="${k}s" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="5" flood-color="#000" flood-opacity=".45"/></filter></defs><g filter="url(#${k}s)">${body}</g></svg>`;
    const star = (cx, cy, R, r) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r : R; d += (i ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1); } return d + 'Z'; };
    const sparkle = (x, y, s) => `<path d="M${x} ${y - s}Q${x + s * 0.18} ${y - s * 0.18} ${x + s} ${y}Q${x + s * 0.18} ${y + s * 0.18} ${x} ${y + s}Q${x - s * 0.18} ${y + s * 0.18} ${x - s} ${y}Q${x - s * 0.18} ${y - s * 0.18} ${x} ${y - s}Z" fill="#fff" class="em-spark"/>`;
    switch (kind) {
      case 'freespins':
        return wrap(lg(k + 'a', [[0, '#e0e7ff'], [0.4, '#a78bfa'], [1, '#4c1d95']]) + lg(k + 'b', GOLD),
          `<path d="${star(80, 84, 66, 30)}" fill="url(#${k}a)" stroke="#ede9fe" stroke-width="3" stroke-linejoin="round"/>
           <path d="${star(80, 84, 40, 18)}" fill="url(#${k}b)"/>
           <ellipse cx="62" cy="52" rx="18" ry="8" fill="#fff" opacity=".45" transform="rotate(-30 62 52)"/>
           ${sparkle(132, 30, 12)}${sparkle(26, 120, 9)}${sparkle(140, 120, 7)}`);
      case 'mega':
      case 'megawin':
        return wrap(lg(k + 'a', GOLD) + lg(k + 'r', [[0, '#fecaca'], [1, '#b91c1c']]) + lg(k + 'g', [[0, '#bbf7d0'], [1, '#15803d']]) + lg(k + 'u', [[0, '#bfdbfe'], [1, '#1d4ed8']]),
          `<path d="M22 118 L14 50 L50 82 L80 30 L110 82 L146 50 L138 118 Z" fill="url(#${k}a)" stroke="#fff3b0" stroke-width="3" stroke-linejoin="round"/>
           <rect x="20" y="114" width="120" height="22" rx="7" fill="url(#${k}a)" stroke="#fff3b0" stroke-width="3"/>
           <circle cx="80" cy="96" r="12" fill="url(#${k}r)" stroke="#fff" stroke-width="2"/><circle cx="46" cy="102" r="8" fill="url(#${k}u)" stroke="#fff" stroke-width="2"/><circle cx="114" cy="102" r="8" fill="url(#${k}g)" stroke="#fff" stroke-width="2"/>
           <circle cx="14" cy="48" r="7" fill="url(#${k}a)"/><circle cx="80" cy="26" r="8" fill="url(#${k}a)"/><circle cx="146" cy="48" r="7" fill="url(#${k}a)"/>
           <path d="M30 62 L48 84" stroke="#fff" stroke-width="4" opacity=".5" stroke-linecap="round"/>
           ${sparkle(130, 20, 10)}${sparkle(24, 22, 8)}`);
      case 'super':
        return wrap(lg(k + 'a', [[0, '#cffafe'], [0.5, '#22d3ee'], [1, '#0e7490']]) + lg(k + 'b', [[0, '#fbcfe8'], [1, '#db2777']]) + lg(k + 'c', [[0, '#e0f2fe'], [1, '#6366f1']]),
          `<path d="M80 146 L14 62 L40 26 L120 26 L146 62 Z" fill="url(#${k}a)" stroke="#ecfeff" stroke-width="3" stroke-linejoin="round"/>
           <path d="M14 62 L146 62 L80 146 Z" fill="url(#${k}c)" opacity=".85"/>
           <path d="M40 26 L58 62 L80 26 L102 62 L120 26" fill="none" stroke="#ecfeff" stroke-width="2.5" stroke-linejoin="round"/>
           <path d="M58 62 L80 146 L102 62" fill="url(#${k}b)" opacity=".75"/>
           <path d="M48 34 L62 34 L52 54 Z" fill="#fff" opacity=".7"/>
           ${sparkle(138, 24, 12)}${sparkle(22, 118, 8)}`);
      case 'lock':
      case 'bigwin':
        return wrap(lg(k + 'a', GOLD) + lg(k + 'b', [[0, '#fde68a'], [1, '#b45309']]),
          `<g class="em-coin"><circle cx="80" cy="80" r="64" fill="url(#${k}a)" stroke="#fff3b0" stroke-width="3"/>
           <circle cx="80" cy="80" r="50" fill="none" stroke="#b45309" stroke-width="3" stroke-dasharray="4 5"/>
           <circle cx="80" cy="80" r="44" fill="url(#${k}b)"/>
           <path d="${star(80, 82, 30, 13)}" fill="#fff7c2" stroke="#92400e" stroke-width="2"/>
           <ellipse cx="56" cy="44" rx="20" ry="9" fill="#fff" opacity=".5" transform="rotate(-35 56 44)"/></g>
           ${sparkle(140, 26, 11)}${sparkle(20, 128, 8)}`);
      case 'retrigger':
        return wrap(lg(k + 'a', [[0, '#bbf7d0'], [0.5, '#22c55e'], [1, '#14532d']]) + lg(k + 'b', GOLD),
          `<path d="M120 58 A46 46 0 0 0 36 64" fill="none" stroke="url(#${k}a)" stroke-width="16" stroke-linecap="round"/>
           <path d="M40 102 A46 46 0 0 0 124 96" fill="none" stroke="url(#${k}a)" stroke-width="16" stroke-linecap="round"/>
           <path d="M132 34 L130 70 L96 62 Z" fill="#22c55e" stroke="#bbf7d0" stroke-width="3" stroke-linejoin="round"/>
           <path d="M28 126 L30 90 L64 98 Z" fill="#22c55e" stroke="#bbf7d0" stroke-width="3" stroke-linejoin="round"/>
           <circle cx="80" cy="80" r="26" fill="url(#${k}b)" stroke="#fff3b0" stroke-width="3"/>
           <path d="M80 66 V94 M66 80 H94" stroke="#78350f" stroke-width="7" stroke-linecap="round"/>`);
      case 'summary':
        return wrap(lg(k + 'a', GOLD) + lg(k + 'b', [[0, '#a5f3fc'], [1, '#0e7490']]),
          `<path d="M44 22 H116 V60 A36 36 0 0 1 44 60 Z" fill="url(#${k}a)" stroke="#fff3b0" stroke-width="3"/>
           <path d="M44 32 H22 A22 22 0 0 0 48 72 M116 32 H138 A22 22 0 0 1 112 72" fill="none" stroke="url(#${k}a)" stroke-width="8"/>
           <rect x="70" y="94" width="20" height="22" fill="url(#${k}a)"/><rect x="46" y="114" width="68" height="22" rx="6" fill="url(#${k}b)" stroke="#cffafe" stroke-width="3"/>
           <path d="${star(80, 54, 18, 8)}" fill="#fff7c2"/><ellipse cx="60" cy="38" rx="9" ry="16" fill="#fff" opacity=".4"/>
           ${sparkle(136, 22, 10)}${sparkle(22, 98, 8)}`);
      case 'epicwin':
        return wrap(`<linearGradient id="${k}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f43f5e"/><stop offset=".25" stop-color="#f59e0b"/><stop offset=".5" stop-color="#22c55e"/><stop offset=".75" stop-color="#3b82f6"/><stop offset="1" stop-color="#a855f7"/></linearGradient>` + lg(k + 'a', GOLD),
          `<circle cx="80" cy="80" r="64" fill="none" stroke="url(#${k}r)" stroke-width="12"/>
           <circle cx="80" cy="80" r="52" fill="#1e1b4b" opacity=".85"/>
           <path d="M92 18 L44 90 H76 L64 142 L118 64 H84 Z" fill="url(#${k}a)" stroke="#fff3b0" stroke-width="3" stroke-linejoin="round"/>
           ${sparkle(140, 22, 12)}${sparkle(20, 30, 9)}${sparkle(136, 138, 8)}`);
      default:
        return emblem('freespins');
    }
  }

  window.FX = { tier, colors, badgeTier, orb, burst, emblem, cardBurst };
})();
