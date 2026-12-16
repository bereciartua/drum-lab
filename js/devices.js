/* Drum Lab: the device layer.
 *
 * The site is generic by default. Switching a device on changes nothing that
 * was there; it adds:
 *   - a panel under every grid saying how to enter that beat on the device,
 *   - device notes at the end of the lessons.
 *
 * Built-in profile (other layouts in profiles.js): the M-VAVE FM-1 running the SLOOP firmware. Its facts
 * come from the SLOOP 2.8.5 guide (github.com/isod89/sloop-fm1, GUIDE.md).
 */
(function () {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  const DL = (root.DL = root.DL || {});
  const hasDom = typeof document !== 'undefined';
  const h = DL.h;
  const M = DL.model;

  /* ---------- which device is switched on ---------- */
  let current = 'generic';
  const listeners = new Set();
  DL.DEVICES = {};
  DL.device = {
    get id() {
      return current;
    },
    // The device object, or null in generic mode.
    get current() {
      return DL.DEVICES[current] || null;
    },
    set(id) {
      current = DL.DEVICES[id] ? id : 'generic';
      DL.store.set('device', current);
      if (hasDom) document.documentElement.dataset.device = current;
      listeners.forEach((fn) => fn(current));
    },
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    init() {
      const saved = DL.store.get('device', 'generic');
      current = DL.DEVICES[saved] ? saved : 'generic';
      if (hasDom) document.documentElement.dataset.device = current;
    },
  };

  /* =====================================================================
   * M-VAVE FM-1 + SLOOP
   * ===================================================================== */
  const GUIDE_URL = 'https://github.com/isod89/sloop-fm1/blob/main/GUIDE.md';
  const EDITOR_URL = 'https://isod89.github.io/sloop-fm1/webapp/editor/';

  // The 16 white keys, lowest to highest: key 1 is F3, key 16 is G5.
  const WHITE = ['F3', 'G3', 'A3', 'B3', 'C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5'];
  // The 11 black keys. "after" is the white key (counted from 0) on their left.
  const BLACK = [
    { name: 'F#3', after: 0 }, { name: 'G#3', after: 1 }, { name: 'A#3', after: 2 },
    { name: 'C#4', after: 4 }, { name: 'D#4', after: 5 },
    { name: 'F#4', after: 7 }, { name: 'G#4', after: 8 }, { name: 'A#4', after: 9 },
    { name: 'C#5', after: 11 }, { name: 'D#5', after: 12 },
    { name: 'F#5', after: 14 },
  ];
  // The drum track's 16 sounds, one per white key. "gm" is the MIDI note SLOOP
  // reads and writes for it; "pick" is the black key that selects it on the
  // DRUMS grid ("second": that key toggles between two sounds, this is the other one).
  const LANES = [
    { name: 'KICK', gm: 36, pick: 0 },
    { name: 'KICK 2', gm: 35, pick: 0, second: true },
    { name: 'SNARE', gm: 38, pick: 1 },
    { name: 'CLAP', gm: 39, pick: 3 },
    { name: 'HAT', gm: 42, pick: 4 },
    { name: 'OPEN HAT', gm: 46, pick: 5 },
    { name: 'PEDAL HAT', gm: 44, pick: 4, second: true },
    { name: 'RIM', gm: 37, pick: 2 },
    { name: 'SNARE 2', gm: 40, pick: 1, second: true },
    { name: 'LOW TOM', gm: 43, pick: 6 },
    { name: 'HI TOM', gm: 48, pick: 6, second: true },
    { name: 'CRASH', gm: 49, pick: 7 },
    { name: 'RIDE', gm: 51, pick: 8 },
    { name: 'SHAKER', gm: 70, pick: 9 },
    { name: 'CONGA', gm: 63, pick: 9, second: true },
    { name: 'COWBELL', gm: 56, pick: 10 },
  ];
  // This site's drums -> SLOOP lanes (counted from 0). The clave has no lane of
  // its own and is placed by laneFor() below.
  const LANE_OF = { kick: 0, snare: 2, clap: 3, chh: 4, ohh: 5, rim: 7, toml: 9, tomh: 10, shaker: 13, cowbell: 15 };
  // The order to enter a beat in: foundation first.
  const ENTRY_ORDER = ['kick', 'snare', 'clap', 'rim', 'chh', 'ohh', 'shaker', 'toml', 'tomh', 'cowbell', 'clave'];
  const DIV_NAME = { 2: '1/8', 3: '8T', 4: '1/16', 6: '16T', 8: '1/32' };
  const MAX_STEPS = 64;
  const PAGE = 16;

  // Kits to try, chosen by name from SLOOP's kit list.
  const KIT_BY_BEAT = {
    'basic-rock': 'ACOUSTIC', 'rock-push': 'ACOUSTIC', 'pop-rock': 'ACOUSTIC', 'half-time': 'ACOUSTIC',
    motown: 'VINTAGE', 'stomp-clap': 'ACOUSTIC', 'heavy-stomp': 'DEEP', 'bo-diddley': 'ACOUSTIC',
    'funk-16': 'TIGHT', 'funky-drummer': 'DUST', impeach: 'DUST', amen: 'DUST',
    disco: 'DISCO', house: 'HOUSE', 'deep-house': 'D.HOUSE', techno: 'TECHNO',
    electro: 'ELECTRO', dnb: 'JUNGLE', 'uk-garage': 'GARAGE', dubstep: 'DUBSTEP',
    'boom-bap': 'BOOMBAP', lofi: 'LO-FI', trap: 'TRAP',
    'son-clave-32': 'LATIN', 'son-clave-23': 'LATIN', 'rumba-clave': 'LATIN', tresillo: 'LATIN',
    dembow: 'DEMBOW', 'bossa-nova': 'JAZZ', samba: 'LATIN', 'one-drop': 'ACOUSTIC', steppers: 'ACOUSTIC', cumbia: 'LATIN',
    afrobeats: 'AFRO', 'bell-12-8': 'TRIBAL', shuffle: 'ACOUSTIC', 'ballad-12-8': 'VINTAGE', waltz: 'JAZZ',
  };
  const KIT_BY_SITE_KIT = { electro: '909', boom808: '808', live: 'ACOUSTIC', vintage: 'VINTAGE', dust: 'DUST', modern: '909', raw: 'ACOUSTIC', latin: 'LATIN', minimal: 'TECHNO' };

  // This site's swing (50% straight to 75%) on SLOOP's scale (0 straight to 100 = 75 / 25).
  function swingValue(percent) {
    return Math.max(0, Math.min(100, Math.round((percent - 50) * 4)));
  }

  function usedIds(p) {
    return ENTRY_ORDER.filter((id) => p.tracks[id] && p.tracks[id].some(Boolean));
  }

  function laneFor(id, used) {
    if (id !== 'clave') return LANE_OF[id];
    return used.includes('rim') ? 14 : 7; // RIM, or CONGA when the rim is busy
  }

  // Everything needed to enter a pattern on the device.
  function plan(p) {
    const n = M.total(p);
    const used = usedIds(p);
    const triplet = p.spb === 3 || p.spb === 6;
    const division = DIV_NAME[p.spb * p.unit / 4];
    const lanes = used.map((id) => {
      const lane = laneFor(id, used);
      const def = LANES[lane];
      return {
        id, lane, name: def.name, white: WHITE[lane], pick: BLACK[def.pick].name, pickIndex: def.pick, second: !!def.second,
        steps: p.tracks[id].slice(0, n),
      };
    });
    return {
      steps: n,
      fits: n <= MAX_STEPS && !!division,
      reason: !division ? 'Choose a coarser grid for Sloop. The smallest supported division here is 1/32.' : n > MAX_STEPS ? 'FM1 maximum is 64 steps' : '',
      pages: Math.ceil(n / PAGE),
      div: division || 'Unsupported',
      triplet,
      swing: triplet || p.spb===2 ? 0 : swingValue(p.swing),
      bpm: p.bpm * 4 / p.unit,
      kit: KIT_BY_BEAT[p.id] || KIT_BY_SITE_KIT[p.kit] || 'ACOUSTIC',
      lanes,
    };
  }

  // MIDI notes for the importer in SLOOP's web editor.
  function noteMap(p) {
    const used = usedIds(p);
    const map = {};
    used.forEach((id) => (map[id] = LANES[laneFor(id, used)].gm));
    return map;
  }

  /* ---------- drawing ---------- */

  // A strip of the FM-1's keys. opts:
  //   levels   level (0-3) of each white key, or null for a key past the end
  //   beats    beat colour (0-3) of each white key
  //   starts   true where a beat starts
  //   pick     index of the black key to light, or -1
  //   names    show note names instead of key numbers
  function keyboard(opts) {
    const whites = h('div', { class: 'kb-whites' });
    for (let i = 0; i < PAGE; i++) {
      const lv = opts.levels ? opts.levels[i] : 0;
      let cls = 'kb-w b' + (opts.beats ? opts.beats[i] : Math.floor(i / 4));
      if (lv == null) cls += ' off';
      else if (lv) cls += ' l' + lv;
      if (opts.starts ? opts.starts[i] : i % 4 === 0) cls += ' start';
      whites.append(h('span', { class: cls }, h('i', null, opts.names ? WHITE[i] : String(i + 1))));
    }
    const kb = h('div', { class: 'kb' + (opts.names ? ' kb-big' : ''), 'aria-hidden': 'true' }, whites);
    BLACK.forEach((b, i) => {
      kb.append(h('span', {
        class: 'kb-b' + (i === opts.pick ? ' pick' : ''),
        style: 'left:' + (((b.after + 1) / PAGE) * 100).toFixed(3) + '%',
      }));
    });
    return kb;
  }

  const list = (nums) => nums.join(', ');

  function laneEl(p, pl, lane) {
    const barLen = p.spb * p.beats;
    const pages = h('div', { class: 'dv-pages' });
    for (let pg = 0; pg < pl.pages; pg++) {
      const levels = [], beats = [], starts = [];
      const on = [], hard = [], ghost = [];
      for (let i = 0; i < PAGE; i++) {
        const s = pg * PAGE + i;
        if (s >= pl.steps) {
          levels.push(null); beats.push(0); starts.push(false);
          continue;
        }
        const lv = lane.steps[s] || 0;
        const inBar = s % barLen;
        levels.push(lv);
        beats.push(Math.floor(inBar / p.spb) % 4);
        starts.push(inBar % p.spb === 0);
        if (lv) on.push(i + 1);
        if (lv === 3) hard.push(i + 1);
        if (lv === 1) ghost.push(i + 1);
      }
      const text = h('p', { class: 'dv-keys' });
      if (!on.length) text.append('Nothing on this page.');
      else {
        text.append(h('b', null, on.length === 1 ? 'Key ' : 'Keys '), list(on));
        if (hard.length) text.append(h('span', { class: 'dv-lv' }, h('b', null, 'HARD '), list(hard)));
        if (ghost.length) text.append(h('span', { class: 'dv-lv' }, h('b', null, 'GHOST '), list(ghost)));
      }
      pages.append(h('div', { class: 'dv-page' },
        pl.pages > 1
          ? h('span', { class: 'dv-page-tag' }, 'Page ' + (pg + 1) + ' · steps ' + (pg * PAGE + 1) + ' to ' + Math.min(pl.steps, (pg + 1) * PAGE))
          : null,
        keyboard({ levels, beats, starts, pick: lane.pickIndex }),
        text
      ));
    }
    return h('div', { class: 'dv-lane' },
      h('div', { class: 'dv-lane-head' },
        h('b', { class: 'dv-sound' }, lane.name),
        h('span', { class: 'dv-pick' }, 'pick with ', h('kbd', null, lane.pick), lane.second ? ' (press until it shows)' : ''),
        h('span', { class: 'dv-from' }, DL.INST[lane.id].name + ' here')
      ),
      pages
    );
  }

  function setupEl(pl) {
    const item = (label, value, how) => h('span', { class: 'dv-set', title: how }, h('small', null, label), h('b', null, value));
    return h('div', { class: 'dv-setup' },
      item('Track', '4', 'Turn ALGORITHM to track 4, the orange drum track.'),
      item('Kit to try', pl.kit, 'Turn PRESETS on the drum track. Chosen by name, any kit works.'),
      item('Tempo', String(pl.bpm), 'SELECT on the TRACKS screen.'),
      item('Swing', String(pl.swing), 'KNOB 1 on the TRACKS screen. Sloop counts swing from 0 (straight) to 100.'),
      item('Div', pl.div, 'Hold SEQ and turn KNOB 2.'),
      item('Length', String(pl.steps), 'Hold SEQ and turn KNOB 4.')
    );
  }

  function notesEl(p, pl) {
    const notes = [];
    if (pl.lanes.some((l) => l.id === 'clave')) {
      const lane = pl.lanes.find((l) => l.id === 'clave');
      notes.push('Sloop has no clave sound, so the clave is on ' + lane.name + ' (key ' + (lane.lane + 1) + ') here.');
    }
    if(Object.keys(p.hits).length || p.human || Object.values(p.mix).some(m=>m.cycle)){
      notes.push('The keys show the base pattern. Rolls, probability, independent cycles and timing adjustments can change rendered MIDI notes. Check the import preview.');
    }
    if (pl.triplet) {
      notes.push('Triplet grid: set DIV to ' + pl.div + '. A bar is ' + p.spb * p.beats + ' steps and the beats start every ' + p.spb + ' keys, as the colours show. Swing does not apply.');
    } else if (p.spb === 8) {
      notes.push('A bar is ' + (p.beats * p.spb) + ' steps here. On a 1/16 grid you can get the same fast hats with RATCHET x2 on a step instead.');
      if (pl.swing > 0) notes.push('Sloop swings neighbouring steps, so on a 1/32 grid the swing will not land where it does here. Start from 0.');
    }
    if (p.beats !== 4) notes.push(p.beats + ' beats a bar: the pattern is simply ' + pl.steps + ' steps long.');
    if (pl.pages > 1) {
      notes.push('OCT+ and OCT− turn the page of 16 steps on the DRUMS grid.' +
        (p.bars > 1 ? ' To save work, enter the first bar, then hold EDIT and turn KNOB 2 right to double the pattern, and change only what differs.' : ''));
    }
    return notes.length ? h('ul', { class: 'dv-notes' }, notes.map((n) => h('li', null, n))) : null;
  }

  // Fill the <details> element a player keeps for the device.
  function renderPanel(box, p) {
    const pl = plan(p);
    let summary = box.querySelector('summary');
    if (!summary) {
      summary = h('summary');
      box.append(summary);
    }
    summary.textContent = '';
    summary.append(
      h('span', { class: 'dv-tag' }, 'FM1 · Sloop'),
      h('span', { class: 'dv-sum' }, 'Track 4 · ' + pl.kit + ' kit · ' + pl.bpm + ' BPM' + (pl.swing ? ' · swing ' + pl.swing : '') + ' · ' + pl.div + ' · ' + pl.steps + ' steps')
    );
    while (summary.nextSibling) summary.nextSibling.remove();
    if (!box.open) return;

    const body = h('div', { class: 'dv-body' }, setupEl(pl));
    if(p.unit===8)body.append(h('p',{class:'dv-warn'},'The grid counts eighth notes. Device tempo and MIDI use quarter notes, so their BPM is half the grid value.'));
    if (!pl.fits) {
      body.append(h('p', { class: 'dv-warn' }, pl.reason));
    } else if (!pl.lanes.length) {
      body.append(h('p', { class: 'dv-empty' }, 'Add some hits and the keys to press show up here.'));
    } else {
      body.append(
        h('p', { class: 'dv-how' }, 'On track 4, tap ', h('kbd', null, 'SEQ'), ' for the DRUMS grid. For each sound, press the ',
          h('span', { class: 'dv-swatch pick' }), ' black key to pick it, then the lit white keys: they are its steps.'),
        ...pl.lanes.map((lane) => laneEl(p, pl, lane))
      );
      if (pl.lanes.some((l) => l.steps.some((v) => v === 1 || v === 3))) {
        body.append(h('p', { class: 'dv-how dv-levels' }, h('span', { class: 'dv-swatch l3' }), ' hard and ', h('span', { class: 'dv-swatch l1' }),
          ' ghost hits: enter the step, turn ', h('kbd', null, 'KNOB 2'), ' to it, then ', h('kbd', null, 'KNOB 4'), ' to HARD or GHOST.'));
      }
      const notes = notesEl(p, pl);
      if (notes) body.append(notes);
    }
    if (pl.fits && pl.lanes.length) {
      body.append(h('div', { class: 'dv-actions' },
        h('button', {
          type: 'button', class: 'mbtn',
          onclick: () => {
            const name = DL.midi.download(p, noteMap(p));
            if (DL.toast) DL.toast('Saved ' + name);
          },
        }, 'Download MIDI'),
        h('span', { class: 'dv-fine' }, 'For Import MIDI in the Sloop web editor, with the drum track selected and DIV on ' + pl.div + '. If the preview offers a length other than ' + pl.steps + ' steps, untick that box.'),
        h('a', { class: 'dv-link', href: '#/learn/device' }, 'FM1 guide')
      ));
    } else {
      body.append(h('div', { class: 'dv-actions' }, h('a', { class: 'dv-link', href: '#/learn/device' }, 'FM1 guide')));
    }
    box.append(body);
  }

  // The whole keyboard with the 16 drum sounds, for the guide.
  function keymapEl() {
    const rows = LANES.map((lane, i) => {
      const site = Object.keys(LANE_OF).filter((id) => LANE_OF[id] === i).map((id) => DL.INST[id].name);
      if (i === 7) site.push('Clave');
      return h('tr', null,
        h('td', null, String(i + 1)),
        h('td', null, WHITE[i]),
        h('td', null, lane.name),
        h('td', null, BLACK[lane.pick].name + (lane.second ? ', twice' : '')),
        h('td', null, site.join(', ') || '–')
      );
    });
    return h('div', { class: 'keymap' },
      h('div', { class: 'keymap-kb' }, keyboard({ names: true, pick: -1 })),
      h('div', { class: 'table-wrap' }, h('table', null,
        h('thead', null, h('tr', null, ['Key', 'Note', 'Sound', 'Black key that picks it', 'On this site'].map((c) => h('th', null, c)))),
        h('tbody', null, rows)
      ))
    );
  }

  /* ---------- notes added to the lessons ---------- */
  const P = (html) => ({ t: 'p', html });
  const H = (text) => ({ t: 'h', text });
  const UL = (items) => ({ t: 'ul', items });
  const OL = (items) => ({ t: 'ol', items });
  const NOTE = (html) => ({ t: 'note', html });
  const TABLE = (head, rows) => ({ t: 'table', head, rows });
  const K = (s) => '<kbd>' + s + '</kbd>';

  const lessonNotes = {
    pulse: [
      P('<b>Tempo</b> is the ' + K('SELECT') + ' knob on the TRACKS screen (tap ' + K('HOME') + ' to get there), from 40 to 240 BPM. To tap it in instead, hold ' + K('GLO') + ' and tap key 16, the top white key, two or more times.'),
      P('The ' + K('PLAY') + ' light flashes on every beat, so there is always a silent metronome. For a click you can hear, tap ' + K('GLO') + ' until the GLOBAL page shows and turn ' + K('KNOB 3') + ' (CLICK) to REC or ON.'),
      P('<b>Four-on-the-floor</b>: turn ' + K('ALGORITHM') + ' to track 4, tap ' + K('SEQ') + ', press ' + K('F#3') + ' to pick the KICK, then white keys 1, 5, 9 and 13. Press ' + K('PLAY') + '.'),
    ],
    grid: [
      P('<b>The 16 white keys are the 16 steps.</b> Key 1 is the lowest white key (F3) and key 16 the highest (G5). Keys 1, 5, 9 and 13 are the four beats, and on the drum track they glow dimly so you can find them without counting.'),
      P('To get the step grid, turn ' + K('ALGORITHM') + ' to track 4 (the orange drum track) and tap ' + K('SEQ') + ' on the TRACKS screen. The DRUMS grid shows 16 sounds down and 16 steps across, the same picture as the grids on this site.'),
      P('Press a <b>black key</b> to choose which sound you are entering, then press <b>white keys</b> to switch its steps on and off. The keys light up on the steps that are set.'),
      { t: 'keymap' },
    ],
    'three-voices': [
      P('On track 4 the white keys play the drums: <b>KICK</b> is key 1 (F3), <b>SNARE</b> key 3 (A3) and <b>HAT</b> key 5 (C4). A black key plays the same sound as the white key on its left, which gives you two fingers for fast notes.'),
      P('On the DRUMS grid the black keys pick a sound instead: ' + K('F#3') + ' the kick, ' + K('G#3') + ' the snare, ' + K('D#4') + ' the hat. So the basic beat is ' + K('F#3') + ' then keys 1 and 9, ' + K('G#3') + ' then keys 5 and 13, ' + K('D#4') + ' then every odd key.'),
      P(K('PRESETS') + ' changes the kit without touching the pattern, so one beat can be auditioned as ACOUSTIC, 808, 909 and the rest.'),
    ],
    kick: [
      P('To move one hit rather than delete and re-enter it: on the DRUMS grid, turn ' + K('KNOB 1') + ' to the sound and ' + K('KNOB 2') + ' to the step, hold ' + K('OCT+') + ' for the step sheet, choose MOVE with ' + K('KNOB 1') + ' and turn ' + K('KNOB 2') + '. ' + K('OCT−') + ' closes the sheet.'),
      P('To slide the <b>whole</b> drum pattern a step earlier or later, hold ' + K('EDIT') + ' and turn ' + K('KNOB 1') + ' (SHIFT). ' + K('EDIT') + ' + ' + K('OCT−') + ' is undo.'),
    ],
    hats: [
      P('There are three hi-hats: <b>HAT</b> (key 5, picked with ' + K('D#4') + '), <b>OPEN HAT</b> (key 6, ' + K('F#4') + ') and <b>PEDAL HAT</b> (key 7, ' + K('D#4') + ' twice). As on this site, a closed or pedal hat cuts off a ringing open hat.'),
      P('For a quick row of hats, hold ' + K('ARP') + ' and hold the hat key: it repeats in time for as long as you hold it. ' + K('ARP') + ' + ' + K('KNOB 1') + ' sets the rate (1/8, 1/16, 1/32). While recording, the roll is written into the pattern.'),
      P('A single step can also repeat inside itself, a <b>ratchet</b>: hold ' + K('SEQ') + ', hold the step and turn ' + K('KNOB 3') + ' from x1 up to x4. That is how to get a burst of fast hats without changing the grid.'),
    ],
    dynamics: [
      P('The FM1\'s keys do not sense how hard you press, so Sloop gives every drum hit one of four <b>levels</b>: GHOST, SOFT, NORM and HARD.'),
      TABLE(['On this site', 'On Sloop'], [
        ['Ghost (small dot)', 'GHOST'],
        ['Normal', 'NORM'],
        ['Accent (>)', 'HARD'],
        ['–', 'SOFT, a step between ghost and normal'],
      ]),
      UL([
        '<b>While playing the keys:</b> hold ' + K('OCT−') + ' for ghost hits, ' + K('OCT+') + ' for hard ones.',
        '<b>On the DRUMS grid:</b> ' + K('KNOB 1') + ' to the sound, ' + K('KNOB 2') + ' to the step, then ' + K('KNOB 4') + ' moves that hit\'s level up and down.',
        '<b>Anywhere else:</b> hold ' + K('SEQ') + ', hold the step, turn ' + K('KNOB 2') + '. If the step holds several drums, ' + K('KNOB 1') + ' chooses which one you are changing.',
      ]),
      P('The grid on the FM1\'s screen draws the levels as shades. A softer hit is not only quieter, it also sounds a little darker, as a real drum does.'),
    ],
    swing: [
      P('Sloop counts swing from <b>0</b> (straight) to <b>100</b> (the strongest), where this site shows a percentage from 50 to 75. To convert, take the percentage, subtract 50 and multiply by 4.'),
      TABLE(['Here', 'On Sloop', 'Feel'], [
        ['50%', '0', 'Straight'],
        ['54%', '16', 'A slight lean'],
        ['58%', '32', 'Loose'],
        ['62%', '48', 'Clear bounce'],
        ['67%', '68', 'Approximate triplet timing within each pair'],
      ]),
      P('Swing for the whole song is ' + K('KNOB 1') + ' on the TRACKS screen. To swing only the drums, hold ' + K('SEQ') + ' and turn ' + K('KNOB 3') + '; a track\'s own swing is added to the global one.'),
      P('For timing that is looser than swing, a single step can be pushed early or late: hold ' + K('SEQ') + ', hold the step, turn ' + K('KNOB 4') + ' (NUDGE). On the drum track the whole step moves, every sound in it.'),
    ],
    syncopation: [
      P('On the keys, the off-beat "and" steps are 3, 7, 11 and 15, and the "e" and "a" steps are the even-numbered keys. Keys 1, 5, 9 and 13 glow dimly on the drum track, so anything you place between two glowing keys is off the beat.'),
    ],
    rock: [
      P('Kits to try: <b>ACOUSTIC</b>, a sampled studio kit, and its four treatments DEEP, TIGHT, BRIGHT and DUST. They are the first five on ' + K('PRESETS') + '. VINTAGE and 80S are worth a listen for older pop sounds.'),
    ],
    'funk-breaks': [
      P('Ghost notes are what make these beats, so this is the place to practise levels: enter all the snare hits, then go along them with ' + K('KNOB 2') + ' and turn the quiet ones down to GHOST with ' + K('KNOB 4') + '.'),
      P('The four-bar Amen break is 64 steps, exactly the most a Sloop track holds: four pages of 16, turned with ' + K('OCT+') + ' and ' + K('OCT−') + ' on the DRUMS grid. Kits to try: DUST for the sampled-from-vinyl sound, TIGHT for a clean one.'),
    ],
    'four-floor': [
      P('Kits to try: <b>DISCO</b>, <b>HOUSE</b>, <b>D.HOUSE</b>, <b>TECHNO</b>, MINIMAL and 909.'),
      P('The pumping sound of house, where everything ducks out of the way of the kick, is built in: hold ' + K('FX') + ' and turn ' + K('KNOB 3') + ' (DUCK).'),
    ],
    broken: [
      P('Kits to try: <b>ELECTRO</b> and 808 for electro, <b>GARAGE</b>, <b>JUNGLE</b> for drum and bass, and <b>DUBSTEP</b>.'),
      P('Drum and bass at 172 BPM is easier to enter with the pattern stopped or slowed down: set the tempo low with ' + K('SELECT') + ', get the steps right, then turn it back up.'),
    ],
    hiphop: [
      P('Kits to try: <b>BOOMBAP</b>, <b>LO-FI</b>, <b>TRAP</b>, DRILL and PHONK. For the dusty sampler sound of boom bap and lo-fi, hold ' + K('FX') + ' and turn ' + K('KNOB 2') + ' (DUST).'),
      P('<b>Trap hi-hats</b> can be done two ways. Either set the drum track to a finer grid, DIV 1/32 with LENGTH 32 (hold ' + K('SEQ') + ', ' + K('KNOB 2') + ' and ' + K('KNOB 4') + '), which gives two pages of keys per bar. Or stay on the normal 1/16 grid and put a <b>ratchet</b> on the steps that should roll: hold ' + K('SEQ') + ', hold the step, turn ' + K('KNOB 3') + ' to x2 for two fast hats in that step, x3 or x4 for more.'),
    ],
    latin: [
      P('Kits to try: <b>LATIN</b> and <b>DEMBOW</b>. Sloop has no clave sound, so play the clave patterns on <b>RIM</b> (key 8, picked with ' + K('A#3') + '), which is what drummers do on a kit anyway. CONGA (key 15) is another good home for them.'),
    ],
    triplets: [
      P('For a triplet grid, set the drum track\'s division to <b>8T</b>: hold ' + K('SEQ') + ' and turn ' + K('KNOB 2') + '. A bar is then 12 steps, so set LENGTH to 12 with ' + K('SEQ') + ' + ' + K('KNOB 4') + '. The beats now fall on keys 1, 4, 7 and 10, not on the four glowing keys.'),
      P('The waltz stays on the normal 1/16 grid with LENGTH 12: three beats of four steps, on keys 1, 5 and 9.'),
      P('Kits to try: <b>AFRO</b>, AMAPIANO, TRIBAL and JAZZ. Swing does nothing on a triplet division. For shuffle, play the first and third steps in each group of three.'),
    ],
    recipe: [
      P('The recipe works the same on the DRUMS grid: kick, then snare or clap, then hats, then levels, then one small extra.'),
      P('Sloop is also built for playing a beat in by hand. On an empty project press ' + K('REC') + ' and play the white keys freely, with no click and no count-in. Press ' + K('REC') + ' again on the "1" after your last bar: the loop closes, Sloop works out the tempo from its length, snaps your hits to the grid and plays it back. Press ' + K('REC') + ' while it plays to add another layer on top.'),
      UL([
        K('EDIT') + ' + ' + K('OCT−') + ' undoes the last take or edit.',
        'Hold ' + K('EDIT') + ' and press a drum\'s white key with the pattern stopped to remove that drum from the whole pattern.',
        'Hold ' + K('REC') + ' for about two seconds to clear the whole track.',
      ]),
    ],
    fills: [
      P('<b>Two bars from one:</b> hold ' + K('EDIT') + ' and turn ' + K('KNOB 2') + ' right. The pattern is copied after itself, 16 steps become 32. Then press ' + K('OCT+') + ' on the DRUMS grid for the second page and change its last few steps.'),
      P('<b>Fills on demand:</b> Sloop can keep a fill inside the pattern and play it only when you ask. Hold ' + K('SEQ') + ', hold a step and press ' + K('OCT+') + ' to cycle that step between normal, FILL ONLY and NO FILL. Then hold ' + K('GLO') + ' and hold key 9 to play the fill for as long as you hold it, or tap key 10 to make the next bar a fill. Mark the tom hits FILL ONLY and the steps they replace NO FILL, and one finger brings the fill in. The condition belongs to the step, so it covers every drum on it.'),
      P('<b>Taking things away:</b> hold ' + K('EDIT') + ' and press any black key to enter MUTE mode, then the white keys mute and unmute their drum. ' + K('GLO') + ' + key 4 mutes the whole drum track.'),
      P('<b>Phrases:</b> a loop can be stored in one of four sections, A to D. ' + K('SAVE') + ' + key 5 to 8 stores the current loop, ' + K('SAVE') + ' + key 1 to 4 plays a section from the next bar, and tapping several while ' + K('SAVE') + ' is held chains them, which is the A A A B shape from this lesson.'),
    ],
    device: [
      NOTE('These notes were written from the <a href="' + GUIDE_URL + '" target="_blank" rel="noopener">Sloop 2.8.5 guide</a> and have not been tried on a real FM1 yet. If a button does something else on your firmware version, the guide is right and this page is wrong.'),
      H('The drum track'),
      P('Sloop turns the FM1 into four tracks: three synths and a drum machine. Turn ' + K('ALGORITHM') + ' to <b>track 4</b>, the orange one. Now the 16 white keys play 16 drum sounds and ' + K('PRESETS') + ' picks the kit.'),
      { t: 'keymap' },
      H('Entering a beat step by step'),
      OL([
        'On track 4, tap ' + K('HOME') + ' for the TRACKS screen, then tap ' + K('SEQ') + '. The <b>DRUMS grid</b> opens: 16 sounds down, 16 steps across.',
        'Press a <b>black key</b> to pick a sound. ' + K('F#3') + ' is the kick; the table above lists the rest. ' + K('KNOB 1') + ' does the same thing.',
        'Press <b>white keys</b> to switch that sound\'s steps on and off. Key 1 is step 1, key 16 is step 16, and the keys light up where a step is set.',
        'Press ' + K('PLAY') + '. You can keep editing while it plays.',
        'To make a hit soft or hard, turn ' + K('KNOB 2') + ' to its step and ' + K('KNOB 4') + ' to GHOST, SOFT, NORM or HARD.',
      ]),
      P('With FM1 mode on, every grid on this site has a panel underneath that shows exactly which black key and which white keys to press for that beat.'),
      H('The same thing from any screen'),
      P('Hold ' + K('SEQ') + ' and the white keys become steps wherever you are; ' + K('SEQ') + ' + ' + K('HOME') + ' locks that open so both hands are free. A black key picks the sound, as on the grid. Holding ' + K('SEQ') + ' also puts the pattern settings on the knobs: ' + K('KNOB 2') + ' is DIV (the grid), ' + K('KNOB 3') + ' the track\'s swing and ' + K('KNOB 4') + ' the LENGTH in steps.'),
      H('How this site translates'),
      TABLE(['On this site', 'On the FM1 with Sloop'], [
        ['Tempo slider', 'SELECT on the TRACKS screen, or hold GLO and tap key 16'],
        ['Swing, 50 to 75%', 'SWING 0 to 100: KNOB 1 on the TRACKS screen. Subtract 50, multiply by 4'],
        ['Ghost, normal, accent', 'GHOST, NORM, HARD'],
        ['16-step grid', 'DIV 1/16, LENGTH 16'],
        ['Triplet grid, 12 steps', 'DIV 8T, LENGTH 12'],
        ['32-step grid', 'DIV 1/32, LENGTH 32, or ratchets on a 1/16 grid'],
        ['2 or 4 bars', 'LENGTH 32 or 64 (the most a track holds). OCT+ and OCT− turn the page'],
        ['3 beats a bar', 'LENGTH 12 on the 1/16 grid'],
        ['Clicking a drum name to mute it', 'Hold EDIT, press a black key, then the drum\'s white key'],
        ['Kit menu', 'PRESETS on the drum track'],
        ['Clave', 'RIM (key 8), or CONGA (key 15)'],
      ]),
      H('Sending a beat from this site to the FM1'),
      P('Sloop\'s web editor can read a MIDI file into the drum track, so a beat made here does not have to be entered by hand. Use <b>Download MIDI</b> in the FM1 panel under any grid, then:'),
      OL([
        'Connect the FM1 by USB, open the <a href="' + EDITOR_URL + '" target="_blank" rel="noopener">Sloop web editor</a> in Chrome or Edge and press Connect.',
        'Select the drum track and open the <b>Sequencer</b> page.',
        'Set <b>DIV</b> to the value the panel shows. The import reads the file at the track\'s current division.',
        'Press <b>Import MIDI</b>, choose the file, check the preview, and import. This replaces the drum pattern.',
        'Check the length before you confirm. The preview has a ticked box, "Set the track\'s length to … steps", and it counts up to the last hit, not to the end of the bar: the basic rock beat, whose step 16 is empty, comes out as 15. If the number is not the one the panel shows, untick the box and make sure LEN is right.',
      ]),
      P('The file carries the hits and their levels. Tempo, swing and kit are yours to set on the device.'),
      H('A first session, key by key'),
      OL([
        '<b>Basic rock.</b> ' + K('F#3') + ' then keys 1 and 9. ' + K('G#3') + ' then keys 5 and 13. ' + K('D#4') + ' then keys 1, 3, 5, 7, 9, 11, 13 and 15.',
        '<b>Turn it into house.</b> ' + K('F#3') + ' and add keys 5 and 13 to the kick. ' + K('F#4') + ' then keys 3, 7, 11 and 15 for the open hat.',
        '<b>Turn that into dembow.</b> ' + K('G#3') + ', press keys 5 and 13 again to clear them, then press 4, 7, 12 and 15.',
        '<b>Swing.</b> Enter a boom-bap beat and turn ' + K('KNOB 1') + ' on the TRACKS screen from 0 to 40.',
        '<b>Accents.</b> Put hats on all 16 keys, then go to steps 1, 5, 9 and 13 with ' + K('KNOB 2') + ' and raise each to HARD with ' + K('KNOB 4') + '.',
      ]),
      H('What the FM1 adds'),
      UL([
        '<b>Ratchets:</b> one step repeating two to four times inside itself, for rolls.',
        '<b>Nudge:</b> a step moved slightly early or late, for feel that swing cannot give.',
        '<b>Fill conditions:</b> steps that play only when you call a fill, or only when you do not.',
        '<b>Sections A to D:</b> four loops you can switch between and chain into a song.',
        '<b>Punch-in effects:</b> hold ' + K('FX') + ' and a key for effects such as stutters and rewinds on the whole mix.',
      ]),
      P('All of these are covered in the <a href="' + GUIDE_URL + '" target="_blank" rel="noopener">Sloop guide</a>.'),
    ],
  };

  DL.DEVICES.sloop = {
    id: 'sloop',
    name: 'M-VAVE FM-1 with the Sloop firmware',
    short: 'FM1',
    label: 'On the FM1 with Sloop',
    WHITE, BLACK, LANES,
    plan, noteMap, swingValue, renderPanel, keymapEl, lessonNotes,
  };

  DL.device.init();
})();
