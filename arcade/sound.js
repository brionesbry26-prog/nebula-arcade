/*
 * Nebula Arcade sound — everything is generated in the browser with the Web Audio API (no audio files).
 * Voice: soft clay-pot percussion, marimba notes, ceramic clinks for coins and ringing bells for bonuses.
 * All sound goes through a gentle compressor so stacked effects never clip.
 *
 *   const snd = ArcadeSound.create({ sound: () => bool, music: () => bool, musicRate: 1 })
 *   snd.play(name, opts)   names: thock, reel, marimba, pop, clink, coins, chime, bell, bonus, bigbonus, retrigger, lose, jackpot
 *   snd.tone(freq, at, dur, type, vol)   (soft sine/triangle only)
 *   snd.startMusic() / snd.stopMusic()
 */
(function () {
  'use strict';
  function create(opt) {
    let ac = null, master = null, noiseBuf = null;
    function ctx() {
      if (!ac) {
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) return null;
        ac = new A();
        const comp = ac.createDynamicsCompressor();
        comp.threshold.value = -20; comp.knee.value = 18; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
        master = ac.createGain();
        master.gain.value = 0.85;
        master.connect(comp).connect(ac.destination);
      }
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    }
    const out = () => (opt.sound() ? ctx() : null);
    const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
    function noise(a) {
      if (!noiseBuf) {
        noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      return noiseBuf;
    }
    function env(a, g, t, vol, attack, dur) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    }
    function osc(a, dest, { f, t, dur, type = 'sine', vol = 0.15, attack = 0.005, slideTo = 0 }) {
      const o = a.createOscillator(), g = a.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur * 0.8);
      env(a, g, t, vol, attack, dur);
      o.connect(g).connect(dest);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
    function burst(a, dest, { t, dur = 0.06, vol = 0.1, freq = 1200, q = 2, type = 'bandpass' }) {
      const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      s.buffer = noise(a);
      f.type = type; f.frequency.value = freq; f.Q.value = q;
      env(a, g, t, vol, 0.002, dur);
      s.connect(f).connect(g).connect(dest);
      s.start(t, Math.random() * 0.5);
      s.stop(t + dur + 0.03);
    }
    // clay pot: a soft pitched body with a quick downward bend plus a dull, filtered knock
    function clay(a, dest, t, f, vol = 0.3) {
      osc(a, dest, { f: f * 1.6, slideTo: f, t, dur: 0.16, type: 'sine', vol, attack: 0.003 });
      osc(a, dest, { f: f * 2.7, t, dur: 0.05, type: 'triangle', vol: vol * 0.18, attack: 0.002 });
      burst(a, dest, { t, dur: 0.05, vol: vol * 0.35, freq: f * 3, q: 1.4 });
    }
    // marimba: sine with a fourth-harmonic tick, short warm decay
    function marimba(a, dest, t, m, vol = 0.18, dur = 0.5) {
      osc(a, dest, { f: midi(m), t, dur, type: 'sine', vol, attack: 0.004 });
      osc(a, dest, { f: midi(m) * 4, t, dur: 0.06, type: 'sine', vol: vol * 0.25, attack: 0.002 });
    }
    // ceramic clink for coins
    function clink(a, dest, t, m, vol = 0.12) {
      osc(a, dest, { f: midi(m), t, dur: 0.18, type: 'sine', vol, attack: 0.002 });
      osc(a, dest, { f: midi(m) * 2.76, t, dur: 0.09, type: 'sine', vol: vol * 0.45, attack: 0.001 });
      burst(a, dest, { t, dur: 0.02, vol: vol * 0.4, freq: 6000, q: 3 });
    }
    // bell: FM with an inharmonic ratio and a long ring
    function bell(a, dest, t, f, vol = 0.2, dur = 2.4) {
      const car = a.createOscillator(), mod = a.createOscillator(), modGain = a.createGain(), g = a.createGain();
      car.type = 'sine'; mod.type = 'sine';
      car.frequency.setValueAtTime(f, t);
      mod.frequency.setValueAtTime(f * 3.5, t);
      modGain.gain.setValueAtTime(f * 2.2, t);
      modGain.gain.exponentialRampToValueAtTime(f * 0.05, t + dur * 0.6);
      mod.connect(modGain).connect(car.frequency);
      env(a, g, t, vol, 0.004, dur);
      car.connect(g).connect(dest);
      car.start(t); mod.start(t);
      car.stop(t + dur + 0.05); mod.stop(t + dur + 0.05);
      osc(a, dest, { f: f * 2, t, dur: dur * 0.6, type: 'sine', vol: vol * 0.25, attack: 0.004 });
    }

    const PENTA = [72, 74, 76, 79, 81, 84, 86, 88];
    const FX = {
      thock(a, d, { i = 0, vol = 1 }) { clay(a, d, a.currentTime, 180 + i * 18, 0.26 * vol); },
      reel(a, d, { vol = 1 }) { const t = a.currentTime; for (let k = 0; k < 4; k++) burst(a, d, { t: t + k * 0.03, dur: 0.03, vol: 0.05 * vol, freq: 900 + k * 200, q: 3 }); },
      marimba(a, d, { m = 72, vol = 1 }) { marimba(a, d, a.currentTime, m, 0.18 * vol); },
      pop(a, d, { rate = 1, vol = 1 }) { clay(a, d, a.currentTime, 330 * rate, 0.24 * vol); },
      clink(a, d, { i = 0, vol = 1 }) { clink(a, d, a.currentTime, 84 + (i % 8) * 2, 0.13 * vol); },
      coins(a, d, { maxDur = 0, vol = 1 }) {
        const t0 = a.currentTime, len = maxDur > 0 ? maxDur : 2.2, n = Math.max(5, Math.round(len / 0.085));
        for (let i = 0; i < n; i++) clink(a, d, t0 + i * 0.085 + Math.random() * 0.025, PENTA[Math.floor(Math.random() * PENTA.length)] + 7, 0.1 * vol * (1 - (i / n) * 0.6));
      },
      chime(a, d, { vol = 1 }) { const t = a.currentTime; [76, 79, 83, 88].forEach((m, i) => marimba(a, d, t + i * 0.07, m, 0.13 * vol, 0.7)); },
      bell(a, d, { vol = 1, f = 880 }) { bell(a, d, a.currentTime, f, 0.2 * vol); },
      // bonus: two bell strikes over a rising marimba run
      bonus(a, d, { vol = 1, rate = 1 }) {
        const t = a.currentTime, k = Math.round(12 * Math.log2(rate));
        [60, 64, 67, 72, 76, 79].forEach((m, i) => marimba(a, d, t + i * 0.08, m + k, 0.16 * vol, 0.6));
        bell(a, d, t + 0.5, midi(84 + k), 0.22 * vol, 2.6);
        bell(a, d, t + 0.85, midi(91 + k), 0.16 * vol, 2.4);
        clay(a, d, t + 0.5, 140, 0.3 * vol);
      },
      // big bonus: a ringing bell peal
      bigbonus(a, d, { vol = 1, rate = 1 }) {
        const t = a.currentTime, k = Math.round(12 * Math.log2(rate));
        [60, 64, 67, 72, 76, 79, 84, 88].forEach((m, i) => marimba(a, d, t + i * 0.07, m + k, 0.16 * vol, 0.6));
        [84, 88, 91, 96, 91, 96].forEach((m, i) => bell(a, d, t + 0.55 + i * 0.22, midi(m + k), 0.17 * vol, 2.6));
        clay(a, d, t + 0.55, 120, 0.34 * vol);
        clay(a, d, t + 0.99, 160, 0.26 * vol);
      },
      retrigger(a, d, { vol = 1 }) { const t = a.currentTime; bell(a, d, t, midi(88), 0.2 * vol, 2.2); bell(a, d, t + 0.18, midi(95), 0.15 * vol, 2); [79, 83, 86].forEach((m, i) => marimba(a, d, t + i * 0.06, m, 0.12 * vol)); },
      jackpot(a, d, { vol = 1, rate = 1 }) { FX.bigbonus(a, d, { vol, rate }); },
      lose(a, d, { vol = 1 }) { const t = a.currentTime; clay(a, d, t, 150, 0.22 * vol); clay(a, d, t + 0.12, 110, 0.18 * vol); },
    };
    function play(name, o = {}) {
      const a = out();
      if (!a || !FX[name]) return;
      FX[name](a, master, o);
    }
    function tone(f, at = 0, dur = 0.12, type = 'sine', vol = 0.1) {
      const a = out();
      if (!a) return;
      osc(a, master, { f, t: a.currentTime + at, dur, type: type === 'square' || type === 'sawtooth' ? 'triangle' : type, vol: Math.min(vol, 0.14) });
    }

    // ---------- music: a mellow marimba + clay groove, scheduled slightly ahead ----------
    let timer = null, mg = null, step = 0, nextTime = 0, started = false;
    const rate = opt.musicRate || 1;
    const shift = Math.round(12 * Math.log2(rate));
    const bpm = 96 * Math.sqrt(rate);
    const CHORDS = [[48, [60, 64, 67, 71]], [45, [57, 60, 64, 67]], [41, [57, 60, 65, 69]], [43, [59, 62, 67, 71]]];
    function scheduleStep(a, t) {
      const bar = Math.floor(step / 8) % CHORDS.length, beat = step % 8;
      const [root, chord] = CHORDS[bar];
      if (beat === 0 || beat === 5) clay(a, mg, t, 95 + (beat ? 10 : 0), 0.32);
      if (beat === 2 || beat === 6) burst(a, mg, { t, dur: 0.05, vol: 0.06, freq: 2400, q: 2 });
      if (beat % 2 === 1) burst(a, mg, { t, dur: 0.02, vol: 0.025, freq: 7000, q: 4 });
      if (beat === 0) osc(a, mg, { f: midi(root + shift), t, dur: 1.6, type: 'sine', vol: 0.12, attack: 0.03 });
      if (beat === 4) osc(a, mg, { f: midi(root + 7 + shift), t, dur: 0.8, type: 'sine', vol: 0.08, attack: 0.03 });
      const pattern = [0, 2, 1, 3, 2, 1, 3, 2];
      if ((bar + beat) % 3 !== 2) marimba(a, mg, t, chord[pattern[beat]] + 12 + shift, 0.07, 0.45);
    }
    function startMusic() {
      const a = ctx();
      if (!a || !opt.music() || timer || document.hidden) return;
      mg = a.createGain();
      mg.gain.setValueAtTime(0.0001, a.currentTime);
      mg.gain.linearRampToValueAtTime(0.42, a.currentTime + 1.5);
      mg.connect(master);
      const sec = 60 / bpm / 2;
      nextTime = a.currentTime + 0.1;
      timer = setInterval(() => { while (nextTime < a.currentTime + 0.3) { scheduleStep(a, nextTime); nextTime += sec; step++; } }, 80);
    }
    function stopMusic() {
      if (!timer) return;
      clearInterval(timer);
      timer = null;
      const g = mg, a = ctx();
      g.gain.cancelScheduledValues(a.currentTime);
      g.gain.setValueAtTime(g.gain.value, a.currentTime);
      g.gain.linearRampToValueAtTime(0.0001, a.currentTime + 0.4);
      setTimeout(() => g.disconnect(), 600);
    }
    document.addEventListener('visibilitychange', () => { if (document.hidden) stopMusic(); else if (started) startMusic(); });
    const unlock = () => { started = true; ctx(); startMusic(); removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock); };
    addEventListener('pointerdown', unlock);
    addEventListener('keydown', unlock);

    return { play, tone, startMusic, stopMusic };
  }
  window.ArcadeSound = { create };
})();
