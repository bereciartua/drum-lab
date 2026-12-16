(function (DL) {
  const {
    h,
    model: M,
    ui: { button, row, note, details, label, select, slider, toggle },
  } = DL;
  function studio({ getProject, pl, loadSection, sequence, sync, copyText }) {
    const options = DL.INSTRUMENTS.map((i) => [i.id, i.name]);
    const core = ['kick', 'snare', 'chh', 'ohh'];
    let mode = 'Core + used',
      clipboard,
      target = 'kick';
    const track = select('Edit drum', options, target, (v) => {
      target = v;
      refresh();
    });
    const view = select(
      'Visible drums',
      [['Core + used', 'Main drums + used rows'], 'All instruments', ['Focus one', 'Only this drum']],
      mode,
      (v) => {
        mode = v;
        refresh();
      },
    );
    const controls = h('div'),
      mixer = h('div'),
      stepPanel = h('div'),
      pads = h('div', { class: 'pads' });
    const generator = h('div'),
      feel = h('div'),
      barControls = h('div');
    const editor = h('div', null, controls);
    const velocity = DL.composer.velocity(pl, () => target);
    const samples = DL.clips.samples(pl);
    const loop = DL.clips.loop(pl, loadSection);
    const pickDrum = label('Drum', track);
    const settings = row(label('Rows on the grid', view));
    const mixerTrack = select('Mixer drum', options, target, (v) => {
      track.value = target = v;
      refresh();
    });
    pl.showCore = () => {
      mode = view.value = 'Core + used';
      visible();
      pl.updateFlags?.();
    };
    function drumIn(container) {
      container.prepend(pickDrum);
      pickDrum.classList.add('target-drum');
      refresh();
    }
    const editNote = note(
      'Select a drum to add its row to the grid. Shift moves every hit one square and wraps at the edge. Solo lets you hear just this drum.',
    );
    editor.prepend(editNote, settings);
    const hitPage = h(
      'div',
      null,
      note(
        'Tap a square to select it. Changing a setting adds a hit if the square is empty. Return to All tools or press Escape to draw normally.',
      ),
      stepPanel,
    );
    const rhythmPage = h(
      'div',
      null,
      note(
        'Pulses is the number of hits. Euclidean rhythm replaces this row with evenly spaced hits. Make a variation changes one hit. Use Undo to go back.',
      ),
      generator,
    );
    const mix = h(
      'div',
      null,
      label('Drum to mix', mixerTrack),
      note('Tap the drum button to listen. Mute silences it. Solo plays only that drum. Both are temporary.'),
      mixer,
      note(
        'Level changes volume. Pan moves left or right. Pitch moves in semitones. Decay sets how long the sound lasts. Send adds room reverb.',
      ),
    );
    const perform = details(
      'Performance pads',
      note(
        'Play live with the numbered keys or tap the pads. Arm recording to write to the nearest step during playback.',
      ),
      pads,
    );
    const info = note('');
    function visible() {
      for (const r of pl.grid.querySelectorAll('.track')) {
        const id = r.firstChild.dataset.mute;
        r.classList.toggle('quiet', !!pl.pattern.solo && pl.pattern.solo !== id);
        r.hidden =
          mode === 'Focus one'
            ? id !== target
            : mode === 'Core + used' &&
              !core.includes(id) &&
              id !== target &&
              !pl.pattern.tracks[id].some(Boolean);
      }
    }
    const gridView = pl.refreshView;
    pl.el.addEventListener('mutechange', (e) => {
      const input = mixer.querySelector('[data-mix="' + e.detail + '"] input');
      if (input) input.checked = !!pl.pattern.mutes[e.detail];
    });
    pl.refreshView = () => {
      gridView();
      visible();
    };
    const fill = button('Fill', () => {
      pl.fill = !pl.fill;
      fill.setAttribute('aria-pressed', String(!!pl.fill));
    });
    const record = button('Record', () => {
      pl.record = !pl.record;
      record.setAttribute('aria-pressed', String(pl.record));
      if (pl.record && !DL.transport.isPlaying(pl)) DL.transport.play(pl);
    });
    const trackBar = row(record, fill);
    const recordingState = note('');
    function indicators() {
      recordingState.textContent = pl.record
        ? 'Recording into section ' + pl.activeSection + '. Press Record again to finish.'
        : 'Record adds your pad hits to the grid. Fill switches on hits marked Fill only under Edit beat → One hit.';
      pl.el.classList.toggle('recording', !!pl.record);
      pl.updateFlags?.();
    }
    pl.endRecord = () => {
      if (pl.record) record.click();
    };
    fill.addEventListener('click', indicators);
    record.addEventListener('click', indicators);
    indicators();
    const stopRecording = pl.onStop.bind(pl);
    pl.onStop = () => {
      stopRecording();
      pl.record = false;
      record.setAttribute('aria-pressed', 'false');
      indicators();
    };
    trackBar.classList.add('track-bar');
    perform.insertBefore(trackBar, pads);
    perform.insertBefore(recordingState, pads);
    pl.inputHit = (id, velocity = 100) => {
      const p = pl.pattern,
        lv = velocity < 70 ? 1 : velocity > 112 ? 3 : 2;
      DL.audio.audition(id, lv, p.kit, p.mix[id]);
      if (!pl.record || !DL.transport.isPlaying(pl) || pl.nowStep < 0) return;
      if (pl.playingSection && pl.playingSection !== pl.activeSection)
        return DL.toast('Record when the selected section plays');
      let pos = pl.nowStep % M.total(p);
      const beat = DL.transport.beatSeconds(pl, p);
      const half = (DL.timing.at(p, pos + 1) - DL.timing.at(p, pos)) * beat / 2;
      const range = DL.transport.range(pl, p);
      if (DL.audio.ctx.currentTime - pl.playTime > half) pos = pos + 1 >= range.end ? range.start : pos + 1;
      p.tracks[id][pos] = lv;
      p.hits[id + ':' + pos] = { velocity };
      const cell = pl.cellMap[id][pos];
      cell.classList.remove('l0', 'l1', 'l2', 'l3');
      cell.classList.add('l' + lv);
      cell.setAttribute('aria-label', pl.cellLabel(id, pos, lv));
      pl.changed();
      visible();
    };
    const order = ['kick', 'snare', 'chh', 'ohh', 'clap', 'rim', 'tomh', 'toml', 'shaker', 'cowbell', 'clave'];
    trackBar.append(DL.performance.stage(pl, getProject, fill, record, order));
    function playKey(e) {
      if (
        (!perform.open && !pl.live) ||
        e.repeat ||
        e.ctrlKey ||
        e.metaKey ||
        /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)
      )
        return;
      const index = '1234567890-'.indexOf(e.key);
      if (index >= 0) pl.inputHit(order[index]);
    }
    document.addEventListener('keydown', playKey);
    pl.el.addEventListener('dispose', () => document.removeEventListener('keydown', playKey));
    function refresh() {
      visible();
      velocity.refresh();
      if (!samples.hidden) samples.refresh();
      pl.visuals.render();
      pl.updateFlags?.();
      mixerTrack.value = target;
      const p = pl.pattern,
        n = M.total(p),
        len = p.beats * p.spb;
      const draw = () => {
        pl.setPattern(p);
        sync();
      };
      const source = select(
        'Copy bar',
        Array.from({ length: p.bars }, (_, i) => i + 1),
      );
      const dest = select(
        'To bar',
        [...Array.from({ length: p.bars }, (_, i) => i + 1), ...(p.bars < 4 ? [['new', 'New bar']] : [])],
        p.bars < 4 ? 'new' : 1,
      );
      function duplicate() {
        const a = (source.value - 1) * len;
        if (dest.value === 'new') M.resize(p, p.spb, p.beats, p.bars + 1);
        const b = (dest.value === 'new' ? p.bars - 1 : dest.value - 1) * len;
        for (const id in p.tracks) {
          p.tracks[id].copyWithin(b, a, a + len);
          for (let j = 0; j < len; j++) {
            const o = p.hits[id + ':' + (a + j)],
              key = id + ':' + (b + j);
            if (o) p.hits[key] = { ...o };
            else delete p.hits[key];
          }
        }
        draw();
      }
      function capture(id) {
        return p.tracks[id].map((v, i) => ({ v, o: p.hits[id + ':' + i] }));
      }
      function paste(data, shift = 0) {
        for (let i = 0; i < n; i++) {
          const hit = data[(i - shift + data.length) % data.length],
            key = target + ':' + i;
          p.tracks[target][i] = hit.v;
          if (hit.o) p.hits[key] = { ...hit.o };
          else delete p.hits[key];
        }
        draw();
      }
      const pulses = h('input', { type: 'number', min: 1, max: n, value: Math.min(5, n), 'aria-label': 'Pulses' });
      function euclid() {
        const k = Math.min(n, Math.max(1, Math.round(+pulses.value)));
        paste(Array.from({ length: n }, (_, i) => ({ v: (i * k) % n < k ? 2 : 0 })));
        info.textContent = k + ' hits spaced as evenly as possible across ' + n + ' steps.';
      }
      function mutate() {
        const data = capture(target);
        const i = data.findIndex(({ v }, i) => v && !data[(i + 1) % n].v);
        if (i < 0) {
          data[0] = { v: data[0].v ? 1 : 2 };
          info.textContent = 'Changed the downbeat to ' + (data[0].v === 1 ? 'a quiet ghost.' : 'a normal hit.');
        } else {
          data[(i + 1) % n] = data[i];
          data[i] = { v: 0 };
          info.textContent =
            'Moved ' +
            DL.INST[target].name +
            ' from step ' +
            (i + 1) +
            ' to ' +
            (((i + 1) % n) + 1) +
            ' to delay its attack.';
        }
        paste(data);
      }
      const solo = button(p.solo === target ? 'Unsolo' : 'Solo', () => {
        p.solo = p.solo === target ? null : target;
        refresh();
      });
      controls.replaceChildren(
        row(
          h('b', null, DL.INST[target].name),
          solo,
          button('Shift left', () => paste(capture(target), -1)),
          button('Shift right', () => paste(capture(target), 1)),
          button('Copy track', () => {
            clipboard = capture(target);
            DL.toast('Track copied');
          }),
          button('Paste track', () => (clipboard ? paste(clipboard) : DL.toast('Copy a track first'))),
          button('Clear track', () => paste([{ v: 0 }])),
        ),
      );
      barControls.replaceChildren(
        note(
          'Copy a whole bar, including every drum and its hit settings. Choosing an existing destination replaces that bar.',
        ),
        row(label('Copy bar', source), label('To bar', dest), button('Duplicate bar', duplicate)),
      );
      generator.replaceChildren(
        row(label('Pulses', pulses), button('Euclidean rhythm', euclid), button('Make a variation', mutate)),
        info,
        slider('Track length', 1, n, p.mix[target]?.cycle || n, (v) => {
          (p.mix[target] ||= {}).cycle = v === n ? 0 : v;
          pl.changed();
        }),
        note('Track length repeats just the first steps of this drum. Try a length of 3 against a 16-step loop.'),
      );
      feel.replaceChildren(
        note(
          'Humanise varies each hit by up to the number of milliseconds you choose. Set it to zero for exact timing. The bass plays a repeating low melody under your drums.',
        ),
        slider('Humanise (ms)', 0, 30, p.human, (v) => {
          p.human = v;
          pl.changed();
        }),
        toggle('Add bass accompaniment', p.bass, (v) => {
          p.bass = v;
          pl.changed();
        }),
      );
      const step = select(
        'Step',
        Array.from({ length: n }, (_, i) => i + 1),
        1,
        stepTools,
      );
      const hitBox = h('div');
      function stepTools() {
        const pos = step.value - 1,
          key = target + ':' + pos;
        const o = p.hits[key] || {};
        if (!hitPage.hidden) {
          pl.inspectStep = { id: target, pos };
          markStep();
          pl.updateFlags?.();
        }
        function set(k, v) {
          if (!p.tracks[target][pos]) {
            p.tracks[target][pos] = 2;
            pl.renderGrid();
          }
          (p.hits[key] ||= {})[k] = v;
          pl.changed();
        }
        hitBox.replaceChildren(
          note(
            'Velocity sets loudness. Negative nudge plays early and positive plays late. Chance is the probability of hearing the hit on each pass.',
          ),
          slider('Velocity', 1, 127, o.velocity || DL.midi.VELOCITY[p.tracks[target][pos]] || 100, (v) =>
            set('velocity', v),
          ),
          slider('Nudge (ms)', -40, 40, o.offset || 0, (v) => set('offset', v)),
          slider('Chance (%)', 0, 100, o.chance ?? 100, (v) => set('chance', v)),
          row(
            label(
              'Roll',
              select('Roll', [1, 2, 3, 4], o.roll || 1, (v) => set('roll', +v)),
            ),
            label(
              'Play',
              select(
                'Condition',
                [
                  ['always', 'Always'],
                  ['fill', 'Fill only'],
                  ['plain', 'Without fill'],
                  ['odd', 'Odd loops'],
                  ['even', 'Even loops'],
                ],
                o.when || 'always',
                (v) => set('when', v),
              ),
            ),
            button('Reset step settings', () => {
              delete p.hits[key];
              stepTools();
              pl.changed();
            }),
          ),
        );
      }
      stepPanel.replaceChildren(
        row(label('Step', step)),
        hitBox,
        note(
          'Roll divides this step into repeated hits. Play decides which loops include this hit. Switch Fill on or off under Play live.',
        ),
      );
      if (pl.inspectStep?.id === target && pl.inspectStep.pos < n) step.value = pl.inspectStep.pos + 1;
      stepTools();
      function mixerChannel(id) {
        const m = p.mix[id] || {};
        const set = (k, v) => {
          (p.mix[id] ||= {})[k] = v;
          pl.changed();
        };
        return h(
          'div',
          { class: 'mix-line', 'data-mix': id },
          row(
            button('Hear ' + DL.INST[id].name, () => DL.audio.audition(id, 2, p.kit, p.mix[id])),
            toggle('Mute', p.mutes[id], () => pl.toggleMute(id)),
            toggle('Solo', p.solo === id, (v) => {
              p.solo = v ? id : null;
              refresh();
            }),
          ),
          id === 'kick'
            ? slider('Sweep (ms)', 5, 180, m.sweep ?? Math.round(DL.KITS[p.kit].kick.sweep * 1000), (v) =>
                set('sweep', v),
              )
            : null,
          id === 'snare'
            ? slider('Noise (%)', 0, 100, m.noise ?? Math.round(DL.KITS[p.kit].snare.noiseMix * 100), (v) =>
                set('noise', v),
              )
            : null,
          id === 'kick'
            ? note('Sweep sets how fast the kick drops in pitch.')
            : id === 'snare'
              ? note('Noise blends the drum tone with the rattle of the wires.')
              : null,
          slider('Level', 0, 2, m.gain ?? 1, (v) => set('gain', v), 0.01),
          slider('Pan', -1, 1, m.pan || 0, (v) => set('pan', v), 0.05),
          slider('Pitch', -12, 12, m.pitch || 0, (v) => set('pitch', v)),
          slider('Decay', 0.2, 2, m.decay || 1, (v) => set('decay', v), 0.05),
          slider('Send', 0, 1, m.send || 0, (v) => set('send', v), 0.05),
        );
      }
      mixer.replaceChildren(mixerChannel(target));
      pads.replaceChildren(
        ...order.map((id, i) => button('1234567890-'[i] + ' · ' + DL.INST[id].name, () => pl.inputHit(id))),
      );
    }
    pl.syncStudio = refresh;
    function markStep() {
      pl.grid.querySelectorAll('.inspect-hit').forEach((c) => c.classList.remove('inspect-hit'));
      if (!hitPage.hidden && pl.inspectStep) {
        const { id, pos } = pl.inspectStep;
        pl.cellMap[id]?.[pos]?.classList.add('inspect-hit');
        pl.showStep(pos);
      }
    }
    pl.el.addEventListener('edit', markStep);
    pl.kitIn.addEventListener('change', refresh);
    pl.grid.addEventListener(
      'pointerdown',
      (e) => {
        if (!hitPage.hidden && e.target.closest('.cell')) e.stopImmediatePropagation();
      },
      true,
    );
    pl.grid.addEventListener(
      'click',
      (e) => {
        const c = e.target.closest('.cell');
        if (!c || hitPage.hidden) return;
        e.stopImmediatePropagation();
        track.value = target = c.dataset.t;
        pl.inspectStep = { id: target, pos: +c.dataset.s };
        refresh();
      },
      true,
    );
    pl.el.addEventListener('mutechange', () => pl.updateFlags?.());
    const midiIn = h('input', {
      type: 'file',
      accept: '.mid,.midi',
      'aria-label': 'Import MIDI',
      onchange: async () => {
        try {
          const file = midiIn.files[0];
          if (file.size > 2000000) throw Error('Choose a smaller clip');
          loadSection(DL.io.fromMidi(await file.arrayBuffer()));
        } catch (e) {
          DL.toast(e.message);
        } finally {
          midiIn.value = '';
        }
      },
    });
    const text = h('textarea', { placeholder: 'BD  x... x... x... x...', rows: 4, 'aria-label': 'Beat text' });
    const audible = h('input', { type: 'checkbox', checked: true });
    const swung = h('input', { type: 'checkbox' });
    const dry = h('input', { type: 'checkbox' });
    const repeats = select('Repeats', [1, 2, 4, 8]);
    const stem = select('WAV track', [['', 'Full mix'], ...options, ['bass', 'Bass']]);
    const wave = button(
      'Render WAV',
      async () => {
        wave.disabled = true;
        wave.textContent = 'Rendering…';
        try {
          const song = sequence().map((p) => ({ ...M.fromDef(M.toDef(p)), mutes: { ...p.mutes }, solo: p.solo }));
          if (
            stem.value &&
            !song.some((p) => (stem.value === 'bass' ? p.bass : p.tracks[stem.value]?.some(Boolean)))
          )
            return DL.toast('This stem has no notes');
          const data = await DL.io.render(song, {
            repeats: +repeats.value,
            dry: dry.checked,
            stem: stem.value,
            audible: audible.checked,
            fill: pl.fill,
          });
          DL.io.download(
            data,
            DL.midi.fileName(pl.pattern).slice(0, -4) + (stem.value ? '-' + stem.value : '') + '.wav',
            'audio/wav',
          );
        } catch (e) {
          DL.toast(e.message);
        } finally {
          wave.disabled = false;
          wave.textContent = 'Render WAV';
        }
      },
      'btn small',
    );
    const midi = button(
      'Download MIDI',
      () => {
        const p = pl.pattern,
          dev = DL.device.current;
        if (dev && !dev.plan(p).fits)
          return DL.toast(dev.plan(p).reason || 'Reduce the pattern to 64 steps or switch off FM1 mode');
        if (!Object.values(p.tracks).some((a) => a.some(Boolean))) return DL.toast('Add a hit first');
        DL.midi.download(p, dev?.noteMap(p), {
          swing: !dev && swung.checked,
          audible: audible.checked,
          fill: pl.fill,
        });
      },
      'btn small',
    );
    const why = note('');
    function checkMidi() {
      midi.disabled = !!DL.device.current && !DL.device.current.plan(pl.pattern).fits;
      swung.disabled = !!DL.device.current;
      midi.title = midi.disabled ? DL.device.current.plan(pl.pattern).reason || 'FM1 maximum is 64 steps' : '';
      why.textContent = midi.title;
    }
    const offDevice = DL.device.onChange(checkMidi);
    pl.el.addEventListener('dispose', offDevice);
    pl.el.addEventListener('edit', checkMidi);
    checkMidi();
    const importer = h(
      'div',
      null,
      note(
        'MIDI imports up to four bars of supported General MIDI drums, quantised to the nearest supported grid. Text without a header uses the current grid.',
      ),
      row(label('Import MIDI', midiIn)),
      label('Or paste a text beat', text),
      row(
        button(
          'Import text',
          () => {
            try {
              loadSection(DL.io.fromText(text.value, pl.pattern));
            } catch (e) {
              DL.toast(e.message);
            }
          },
          'btn small',
        ),
      ),
    );
    const files = h(
      'div',
      null,
      h('h3', null, 'Audio file · WAV'),
      note(
        'Save what you hear, including effects and any song sequence. Choose a single drum for a separate audio track. Dry removes reverb.',
      ),
      row(label('WAV track', stem), label('Repeats', repeats), h('label', null, dry, ' Dry (no reverb)'), wave),
      h('h3', null, 'Editable notes · MIDI'),
      row(h('label', null, swung, ' Include swing in General MIDI'), midi),
      note(
        'MIDI renders one section and excludes bass and effects. Device profiles use device swing. Check the mapped notes under the grid. Chance and humanisation vary on each render.',
      ),
      why,
      row(h('label', null, audible, ' Apply mute and solo to both file types')),
    );
    const devices = DL.hardware.connect(pl);
    const midiRecord = row(button('Record MIDI', () => record.click()));
    const syncRecord = () => {
      midiRecord.firstChild.textContent = pl.record ? 'Stop recording' : 'Record MIDI';
    };
    record.addEventListener('click', syncRecord);
    document.addEventListener('transportchange', syncRecord);
    pl.el.addEventListener('dispose', () => document.removeEventListener('transportchange', syncRecord));
    devices.append(midiRecord);
    return {
      velocity,
      edit: [
        ['Drum rows', editor, () => drumIn(editor)],
        ['Velocity', velocity, () => drumIn(velocity)],
        ['One hit', hitPage, () => drumIn(hitPage)],
        ['Make a rhythm', rhythmPage, () => drumIn(rhythmPage)],
      ],
      sound: [
        ['Mixer', mix, refresh],
        ['Samples', samples, samples.refresh],
        ['Timing & bass', feel],
      ],
      live: [
        ['Pads', perform],
        ['MIDI devices', devices],
        ['Step sheets', DL.hardware.transfer(pl)],
      ],
      barControls,
      files,
      importer,
      loop,
      teacher: DL.practice.teacher(pl, copyText),
      toolChanged() {
        if (samples.hidden) samples.stop();
        if (loop.hidden) loop.stop();
        if (hitPage.hidden) {
          pl.inspectStep = null;
          markStep();
        } else pl.endGuide?.();
        if (perform.hidden && devices.hidden) pl.endRecord();
        pl.el.classList.toggle('inspect-mode', !hitPage.hidden);
        pl.updateFlags?.();
      },
      resetView: pl.showCore,
      isFiltered: () => mode !== 'Core + used',

      record,
      fill,
    };
  }
  DL.studio = studio;
})(window.DL);
