/*
 * Nebula Arcade sound — every effect and the music loop are generated in the browser with the
 * Web Audio API. No audio files are used.
 *
 *   const snd = ArcadeSound.create({ sound: () => bool, music: () => bool, musicRate: 1 })
 *   snd.play('pop' | 'coins' | 'jackpot', { vol, rate, maxDur })
 *   snd.tone(freq, at, dur, type, vol)
 *   snd.startMusic() / snd.stopMusic()
 * Audio starts after the first tap or key press (browser rule); create() hooks that up.
 */
(function () {
  'use strict';
  function create(opt) {
    let ac = null, noiseBuf = null;
    const ctx = () => {
      if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); }
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    };
    const out = () => (opt.sound() ? ctx() : null);
    const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
    function noise(a) {
      if (!noiseBuf) {
        noiseBuf = a.createBuffer(1, a.sampleRate * 0.5, a.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      return noiseBuf;
    }
    /** One enveloped oscillator note. */
    function note(a, dest, { f, t, dur, type = 'triangle', vol = 0.15, attack = 0.008, slideTo = 0 }) {
      const o = a.createOscillator(), g = a.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(dest);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
    function hat(a, dest, t, vol = 0.05, dur = 0.04) {
      const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      s.buffer = noise(a);
      f.type = 'highpass';
      f.frequency.value = 7000;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f).connect(g).connect(dest);
      s.start(t);
      s.stop(t + dur + 0.02);
    }

    // ---------- effects ----------
    const FX = {
      // bubbly pop: a quick downward pitch blip with a soft click
      pop(a, dest, { vol = 0.8, rate = 1 }) {
        const t = a.currentTime;
        note(a, dest, { f: 950 * rate, slideTo: 260 * rate, t, dur: 0.09, type: 'sine', vol: 0.32 * vol, attack: 0.004 });
        note(a, dest, { f: 1900 * rate, slideTo: 700 * rate, t, dur: 0.05, type: 'sine', vol: 0.08 * vol, attack: 0.002 });
        hat(a, dest, t, 0.03 * vol, 0.02);
      },
      // coin shower: bright pentatonic dings that thin out
      coins(a, dest, { vol = 0.75, maxDur = 0 }) {
        const t0 = a.currentTime, len = maxDur > 0 ? maxDur : 2.6;
        const scale = [84, 86, 88, 91, 93, 96, 98];
        const n = Math.max(4, Math.round(len / 0.075));
        for (let i = 0; i < n; i++) {
          const t = t0 + i * 0.075 + Math.random() * 0.02;
          const fade = 1 - i / n;
          const m = scale[Math.floor(Math.random() * scale.length)];
          note(a, dest, { f: midi(m), t, dur: 0.22, type: 'triangle', vol: 0.11 * vol * (0.4 + fade * 0.6), attack: 0.003 });
          note(a, dest, { f: midi(m + 12), t, dur: 0.12, type: 'sine', vol: 0.05 * vol * fade, attack: 0.002 });
        }
      },
      // jackpot fanfare: rising arpeggio, then a held major chord with sparkles
      jackpot(a, dest, { vol = 0.9, rate = 1 }) {
        const t0 = a.currentTime, k = Math.round(12 * Math.log2(rate));
        const run = [60, 64, 67, 72, 76, 79, 84];
        run.forEach((m, i) => {
          note(a, dest, { f: midi(m + k), t: t0 + i * 0.09, dur: 0.22, type: 'square', vol: 0.06 * vol });
          note(a, dest, { f: midi(m + k), t: t0 + i * 0.09, dur: 0.3, type: 'triangle', vol: 0.1 * vol });
        });
        const tc = t0 + run.length * 0.09 + 0.05;
        [72, 76, 79, 84].forEach((m) => note(a, dest, { f: midi(m + k), t: tc, dur: 1.6, type: 'triangle', vol: 0.08 * vol, attack: 0.02 }));
        note(a, dest, { f: midi(48 + k), t: tc, dur: 1.4, type: 'sine', vol: 0.2 * vol, attack: 0.02 });
        for (let i = 0; i < 8; i++) note(a, dest, { f: midi(96 + k + [0, 4, 7, 12][i % 4]), t: tc + 0.15 + i * 0.1, dur: 0.15, type: 'sine', vol: 0.045 * vol });
        hat(a, dest, tc, 0.08 * vol, 0.25);
      },
    };
    function play(name, o = {}) {
      const a = out();
      if (!a || !FX[name]) return;
      FX[name](a, a.destination, o);
    }
    function tone(f, at = 0, dur = 0.12, type = 'triangle', vol = 0.12) {
      const a = out();
      if (!a) return;
      note(a, a.destination, { f, t: a.currentTime + at, dur, type, vol });
    }

    // ---------- music: a gentle 8-bar loop, scheduled a little ahead ----------
    let timer = null, musicGain = null, step = 0, nextTime = 0;
    const rate = opt.musicRate || 1;
    const shift = Math.round(12 * Math.log2(rate));
    const bpm = 104 * Math.sqrt(rate);
    // chords: C · Am · F · G · C · Em · F · G (root notes, then triad)
    const CHORDS = [[48, [60, 64, 67]], [45, [57, 60, 64]], [41, [57, 60, 65]], [43, [59, 62, 67]], [48, [60, 64, 67]], [40, [59, 64, 67]], [41, [57, 60, 65]], [43, [59, 62, 67]]];
    const MELODY = [72, null, 76, 74, 72, null, 67, null, 69, null, 72, 69, 67, null, 64, null, 65, null, 69, 72, 74, null, 72, null, 71, null, 74, 72, 71, null, 67, null];
    function scheduleStep(a, t) {
      const bar = Math.floor(step / 8) % CHORDS.length, beat = step % 8;
      const [root, triad] = CHORDS[bar];
      if (beat % 4 === 0) note(a, musicGain, { f: midi(root + shift), t, dur: 0.5, type: 'triangle', vol: 0.32 });
      if (beat % 4 === 2) note(a, musicGain, { f: midi(root + 12 + shift), t, dur: 0.25, type: 'triangle', vol: 0.18 });
      if (beat === 0) triad.forEach((m) => note(a, musicGain, { f: midi(m + shift), t, dur: 1.9, type: 'sine', vol: 0.07, attack: 0.15 }));
      const mel = MELODY[step % MELODY.length];
      if (mel && bar % 4 !== 3) note(a, musicGain, { f: midi(mel + shift), t, dur: 0.3, type: 'square', vol: 0.035 });
      else if (beat % 2 === 1) note(a, musicGain, { f: midi(triad[(beat >> 1) % 3] + 12 + shift), t, dur: 0.18, type: 'sine', vol: 0.05 });
      hat(a, musicGain, t, beat % 2 ? 0.025 : 0.04, 0.03);
    }
    function startMusic() {
      const a = ctx();
      if (!a || !opt.music() || timer) return;
      musicGain = a.createGain();
      musicGain.gain.setValueAtTime(0.0001, a.currentTime);
      musicGain.gain.linearRampToValueAtTime(0.5, a.currentTime + 1.2);
      musicGain.connect(a.destination);
      const sec = 60 / bpm / 2; // eighth notes
      nextTime = a.currentTime + 0.1;
      timer = setInterval(() => {
        while (nextTime < a.currentTime + 0.35) { scheduleStep(a, nextTime); nextTime += sec; step++; }
      }, 90);
    }
    function stopMusic() {
      if (!timer) return;
      clearInterval(timer);
      timer = null;
      const g = musicGain, a = ctx();
      g.gain.cancelScheduledValues(a.currentTime);
      g.gain.setValueAtTime(g.gain.value, a.currentTime);
      g.gain.linearRampToValueAtTime(0.0001, a.currentTime + 0.4);
      setTimeout(() => g.disconnect(), 600);
    }
    // pause the music while the tab is hidden, so it never piles up notes
    document.addEventListener('visibilitychange', () => { if (document.hidden) stopMusic(); else if (started) startMusic(); });
    let started = false;
    const unlock = () => { started = true; ctx(); startMusic(); removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock); };
    addEventListener('pointerdown', unlock);
    addEventListener('keydown', unlock);

    return { play, tone, startMusic, stopMusic };
  }
  window.ArcadeSound = { create };
})();
