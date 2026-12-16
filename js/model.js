/* Drum Lab: shared data model and small helpers.
 *
 * A pattern is written as text, one string per instrument:
 *   '.' rest   'o' ghost (soft)   'x' normal hit   'X' accent
 * Spaces and '|' are ignored, so strings can be grouped by beat.
 */
(function () {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  const DL = (root.DL = root.DL || {});

  // Display order, top to bottom. The core kit (hats, snare, kick) sits at the
  // bottom, the same way drum tabs are usually written.
  DL.INSTRUMENTS = [
    { id: 'cowbell', name: 'Cowbell', short: 'CB' },
    { id: 'clave', name: 'Clave', short: 'CL' },
    { id: 'shaker', name: 'Shaker', short: 'SH' },
    { id: 'tomh', name: 'High tom', short: 'HT' },
    { id: 'toml', name: 'Low tom', short: 'LT' },
    { id: 'rim', name: 'Rim', short: 'RS' },
    { id: 'clap', name: 'Clap', short: 'CP' },
    { id: 'ohh', name: 'Open hat', short: 'OH' },
    { id: 'chh', name: 'Closed hat', short: 'CH' },
    { id: 'snare', name: 'Snare', short: 'SD' },
    { id: 'kick', name: 'Kick', short: 'BD' },
  ];
  DL.INST = {};
  DL.INSTRUMENTS.forEach((i) => (DL.INST[i.id] = i));

  const CHAR_TO_LEVEL = { '.': 0, '-': 0, o: 1, x: 2, X: 3 };
  const LEVEL_TO_CHAR = ['.', 'o', 'x', 'X'];
  const LEVEL_GAIN = [0, 0.3, 0.72, 1];

  function bounded(v, lo, hi, d) {
    return Number.isFinite(v) && v >= lo && v <= hi ? v : d;
  }

  function cleanMix(mix) {
    const out = {};
    for (const { id } of DL.INSTRUMENTS) {
      const m = mix?.[id];
      if (!m || typeof m !== 'object') continue;
      out[id] = {
        ...(typeof m.sample === 'string' && /^[a-f0-9]{32}$/.test(m.sample) ? {sample:m.sample} : {}),
        ...(m.sweep != null ? { sweep: bounded(m.sweep, 5, 180, 60) } : {}),
        ...(m.noise != null ? { noise: bounded(m.noise, 0, 100, 55) } : {}),
        gain: bounded(m.gain, 0, 2, 1),
        pan: bounded(m.pan, -1, 1, 0),
        pitch: bounded(m.pitch, -12, 12, 0),
        decay: bounded(m.decay, 0.2, 2, 1),
        send: bounded(m.send, 0, 1, 0),
        cycle: Number.isInteger(m.cycle) ? bounded(m.cycle, 0, 224, 0) : 0,
      };
    }
    return out;
  }

  function cleanHits(hits) {
    const out = {};
    for (const [key, o] of Object.entries(hits || {})) {
      const [id, step] = key.split(':');
      if (!Object.hasOwn(DL.INST, id) || !/^\d{1,3}$/.test(step) || !o) continue;
      out[id + ':' + Number(step)] = {
        velocity: bounded(o.velocity, 0, 127, 0),
        offset: bounded(o.offset, -40, 40, 0),
        chance: bounded(o.chance, 0, 100, 100),
        roll: Math.round(bounded(o.roll, 1, 4, 1)),
        when: ['fill', 'plain', 'even', 'odd'].includes(o.when) ? o.when : 'always',
      };
    }
    return out;
  }

  function parse(str) {
    const out = [];
    for (const c of str || '') {
      if (c === ' ' || c === '|') continue;
      out.push(CHAR_TO_LEVEL[c] || 0);
    }
    return out;
  }

  function total(p) {
    return p.spb * p.beats * p.bars;
  }

  // Fit a parsed track to n steps: a one-bar string repeats across the bars.
  function fit(arr, n) {
    const out = new Array(n).fill(0);
    if (!arr.length) return out;
    const repeat = n % arr.length === 0;
    for (let i = 0; i < n; i++) out[i] = repeat ? arr[i % arr.length] : arr[i] || 0;
    return out;
  }

  function fromDef(def) {
    const p = {
      mix: cleanMix(def.mix),
      hits: cleanHits(def.hits),
      human: bounded(def.human, 0, 30, 0),
      bass: !!def.bass,
      id: def.id || null,
      name: def.name || 'Untitled beat',
      bpm: def.bpm || 100,
      swing: def.swing || 50,
      kit: def.kit || 'electro',
      spb: def.spb || 4, // steps per beat
      unit: def.unit === 8 ? 8 : 4,
      beats: def.beats || 4, // beats per bar
      bars: def.bars || 1,
      tracks: {},
      mutes: {},
    };
    const n = total(p);
    Object.keys(def.tracks || {}).forEach((id) => {
      if (DL.INST[id]) p.tracks[id] = fit(parse(def.tracks[id]), n);
    });
    return p;
  }

  function trackToString(arr, spb) {
    let s = '';
    for (let i = 0; i < arr.length; i++) {
      if (i && i % spb === 0) s += ' ';
      s += LEVEL_TO_CHAR[arr[i] || 0];
    }
    return s;
  }

  function toDef(p) {
    const def = {
      v: 2,
      id: p.id,
      name: p.name,
      bpm: p.bpm,
      swing: p.swing,
      kit: p.kit,
      spb: p.spb,
      unit: p.unit,
      beats: p.beats,
      bars: p.bars,
      tracks: {},
    };
    DL.INSTRUMENTS.forEach((i) => {
      const a = p.tracks[i.id];
      if (a && a.some(Boolean)) def.tracks[i.id] = trackToString(a, p.spb);
    });
    if (Object.keys(p.mix).length) def.mix = p.mix;
    if (Object.keys(p.hits).length) def.hits = p.hits;
    if (p.human) def.human = p.human;
    if (p.bass) def.bass = true;
    return JSON.parse(JSON.stringify(def));
  }

  function toText(p) {
    const lines = [
      p.name +
        ' | ' +
        p.bpm +
        ' BPM | grid ' +
        [p.spb, p.beats, p.bars].join('x') +
        (p.unit === 8 ? ' | unit 8' : '') +
        (p.swing > 50 ? ' | swing ' + p.swing + '%' : ''),
    ];
    DL.INSTRUMENTS.forEach((i) => {
      const a = p.tracks[i.id];
      if (a && a.some(Boolean)) lines.push(i.short + '  ' + trackToString(a, p.spb));
    });
    return lines.join('\n');
  }

  function encode(p) {
    // Shared URLs use the kit sound. Sample assignments belong to local projects.
    const def = toDef(p);
    for (const mix of Object.values(def.mix || {})) delete mix.sample;
    const json = JSON.stringify(def);
    return btoa(unescape(encodeURIComponent(json)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }

  // Read older links and backups through the same boundary as current patterns.
  function read(def) {
    if (
      !def ||
      typeof def.tracks !== 'object' ||
      !def.tracks ||
      Array.isArray(def.tracks) ||
      (def.v != null && ![1, 2].includes(def.v))
    )
      return null;
    const tracks = {};
    for (const [id, row] of Object.entries(def.tracks)) {
      if (!Object.hasOwn(DL.INST, id) || typeof row !== 'string' || row.length > 600 || /[^xXo. |\-]/.test(row))
        return null;
      tracks[id] = row;
    }
    const beats = def.beats ?? 4,
      bars = def.bars ?? 1,
      spb = def.spb ?? 4;
    if (![2, 3, 4, 5, 6, 7].includes(beats) || ![1, 2, 3, 4].includes(bars) || ![2, 3, 4, 6, 8].includes(spb))
      return null;
    return {
      id: typeof def.id === 'string' && Object.hasOwn(DL.PATTERN_MAP || {}, def.id) ? def.id : null,
      name: String(def.name || 'Untitled beat').slice(0, 60),
      bpm: Math.round(bounded(def.bpm, 40, 220, 100)),
      swing: Math.round(bounded(def.swing, 50, 75, 50)),
      kit: Object.hasOwn(DL.KITS || { electro: 1, live: 1, boom808: 1 }, def.kit) ? def.kit : 'electro',
      unit: def.unit === 8 ? 8 : 4,
      spb,
      beats,
      bars,
      tracks,
      mix: cleanMix(def.mix),
      hits: cleanHits(def.hits),
      human: bounded(def.human, 0, 30, 0),
      bass: def.bass === true,
    };
  }

  function decode(str) {
    try {
      if (str.length > 500000) return null;
      const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
      const def = read(JSON.parse(decodeURIComponent(escape(atob(b64)))));
      for (const mix of Object.values(def?.mix || {})) delete mix.sample;
      return def;
    } catch {
      return null;
    }
  }

  // Change grid resolution, beats per bar or bar count, keeping every hit that
  // still lands exactly on a step. New bars are filled with copies of the old ones.
  function resize(p, spb, beats, bars) {
    const oldSpb = p.spb,
      oldBeats = p.beats,
      oldBars = p.bars;
    const oldBar = oldSpb * oldBeats,
      newBar = spb * beats;
    const out = {},
      hits = {};
    Object.keys(p.tracks).forEach((id) => {
      const a = p.tracks[id];
      const b = new Array(newBar * bars).fill(0);
      for (let bar = 0; bar < bars; bar++) {
        const src = bar % oldBars;
        for (let beat = 0; beat < Math.min(beats, oldBeats); beat++) {
          for (let k = 0; k < oldSpb; k++) {
            const lv = a[src * oldBar + beat * oldSpb + k];
            if (!lv) continue;
            const pos = (k * spb) / oldSpb;
            if (Number.isInteger(pos)) {
              const dest = bar * newBar + beat * spb + pos;
              b[dest] = lv;
              const o = p.hits[id + ':' + (src * oldBar + beat * oldSpb + k)];
              if (o) hits[id + ':' + dest] = { ...o };
            }
          }
        }
      }
      out[id] = b;
    });
    p.spb = spb;
    p.beats = beats;
    p.bars = bars;
    p.tracks = out;
    p.hits = hits;
    for (const row of Object.values(p.mix)) row.cycle = Math.min(row.cycle || 0, total(p));
    return p;
  }

  // Returns a list of problems with a pattern definition (empty when fine).
  function validate(def) {
    const errs = [];
    const n = (def.spb || 4) * (def.beats || 4) * (def.bars || 1);
    Object.keys(def.tracks || {}).forEach((id) => {
      if (!DL.INST[id]) errs.push('unknown instrument ' + id);
      const len = parse(def.tracks[id]).length;
      if (len && n % len !== 0) errs.push(id + ' has ' + len + ' steps, expected ' + n);
    });
    return errs;
  }

  DL.model = { parse, total, fit, fromDef, toDef, toText, encode, decode, read, resize, validate, LEVEL_GAIN };

  const icons = {
    arrow: 'M4 12h16m-7-7 7 7-7 7',
    external: 'M5 19 19 5M6 5h13v13',
    grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    bars: 'M3 10v4m4.5-9v14M12 2v20m4.5-15v10m4.5-8v6',
    reset: 'M3 11a9 9 0 1 1 2.5 7M3 4v7h7',
    down: 'm6 9 6 6 6-6',
  };
  DL.icon = (name) => DL.h('span', { class: 'icon', 'aria-hidden': 'true',
    html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + icons[name] + '"/></svg>',
  });

  // Tiny DOM builder: h('div', {class: 'x', onclick: fn}, child, 'text')
  DL.h = function (tag, attrs) {
    const el = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach((k) => {
        const v = attrs[k];
        if (v == null || v === false) return;
        if (k === 'class') el.className = v;
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'text') el.textContent = v;
        else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
        else el.setAttribute(k, v === true ? '' : v);
      });
    }
    const kids = Array.prototype.slice.call(arguments, 2).flat(Infinity);
    kids.forEach((kid) => {
      if (kid == null || kid === false) return;
      el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    });
    return el;
  };

  // localStorage that never throws (private windows, blocked storage).
  DL.store = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem('drumlab.' + key);
        return v ? JSON.parse(v) : fallback;
      } catch (e) {
        return fallback;
      }
    },
    set(key, val) {
      try {
        localStorage.setItem('drumlab.' + key, JSON.stringify(val));
        return true;
      } catch (e) {
        return false;
      }
    },
  };
})();
