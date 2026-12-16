/* Device layouts are editable performance references. They never write device memory. */
(function (DL) {
  const { model: M, h } = DL;
  const layouts = [
    [
      'tr8s',
      'TR-8S',
      'Roland TR-8S',
      128,
      'Choose TR-REC, a variation A–H and a part. Use a new variation for each page and match the scale. Program accents on the accent track.',
      {
        kick: ['BD', 36],
        snare: ['SD', 38],
        toml: ['LT', 43],
        shaker: ['MT', 47],
        tomh: ['HT', 50],
        rim: ['RS', 37],
        clap: ['HC', 39],
        chh: ['CH', 42],
        ohh: ['OH', 46],
        clave: ['CC', 49],
        cowbell: ['RC', 51],
      },
    ],
    [
      'volca',
      'volca',
      'Korg volca beats',
      16,
      'Use STEP MODE, select a PART and tap the numbered keys. Save each page to a separate memory slot. There are eight slots. Approximate dynamics by adjusting part levels.',
      {
        kick: ['Kick', 36],
        snare: ['Snare', 38],
        toml: ['Lo tom', 43],
        tomh: ['Hi tom', 50],
        chh: ['Closed hat', 42],
        ohh: ['Open hat', 46],
        clap: ['Clap', 39],
        clave: ['Claves', 75],
        cowbell: ['Agogo', 67],
        shaker: ['Crash', 49],
      },
    ],
    [
      'cycles',
      'Cycles',
      'Elektron Model:Cycles',
      64,
      'Assign a machine to each track. Use grid recording, select a track and enter its trigs. Change pages with PAGE. Use velocity locks for accents. Check auto channel and track trigger notes.',
      {
        kick: ['T1 Kick', 0],
        snare: ['T2 Snare', 1],
        chh: ['T3 Metal', 2],
        ohh: ['T4 Metal', 3],
        toml: ['T5 Perc', 4],
        tomh: ['T6 Perc', 5],
      },
    ],
  ];
  for (const [id, short, name, max, tip, slots] of layouts) {
    function plan(p) {
      const ids = DL.INSTRUMENTS.slice()
        .reverse()
        .map((i) => i.id)
        .filter((k) => p.tracks[k]?.some(Boolean));
      const spare = Object.keys(slots).filter((k) => !ids.includes(k));
      const lanes = ids.map((k) => {
        const key = slots[k] ? k : spare.shift();
        const [part, note] = slots[key] || ['No free part'];
        return { id: k, part, note };
      });
      const overflow = ids.length - Object.keys(slots).length;
      const reason =
        overflow > 0
          ? 'Combine or omit ' + overflow + ' drum part(s).'
          : M.total(p) > max
            ? 'Split the beat into patterns of at most ' + max + ' steps.'
            : '';
      return { lanes, reason, fits: !reason, pages: Math.ceil(M.total(p) / 16) };
    }
    function noteMap(p) {
      const { lanes } = plan(p);
      const map = {};
      for (const l of lanes) if (l.note != null) map[l.id] = l.note;
      for (const [k, [, n]] of Object.entries(slots)) if (!Object.values(map).includes(n)) map[k] = n;
      return map;
    }
    function renderPanel(el, p, pl) {
      const { row, note, button, select } = DL.ui;
      const data = plan(p),
        body = h('div', { class: 'dv-body' });
      const title = h('summary', null, name + ' · ' + data.pages + ' page(s)');
      el.replaceChildren(title, body);

      if (!data.lanes.length) {
        body.append(note('Enter some hits to see the transfer guide.'));
        return;
      }
      const cards = data.lanes.flatMap((l) => Array.from({ length: data.pages }, (_, page) => ({ l, page })));
      const state = (pl[id + 'Page'] ||= { index: 0 });
      function draw(index) {
        if (pl.guidedSource && DL.transport.isPlaying(pl.guidedSource)) DL.transport.stop();
        state.index = (index + cards.length) % cards.length;
        const { l, page } = cards[state.index],
          start = page * 16,
          cells = p.tracks[l.id].slice(start, start + 16);
        const pick = select(
          'Part and page',
          cards.map(({ l, page }, i) => [
            i,
            DL.INST[l.id].name +
              ' · ' +
              l.part +
              ' · ' +
              (id === 'tr8s' ? 'Variation ' + String.fromCharCode(65 + (page % 8)) : 'Page ' + (page + 1)),
          ]),
          state.index,
          (v) => draw(+v),
        );
        const solo = (pl.guidedSource = {
          pattern: { ...p, bass: false, mutes: {}, solo: l.id },
          onPlay() {},
          onStep() {},
          onStop() {},
        });
        const pads = h('div', { class: 'machine-pads' }),
          status = note(''),
          chosen = cells.map(() => false);
        let memory = false;
        function paint() {
          [...pads.children].forEach((b, i) => {
            const v = memory ? +chosen[i] : cells[i];
            b.setAttribute('aria-pressed', String(!!v));
            b.textContent = i + 1 + (memory ? '' : ['', '°', '', '›'][v]);
            b.setAttribute(
              'aria-label',
              'Step ' +
                (i + 1) +
                ' ' +
                (memory ? (v ? 'chosen' : 'off') : ['rest', 'ghost', 'normal', 'accent'][v]),
            );
          });
        }
        cells.forEach((v, i) =>
          pads.append(
            button('', () => {
              if (memory) {
                chosen[i] = !chosen[i];
                paint();
                status.textContent = '';
              } else if (pl.opts.editable !== false) pl.setStep(l.id, start + i, v ? 0 : pl.paint || 2, true);
            }),
          ),
        );
        const test = button('Memory test', () => {
          if (memory) {
            const misses = cells.filter((v, i) => !!v !== chosen[i]).length;
            status.textContent = misses
              ? misses + ' different steps. Review the keys and try again.'
              : 'All steps correct!';
          } else {
            chosen.fill(false);
            status.textContent = 'Enter the pattern from memory.';
          }
          memory = !memory;
          test.textContent = memory ? 'Check keys' : 'Memory test';
          paint();
        });
        paint();
        const download = button('Download mapped MIDI', () => DL.midi.download(p, noteMap(p)));
        download.disabled = !data.fits;
        body.replaceChildren(
          note(tip),
          note(
            (p.bpm * 4) / p.unit +
              ' BPM · ' +
              (p.spb * p.unit) / 4 +
              ' steps per quarter note · ' +
              p.swing +
              '% swing. Match the timing by ear if the scale is unavailable. Verify MIDI notes and any substitute sounds.',
          ),
          note(data.reason),
          row(
            button('Back', () => draw(state.index - 1)),
            pick,
            button('Next part / page', () => draw(state.index + 1)),
          ),
          note((l.note == null ? 'No MIDI note' : 'MIDI ' + l.note) + ' · ° ghost · › accent'),
          pads,
          row(
            button('Play / stop drum', () => DL.transport.toggle(solo)),
            test,
            download,
          ),
          status,
        );
      }
      draw(state.index);
    }
    const lessonNotes = Object.fromEntries(
      DL.LESSONS.map((l) => [
        l.id,
        [{ t: 'p', html: tip + ' Use the part selector under the example to practise each page separately.' }],
      ]),
    );
    DL.DEVICES[id] = { id, name, label: name, short, plan, noteMap, renderPanel, lessonNotes };
  }
  DL.device.init();
})(globalThis.DL);
