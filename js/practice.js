(function (DL) {
  const {
    h,
    model: M,
    ui: { button, row, note, details, label, select },
  } = DL;
  const modes = [
    'Identify a drum',
    'Find the pulse',
    'Copy the kick',
    'Missing drum',
    'Straight or swung?',
    'Rebuild the groove',
    'Hear the accents',
    'What changed?',
    'Beat detective',
    'Tap it back',
    'Playground',
    'Sound design',
    'Hardware quiz',
    'Final project',
  ];
  const choose = (a, seed) => a[seed % a.length];
  function teacher(pl, copyText) {
    const target = select('Hide track', [
      ['all', 'All drums'],
      ['none', 'None · answer key'],
      ...DL.INSTRUMENTS.map((i) => [i.id, i.name]),
    ]);
    const box = details(
      'Teacher tools',
      row(
        label('Hide track', target),
        button(
          'Copy exercise link',
          () => {
            const p = pl.pattern;
            if (target.value === 'none') return DL.toast('For an exercise link, choose at least one drum to hide');
            if (
              !Object.values(p.tracks).some((a) => a.some(Boolean)) ||
              (target.value !== 'all' && !p.tracks[target.value].some(Boolean))
            )
              return DL.toast('Choose a track with hits');
            copyText(
              location.href.split('#')[0] + '#/practice/task/' + target.value + '/' + M.encode(p),
              'Exercise link copied',
            );
          },
          'btn small',
        ),
        button(
          'Print worksheet',
          () => {
            const p = pl.pattern;
            const paper = h(
              'section',
              { class: 'worksheet' },
              h('h1', null, p.name),
              h('p', null, p.bpm + ' BPM · ' + p.beats + ' beats per bar · ' + p.spb + ' steps per beat'),
            );
            for (let bar = 0; bar < p.bars; bar++) {
              const len = p.spb * p.beats;
              paper.append(h('h2', null, 'Bar ' + (bar + 1)));
              for (const id of pl.trackIds()) {
                const a = p.tracks[id].slice(bar * len, (bar + 1) * len);
                if (!p.tracks[id].some(Boolean)) continue;
                paper.append(
                  h('p', null, DL.INST[id].name),
                  row(
                    a.map((v, i) =>
                      h(
                        'span',
                        { class: i % p.spb ? '' : 'down' },
                        target.value === 'all' || target.value === id ? ' ' : ['·', 'o', 'x', 'X'][v],
                      ),
                    ),
                  ),
                );
              }
            }
            document.body.append(paper);
            document.body.classList.add('printing');
            window.print();
            document.body.classList.remove('printing');
            paper.remove();
          },
          'btn small',
        ),
      ),
      note(
        'A link contains the beat and the exercise. Anyone with the link can practise locally. The answer is embedded in the link. Exercises use base hits and levels without performance effects.',
      ),
    );
    return box;
  }
  function practice({ view, mount, arg, challengeEl, cleanups, beatOptions }) {
    document.title = 'Practice · Drum Lab';
    const [type, track, encoded] = arg?.split('/') || [];
    if (type === 'poly') return DL.poly.playground(view, cleanups);
    const library = type === 'beat' && Object.hasOwn(DL.PATTERN_MAP, track) && DL.PATTERN_MAP[track];
    const picker = h('select', {
      'aria-label': 'Practice a library beat',
      onchange: () => { if (picker.value) location.hash = '#/practice/beat/' + picker.value; },
    }, h('option', { value: '', disabled: true }, 'Choose a beat…'), beatOptions());
    picker.value = library ? library.id : '';
    if (type === 'beat' && !library) {
      location.replace('#/library');
      return;
    }
    const body = h('section', { class: 'practice-card' });
    if (library) {
      const { name, id, tracks } = library;
      const voices = Object.keys(tracks);
      const voice = encoded === 'all' || voices.includes(encoded) ? encoded
        : voices.includes('kick') ? 'kick' : voices[0];
      const part = select('Rebuild', [
        ...voices.map((v) => [v, DL.INST[v].name]), ['all', 'Full beat'],
      ], voice, (v) => { location.hash = '#/practice/beat/' + id + '/' + v; });
      const score = h('span', { role: 'status', class: 'hint' });
      const update = () => {
        const data = DL.learning.load();
        score.textContent = DL.learning.beatResult(data, library);
        for (const option of part.options) {
          const v = option.value;
          const done = data.challenges['beat:' + id + ':' + v];
          option.textContent = (v === 'all' ? 'Full beat' : DL.INST[v].name) + (done ? ' ✓' : '');
        }
      };
      document.title = 'Practice ' + name + ' · Drum Lab';
      view.append(
        h('p', { class: 'eyebrow' }, h('a', { href: '#/practice' }, 'Practice'), ' · Beat library'),
        h('h1', null, name),
        row(label('Practice a library beat', picker), label('Rebuild', part),
          DL.learning.favoriteButton(library), score),
        body,
        h('nav', { class: 'lesson-nav' },
          h('a', { href: '#/beat/' + id }, '← Explore this beat'),
          h('a', { class: 'btn small', href: '#/progress' }, 'My progress →')),
      );
      update();
      rebuild(library, voice === 'all' ? voices : [voice], 'beat:' + id + ':' + voice, update);
      return;
    }
    const shared = type === 'task' ? M.decode(encoded || '') : null;
    const daily = type === 'daily';
    const day = new Date().toISOString().slice(0, 10);
    const seed = daily ? Math.floor(Date.now() / 86400000) : Math.floor(Math.random() * 100000);
    const index = daily ? seed % 9 : type === 'task' ? 3 : Math.max(0, modes.indexOf(modes[Number(type)]));
    const title = shared ? 'Your exercise' : modes[index];
    const pick = select(
      'Activity',
      modes.map((m, i) => [i, i + 1 + ' · ' + m]),
      index,
      (v) => (location.hash = '#/practice/' + v),
    );
    const result = h('p', { role: 'status', class: 'result' });
    const stats = note('');
    function progress(win) {
      const data = DL.store.get('practice', {});
      if (win) {
        data[daily ? day : shared ? 'assignment' : index] = true;
        if (!DL.store.set('practice', data)) DL.toast('Progress could not be saved');
      }
      stats.textContent =
        modes.filter((_, i) => data[i]).length +
        ' activities completed · ' +
        (data[day] ? 'Daily exercise complete' : 'Try today’s challenge');
    }
    progress();
    const href = (i) => '#/practice/' + i;
    view.append(
      h('p', { class: 'eyebrow' }, 'Train your ear'),
      h('h1', null, 'Practice'),
      row(
        label('Activity', pick),
        label('Practice a library beat', picker),
        h('a', { class: 'btn small', href: href('daily') }, 'Daily challenge'),
        h('a', { class: 'btn small', href: href('poly') }, 'Polyrhythm playground'),
        [10, 11, 13].includes(index)
          ? null
          : button(
              'New round',
              () => {
                if (daily || shared) location.hash = href(index);
                else DL.route();
              },
              'btn small',
            ),
      ),
      stats,
      body,
      h(
        'nav',
        { class: 'lesson-nav' },
        h('a', { href: href((index + modes.length - 1) % modes.length) }, '← Previous activity'),
        h('a', { class: 'btn primary', href: href((index + 1) % modes.length) }, 'Next activity →'),
      ),
    );
    body.append(h('h2', null, (daily ? 'Today · ' : '') + title));
    if (
      type === 'task' &&
      (!shared || !shared.tracks || (track !== 'all' && !Object.hasOwn(shared.tracks, track)))
    ) {
      body.append(note('This exercise link is incomplete. Choose a new round.'));
      return;
    }
    const beat = choose(
      DL.PATTERNS.filter((d) => !d.bars && !d.beats && !d.spb && Object.keys(d.tracks).length <= 4),
      Math.floor(seed / 2),
    );
    const basic = DL.PATTERN_MAP['basic-rock'];
    function listen(def, text = 'Listen', player) {
      const b = button(text, () => {
        if (player) {
          const { bpm, swing, kit } = player.pattern;
          Object.assign(source.pattern, { bpm, swing, kit });
          source.speed = player.speed;
          source.loopRange = player.loopRange;
        }
        DL.transport.toggle(source);
      }, 'btn primary');
      const source = {
        fixedTempo: true,
        pattern: M.fromDef({ ...def, name: 'Listening exercise' }),
        onStep() {},
        onPlay() {
          b.textContent = 'Stop';
        },
        onStop() {
          b.textContent = text;
        },
      };
      body.append(b);
      return source;
    }
    function quiz(options, answer, tip) {
      body.append(
        row(
          options.map((opt) =>
            button(
              opt,
              () => {
                const ok = opt === answer;
                result.textContent = ok ? 'Correct! ' + tip : 'Try again. ' + tip;
                if (ok) progress(true);
              },
              'btn',
            ),
          ),
        ),
        result,
      );
    }
    if (index === 0) {
      body.append(note('Listen to the sound, then choose the drum you hear. You can replay it before answering.'));
      const ids = ['kick', 'snare', 'chh'],
        id = choose(ids, seed);
      listen({ tracks: { [id]: 'x...' } });
      quiz(
        ids.map((i) => DL.INST[i].name),
        DL.INST[id].name,
        'Listen for a low thump, a sharp crack or a short tick.',
      );
    } else if (index === 4) {
      body.append(
        note('Listen to the hats. Choose Straight for even gaps or Swung for a long gap followed by a short one.'),
      );
      const swing = seed % 2 ? 64 : 50;
      listen({ ...DL.PATTERN_MAP['funk-16'], bpm: 86, swing });
      quiz(
        ['Straight', 'Swung'],
        swing === 50 ? 'Straight' : 'Swung',
        'Compare the gaps between consecutive hats.',
      );
    } else if (index === 7) {
      const ids = ['kick', 'snare', 'chh'],
        id = choose(ids, seed);
      const a = listen(basic, 'Listen A');
      const b = listen(
        { ...basic, tracks: { ...basic.tracks, [id]: basic.tracks[id].slice(0, -1) + 'x' } },
        'Listen B',
      );
      const ab = listen(basic, 'Alternate A and B'),
        indicator = h('output');
      ab.patternFor = (r) => (r % 2 ? b.pattern : a.pattern);
      ab.boundary = (r) => () => (indicator.textContent = r % 2 ? ' B' : ' A');
      body.append(indicator);
      body.append(note('Which instrument adds a pickup at the end?'));
      quiz(
        ids.map((i) => DL.INST[i].name),
        DL.INST[id].name,
        'Focus on the last sixteenth.',
      );
    } else if (index === 8) {
      const options = ['house', 'trap', 'waltz', 'shuffle'].map((id) => DL.PATTERN_MAP[id]);
      const d = choose(options, seed);
      listen(d);
      DL.rhythm.detective(body, d, options, progress);
    } else if (index === 9) {
      DL.rhythm.tap({ body, progress, seed, cleanups });
      const source = listen({ ...basic, bpm: 90 }, 'Play the pulse');
      const scores = [];
      const latest = h('div');
      body.append(note('Tap once on every beat. The feedback includes browser and device latency.'));
      const pad = button(
        'Tap',
        () => {
          if (!DL.transport.isPlaying(source) || source.zero == null)
            return DL.toast('Play and wait for the first beat');
          const dur = 60 / source.pattern.bpm,
            dt = DL.audio.ctx.currentTime - source.zero;
          const beat = Math.round(dt / dur);
          if (beat === source.last) return;
          if (source.last != null && beat !== source.last + 1) scores.length = 0;
          source.last = beat;
          const error = Math.round((dt - beat * dur) * 1000);
          latest.replaceChildren(DL.rhythm.offsetRow('Last tap', error, dur * 500));
          scores.push(Math.abs(error));
          if (scores.length > 8) scores.shift();
          const mean = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
          result.textContent =
            DL.rhythm.offsetText(error) +
            ' · mean error ' +
            mean +
            ' ms across ' +
            scores.length +
            ' taps';
          if (scores.length === 8 && mean < 100) result.textContent += ' · pulse steady!';
        },
        'btn primary tap-pad',
      );
      source.onStep = (s) => {
        if (s === 0 && source.zero == null) source.zero = source.playTime;
        if (s < 0) {
          scores.length = 0;
          source.zero = source.last = null;
        }
      };
      body.append(pad, latest, result);
    } else if (index === 10) {
      const pl = mount(
        { name: 'Start with a thump', bpm: 90, tracks: { kick: 'x... x... x... x...' } },
        { sandboxLink: true },
      );
      pl.el.classList.add('playground');
      pl.el.addEventListener('resetbeat', () => {
        for (const btn of body.querySelectorAll('button.btn')) btn.disabled = false;
      });
      body.append(note('Press play and tap the big squares. Add a new sound when you’re ready.'), pl.el);
      for (const id of ['snare', 'chh', 'clap'])
        body.append(
          button(
            'Add ' + DL.INST[id].name,
            (e) => {
              pl.pattern.tracks[id] = Array(16).fill(0);
              pl.renderGrid();
              e.currentTarget.disabled = true;
              if (Object.keys(pl.pattern.tracks).length === 4) progress(true);
            },
            'btn',
          ),
        );
    } else if (index === 11) {
      const pl = mount(basic, { kitSelect: true, sandboxLink: true });
      const tried = new Set();
      pl.el.addEventListener('resetbeat', () => {
        for (const slider of body.querySelectorAll('.sound-lab input')) {
          slider.value = slider.defaultValue;
          slider.nextElementSibling.textContent = slider.value;
        }
      });
      body.append(
        note(
          'A kick starts with a rapid fall in pitch. A snare mixes a pitched tone with filtered noise. Change one ingredient at a time.',
        ),
        pl.el,
      );
      for (const [id, field, min, max, value, title, tip] of [
        ['kick', 'pitch', -12, 12, 0, 'Kick pitch', 'Listen for the short attack and the lower tail.'],
        [
          'kick',
          'decay',
          0.25,
          2,
          1,
          'Kick decay',
          'Long bass tails can cover the next stroke. Shorten them in busy patterns.',
        ],
        ['snare', 'pitch', -12, 12, 0, 'Snare pitch', 'The tone and the filtered noise move together.'],
        [
          'chh',
          'decay',
          0.25,
          2,
          1,
          'Hat decay',
          'Hear more space between short hats. Try the open hat in the sandbox for a longer ring.',
        ],
      ])
        body.append(
          h(
            'div',
            { class: 'sound-lab' },
            DL.ui.slider(
              title,
              min,
              max,
              value,
              (v) => {
                tried.add(title);
                if (tried.size === 4) progress(true);
                (pl.pattern.mix[id] ||= {})[field] = v;
                pl.changed();
                DL.audio.audition(id, 2, pl.pattern.kit, pl.pattern.mix[id]);
              },
              field === 'pitch' ? 1 : 0.05,
            ),
            note(tip),
          ),
        );
    } else if (index === 12) {
      DL.rhythm.hardware(body, basic, mount);
      const questions = [
        [
          'Which key picks KICK in the Sloop drum grid?',
          ['F#3', 'G#3', 'D#4'],
          'F#3',
          'Start at the leftmost black key.',
        ],
        [
          'Which shortcut doubles a pattern?',
          ['EDIT + KNOB 2', 'SEQ + KNOB 3', 'OCT+'],
          'EDIT + KNOB 2',
          'Turn the knob to the right.',
        ],
        ['Which division gives triplets?', ['1/16', '8T', '1/32'], '8T', 'Count three steps per beat.'],
      ];
      const [q, opts, answer, tip] = choose(questions, seed);
      body.append(note(q));
      quiz(opts, answer, tip);
      body.append(h('a', { href: '#/learn/device' }, 'Read the FM1 guide'));
    } else if (index === 13) {
      body.append(
        note(
          'Build an original groove in the sandbox. Return here to check your draft. Finish by exporting the loop.',
        ),
      );
      const style = select(
        'Project style',
        ['basic-rock', 'house', 'trap', 'boom-bap', 'shuffle', 'jazz', 'dembow'].map((id) => [
          id,
          DL.PATTERN_MAP[id].name,
        ]),
      );
      body.append(
        row(
          label('Starting style', style),
          button(
            'Start from style',
            () => (location.hash = '#/sandbox/' + M.encode(M.fromDef(DL.PATTERN_MAP[style.value]))),
            'btn small',
          ),
        ),
      );
      const project = DL.unsaved || DL.store.get('project', null);
      const def = project?.sections?.[project.active];
      {
        const p = M.fromDef(M.read(def) || { tracks: {} }),
          rows = Object.values(p.tracks),
          n = p.beats * p.spb;
        const checks = [
          [rows.filter((a) => a.some(Boolean)).length >= 3, 'Use at least three voices.'],
          [rows.some((a) => a.includes(1) || a.includes(3)), 'Shape a hit with an accent or ghost.'],
          [
            p.bars >= 2 && rows.some((a) => a.some((v, i) => i >= n && v !== a[i % n])),
            'Create a second bar with a variation.',
          ],
          [
            rows.some(
              (a) =>
                a.slice(-p.spb).filter(Boolean).length >= 2 &&
                a.slice(-p.spb).some((v, i) => v !== a[n - p.spb + i]),
            ),
            'Vary the final beat with at least two hits on one drum.',
          ],
        ];
        body.append(
          h(
            'ul',
            null,
            checks.map(([ok, text]) => h('li', null, (ok ? '✓ ' : '○ ') + text)),
          ),
        );
        if (checks.every((c) => c[0])) {
          listen(def, 'Review project');
          body.append(
            note('Your groove is ready. Export a copy to finish.'),
            row(
              button(
                'Export MIDI',
                () => {
                  DL.midi.download(p, undefined, { swing: true });
                  progress(true);
                },
                'btn small',
              ),
              button(
                'Export WAV',
                async (e) => {
                  const b = e.currentTarget;
                  b.disabled = true;
                  try {
                    DL.io.download(
                      await DL.io.render([p]),
                      DL.midi.fileName(p).replace(/mid$/, 'wav'),
                      'audio/wav',
                    );
                    progress(true);
                  } catch (err) {
                    DL.toast(err.message);
                  } finally {
                    b.disabled = false;
                  }
                },
                'btn small',
              ),
            ),
          );
        }
      }
      body.append(h('a', { class: 'btn primary', href: '#/sandbox' }, 'Work on my project'));
    } else {
      const d =
        shared ||
        (index === 1
          ? { name: 'Pulse', tracks: { kick: 'x... x... x... x...' } }
          : index === 2
            ? choose([basic, DL.PATTERN_MAP['rock-push'], DL.PATTERN_MAP['pop-rock']], seed)
            : index === 6
              ? DL.PATTERN_MAP['funk-16']
              : beat);
      const voices = Object.keys(d.tracks);
      const ids = shared
        ? track === 'all'
          ? voices
          : [track]
        : index === 1 || index === 2
          ? ['kick']
          : index === 6
            ? ['snare']
            : index === 5
              ? voices
              : [choose(voices, seed)];
      rebuild(d, ids, 'practice:' + index, () => progress(true), index === 6);
    }
    function rebuild(d, ids, key, pass, accents = false) {
      const tracks = { ...d.tracks },
        target = {};
      for (const id of ids) {
        target[id] = tracks[id];
        tracks[id] = accents ? tracks[id].replace(/[oX]/g, 'x') : '';
      }
      const targetSound = { ...d, hits: {}, human: 0, bass: false, mix: {} };
      body.append(
        note(
          'Listen to the target first. ' +
            (accents
              ? 'Use Accent and Ghost to match the loud and soft hits.'
              : 'Draw the missing hits on ' + ids.map((i) => DL.INST[i].name).join(', ') + '.') +
            ' Press ▶ to hear your version, then choose Check my beat.',
        ),
      );
      const pl = mount({ ...targetSound, name: 'Your version', tracks }, { stepNumbers: true, sandboxLink: true });
      listen(targetSound, 'Hear the target', pl);
      body.append(pl.el);
      pl.el.append(
        challengeEl(
          pl,
          {
            goal: 'Recreate ' + ids.map((i) => DL.INST[i].name).join(', ') + '. Listen as often as you like.',
            target,
            success: 'Now try your own variation.',
          },
          key,
          pass,
        ),
      );
    }
  }
  DL.practice = { practice, teacher, modes };
})(window.DL);
