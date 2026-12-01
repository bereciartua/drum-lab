/* Drum Lab: drum sounds made from scratch with the Web Audio API.
 * No samples: every hit is a few oscillators and filtered noise, in the spirit
 * of classic analog drum machines.
 */
(function () {
  'use strict';
  const DL = (window.DL = window.DL || {});

  let ctx = null;
  let master = null;
  let noiseBuf = null;
  let driveCurve = null;
  let kickChoke = null; // a new kick cuts the tail of the previous one
  let hatChoke = null; // any hat cuts a ringing open hat

  const KITS = {
    electro: {
      name: 'Electronic',
      kick: { f0: 170, f1: 50, sweep: 0.06, decay: 0.34, click: 0.3, level: 1 },
      snare: { tone: 200, toneDecay: 0.08, toneMix: 0.45, noiseHP: 2000, noiseDecay: 0.16, noiseMix: 0.55 },
      hat: { hp: 7800, decay: 0.045, openDecay: 0.28, metal: 0.5, noise: 0.25, level: 0.42 },
      clap: { hz: 1200, decay: 0.17 },
    },
    boom808: {
      name: '808 boom',
      kick: { f0: 125, f1: 44, sweep: 0.05, decay: 0.85, click: 0.1, level: 1 },
      snare: { tone: 172, toneDecay: 0.1, toneMix: 0.5, noiseHP: 1500, noiseDecay: 0.2, noiseMix: 0.5 },
      hat: { hp: 8500, decay: 0.03, openDecay: 0.36, metal: 0.7, noise: 0.06, level: 0.4 },
      clap: { hz: 1050, decay: 0.2 },
    },
    live: {
      name: 'Live kit',
      kick: { f0: 140, f1: 58, sweep: 0.035, decay: 0.21, click: 0.55, level: 1 },
      snare: { tone: 215, toneDecay: 0.06, toneMix: 0.3, noiseHP: 1200, noiseDecay: 0.21, noiseMix: 0.7 },
      hat: { hp: 6500, decay: 0.055, openDecay: 0.4, metal: 0.12, noise: 0.6, level: 0.42 },
      clap: { hz: 1300, decay: 0.15 },
    },
  };

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC({ latencyHint: 'interactive' });

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 10;
      comp.ratio.value = 4;
      comp.attack.value = 0.004;
      comp.release.value = 0.12;
      master = ctx.createGain();
      master.gain.value = 0.85;
      master.connect(comp);
      comp.connect(ctx.destination);

      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

      // Gentle saturation so low kicks stay audible on small speakers.
      driveCurve = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) {
        const x = (i / 1023) * 2 - 1;
        driveCurve[i] = Math.tanh(2.2 * x) / Math.tanh(2.2);
      }
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  /* --- small node helpers --- */
  function gain(value) {
    const g = ctx.createGain();
    g.gain.value = value == null ? 1 : value;
    return g;
  }
  function decayEnv(g, t, peak, decay) {
    g.gain.setValueAtTime(Math.max(peak, 0.0001), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  }
  function filter(type, freq, q) {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    if (q != null) f.Q.value = q;
    return f;
  }
  function osc(type, freq, t, dur) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.start(t);
    o.stop(t + dur);
    return o;
  }
  function noise(t, dur) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    s.start(t, Math.random());
    s.stop(t + dur);
    return s;
  }
  function chain() {
    for (let i = 0; i < arguments.length - 1; i++) arguments[i].connect(arguments[i + 1]);
  }
  function chokeAt(node, t) {
    if (!node) return;
    node.gain.setValueAtTime(1, t);
    node.gain.linearRampToValueAtTime(0, t + 0.008);
  }

  /* --- voices --- */
  function kick(t, v, k) {
    chokeAt(kickChoke, t);
    const out = gain(1);
    kickChoke = out;
    const shaper = ctx.createWaveShaper();
    shaper.curve = driveCurve;
    chain(shaper, out, master);

    const o = osc('sine', k.f0, t, k.decay + 0.1);
    o.frequency.exponentialRampToValueAtTime(k.f1, t + k.sweep);
    const g = gain();
    decayEnv(g, t, v * k.level, k.decay);
    chain(o, g, shaper);

    if (k.click) {
      const n = noise(t, 0.03);
      const ng = gain();
      decayEnv(ng, t, v * k.click, 0.014);
      chain(n, filter('bandpass', 2600, 0.8), ng, out);
    }
  }

  function snare(t, v, k) {
    const o = osc('triangle', k.tone, t, k.toneDecay + 0.05);
    o.frequency.exponentialRampToValueAtTime(k.tone * 0.55, t + k.toneDecay);
    const og = gain();
    decayEnv(og, t, v * k.toneMix, k.toneDecay);
    chain(o, og, master);

    const n = noise(t, k.noiseDecay + 0.05);
    const ng = gain();
    decayEnv(ng, t, v * k.noiseMix, k.noiseDecay);
    chain(n, filter('highpass', k.noiseHP), ng, master);
  }

  function clap(t, v, k) {
    const n = noise(t, k.decay + 0.1);
    const g = gain(0);
    // three quick bursts, then the tail: the "many hands" smear of a clap
    for (let i = 0; i < 3; i++) {
      const s = t + i * 0.011;
      g.gain.setValueAtTime(v * 0.7, s);
      g.gain.exponentialRampToValueAtTime(v * 0.12, s + 0.009);
    }
    g.gain.setValueAtTime(v * 0.7, t + 0.033);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.033 + k.decay);
    chain(n, filter('bandpass', k.hz, 0.9), filter('highpass', 500), g, master);
  }

  function rim(t, v) {
    const hp = filter('highpass', 400);
    const g = gain(0.55);
    chain(hp, g, master);
    const o1 = osc('triangle', 1720, t, 0.06);
    const g1 = gain();
    decayEnv(g1, t, v, 0.028);
    chain(o1, g1, hp);
    const o2 = osc('square', 510, t, 0.05);
    const g2 = gain();
    decayEnv(g2, t, v * 0.35, 0.014);
    chain(o2, g2, hp);
  }

  const METAL = [2, 3, 4.16, 5.43, 6.79, 8.21];
  function hat(t, v, k, open) {
    chokeAt(hatChoke, t);
    const dur = open ? k.openDecay : k.decay;
    const out = gain(1);
    out.connect(master);
    hatChoke = open ? out : null;

    const hp = filter('highpass', k.hp);
    const g = gain();
    decayEnv(g, t, v * k.level, dur);
    chain(hp, g, out);

    if (k.metal > 0) {
      const bp = filter('bandpass', 10000, 0.6);
      const mix = gain(k.metal / 3);
      chain(bp, mix, hp);
      METAL.forEach((r) => osc('square', 40 * r, t, dur + 0.05).connect(bp));
    }
    if (k.noise > 0) {
      const n = noise(t, dur + 0.05);
      chain(n, gain(k.noise), hp);
    }
  }

  function tom(t, v, freq) {
    const o = osc('sine', freq * 1.7, t, 0.5);
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.07);
    const g = gain();
    decayEnv(g, t, v * 0.85, 0.32);
    chain(o, g, master);
    const n = noise(t, 0.03);
    const ng = gain();
    decayEnv(ng, t, v * 0.2, 0.012);
    chain(n, filter('bandpass', 1800, 1), ng, master);
  }

  function cowbell(t, v) {
    const bp = filter('bandpass', 900, 1.4);
    const g = gain(0);
    g.gain.setValueAtTime(v * 0.5, t);
    g.gain.exponentialRampToValueAtTime(v * 0.16, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    chain(bp, g, master);
    osc('square', 540, t, 0.35).connect(bp);
    osc('square', 800, t, 0.35).connect(bp);
  }

  function clave(t, v) {
    const o = osc('sine', 2450, t, 0.1);
    const g = gain();
    decayEnv(g, t, v * 0.6, 0.045);
    chain(o, g, master);
  }

  function shaker(t, v) {
    const n = noise(t, 0.12);
    const g = gain(0);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(v * 0.4, 0.0002), t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
    chain(n, filter('bandpass', 6500, 1.2), g, master);
  }

  function trigger(inst, t, v, kitId) {
    if (!ctx) return;
    const kit = KITS[kitId] || KITS.electro;
    switch (inst) {
      case 'kick': return kick(t, v, kit.kick);
      case 'snare': return snare(t, v, kit.snare);
      case 'clap': return clap(t, v, kit.clap);
      case 'rim': return rim(t, v);
      case 'chh': return hat(t, v, kit.hat, false);
      case 'ohh': return hat(t, v, kit.hat, true);
      case 'tomh': return tom(t, v, 165);
      case 'toml': return tom(t, v, 100);
      case 'cowbell': return cowbell(t, v);
      case 'clave': return clave(t, v);
      case 'shaker': return shaker(t, v);
    }
  }

  DL.KITS = KITS;
  DL.audio = {
    ensure,
    trigger,
    get ctx() {
      return ctx;
    },
    // Play one hit right now (used when you click a square while stopped).
    audition(inst, level, kitId) {
      if (!ensure()) return;
      trigger(inst, ctx.currentTime + 0.01, DL.model.LEVEL_GAIN[level] || 0.72, kitId);
    },
  };
})();
