const { test } = require('node:test');
const assert = require('node:assert/strict');
global.window = global;
for (const name of [
  'model',
  'audio',
  'timing',
  'midi',
  'io',
  'patterns',
  'lessons',
  'devices',
  'catalogue',
  'course',
  'es',
  'sound',
  'profiles',
  'rhythm',
  'learning',
  'ui',
  'poly',
  'transcribe',
])
  require('../js/' + name + '.js');
const {
  model: M,
  DEVICES: { sloop },
  timing: T,
} = DL;
test('older Next links count as read, and only lesson exercises count toward course progress', () => {
  const { load, next, status } = DL.learning;
  const data = load({
    done: { pulse: true },
    challenges: { 'grid:9': true, 'practice:3': true, 'beat:house:all': true, 'rock:extra': true },
  });
  assert.deepEqual(status(data, DL.LESSON_MAP.pulse), {
    read: true, completed: false, mastered: false, review: true,
  });
  assert.deepEqual(status(data, DL.LESSON_MAP.grid), {
    read: true, completed: true, mastered: false, review: false,
  });
  assert.equal(next(data).id, 'three-voices');
  assert.equal(DL.LESSONS.filter((l) => status(data, l).completed).length, 2);
  assert.equal(status(data, DL.LESSON_MAP.rock).completed, true);
  assert.equal(DL.learning.beatResult(data, DL.PATTERN_MAP.house), 'Full beat solved');
});
test('all definitions and course references', () => {
  const defs = [...DL.PATTERNS];
  for (const lesson of DL.LESSONS) {
    assert(sloop.lessonNotes[lesson.id]);
    for (const b of lesson.blocks.filter((b) => b.t === 'beat')) {
      const d = typeof b.def === 'string' ? DL.PATTERN_MAP[b.def] : b.def;
      assert(d);
      defs.push(d);
      if (b.challenge)
        for (const [id, row] of Object.entries(b.challenge.target)) {
          assert(id in d.tracks);
          assert.equal(M.parse(row).length, M.total(M.fromDef(d)));
        }
    }
  }
  for (const def of defs) {
    assert.deepEqual(M.validate(def), [], def.name);
    const p = M.fromDef(def);
    assert(DL.KITS[p.kit]);
    assert(sloop.plan(p).fits);
    const copy = M.fromDef(M.decode(M.encode(p)));
    assert.deepEqual(M.toDef(copy), M.toDef(p));
    assert.equal(sloop.plan(p).kit, sloop.plan(copy).kit);
    assert.equal(M.toText(M.fromDef(DL.io.fromText(M.toText(p), p))), M.toText(p));
  }
});
test('legacy and advanced patterns, invalid links', () => {
  const old = btoa(JSON.stringify({ name: 'Old beat', tracks: { kick: 'x...' } }));
  assert.equal(M.decode(old).name, 'Old beat');
  assert.equal(M.decode('bad'), null);
  assert.equal(M.read({ v: 7, tracks: {} }), null);
  assert.equal(M.read({ beats: 2.4, tracks: {} }), null);
  assert.equal(M.read({ tracks: { kick: 3 } }), null);
  const p = M.fromDef({
    name: '🎵 Ñ',
    tracks: { kick: 'x...' },
    mix: { kick: { pan: 0.5 } },
    hits: { 'kick:0': { roll: 3, velocity: 98 } },
  });
  const copy = M.fromDef(M.decode(M.encode(p)));
  assert.deepEqual(copy, p);
  M.resize(copy, 8, 4, 2);
  assert.equal(copy.hits['kick:32'].roll, 3);
  assert.equal(copy.tracks.kick.filter(Boolean).length, 8);
});
test('swing is monotonic and each beat retains its duration', () => {
  for (const spb of [2, 3, 4, 6, 8])
    for (let swing = 50; swing <= 75; swing++) {
      const p = M.fromDef({ spb, swing });
      for (let i = 0; i < M.total(p); i++) {
        assert(T.at(p, i) < T.at(p, i + 1));
        if (i % spb === 0 || [2, 3, 6].includes(spb)) assert.equal(T.at(p, i), i / spb);
      }
      assert.equal(T.at(p, M.total(p)), 4);
    }
});
test('conditions, cycle, mute, velocity and rolls', () => {
  const p = M.fromDef({
    tracks: { kick: 'x... .... .... ....', snare: 'x...' },
    mix: { kick: { cycle: 3 } },
    hits: { 'kick:0': { roll: 2, when: 'fill', velocity: 80 }, 'snare:0': { chance: 0 } },
  });
  p.mutes.snare = true;
  assert.equal(T.loop(p, 0, { audible: true }).length, 0);
  const hits = T.loop(p, 0, { fill: true, audible: true });
  assert.equal(hits.length, 12);
  assert(hits.every((e) => e.velocity === 80));
  assert.equal(hits[1].time, 0.125);
});
test('MIDI timing, velocities, drum mapping and round trips', () => {
  for (const d of DL.PATTERNS) {
    const p = M.fromDef(d);
    for (const map of [DL.midi.GM_NOTES, sloop.noteMap(p)]) {
      const bytes = DL.midi.fromPattern(p, map);
      assert.equal(Buffer.from(bytes.subarray(0, 4)).toString(), 'MThd');
      const expected = T.loop(p, 0, { swing: false })
        .map((e) => [(e.time * 96 * 4) / p.unit, map[e.id], e.velocity].join(','))
        .sort();
      const actual = [];
      let i = 22,
        t = 0;
      const read = () => {
        let x = 0;
        do {
          x = x * 128 + (bytes[i] & 127);
        } while (bytes[i++] & 128);
        return x;
      };
      while (i < bytes.length) {
        t += read();
        const type = bytes[i++];
        if (type === 255) {
          i++;
          const size = read();
          i += size;
        } else {
          if (type === 153) actual.push([t, bytes[i], bytes[i + 1]].join(','));
          i += 2;
        }
      }
      assert.equal(t, (p.beats * p.bars * 96 * 4) / p.unit);
      assert.deepEqual(actual.sort(), expected, d.name);
      if (map === DL.midi.GM_NOTES) {
        const imported = M.fromDef(DL.io.fromMidi(bytes.buffer));
        assert.equal(imported.bpm, p.bpm);
        assert.equal(imported.unit, p.unit);
        assert.equal(imported.bars, p.bars);
        assert.equal(imported.beats, p.beats);
        assert.deepEqual(
          T.loop(imported, 0, { swing: false })
            .map((e) => [e.time, e.id, e.velocity].join(','))
            .sort(),
          T.loop(p, 0, { swing: false })
            .map((e) => [e.time, e.id, e.velocity].join(','))
            .sort(),
        );
      }
    }
  }
});
test('64-step Sloop limit and clave fallback', () => {
  const p = M.fromDef({ bars: 4, tracks: { rim: 'x...', clave: '..x.' } });
  assert.equal(sloop.plan(p).pages, 4);
  assert.equal(sloop.noteMap(p).clave, 63);
  M.resize(p, 8, 4, 4);
  assert(!sloop.plan(p).fits);
  assert.equal(sloop.swingValue(67), 68);
});
function fakeClock(t) {
  const context = { currentTime: 0 },
    triggers = [],
    steps = [];
  const stub = (name, value) => {
    const old = global[name];
    global[name] = value;
    t.after(() => (global[name] = old));
  };
  let tick, draw;
  stub('setInterval', (f) => {
    tick = f;
    return 1;
  });
  stub('clearInterval', () => {});
  stub('requestAnimationFrame', (f) => {
    draw = f;
    return 1;
  });
  stub('cancelAnimationFrame', () => {});
  stub('document', { dispatchEvent() {} });
  const original = DL.audio;
  t.after(() => (DL.audio = original));
  DL.audio = { ctx: context, ensure: () => context, trigger: (id, t) => triggers.push(t), silence() {} };
  require('../js/transport.js');
  return { context, triggers, steps, tick: () => tick(), draw: () => draw() };
}
test('scheduler skips stale events after a stalled tab and resets the playhead', (t) => {
  const { context, triggers, steps, tick, draw } = fakeClock(t);
  DL.transport.play({
    pattern: M.fromDef({ spb: 8, bpm: 120, tracks: { kick: 'x' } }),
    onStep: (s) => steps.push(s),
    onPlay() {},
    onStop() {},
  });
  triggers.length = 0;
  context.currentTime = 5;
  tick();
  assert(triggers.length >= 1 && triggers.every((time) => time >= 5));
  context.currentTime = 5.09;
  draw();
  assert.deepEqual(steps, [0]);
  DL.transport.stop();
  assert.equal(steps.at(-1), -1);
  assert.equal(DL.transport.isPlaying(), false);
});
test('a partial loop keeps swung timing, playback speed and round boundaries', (t) => {
  const { context, tick, draw, steps, triggers } = fakeClock(t);
  const p = M.fromDef({ bpm: 120, swing: 60, tracks: { kick: 'xxxx xxxx xxxx xxxx' } });
  const original = M.encode(p);
  const boundaries = [];
  const source = {
    pattern: p, speed: 0.5, loopRange: { start: 5, end: 7 },
    patternFor: () => p,
    boundary: (round) => () => boundaries.push(round),
    onStep: (s) => steps.push(s),
    onPlay() {}, onStop() {},
  };
  DL.transport.play(source);
  for (let i = 0; i <= 23; i++) {
    context.currentTime = i * 0.05;
    tick();
    draw();
  }
  assert.deepEqual(steps, [5, 6, 5, 6, 5]);
  assert.deepEqual(boundaries, [0, 1, 2]);
  assert.deepEqual(triggers.slice(0, 5).map((s) => Math.round(s * 1000)), [85, 285, 585, 785, 1085]);
  context.currentTime = 10;
  tick();
  context.currentTime = 10.09;
  draw();
  assert.equal(steps.at(-1), 5);
  assert.equal(boundaries.at(-1), 0);
  DL.transport.stop();
  source.speed = 0.75;
  assert.equal(DL.transport.beatSeconds(source, p), 60 / 90);
  source.externalTempo = 150;
  assert.equal(DL.transport.beatSeconds(source, p), 60 / 150);
  source.live = {};
  assert.deepEqual(DL.transport.range(source, p), { start: 0, end: 16 });
  assert.equal(M.encode(p), original);
});
test('reject unsupported MIDI and short text rows', () => {
  assert.throws(() => DL.io.fromMidi(new ArrayBuffer(6)));
  assert.throws(() => DL.io.fromText('BD  x...', M.fromDef({})));
});
test('the Spanish course covers the same blocks, tables, examples and goals', () => {
  assert.equal(DL.LESSONS.length, 23);
  assert.equal(DL.PATTERNS.length, 58);
  for (const l of DL.LESSONS) {
    assert.equal(DL.es.rows[l.id].length, l.blocks.length, l.id);
    assert(DL.course.spanish[l.index].every(Boolean));
    assert(DL.course.goals[l.index]);
    for (const [i, b] of l.blocks.entries()) {
      const t = DL.es.translate(l, b, i);
      if (b.t === 'table') {
        assert.equal(t.head.length, b.head.length);
        assert.equal(t.rows.length, b.rows.length);
        assert(t.rows.every((row) => row.length === t.head.length));
      } else if (b.items) assert.equal(t.items.length, b.items.length);
      else if (b.t === 'beat') {
        assert.equal(t.def, b.def);
        assert.equal(t.challenge, b.challenge);
      } else assert(t.html || t.text);
    }
  }
});
test('hardware profiles enforce capacity and assign distinct notes to used parts', () => {
  const p = M.fromDef({ tracks: Object.fromEntries(DL.INSTRUMENTS.map(({ id }) => [id, 'x...'])) });
  for (const [key, max, voices] of [
    ['tr8s', 128, 11],
    ['volca', 16, 10],
    ['cycles', 64, 6],
  ]) {
    const d = DL.DEVICES[key],
      plan = d.plan(p);
    assert.equal(plan.fits, voices === 11);
    assert.equal(new Set(Object.values(d.noteMap(p))).size, voices);
    const clip = M.fromDef({
      tracks: { kick: 'x...', cowbell: '..x.' },
      bars: max === 16 ? 1 : 4,
      spb: max === 128 ? 8 : 4,
    });
    assert(d.plan(clip).fits);
    assert.notEqual(d.noteMap(clip).kick, d.noteMap(clip).cowbell);
    M.resize(clip, clip.spb, 5, clip.bars);
    assert(!d.plan(clip).fits);
  }
});
test('rhythm scoring matches one tap per note and reports signed errors', () => {
  const { score } = DL.rhythm;
  assert.deepEqual(score([0, 330, 490, 1100], [-18, 370, 1111, 1460]), {
    matches: [
      { target: 0, tap: 0, delta: -18 },
      { target: 1, tap: 1, delta: 40 },
      { target: 3, tap: 2, delta: 11 },
    ],
    errors: [-18, 40, 11],
    mean: 23,
    missed: 1,
    extra: 1,
  });
  assert.deepEqual(score([0, 160], [92]).errors, [-68]);
  assert.deepEqual(score([0, 160], [92]).matches, [{ target: 1, tap: 0, delta: -68 }]);
  assert.deepEqual(score([0, 300, 800], [-115, 117, 415, 916]).matches, [
    { target: 0, tap: 0, delta: -115 },
    { target: 1, tap: 2, delta: 115 },
  ]);
  assert.equal(score([0, 100], []).missed, 2);
  assert.equal(score([0], [116]).extra, 1);
});
test('eighth-note pulse survives a link, MIDI signature, tempo and text import', () => {
  const p = M.fromDef(DL.PATTERN_MAP['seven-eight']);
  const bytes = Buffer.from(DL.midi.fromPattern(p));
  assert(bytes.includes(Buffer.from([255, 88, 4, 7, 3, 24, 8])));
  assert(Math.abs(bytes.readUIntBE(bytes.indexOf(Buffer.from([255, 81, 3])) + 3, 3) - 60000000 / 84) < 1);
  assert.equal(sloop.plan(p).div, '1/16');
  assert.equal(sloop.plan(p).bpm, 84);
  assert.equal(M.decode(M.encode(p)).unit, 8);
  assert.equal(DL.io.fromText(M.toText(p), M.fromDef({})).unit, 8);
});

