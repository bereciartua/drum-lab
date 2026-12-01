/* Drum Lab: save a pattern as a Standard MIDI File.
 *
 * One drum track on MIDI channel 10, straight on the grid (swing is a setting
 * of the player, not of the notes). Works in any DAW, and in the importers of
 * drum machines that read General MIDI drum notes.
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
    kick: 36, snare: 38, clap: 39, rim: 37, chh: 42, ohh: 46,
    shaker: 70, tomh: 48, toml: 43, cowbell: 56, clave: 75,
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
  function fromPattern(p, noteMap) {
    const map = noteMap || GM_NOTES;
    const total = DL.model.total(p);
    const step = PPQ / p.spb;
    const gate = Math.max(1, Math.floor(step / 2));

    // The loudest hit wins when two instruments share a note on one step.
    const hits = {};
    Object.keys(p.tracks).forEach((id) => {
      const note = map[id];
      if (note == null) return;
      p.tracks[id].forEach((lv, s) => {
        if (!lv || s >= total) return;
        const key = s + ':' + note;
        if (!hits[key] || hits[key].vel < VELOCITY[lv]) hits[key] = { s, note, vel: VELOCITY[lv] };
      });
    });

    const events = [];
    Object.keys(hits).forEach((k) => {
      const hit = hits[k];
      events.push({ t: hit.s * step, order: 1, bytes: [0x90 | CHANNEL, hit.note, hit.vel] });
      events.push({ t: hit.s * step + gate, order: 0, bytes: [0x80 | CHANNEL, hit.note, 0] });
    });
    events.sort((a, b) => a.t - b.t || a.order - b.order || a.bytes[1] - b.bytes[1]);

    const usPerBeat = Math.round(60000000 / p.bpm);
    const name = ascii(p.name).slice(0, 60);
    const track = [
      0, 0xff, 0x03, ...vlq(name.length), ...name, // track name
      0, 0xff, 0x51, 3, (usPerBeat >> 16) & 255, (usPerBeat >> 8) & 255, usPerBeat & 255, // tempo
      0, 0xff, 0x58, 4, p.beats, 2, 24, 8, // time signature: beats / 4
    ];
    let last = 0;
    events.forEach((e) => {
      track.push(...vlq(e.t - last), ...e.bytes);
      last = e.t;
    });
    // End exactly on the bar line, so the file loops cleanly.
    track.push(...vlq(Math.max(0, total * step - last)), 0xff, 0x2f, 0);

    return Uint8Array.from([
      0x4d, 0x54, 0x68, 0x64, ...u32(6), 0, 0, 0, 1, (PPQ >> 8) & 255, PPQ & 255, // "MThd", format 0, one track
      0x4d, 0x54, 0x72, 0x6b, ...u32(track.length), ...track, // "MTrk"
    ]);
  }

  function fileName(p) {
    const slug = String(p.name || 'beat').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return (slug || 'beat') + '.mid';
  }

  function download(p, noteMap) {
    const blob = new Blob([fromPattern(p, noteMap)], { type: 'audio/midi' });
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
