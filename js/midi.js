/* Drum Lab: save a pattern as a Standard MIDI File.
 *
 * One drum track on MIDI channel 10, straight by default.
 * Optional rendered swing is available for General MIDI exports.
 */
(function () {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  const DL = (root.DL = root.DL || {});

  // Ticks per quarter note. 96 divides evenly by 3, 4, 6 and 8 steps per beat.
  const PPQ = 96;
  const CHANNEL = 9; // channel 10, counted from zero
  const VELOCITY = [0, 42, 100, 127]; // rest, ghost, normal, accent

  // General MIDI drum notes.
  const GM_NOTES = {
    kick: 36,
    snare: 38,
    clap: 39,
    rim: 37,
    chh: 42,
    ohh: 46,
    shaker: 70,
    tomh: 48,
    toml: 43,
    cowbell: 56,
    clave: 75,
  };

  // MIDI's variable-length number.
  function vlq(n) {
    const out = [n & 0x7f];
    while ((n >>= 7)) out.unshift(0x80 | (n & 0x7f));
    return out;
  }
  const u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  const ascii = (s) => Array.from(String(s), (c) => c.charCodeAt(0)).filter((c) => c >= 32 && c < 127);

  // pattern: a DL.model pattern. noteMap: instrument id -> MIDI note (defaults to General MIDI).
  function fromPattern(p, noteMap, options = {}) {
    const map = noteMap || GM_NOTES;
    const total = DL.model.total(p);
    const ticks = (PPQ * 4) / p.unit;
    const step = ticks / p.spb;
    const hits = new Map();
    for (const e of DL.timing.loop(p, 0, { swing: false, ...options })) {
      const note = map[e.id];
      if (note == null) continue;
      const t = Math.min(total * step - 1, Math.round(ticks * e.time));
      const key = t + ':' + note;
      if (!hits.has(key) || hits.get(key).vel < e.velocity) {
        hits.set(key, { t, note, vel: e.velocity, gate: Math.max(1, Math.floor(e.gate * ticks)) });
      }
    }
    const events = [];
    const next = {};
    for (const { t, note, gate, vel } of Array.from(hits.values()).reverse()) {
      events.push({ t, order: 1, bytes: [0x90 | CHANNEL, note, vel] });
      events.push({
        t: Math.min(next[note] ?? total * step, t + gate),
        order: 0,
        bytes: [0x80 | CHANNEL, note, 0],
      });
      next[note] = t;
    }
    events.sort((a, b) => a.t - b.t || a.order - b.order || a.bytes[1] - b.bytes[1]);

    const usPerBeat = Math.round((60000000 * (p.unit / 4)) / p.bpm);
    const name = ascii(p.name).slice(0, 60);
    const track = [
      0,
      0xff,
      0x03,
      ...vlq(name.length),
      ...name, // track name
      0,
      0xff,
      0x51,
      3,
      (usPerBeat >> 16) & 255,
      (usPerBeat >> 8) & 255,
      usPerBeat & 255, // tempo
      0,
      0xff,
      0x58,
      4,
      p.beats,
      Math.log2(p.unit),
      24,
      8, // time signature
    ];
    let last = 0;
    events.forEach((e) => {
      track.push(...vlq(e.t - last), ...e.bytes);
      last = e.t;
    });
    // End exactly on the bar line, so the file loops cleanly.
    track.push(...vlq(Math.max(0, total * step - last)), 0xff, 0x2f, 0);

    return Uint8Array.from([
      0x4d,
      0x54,
      0x68,
      0x64,
      ...u32(6),
      0,
      0,
      0,
      1,
      (PPQ >> 8) & 255,
      PPQ & 255, // "MThd", format 0, one track
      0x4d,
      0x54,
      0x72,
      0x6b,
      ...u32(track.length),
      ...track, // "MTrk"
    ]);
  }

  function fileName(p) {
    const slug = String(p.name || 'beat')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return (slug || 'beat') + '.mid';
  }

  function download(p, noteMap, options) {
    const blob = new Blob([fromPattern(p, noteMap, options)], { type: 'audio/midi' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName(p);
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return a.download;
  }

  DL.midi = { PPQ, VELOCITY, GM_NOTES, fromPattern, fileName, download };
})();
