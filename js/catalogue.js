(function (DL) {
  const { model: M, h } = DL;
  DL.GENRES.push({ id: 'more', name: 'More rhythms' });
  // Original study exercises. Each one isolates one idea, not a complete style.
  const studies = [
    [
      'jazz',
      'Jazz ride',
      132,
      { ohh: 'x.. x.x x.. x.x', chh: '... x.. ... x..', kick: 'o.. ... o.. ...' },
      'An open hat stands in for the ride. Count the skip notes on the last triplet of beats 2 and 4.',
      3,
    ],
    [
      'second-line',
      'Second line study',
      105,
      { snare: 'X..o ..Xo .o.o X..o', kick: 'x... ..x. x... ..x.', chh: '..x. ..x. ..x. ..x.' },
      'Listen for the loose snare responses between the marching bass drum strokes.',
    ],
    [
      'blues',
      'Blues shuffle',
      92,
      { kick: 'x.. x.. x.. x..', snare: '... X.. ... X..', chh: 'X.o X.o X.o X.o' },
      'A quiet pickup leads to each strong hat. Try changing the pickups to normal hits.',
      3,
    ],
    [
      'gospel',
      'Gospel fill study',
      94,
      {
        chh: 'x.x. x.x. x.x. ....',
        snare: '.... X..o .o.. xx..',
        tomh: '.... .... .... ..x.',
        toml: '.... .... .... ...x',
        kick: 'x... ..x. x..x ....',
      },
      'Leave space in the hats when the fill moves down the toms.',
    ],
    [
      'punk',
      'Punk drive',
      182,
      { kick: 'x... ..x. x.x. ..x.', snare: '.... X... .... X...', chh: 'xxxx xxxx xxxx xxxx' },
      'The fast hats keep driving through the backbeat. Cut them to eighths for a contrasting verse.',
    ],
    [
      'metal',
      'Double bass study',
      148,
      { kick: 'xxxx xxxx xxxx xxxx', snare: '.... X... .... X...', ohh: 'x... x... x... x...' },
      'Alternate feet on sixteenths. Drop the last kick of each group and listen for the gaps.',
    ],
    [
      'ska',
      'Ska offbeats',
      148,
      { rim: '..x. ..x. ..x. ..x.', kick: 'x... .... x... ....', chh: 'x.x. x.x. x.x. x.x.' },
      'The rim takes the role of short offbeat chords. Hear how the upbeats respond to the kick.',
    ],
    [
      'dancehall',
      'Dancehall study',
      96,
      { kick: 'x... ..x. x... ....', clap: '...x ..x. ...x ..x.', chh: 'x.x. x..o x.x. x..o' },
      'Compare the clap with dembow. The space in the kick changes the balance.',
    ],
    [
      'amapiano',
      'Amapiano study',
      112,
      { shaker: 'Xooo Xooo Xooo Xooo', toml: '.... ..x. ...x ..x.', kick: 'x... x... x... x...' },
      'Low toms suggest syncopated log drum answers. Shift their pitch while the shaker stays steady.',
    ],
    [
      'baile',
      'Brazilian funk · baile funk study',
      132,
      { kick: 'x..x .... x..x ....', tomh: '.... ..x. .... ..x.', clap: '.... x... .... x...' },
      'Trace the three strokes shared by kick and high tom in each half-bar.',
    ],
    [
      'footwork',
      'Footwork study',
      160,
      { kick: 'x.xx .... ..x. x.x.', clap: '.... .... X... ....', chh: 'x.x. x.x. x.x. x.x.' },
      'Quick kick clusters play against a half-time clap. Try slowing down before copying it.',
    ],
    [
      'jungle',
      'Jungle cut-up',
      168,
      { kick: 'x.x. .... ..xx ....', snare: '.... X..o .X.. ..Xo', chh: 'x.x. x.xx x.x. x.xx' },
      'The displaced second snare breaks the symmetry. Compare the final beat with the Amen break.',
    ],
    [
      'acid',
      'Acid house study',
      126,
      {
        kick: 'x... x... x... x...',
        clap: '.... x... .... x...',
        ohh: '..x. ..x. ..x. ..x.',
        rim: '...x ..x. .x.. ...x',
      },
      'Keep the floor pulse constant while the rim moves around it. Add bass in the sandbox.',
    ],
    [
      'industrial',
      'Industrial stomp',
      118,
      { kick: 'X... X... X... X...', toml: 'x..x ..x. .x.. x..x', cowbell: '.... x..x .... x..x' },
      'Low toms and a metallic answer overlap the pulse. Try a three-step tom cycle.',
    ],
    [
      'five',
      'Five beats · 5/4',
      112,
      { kick: 'X... .... .... x... ....', snare: '.... .... x... .... x...', chh: 'x.x. x.x. x.x. x.x. x.x.' },
      'Group five beats as three plus two. The kicks mark each group.',
      4,
      5,
    ],
    [
      'seven',
      'Seven beats · 7/4',
      117,
      {
        kick: 'x... .... x... .... x... .... ....',
        snare: '.... x... .... x... .... .... x...',
        chh: 'x... x... x... x... x... x... x...',
      },
      'Count 2 + 2 + 3. Notice the extra space before the downbeat.',
      4,
      7,
    ],
    [
      'seven-eight',
      'Seven eighths · 7/8',
      168,
      { kick: 'X. .. x. .. x. .. ..', chh: 'x. x. x. x. x. x. x.', snare: '.. x. .. x. .. .. x.' },
      'Count 2 + 2 + 3 in eighth notes. The displayed tempo counts eighths. At 168, a quarter note is 84 BPM.',
      2,
      7,
      8,
    ],
    [
      'hardcore',
      'Hardcore two-step',
      194,
      { kick: 'x.x. .... ..x. x...', snare: '.... X... .... X...', ohh: 'x... x... x... x...' },
      'Compare the kick pair before the first snare with the pair across beats three and four.',
    ],
    [
      'dadra',
      'Dadra counting study',
      94,
      {
        kick: 'X... .... .... .... .... ....',
        rim: '.... x... x... .... x... x...',
        shaker: 'x... .... .... X... .... ....',
      },
      'Count six pulses in two groups of three. Clap on one, wave on four and keep the other counts quiet. The drum sounds mark the groups of the tala.',
      4,
      6,
    ],
    [
      'tintal',
      'Tintal counting study',
      86,
      { kick: 'X... x... .... x...', rim: 'x.xx x.xx x.xx x.xx', chh: 'xxxx xxxx xxxx xxxx' },
      'Count 16 pulses in four groups. Clap on counts 1, 5 and 13 and wave on 9. This exercise marks the cycle, without attempting tabla syllables.',
    ],
  ];
  for (const [id, name, bpm, tracks, blurb, spb = 4, beats = 4, unit = 4] of studies) {
    const d = {
      id,
      name,
      bpm,
      tracks,
      blurb,
      spb,
      beats,
      unit,
      kit: 'live',
      genre: 'more',
      notes: [
        blurb,
        ...Object.entries(tracks).map(
          ([id, a]) =>
            DL.INST[id].name +
            ' on steps ' +
            M.parse(a)
              .flatMap((v, i) => (v ? [i + 1] : []))
              .join(', ') +
            '.',
        ),
      ],
    };
    DL.PATTERNS.push(d);
    DL.PATTERN_MAP[id] = d;
  }

  const pairs = {
    'basic-rock': 'rock-push',
    'rock-push': 'pop-rock',
    'pop-rock': 'basic-rock',
    'son-clave-32': 'rumba-clave',
    'rumba-clave': 'son-clave-32',
    'one-drop': 'steppers',
    steppers: 'one-drop',
    house: 'disco',
    disco: 'house',
    shuffle: 'blues',
  };
  function related(d) {
    const p = M.fromDef(d);
    return DL.PATTERNS.filter(
      (x) => x.id !== d.id && (x.bars || 1) === p.bars && (x.beats || 4) === p.beats && (x.spb || 4) === p.spb,
    )
      .map((other) => {
        const b = M.fromDef(other);
        let distance = 0;
        const changes = [];
        for (const { id, name } of DL.INSTRUMENTS) {
          const a = p.tracks[id],
            row = b.tracks[id];
          if (!a && !row) continue;
          for (let i = 0; i < M.total(p); i++) {
            const x = a?.[i] || 0,
              y = row?.[i] || 0;
            if (x !== y) {
              changes.push(name + ' ' + (i + 1) + (x && y ? ' level' : y ? ' added' : ' removed'));
              distance += x && y ? 0.25 : 1;
            }
          }
        }
        return { other, changes, distance: pairs[d.id] === other.id ? -1 : distance };
      })
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 3);
  }
  function dna(p) {
    const rows = Object.values(p.tracks).filter((a) => a.some(Boolean)),
      n = M.total(p);
    const hits = rows.flatMap((a) => a.flatMap((v, i) => (v ? [i] : [])));
    if (!hits.length) return 'Add a hit to see the rhythm profile.';
    const levels = rows.flat().filter(Boolean);
    const anticipations = rows.reduce(
      (sum, a) => sum + a.filter((v, i) => v && i % p.spb && !a[((Math.floor(i / p.spb) + 1) * p.spb) % n]).length,
      0,
    );
    let same = 0;
    for (const a of rows)
      for (let i = 0; i < Math.floor(n / 2); i++) if (a[i] === a[i + Math.floor(n / 2)]) same++;
    return (
      rows.length +
      ' voices · ' +
      hits.length +
      ' hits · ' +
      Math.round((100 * hits.length) / n / rows.length) +
      '% of active cells filled · ' +
      hits.filter((i) => i % p.spb).length +
      ' hits between beats · ' +
      Math.round((100 * same) / Math.floor(n / 2) / rows.length) +
      '% agreement between halves · ' +
      levels.filter((v) => v === 3).length +
      ' accents · ' +
      levels.filter((v) => v === 1).length +
      ' ghosts · ' +
      anticipations +
      ' possible syncopations (offbeat hits followed by a silent beat in that row).'
    );
  }
  function level(d) {
    const p = M.fromDef(d);
    const score =
      Object.keys(d.tracks).length +
      (p.spb !== 4 ? 2 : 0) +
      (p.beats !== 4 ? 2 : 0) +
      (p.bars - 1) +
      Object.values(p.tracks)
        .flat()
        .filter((v) => v === 1).length /
        5;
    return score <= 3 ? 'Easy' : score <= 5 ? 'Medium' : 'Advanced';
  }
  function filters(draw, resetGenre) {
    const { select, row } = DL.ui;
    const q = h('input', {
      type: 'search',
      placeholder: 'Find a beat…',
      'aria-label': 'Find a beat',
      oninput: draw,
    });
    const difficulty = select('Difficulty', ['All levels', 'Easy', 'Medium', 'Advanced'], null, draw);
    const feel = select(
      'Feel',
      ['All feels', 'Straight', 'Swung', 'Half-time', 'Four on the floor', 'Syncopated kick', 'FM1 compatible'],
      null,
      draw,
    );
    const tempo = select('Tempo', ['Any tempo', 'Under 100', '100–129', '130+'], null, draw);
    const grid = select('Grid', ['All grids', 'Sixteenths', 'Triplets', '32nds', 'Odd meter'], null, draw);
    const count = select('Instruments', ['Any voices', '1–2 voices', '3 voices', '4+ voices'], null, draw);
    const match = (d) => {
      const p = M.fromDef(d),
        k = p.tracks.kick || [],
        s = p.tracks.snare || p.tracks.clap || [],
        n = Object.keys(d.tracks).length;
      return (
        (d.name + ' ' + d.blurb).toLowerCase().includes(q.value.trim().toLowerCase()) &&
        (!difficulty.selectedIndex || difficulty.value === level(d)) &&
        [
          true,
          p.swing === 50 && p.spb !== 3,
          p.swing > 50,
          s.filter(Boolean).length === 1 && !!s[2 * p.spb],
          p.beats === 4 && [0, 1, 2, 3].every((i) => k[i * p.spb]),
          k.some((v, i) => v && i % p.spb),
          DL.DEVICES.sloop.plan(p).fits,
        ][feel.selectedIndex] &&
        [true, p.bpm < 100, p.bpm >= 100 && p.bpm < 130, p.bpm >= 130][tempo.selectedIndex] &&
        [true, p.spb * p.unit === 16, p.spb === 3, p.spb * p.unit === 32, p.beats % 2][grid.selectedIndex] &&
        [true, n < 3, n === 3, n > 3][count.selectedIndex]
      );
    };
    const { button, label, note } = DL.ui;
    const options = [difficulty, feel, tempo, grid, count];
    const extra = h(
      'div',
      { id: 'library-filters', hidden: true },
      note(
        'Try Easy with a tempo under 100 beats per minute to start slowly. Feel describes the groove. Grid sets how each beat divides.',
      ),
      row(
        label('Difficulty', difficulty),
        label('Feel', feel),
        label('Tempo (BPM)', tempo),
        label('Grid', grid),
        label('Instruments', count),
      ),
    );
    const toggle = button(
      'Filters',
      () => {
        extra.hidden = !extra.hidden;
        toggle.setAttribute('aria-expanded', String(!extra.hidden));
      },
      'btn small',
    );
    toggle.setAttribute('aria-controls', extra.id);
    toggle.setAttribute('aria-expanded', 'false');
    const total = h('span', { role: 'status', class: 'hint' });
    const clear = button(
      'Clear all',
      () => {
        options.forEach((o) => (o.selectedIndex = 0));
        q.value = '';
        resetGenre();
        draw();
        q.focus();
      },
      'btn small',
    );
    function update(n, genreOn) {
      const active = options.filter((o) => o.selectedIndex > 0).length;
      toggle.textContent = active ? 'Filters (' + active + ')' : 'Filters';
      total.textContent = n + (n === 1 ? ' beat' : ' beats');
      clear.hidden = !active && !q.value && !genreOn;
    }
    return { el: h('div', { class: 'library-search' }, row(q, toggle, clear, total), extra), match, update };
  }
  function tree() {
    const box = DL.ui.details(
      'Rhythm family tree',
      DL.ui.note('Follow shared musical ideas across styles. Each arrow leads to a listening comparison.'),
    );
    for (const [title, ...ids] of [
      ['Backbeat', 'basic-rock', 'rock-push', 'boom-bap', 'dnb'],
      ['3 + 3 + 2', 'tresillo', 'son-clave-32', 'bo-diddley', 'dembow', 'afrobeats'],
      ['Steady kick', 'disco', 'house', 'techno', 'acid'],
      ['Breaks', 'funk-16', 'amen', 'jungle'],
      ['Long and short', 'shuffle', 'blues', 'jazz'],
    ]) {
      box.append(
        DL.ui.row(
          h('b', null, title),
          ids.map((id, i) => [i ? '→' : '', h('a', { href: '#/beat/' + id }, DL.PATTERN_MAP[id].name)]),
        ),
      );
    }
    const stories = [
      [
        'The backbeat',
        'Listen to the snare in Chuck Berry’s “Johnny B. Goode” (1958), then isolate beats two and four in the rock grid. R&B drummers helped make this accent central to early rock and roll.',
        'basic-rock',
      ],
      [
        'Clave and cross-rhythms',
        'Count two bars against the opening of Bo Diddley’s “Bo Diddley” (1955). Compare its five attacks with Afro-Cuban son clave and the three attacks of tresillo.',
        'son-clave-32',
      ],
      [
        'From disco to house',
        'Follow the kick in Donna Summer’s “I Feel Love” (1977). Chicago house producers carried disco’s steady pulse into drum-machine arrangements. Compare the hats with Marshall Jefferson’s “Move Your Body” (1986).',
        'house',
      ],
      [
        'Sampling a break',
        'The Winstons’ “Amen, Brother” (1969) gave producers a drum break they could speed up and slice. Compare the original break with the cut-up rhythms of UK jungle in the 1990s.',
        'jungle',
      ],
      [
        'Swing and shuffle',
        'Count the ride pattern in the opening of Art Blakey and the Jazz Messengers’ “Moanin’” (1958). Compare the length of each pickup with a fixed triplet grid.',
        'jazz',
      ],
    ];
    for (const [title, story, id] of stories)
      box.append(
        h('h3', null, title),
        DL.ui.note(story),
        h('a', { href: '#/beat/' + id }, 'Play ' + DL.PATTERN_MAP[id].name),
      );
    return box;
  }
  const listen = {
    amen: 'The Winstons, “Amen, Brother” (1969), around 1:26. Follow the last two bars of the drum break.',
    'funky-drummer':
      'James Brown, “Funky Drummer” (full recording), around 5:20. Listen for the quiet snare between the backbeats.',
    impeach: 'The Honey Drippers, “Impeach the President”, opening seconds. Listen for the open hat.',
    'heavy-stomp': 'Led Zeppelin, “When the Levee Breaks”, opening seconds. Count the kick doubles.',
  };
  DL.catalogue = { related, dna, level, filters, tree, listen };
})(window.DL);
