(function (DL) {
  const { h, model: M } = DL;
  // Ordered sequence alignment. Matching one tap can never satisfy two notes.
  function score(expected, actual, tolerance = 115) {
    const dp = Array.from({ length: expected.length + 1 }, () => []);
    for (let i = 0; i <= expected.length; i++)
      for (let j = 0; j <= actual.length; j++) {
        if (!i && !j) {
          dp[0][0] = { matches: [], cost: 0 };
          continue;
        }
        const choices = [];
        if (i) choices.push(dp[i - 1][j]);
        if (j) choices.push(dp[i][j - 1]);
        const delta = Math.round(actual[j - 1] - expected[i - 1]);
        if (i && j && Math.abs(delta) <= tolerance) {
          const prev = dp[i - 1][j - 1];
          choices.push({
            matches: [...prev.matches, { target: i - 1, tap: j - 1, delta }],
            cost: prev.cost + Math.abs(delta),
          });
        }
        dp[i][j] = choices.sort((a, b) => b.matches.length - a.matches.length || a.cost - b.cost)[0];
      }
    const { matches, cost } = dp.at(-1).at(-1);
    const errors = matches.map((m) => m.delta);
    return {
      matches,
      errors,
      mean: errors.length ? Math.round(cost / errors.length) : null,
      missed: expected.length - errors.length,
      extra: actual.length - errors.length,
    };
  }

  const tolerance = 115;
  const offsetText = (ms) => ms === 0 ? 'On time' : Math.abs(ms) + ' ms ' + (ms < 0 ? 'early' : 'late');
  function offsetRow(name, delta, scale) {
    const type = delta == null ? 'missed' : delta < 0 ? 'early' : delta > 0 ? 'late' : 'on-time';
    return h('div', { class: 'offset-row ' + type },
      h('b', null, name),
      h('div', { class: 'offset-track', 'aria-hidden': 'true' }, delta == null ? null :
        h('i', { style: 'left:' + (50 + 50 * delta / scale) + '%' })),
      h('span', null, delta == null ? 'Missed' : offsetText(delta)));
  }

  // Both lanes share a time scale. Leave room for an early first tap.
  function timingChart(targets, taps, result, duration) {
    const x = (ms) => (ms + 160) * 100 / (duration + 320) + '%';
    const mark = (time, cls) => h('i', { class: cls, style: 'left:' + x(time) });
    const matched = new Set(result.matches.map((m) => m.tap));
    const extras = taps.filter((_, i) => !matched.has(i));
    const axis = h('div', { class: 'tap-axis', 'aria-hidden': 'true' },
      [0, 1, 2, 3, 4].map((i) => h('span', { style: 'left:' + x(i * duration / 4) }, i < 4 ? i + 1 : '')),
      h('div', { class: 'target-lane' }, targets.map((time) => mark(time, 'target-dot'))),
      h('div', { class: 'actual-lane' }, taps.map((time, i) => mark(time, matched.has(i) ? 'tap-dot' : 'extra-dot'))));
    const offsets = targets.map((ms, i) => {
      const match = result.matches.find((m) => m.target === i);
      return offsetRow('Step ' + (1 + Math.round(16 * ms / duration)), match?.delta, tolerance);
    });
    return h('section', { class: 'tap-chart', 'aria-label': 'Your timing' },
      h('h3', null, 'Your timing'),
      h('div', { class: 'tap-lanes' }, h('div', null, h('b', null, 'Target'), h('b', null, 'You')), axis),
      h('div', { class: 'offset-key', 'aria-hidden': 'true' },
        h('span', null, 'Early'), h('span', null, 'On time'), h('span', null, 'Late')),
      offsets,
      extras.length ? h('p', { class: 'extra-times' }, '× Extra taps · ',
        extras.map((ms) => Math.round(ms) + ' ms').join(', '), ' from the first beat.') : null,
      DL.ui.note('The center line is the target. Each side spans ' + tolerance + ' ms. Timing includes device latency.'));
  }

  function tap({ body, progress, cleanups, seed }) {
    const { row, note, button, select } = DL.ui;
    const chart = h('div');
    const status = h('p', { role: 'status' }),
      flash = h('output');
    const rhythms = ['x... ..x. x... ..x.', 'x..x ..x. ..x. x...', 'x... x.x. .... x.x.', 'x.x. .x.. x..x ....'];
    const level = select(
      'Tap rhythm',
      rhythms.map((_, i) => [i, 'Rhythm ' + (i + 1)]),
      seed % rhythms.length,
    );
    const pad = button(
      'Tap rhythm · Space',
      (e) => {
        if (!e.detail) hit();
      },
      'btn primary tap-pad',
    );
    const start = button('Listen then repeat', () => DL.transport.toggle(source), 'btn primary');
    level.addEventListener('change', () => {
      chart.replaceChildren();
      status.textContent = '';
      flash.textContent = '';
    });
    let taps = [],
      zero = null,
      targets = [],
      done = false;
    function hit() {
      if (zero == null || done || taps.length >= 48) return;
      const offset = 1000 * (DL.audio.ctx.currentTime - zero);
      if (offset < -150) return;
      taps.push(offset);
      DL.audio.audition('snare', 2, 'live');
      flash.textContent = taps.length + ' taps';
    }
    const source = {
      fixedTempo: true,
      click: 'beat',
      pattern: M.fromDef({ kit: 'live', bpm: 90, tracks: { snare: rhythms[0] } }),
      patternFor(round) {
        return round ? { ...this.pattern, mutes: { snare: true } } : this.pattern;
      },
      onPlay() {
        chart.replaceChildren();
        this.pattern.tracks.snare = M.parse(rhythms[+level.value]);
        targets = DL.timing.loop(this.pattern).map((e) => (e.time * 60000) / this.pattern.bpm);
        taps = [];
        done = false;
        zero = null;
        status.textContent = 'Listen for the snare…';
        flash.textContent = '';
        start.textContent = 'Cancel round';
        level.disabled = true;
        pad.focus();
      },
      onStep(s, p, r) {
        if (s < 0) return;
        if (r === 0 && s === 0) zero = this.playTime + 240 / this.pattern.bpm;
        if (r === 1 && s === 0) status.textContent = 'Your turn · repeat the snare';
        if (r === 2 && !done) {
          done = true;
          const result = score(targets, taps, tolerance);
          const win = !result.missed && !result.extra;
          status.textContent =
            (win ? 'Matched! ' : 'Try again. ') +
            result.missed +
            ' missed · ' +
            result.extra +
            ' extra' +
            (result.mean == null ? '' : ' · mean error ' + result.mean + ' ms');
          flash.textContent = '';
          chart.replaceChildren(timingChart(targets, taps, result, 240000 / this.pattern.bpm));
          if (win) progress(true);
          queueMicrotask(() => {
            if (DL.transport.isPlaying(this)) DL.transport.stop();
          });
        }
      },
      onStop() {
        zero = null;
        start.textContent = 'Listen then repeat';
        level.disabled = false;
        if (!done) status.textContent = 'Round cancelled.';
      },
    };
    function space(e) {
      if (e.code === 'Space' && DL.transport.isPlaying(source)) {
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) hit();
      }
    }
    document.addEventListener('keydown', space, true);
    cleanups.push(() => document.removeEventListener('keydown', space, true));
    pad.addEventListener('pointerdown', (e) => {
      if (!e.button) hit();
    });
    const input = select('Practice MIDI input', [['', 'Off']]);
    const midiStatus = note('Use any note on a connected pad to tap.');
    let ports, selected;
    function release() {
      if (selected) selected.onmidimessage = null;
      selected = null;
    }
    cleanups.push(release);
    input.onchange = () => {
      release();
      selected = ports?.get(input.value);
      if (selected)
        selected.onmidimessage = (e) => {
          if (e.data[0] >> 4 === 9 && e.data[2]) hit();
        };
    };
    const devices = button('Find practice pads', async () => {
      try {
        if (!navigator.requestMIDIAccess) throw Error('Web MIDI unavailable');
        ports = (await navigator.requestMIDIAccess({ sysex: false })).inputs;
        release();
        input.replaceChildren(new Option('Off', ''));
        for (const port of ports.values()) input.append(new Option(port.name, port.id));
        midiStatus.textContent = ports.size
          ? 'Choose a MIDI input. Any note counts as a tap.'
          : 'No MIDI inputs detected';
      } catch (e) {
        midiStatus.textContent = e.message;
      }
    });
    body.append(
      DL.ui.details('MIDI practice', row(devices, input), midiStatus),
      note(
        'Listen for one bar, then repeat the snare rhythm over the four clicks. The first click is accented. Timing includes device latency. Match every attack within 115 ms.',
      ),
      row(level, start),
      status,
      pad,
      flash,
      chart,
      h('h3', null, 'Steady pulse warm-up'),
    );
  }
  function detective(body, d, options, progress) {
    const { button, row, note } = DL.ui;
    const facts = {
      house: 'Four kicks and offbeat open hats',
      trap: 'Half-time clap with quick hat rolls',
      waltz: 'Three beats in each bar',
      shuffle: 'Long and short triplet steps',
    };
    const status = h('p', { role: 'status' });
    let i = 0;
    const choices = row();
    const question = h('h3');
    const steps = [
      ['Which style?', options.map((o) => o.name), d.name],
      ['What tempo?', [-20, 0, 20].map((v) => d.bpm + v + ' BPM'), d.bpm + ' BPM'],
      ['What gives it away?', Object.values(facts), facts[d.id]],
    ];
    function draw() {
      const [q, opts, answer] = steps[i];
      question.textContent = q;
      const start = Math.floor(Math.random() * opts.length);
      choices.replaceChildren(
        ...opts
          .slice(start)
          .concat(opts.slice(0, start))
          .map((o) =>
            button(
              o,
              () => {
                if (o !== answer) {
                  status.textContent = 'Listen again. Count the pulse and follow the high sounds.';
                  return;
                }
                status.textContent = 'Correct · ' + answer;
                if (++i < steps.length) draw();
                else {
                  question.textContent = d.name + ' · ' + d.bpm + ' BPM';
                  choices.replaceChildren(note(d.blurb));
                  progress(true);
                }
              },
              'btn small',
            ),
          ),
      );
    }
    body.append(question, choices, status);
    draw();
  }
  function hardware(body, basic, mount) {
    const { button, note, row, slider } = DL.ui;
    const pl = mount(
      { ...basic, name: 'FM1 · rehearsal', tracks: { ...basic.tracks, toml: '.... .... .... ..xx' } },
      { stepNumbers: true },
    );
    function condition() {
      for (const id of Object.keys(pl.pattern.tracks))
        for (const s of [14, 15]) pl.pattern.hits[id + ':' + s] = { when: 'fill' };
    }
    condition();
    const fill = button('Call fill', () => {
      pl.fill = !pl.fill;
      fill.setAttribute('aria-pressed', String(pl.fill));
    });
    let roll = 1;
    const ratchet = slider('Repeats on step 11', 1, 4, 1, (v) => {
      roll = v;
      pl.pattern.hits['chh:10'] = { roll };
    });
    const variation = button('Double and vary', () => {
      if (pl.pattern.bars !== 1) return;
      DL.transport.stop();
      M.resize(pl.pattern, 4, 4, 2);
      pl.setPattern(pl.pattern);
      pl.setStep('kick', 27, 2, false);
      variation.disabled = true;
    });
    pl.el.addEventListener('resetbeat', () =>
      queueMicrotask(() => {
        variation.disabled = false;
        condition();
        pl.pattern.hits['chh:10'] = { roll };
      }),
    );
    body.append(
      h('h3', null, 'Sloop rehearsal'),
      note(
        'Try SEQ + step + KNOB 3 on hat 11 for repeats. Mark steps 15 and 16 FILL ONLY with SEQ + step + OCT+. Hold GLO + key 9 to call the fill. Double with EDIT + KNOB 2 and add a kick on the second page, key 12.',
      ),
      pl.el,
      row(ratchet, fill, variation),
    );
  }
  DL.rhythm = { score, tap, detective, hardware, offsetRow, offsetText };
})(globalThis.DL);
