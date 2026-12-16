/* Local drum-loop analysis. Each onset is a rise in one of three frequency
   bands. These are suggestions for a grid, not isolated audio stems. */
(function (DL) {
  'use strict';
  // Second-order Butterworth filter. Each band has its own persistent state.
  function filter(hz, rate, high = false) {
    const w = (2 * Math.PI * hz) / rate,
      c = Math.cos(w),
      norm = 1 + Math.sin(w) / Math.SQRT2;
    const b0 = (1 + (high ? c : -c)) / (2 * norm),
      b1 = (high ? -2 : 2) * b0;
    const a1 = (-2 * c) / norm,
      a2 = 2 / norm - 1;
    let x1 = 0,
      x2 = 0,
      y1 = 0,
      y2 = 0;
    return (x) => {
      const y = b0 * (x + x2) + b1 * x1 - a1 * y1 - a2 * y2;
      x2 = x1;
      x1 = x;
      y2 = y1;
      y1 = y;
      return y;
    };
  }
  const voices = ['kick', 'snare', 'chh'];
  function detect(pcm, rate, sensitivity = 50) {
    const hop = Math.round(rate * 0.01);
    const bass = filter(140, rate),
      low = filter(140, rate);
    const body = filter(400, rate, true),
      mid = filter(3800, rate);
    const edge = filter(Math.min(rate * 0.38, 6200), rate, true);
    const frames = [],
      peaks = [0, 0, 0];
    for (let i = 0; i < pcm.length; i += hop) {
      const energy = [0, 0, 0];
      for (let j = i; j < i + hop && j < pcm.length; j++) {
        const x = pcm[j];
        energy[0] += low(bass(x)) ** 2;
        energy[1] += mid(body(x)) ** 2;
        energy[2] += edge(x) ** 2;
      }
      const rms = energy.map((v, b) => {
        const power = Math.sqrt(v / hop);
        peaks[b] = Math.max(peaks[b], power);
        return power;
      });
      frames.push(rms);
    }
    const events = [];
    const threshold = 0.03 + 0.44 * (1 - sensitivity / 100) ** 2;
    const strongest = Math.max(...peaks);
    if (strongest < 0.0005) return events;
    // Compare each attack to the recent envelope. A 50 ms refractory period
    // prevents ringing and noise fluctuations generating duplicate attacks.
    const previous = [-100, -100, -100];
    for (let i = 0; i < frames.length; i++) {
      const band = frames[i];
      const attack = band.map((v, b) => Math.max(v, frames[i + 1]?.[b] || 0, frames[i + 2]?.[b] || 0));
      const [lo, mid, hi] = attack;
      for (let b = 0; b < 3; b++) {
        if (i - previous[b] < 5) continue;
        const before = Math.max(...frames.slice(Math.max(0, i - 4), i).map((f) => f[b]), 0);
        const rise = attack[b] - before;
        if (
          band[b] < attack[b] * 0.1 ||
          rise < Math.max(strongest * 0.008, peaks[b] * threshold * (b === 2 ? 0.47 : 1)) ||
          attack[b] < before * 1.65
        )
          continue;
        // Reject low-level bleed from a loud neighboring band. A kick has
        // a bright attack, and a snare often excites the hat band as well.
        if (b === 0 && (lo < mid * 1.2 || lo < hi * 0.7)) continue;
        const bassAttack = lo > mid * 1.3 && hi < lo * 0.52;
        if (b === 1 && (bassAttack || mid < hi * 0.28)) continue;
        if (b === 2 && hi < mid * 3 && !(bassAttack && hi > mid * 0.22)) continue;
        previous[b] = i;
        events.push({ time: (i * hop) / rate, id: voices[b], strength: Math.min(1, attack[b] / peaks[b]) });
      }
    }
    return events;
  }
  function estimate(events, duration) {
    // Assume a trimmed 4/4 loop. Rank plausible bar counts by the strength
    // of the pulse, snare backbeats and agreement with the sixteenth grid.
    const candidates = [];
    for (let bars = 1; bars <= 4; bars++) {
      const bpm = (240 * bars) / duration;
      if (bpm < 39.5 || bpm > 220.5) continue;
      let fit = 0,
        weight = 0;
      for (const e of events) {
        const step = (e.time * bpm) / 15,
          i = Math.round(step);
        const pulse = e.id === 'snare' ? i % 8 === 4 : e.id === 'kick' ? i % 4 === 0 : i % 2 === 0;
        fit += e.strength * ((pulse ? 0.45 : 0) - Math.abs(i - step));
        weight += e.strength;
      }
      candidates.push({
        bars,
        bpm: Math.round(bpm),
        score: fit / (weight || 1) - 0.38 * Math.abs(Math.log(bpm / 112)),
      });
    }
    return candidates.sort((a, b) => b.score - a.score)[0] || null;
  }
  function grid(events, bars, bpm, name) {
    const p = DL.model.fromDef({ bars, bpm, name, tracks: { kick: '', snare: '', chh: '' } });
    const n = DL.model.total(p);
    for (const e of events) {
      const s = Math.round((e.time * bpm) / 15);
      if (s >= n) continue;
      const level = e.strength < 0.38 ? 1 : e.strength > 0.92 ? 3 : 2;
      p.tracks[e.id][s] = Math.max(p.tracks[e.id][s], level);
    }
    return p;
  }
  DL.transcribe = { detect, estimate, grid };
})(globalThis.DL);