test('each pair of rings shares the shortest whole-step cycle and coincident pulses', () => {
  for (let a = 2; a <= 8; a++) {
    for (let b = 2; b <= 8; b++) {
      const { outer, inner, size, together } = DL.poly.cycle(a, b);
      assert.equal(size, a * b / together);
      assert.equal(together, outer.filter((v, i) => v && inner[i]).length);
      for (const [row, n] of [[outer, a], [inner, b]]) {
        assert.equal(row.filter(Boolean).length, n);
        row.forEach((v, i) => assert.equal(!!v, i % (size / n) === 0));
      }
    }
  }
});

test('local sample IDs survive project reads but never go into shared links', () => {
  const sample = 'ab'.repeat(16);
  const p = M.fromDef({ tracks: { kick: 'x...' }, mix: { kick: { sample, pan: .5 } } });
  assert.equal(M.read(M.toDef(p)).mix.kick.sample, sample);
  assert.equal(M.read({tracks:{},mix:{kick:{sample:'bad'}}}).mix.kick.sample, undefined);
  assert.equal(M.decode(M.encode(p)).mix.kick.sample, undefined);
  assert.equal(M.decode(M.encode(p)).mix.kick.pan, .5);
  assert.equal(p.mix.kick.sample, sample);
});

test('transcribe clean 4/4 loops with varying lengths and tempo, including a silent selection', () => {
  const rate = 44100;
  assert.deepEqual(DL.transcribe.detect(new Float32Array(rate), rate), []);
  for (const [bars, bpm] of [[1,120], [2,90], [3,145], [4,130]]) {
    const audio = new Float32Array(Math.round(rate * 240 * bars / bpm));
    const voices = { kick: 80, snare: 900, chh: 9100 };
    for (let s = 0; s < bars * 16; s += 2) {
      const id = s % 4 ? 'chh' : s % 8 ? 'snare' : 'kick';
      const start = Math.round(rate * s * 15 / bpm);
      for (let i = 0; i < rate * .09; i++)
        audio[start+i] = .55 * Math.sin(2 * Math.PI * voices[id] * i / rate) * Math.exp(-i/900);
    }
    const events = DL.transcribe.detect(audio,rate);
    const guess = DL.transcribe.estimate(events,audio.length/rate);
    assert.equal(guess.bars,bars);
    assert.equal(guess.bpm,bpm);
    const p = DL.transcribe.grid(events,bars,bpm,'Loop');
    assert.equal(events.length,8*bars);
    for (const [id, steps] of Object.entries(p.tracks)) {
      steps.forEach((v, i) => assert.equal(!!v,
        id === 'kick' ? i % 8 === 0 : id === 'snare' ? i % 8 === 4 : i % 4 === 2));
    }
  }
});
