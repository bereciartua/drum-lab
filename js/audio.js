/* Web Audio synthesizer with optional local one-shot samples.
 * Built-in kits use oscillators and filtered noise.
 */
(function () {
  'use strict';
  const DL = (window.DL = window.DL || {});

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

  // Derive complete, editable synth presets from the three original voices.
  for (const [id, name, base, tune, tail, brightness] of [
    ['vintage', 'Vintage machine', 'electro', 1.17, 0.62, 0.87],
    ['dust', 'Dusty hip-hop', 'live', 0.87, 0.84, 0.58],
    ['modern', 'Modern electronic', 'boom808', 1.07, 0.54, 1.16],
    ['raw', 'Raw acoustic', 'live', 0.94, 1.32, 0.93],
    ['latin', 'Latin percussion', 'live', 1.24, 0.78, 1.1],
    ['minimal', 'Minimal', 'electro', 1.08, 0.39, 1],
  ]) {
    const k = KITS[base];
    KITS[id] = {
      name,
      tune,
      tail,
      kick: { ...k.kick, f1: k.kick.f1 * tune, decay: k.kick.decay * tail },
      snare: { ...k.snare, tone: k.snare.tone * tune, noiseHP: k.snare.noiseHP * brightness },
      hat: { ...k.hat, hp: k.hat.hp * brightness, openDecay: k.hat.openDecay * tail },
      clap: { ...k.clap, hz: k.clap.hz * tune, decay: k.clap.decay * tail },
    };
  }
  let volume = DL.store.get('volume', 0.75);
  function engine(context) {
    const ctx = context;
    let master = null;
    let noiseBuf = null;
    let driveCurve = null;
    let kickChoke = null; // a new kick cuts the tail of the previous one
    let hatChoke = null; // any hat cuts a ringing open hat

    let pitch = 1,
      length = 1,
      bus,
      reverb;
    const main = ctx.createGain();
    function newBus() {
      bus = ctx.createGain();
      bus.connect(main);
      reverb = null;
      kickChoke = hatChoke = null;
    }
    function silence() {
      const old = bus;
      old.gain.setTargetAtTime(0, ctx.currentTime, 0.003);
      setTimeout(() => old.disconnect(), 50);
      newBus();
    }
    function output(m) {
      if (!m) return bus;
      const g = gain(m.gain ?? 1);
      const pan = ctx.createStereoPanner();
      pan.pan.value = m.pan || 0;
      chain(g, pan, bus);
      if (m.send) {
        if (!reverb) {
          reverb = ctx.createConvolver();
          const impulse = ctx.createBuffer(2, ctx.sampleRate, ctx.sampleRate);
          for (let channel = 0; channel < 2; channel++) {
            const a = impulse.getChannelData(channel);
            for (let j = 0; j < a.length; j++) a[j] = (2 * Math.random() - 1) * (1 - j / a.length) ** 3;
          }
          reverb.buffer = impulse;
          reverb.connect(bus);
        }
        chain(pan, gain(m.send), reverb);
      }
      return g;
    }
    function init() {
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 10;
      comp.ratio.value = 4;
      comp.attack.value = 0.004;
      comp.release.value = 0.12;
      newBus();
      main.gain.value = volume;
      main.connect(comp);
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
    init();

    /* --- small node helpers --- */
    function gain(value) {
      const g = ctx.createGain();
      g.gain.value = value == null ? 1 : value;
      return g;
    }
    function decayEnv(g, t, peak, decay) {
      g.gain.setValueAtTime(Math.max(peak, 0.0001), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay * length);
    }
    function filter(type, freq, q) {
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = Math.min(ctx.sampleRate * 0.49, freq * pitch);
      if (q != null) f.Q.value = q;
      return f;
    }
    function osc(type, freq, t, dur) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(freq * pitch, t);
      o.start(t);
      o.stop(t + dur * length);
      return o;
    }
    function noise(t, dur) {
      const s = ctx.createBufferSource();
      s.buffer = noiseBuf;
      s.loop = true;
      s.start(t, Math.random());
      s.stop(t + dur * length);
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
      o.frequency.exponentialRampToValueAtTime(k.f1 * pitch, t + k.sweep);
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
      o.frequency.exponentialRampToValueAtTime(k.tone * pitch * 0.55, t + k.toneDecay);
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
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.033 + k.decay * length);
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
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3 * length);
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
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.075 * length);
      chain(n, filter('bandpass', 6500, 1.2), g, master);
    }

    function sample(inst, buffer, t, v, m) {
      const voice = ctx.createBufferSource();
      voice.buffer = buffer;
      const rate = 2 ** ((m.pitch || 0) / 12);
      voice.playbackRate.value = rate;
      const dur = buffer.duration / rate * Math.min(1, m.decay || 1);
      const out = gain(1);
      if (inst === 'kick') {
        chokeAt(kickChoke, t);
        kickChoke = out;
      }
      if (inst === 'ohh' || inst === 'chh') {
        chokeAt(hatChoke, t);
        hatChoke = inst === 'ohh' ? out : null;
      }
      const envelope = gain(v);
      envelope.gain.setValueAtTime(v, t + Math.max(0, dur - .006));
      envelope.gain.linearRampToValueAtTime(0, t + dur);
      chain(voice, envelope, out, master);
      voice.start(t);
      voice.stop(t + dur);
    }
    function trigger(inst, t, v, kitId, m) {
      if (!ctx) return;
      const kit = KITS[kitId] || KITS.electro;
      master = output(m);
      const buffer = m?.sample && DL.samples?.bank.get(m.sample)?.buffer;
      if (buffer) return sample(inst, buffer, t, v, m);
      pitch = 2 ** ((m?.pitch || 0) / 12) * (kit.tune || 1);
      length = (m?.decay || 1) * (kit.tail || 1);
      if (kitId === 'raw') v *= 0.92 + 0.16 * Math.random();
      switch (inst) {
        case 'kick':
          return kick(t, v, m?.sweep ? { ...kit.kick, sweep: m.sweep / 1000 } : kit.kick);
        case 'snare':
          return snare(
            t,
            v,
            m?.noise == null ? kit.snare : { ...kit.snare, noiseMix: m.noise / 100, toneMix: 1 - m.noise / 100 },
          );
        case 'clap':
          return clap(t, v, kit.clap);
        case 'rim':
          return rim(t, v);
        case 'chh':
          return hat(t, v, kit.hat, false);
        case 'ohh':
          return hat(t, v, kit.hat, true);
        case 'tomh':
          return tom(t, v, 165);
        case 'toml':
          return tom(t, v, 100);
        case 'cowbell':
          return cowbell(t, v);
        case 'clave':
          return clave(t, v);
        case 'shaker':
          return shaker(t, v);
      }
    }

    function bass(t, index, beatSec) {
      pitch = length = 1;
      const g = gain();
      decayEnv(g, t, 0.28, beatSec * 0.93);
      chain(osc('triangle', [65.41, 65.41, 98, 77.78][index % 4], t, beatSec), g, bus);
    }
    return { ctx, trigger, bass, silence, main };
  }

  let live;
  function ensure() {
    if (!live) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      live = engine(new AC({ latencyHint: 'interactive' }));
    }
    if (live.ctx.state === 'suspended') live.ctx.resume();
    return live.ctx;
  }
  DL.KITS = KITS;
  DL.audio = {
    ensure,
    engine,
    get ctx() {
      return live?.ctx;
    },
    get volume() {
      return volume;
    },
    set volume(v) {
      volume = v;
      if (live) live.main.gain.setTargetAtTime(v, live.ctx.currentTime, 0.01);
      DL.store.set('volume', v);
    },
    trigger(...args) {
      live?.trigger(...args);
    },
    bass(...args) {
      live?.bass(...args);
    },
    silence() {
      live?.silence();
    },
    audition(inst, level, kitId, mix) {
      if (ensure())
        live.trigger(inst, live.ctx.currentTime + 0.01, DL.model.LEVEL_GAIN[level] || 0.72, kitId, mix);
    },
  };
})();
