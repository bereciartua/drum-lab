/* Local file exchange. No network service is involved. */
(function (DL) {
  const M = DL.model;
  function download(bytes, name, type) {
    const url = URL.createObjectURL(new Blob([bytes], { type }));
    const a = DL.h('a', { href: url, download: name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }

  function encodeWave(buffer) {
    const n = buffer.length,
      view = new DataView(new ArrayBuffer(44 + n * 4));
    function text(i, s) {
      for (const c of s) view.setUint8(i++, c.charCodeAt(0));
    }
    function u32(i, x) {
      view.setUint32(i, x, true);
    }
    function u16(i, x) {
      view.setUint16(i, x, true);
    }
    text(0, 'RIFF');
    u32(4, 36 + n * 4);
    text(8, 'WAVEfmt ');
    u32(16, 16);
    u16(20, 1);
    u16(22, 2);
    u32(24, buffer.sampleRate);
    u32(28, buffer.sampleRate * 4);
    u16(32, 4);
    u16(34, 16);
    text(36, 'data');
    u32(40, n * 4);
    for (let c = 0; c < 2; c++) {
      const data = buffer.getChannelData(c);
      for (let i = 0; i < n; i++)
        view.setInt16(44 + 4 * i + 2 * c, Math.max(-1, Math.min(1, data[i])) * 32767, true);
    }
    return view.buffer;
  }

  async function render(patterns, { repeats = 1, dry = false, stem = '', audible = true, fill = false } = {}) {
    await DL.samples?.ready;
    const rate = 44100;
    const seconds = patterns.reduce((a, p) => a + (p.beats * p.bars * 60) / p.bpm, 0) * repeats;
    if (seconds > 180) throw Error('Choose a shorter sequence (maximum 3 minutes)');
    const ctx = new OfflineAudioContext(2, Math.round(seconds * rate), rate);
    const audio = DL.audio.engine(ctx);
    let t = 0,
      round = 0,
      count = 0;
    for (let i = 0; i < repeats; i++)
      for (const p of patterns) {
        const dur = 60 / p.bpm;
        for (const e of DL.timing.loop(p, round++, { audible, fill })) {
          if (stem && stem !== e.id) continue;
          if (++count > 12000) throw Error('Too many voices. Try fewer repeats.');
          const m = p.mix[e.id];
          audio.trigger(e.id, t + e.time * dur, e.gain, p.kit, dry ? { ...m, send: 0 } : m);
        }
        if (p.bass && (!audible || !p.solo) && (!stem || stem === 'bass'))
          for (let k = 0; k < p.beats * p.bars; k++) audio.bass(t + k * dur, k, dur);
        t += dur * p.beats * p.bars;
      }
    return encodeWave(await ctx.startRendering());
  }

  function fromText(text, template) {
    const lines = text.trim().split(/\r?\n/);
    const tracks = {};
    const def = { ...M.toDef(template), tracks, hits: {}, mix: {}, id: null, human: 0, bass: false };
    const head = lines[0].match(/^(.*) \| (\d+) BPM(.*)$/);
    if (head) {
      lines.shift();
      def.name = head[1];
      def.unit = head[3].includes('unit 8') ? 8 : 4;
      def.bpm = Number(head[2]);
      def.swing = Number(head[3].match(/swing (\d+)/)?.[1] || 50);
      const grid = head[3].match(/grid (\d+)x(\d+)x(\d+)/);
      if (grid) [def.spb, def.beats, def.bars] = grid.slice(1).map(Number);
    }
    for (const line of lines) {
      const [, key, notes] = line.match(/^([a-z]+)\s+([.oxX| -]+)$/i) || [];
      const id = DL.INSTRUMENTS.find((i) => i.short === key?.toUpperCase() || i.id === key)?.id;
      if (!id || M.parse(notes).length !== M.total(def))
        throw Error('Use a drum code and ' + M.total(def) + ' steps per row.');
      tracks[id] = notes;
    }
    const result = M.read(def);
    if (!result) throw Error('Unsupported pattern');
    return result;
  }

  // Standard MIDI files, type 0/1. Import channel 10 if present.
  function fromMidi(buffer) {
    const v = new DataView(buffer);
    let i = 0,
      bpm = 100,
      unit = 4,
      beats = 4,
      end = 0;
    function take(n) {
      const a = i;
      i += n;
      if (i > v.byteLength || n < 0) throw Error('Incomplete MIDI file');
      return a;
    }
    const byte = () => v.getUint8(take(1)),
      u16 = () => v.getUint16(take(2)),
      u32 = () => v.getUint32(take(4));
    function vlq() {
      let x = 0;
      for (let k = 0; k < 4; k++) {
        const b = byte();
        x = x * 128 + (b & 127);
        if (b < 128) return x;
      }
      throw Error('Invalid MIDI length');
    }
    if (u32() !== 0x4d546864 || u32() !== 6 || u16() > 1) throw Error('Expected a type 0 or 1 MIDI file');
    const chunks = u16(),
      ppq = u16();
    if (!ppq || ppq >= 32768) throw Error('Expected beat-based MIDI timing');
    const notes = [];
    for (let k = 0; k < chunks; k++) {
      if (u32() !== 0x4d54726b) throw Error('Missing MIDI track');
      const len = u32(),
        limit = i + len;
      let tick = 0,
        status = 0;
      while (i < limit) {
        tick += vlq();
        if (v.getUint8(i) >= 128) status = byte();
        if (status === 255) {
          const kind = byte(),
            size = vlq();
          if (kind === 81 && size === 3) bpm = 60000000 / (byte() * 65536 + u16());
          else if (kind === 88 && size === 4) {
            beats = byte();
            unit = 2 ** byte();
            if (![4, 8].includes(unit) || beats < 2 || beats > 7)
              throw Error('Choose two to seven quarter or eighth beats');
            take(2);
          } else take(size);
          status = 0;
        } else if (status === 240 || status === 247) {
          take(vlq());
          status = 0;
        } else if (status >= 128 && status < 240) {
          const note = byte(),
            kind = status >> 4;
          if (kind !== 12 && kind !== 13) {
            const velocity = byte();
            if (kind === 9 && velocity) notes.push({ tick, note, velocity, ch: status & 15 });
          }
        } else throw Error('Invalid MIDI event');
      }
      end = Math.max(end, tick);
    }
    const drums = notes.some((e) => e.ch === 9);
    const rows = notes.filter((e) => !drums || e.ch === 9);
    if (!rows.length) throw Error('No drum notes found');
    const ticks = (ppq * 4) / unit;
    bpm = Math.round((bpm * unit) / 4);
    const bars = Math.max(1, Math.ceil(end / (ticks * beats)));
    if (bars > 4) throw Error('Choose a clip up to four bars long');
    const spb =
      (unit === 8 ? [2, 4, 3, 8, 6] : [4, 3, 8, 6]).find((n) => rows.every((e) => (e.tick * n) % ticks === 0)) ||
      8;
    const p = M.fromDef({ name: 'MIDI clip', bars, beats, unit, spb, bpm: Math.min(220, Math.max(40, bpm)) });
    for (const e of rows) {
      const id =
        Object.keys(DL.midi.GM_NOTES).find((k) => DL.midi.GM_NOTES[k] === e.note) ||
        { 35: 'kick', 40: 'snare', 44: 'chh' }[e.note];
      if (!id) continue;
      const a = (p.tracks[id] ||= Array(M.total(p)).fill(0));
      const s = Math.min(a.length - 1, Math.round((e.tick * spb) / ticks));
      a[s] = e.velocity < 70 ? 1 : e.velocity > 112 ? 3 : 2;
      if (e.velocity !== DL.midi.VELOCITY[a[s]]) p.hits[id + ':' + s] = { velocity: e.velocity };
    }
    if (!Object.keys(p.tracks).length) throw Error('No supported drum notes found');
    return M.toDef(p);
  }

  DL.io = { download, encodeWave, render, fromMidi, fromText };
})(globalThis.DL);
