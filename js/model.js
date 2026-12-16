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
      id: def.id || null,
      name: def.name || 'Untitled beat',
      bpm: def.bpm || 100,
      swing: def.swing || 50,
      kit: def.kit || 'electro',
      spb: def.spb || 4, // steps per beat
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
    const def = { name: p.name, bpm: p.bpm, swing: p.swing, kit: p.kit, spb: p.spb, beats: p.beats, bars: p.bars, tracks: {} };
    DL.INSTRUMENTS.forEach((i) => {
      const a = p.tracks[i.id];
      if (a && a.some(Boolean)) def.tracks[i.id] = trackToString(a, p.spb);
    });
    return def;
  }

  function toText(p) {
    const lines = [p.name + ' | ' + p.bpm + ' BPM' + (p.swing > 50 ? ' | swing ' + p.swing + '%' : '')];
    DL.INSTRUMENTS.forEach((i) => {
      const a = p.tracks[i.id];
      if (a && a.some(Boolean)) lines.push(i.short + '  ' + trackToString(a, p.spb));
    });
    return lines.join('\n');
  }

  function encode(p) {
    const json = JSON.stringify(toDef(p));
    return btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decode(str) {
    try {
      const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
      const def = JSON.parse(decodeURIComponent(escape(atob(b64))));
      if (!def || typeof def !== 'object' || !def.tracks) return null;
      const clamp = (v, lo, hi, d) => (typeof v === 'number' && v >= lo && v <= hi ? v : d);
      return {
        name: String(def.name || 'Untitled beat').slice(0, 60),
        bpm: clamp(def.bpm, 40, 220, 100),
        swing: clamp(def.swing, 50, 75, 50),
        kit: String(def.kit || 'electro'),
        spb: [2, 3, 4, 6, 8].includes(def.spb) ? def.spb : 4,
        beats: clamp(def.beats, 2, 7, 4),
        bars: clamp(def.bars, 1, 4, 1),
        tracks: def.tracks,
      };
    } catch (e) {
      return null;
    }
  }

  // Change grid resolution, beats per bar or bar count, keeping every hit that
  // still lands exactly on a step. New bars are filled with copies of the old ones.
  function resize(p, spb, beats, bars) {
    const oldSpb = p.spb, oldBeats = p.beats, oldBars = p.bars;
    const oldBar = oldSpb * oldBeats, newBar = spb * beats;
    const out = {};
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
            if (Number.isInteger(pos)) b[bar * newBar + beat * spb + pos] = lv;
          }
        }
      }
      out[id] = b;
    });
    p.spb = spb; p.beats = beats; p.bars = bars; p.tracks = out;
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

  DL.model = { parse, total, fit, fromDef, toDef, toText, encode, decode, resize, validate, LEVEL_GAIN };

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
      } catch (e) {
        /* ignore */
      }
    },
  };
})();
