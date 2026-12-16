(function (DL) {
  const {
    h,
    ui: { row, note, button, select, label, details, toggle },
  } = DL;
  function guide(pl) {
    const p = pl.pattern,
      dev = DL.device.current,
      plan = dev.plan(p);
    const steps = plan.lanes.flatMap((lane) => Array.from({ length: plan.pages }, (_, i) => ({ lane, i })));
    const box = details('Guided entry · one drum at a time');
    const body = h('div');
    let current = 0,
      source;
    function show(index) {
      if (source && DL.transport.isPlaying(source)) DL.transport.stop();
      pl.devEl.classList.remove('recalling');
      current = (index + steps.length) % steps.length;
      const { lane, i } = steps[current];
      const page = pl.devEl
        .querySelectorAll('.dv-lane')
        [plan.lanes.indexOf(lane)].querySelectorAll('.dv-page')
        [i].cloneNode(true);
      pl.guidedSource = source = {
        pattern: { ...p, bass: false, tracks: { [lane.id]: p.tracks[lane.id] }, mutes: {}, solo: null },
        onPlay() {},
        onStep() {},
        onStop() {},
      };
      const expected = lane.steps.slice(i * 16, i * 16 + 16);
      const status = h('p', { role: 'status', class: 'hint' });
      const keys = h('div', { class: 'machine-pads' });
      const memory = h(
        'div',
        { hidden: true },
        note('Mark the active white keys for page ' + (i + 1) + '. Leave rests empty.'),
        keys,
        status,
      );
      const selected = expected.map(() => false);
      selected.forEach((_, n) => {
        const key = button(String(n + 1), () => {
          selected[n] = !selected[n];
          key.setAttribute('aria-pressed', String(selected[n]));
          status.textContent = '';
        });
        key.setAttribute('aria-pressed', 'false');
        keys.append(key);
      });
      memory.append(
        button('Check white keys', () => {
          const wrong = expected.filter((v, n) => !!v !== selected[n]).length;
          status.textContent = wrong
            ? wrong + ' keys differ. Listen to the drum again.'
            : 'All white keys correct!';
        }),
      );
      body.replaceChildren(
        h(
          'b',
          null,
          current +
            1 +
            ' / ' +
            steps.length +
            ' · ' +
            lane.name +
            ' · ' +
            lane.pick +
            (lane.second ? ' (second sound)' : ''),
        ),
        page,
        row(
          button('Back', () => show(current - 1)),
          button('Play / stop drum', () => DL.transport.toggle(source)),
          button(current === steps.length - 1 ? 'Start over' : 'Next drum / page', () => show(current + 1)),
          toggle('Memory test', false, (v) => {
            page.hidden = v;
            memory.hidden = !v;
            pl.devEl.classList.toggle('recalling', v);
          }),
        ),
        memory,
      );
    }
    box.append(body);
    box.addEventListener('toggle', () => {
      pl.devEl.classList.remove('recalling');
      if (box.open) show(current);
      else if (source && DL.transport.isPlaying(source)) DL.transport.stop();
    });

    return box;
  }

  // Generic note layouts work independently of the optional Sloop instructions.
  function connect(pl) {
    const status = note(
      'Optional. Connect a controller or output in a browser with Web MIDI. Use headphones or turn down external speakers first.',
    );
    const inputs = select('MIDI input', [['', 'Off']]);
    const outputs = select('MIDI output', [['', 'Off']]);
    const profile = select(
      'Layout',
      [
        'General MIDI',
        ['sloop', 'Sloop FM1'],
        ['tr8s', 'Roland TR-8S'],
        ['volca', 'Korg volca beats'],
        ['cycles', 'Model:Cycles'],
        'Custom',
      ],
      DL.device.current ? DL.device.id : 'General MIDI',
    );
    const mapping = h('div');
    const custom = { ...DL.midi.GM_NOTES };
    const profiles = DL.store.get('layouts', []);
    const controls = {};
    const channel = select(
      'Output channel',
      Array.from({ length: 16 }, (_, i) => i + 1),
      10,
    );
    const stored = select(
      'Saved layout',
      [['', 'Load mapping…'], ...profiles.map((o, i) => [String(i), o.name])],
      '',
      (i) => {
        if (i === '') return;
        const item = profiles[i];
        channel.value = item.channel;
        channel.onchange();
        for (const id in controls) custom[id] = controls[id].valueAsNumber = item.notes[id];
      },
    );
    const save = button(
      'Save mapping',
      () => {
        const name = prompt('Name this device mapping')?.trim();
        if (!name) return;
        const next = [...profiles, { name: name.slice(0, 60), notes: { ...custom }, channel: +channel.value }];
        if (!DL.store.set('layouts', next)) return DL.toast('Could not save device mapping');
        stored.append(new Option(name, String(profiles.length)));
        profiles.push(next.at(-1));
        stored.value = profiles.length - 1;
      },
      'btn small',
    );
    mapping.append(row(stored, save));
    const numbers = row();
    mapping.append(numbers);
    for (const { id, name } of DL.INSTRUMENTS) {
      const control = h('input', {
        type: 'number',
        min: 0,
        max: 127,
        value: custom[id],
        onchange: () => (custom[id] = Math.max(0, Math.min(127, Math.round(+control.value)))),
      });
      controls[id] = control;
      numbers.append(label(name, control));
    }
    mapping.hidden = true;
    profile.onchange = () => (mapping.hidden = profile.value !== 'Custom');
    const map = (p = pl.pattern) =>
      profile.value === 'Custom'
        ? custom
        : profile.value === 'General MIDI'
          ? DL.midi.GM_NOTES
          : { ...(profile.value === 'sloop' ? DL.midi.GM_NOTES : {}), ...DL.DEVICES[profile.value].noteMap(p) };
    let outputChannel = +channel.value;
    const pulses = [];
    const clockInfo = h('output');
    let follow = false;
    function setExternalTempo(value) {
      const wasFollowing = !!pl.externalTempo;
      pl.externalTempo = value;
      if (wasFollowing !== !!value) pl.el.dispatchEvent(new Event('clockchange'));
    }
    const followControl = toggle('Follow MIDI tempo and transport', false, (v) => {
      if (v && clock) sendControl.querySelector('input').click();
      follow = v;
      pulses.length = 0;
      setExternalTempo(null);
      clockInfo.textContent = v ? 'Waiting for clock' : '';
    });
    const sendControl = toggle('Send clock and transport', false, (v) => {
      if (v && follow) followControl.querySelector('input').click();
      if (!v && clock) send([252]);
      clock = v;
    });
    function clockIn(e) {
      const code = e.data[0];
      if (code === 250 || code === 251) {
        if (code === 250 || !DL.transport.isPlaying(pl)) DL.transport.play(pl);
        return;
      }
      if (code === 252) {
        if (DL.transport.isPlaying(pl)) DL.transport.stop();
        return;
      }
      if (code !== 248) return;
      const now = e.timeStamp ?? performance.now();
      if (now - pulses.at(-1) > 250) pulses.length = 0;
      pulses.push(now);
      if (pulses.length > 25) pulses.shift();
      if (pulses.length >= 7) {
        const tempo = (60000 * (pulses.length - 1)) / (24 * (now - pulses[0]));
        if (tempo >= 20 && tempo <= 300) {
          setExternalTempo(tempo);
          clockInfo.textContent = 'Following ' + Math.round(tempo) + ' quarter notes/min';
        }
      }
    }
    const statusByte = (kind) => kind + outputChannel - 1;
    let access,
      input,
      output,
      clock = false;
    const stamp = (t) => performance.now() + (t - DL.audio.ctx.currentTime) * 1000;
    function send(bytes, time) {
      if (output && output.state === 'connected') output.send(bytes, time);
    }
    pl.midiOut = (e, t, p) => {
      if (!output) return;
      const n = map(p)[e.id];
      if (n == null) return;
      send([statusByte(144), n, Math.round(e.velocity)], stamp(t));
      send([statusByte(128), n, 0], stamp(t) + 35);
    };
    pl.clockOut = (t, d, s, p) => {
      if (!clock || !output) return;
      const ticks = 96 / p.unit;
      const a = DL.timing.at(p, s) * ticks,
        b = DL.timing.at(p, s + 1) * ticks;
      for (let k = Math.ceil(a); k < b; k++) send([248], stamp(t + ((k - a) * d) / ticks));
    };
    function disconnect() {
      if (input) input.onmidimessage = null;
      pulses.length = 0;
      setExternalTempo(null);
      clockInfo.textContent = follow ? 'Waiting for clock' : '';
      if (output) {
        output.clear?.();
        send([statusByte(176), 123, 0]);
        if (clock) send([252]);
      }
      output = input = null;
    }
    function bind() {
      disconnect();
      input = access.inputs.get(inputs.value);
      output = access.outputs.get(outputs.value);
      if (input)
        input.onmidimessage = (e) => {
          const [type, n, v] = e.data;
          if (follow && type >= 248) return clockIn(e);
          if (type >> 4 !== 9 || !v) return;
          const notes = map();
          const id = Object.keys(notes).find((k) => notes[k] === n);
          if (id) pl.inputHit(id, v);
        };
    }
    inputs.onchange = outputs.onchange = bind;
    channel.onchange = () => {
      if (DL.transport.isPlaying(pl)) DL.transport.stop();
      outputChannel = +channel.value;
    };
    const enable = button(
      'Find MIDI devices',
      async () => {
        try {
          if (!navigator.requestMIDIAccess) throw Error('Web MIDI unavailable. Use MIDI files instead.');
          DL.audio.ensure();
          access = await navigator.requestMIDIAccess({ sysex: false });
          disconnect();
          for (const [list, ports] of [
            [inputs, access.inputs],
            [outputs, access.outputs],
          ]) {
            list.replaceChildren(new Option('Off', ''));
            for (const port of ports.values()) list.append(new Option(port.name, port.id));
          }
          status.textContent =
            access.inputs.size +
            ' inputs · ' +
            access.outputs.size +
            ' outputs. Choose a port. Use Record to capture input.';
        } catch (e) {
          status.textContent = e.message;
        }
      },
      'btn small',
    );
    const play = pl.onPlay.bind(pl),
      stop = pl.onStop.bind(pl);
    pl.onPlay = () => {
      play();
      if (clock) send([250], stamp(DL.audio.ctx.currentTime + 0.085));
    };
    pl.onStop = () => {
      stop();
      if (output) {
        output.clear?.();
        send([statusByte(176), 123, 0]);
        if (clock) send([252]);
      }
    };
    pl.el.addEventListener('dispose', disconnect);
    return details(
      'MIDI devices',
      note(
        'Connect a controller or drum machine and enable MIDI. Input lets your pads play Drum Lab. Output sends the beat to your machine. Match its channel and note layout.',
      ),
      status,
      row(
        enable,
        label('Input', inputs),
        label('Output', outputs),
        label('Channel', channel),
        label('Layout', profile),
        sendControl,
        followControl,
        clockInfo,
      ),
      mapping,
      note(
        'Follow reads 24 clock ticks per quarter note, Start and Stop. It estimates tempo without changing the saved beat. Continue starts at the beginning after Stop. For pad timing practice, use Tap it back.',
      ),
      h('a', { href: '#/practice/9' }, 'Tap it back'),
      note(
        'Save custom note layouts locally. Confirm the notes and channel in your device manual. These settings affect live MIDI only. Refresh the list after reconnecting.',
      ),
    );
  }
  function transfer(pl) {
    const profiles = [
      [
        'Roland TR · 16 pads',
        16,
        11,
        'Select a drum part, then enter the lit steps. Check your TR model for its pattern length and page controls.',
      ],
      [
        'Korg volca beats',
        16,
        10,
        'Use a single 16-step pattern at a time. Match each row to a part by ear. Use separate patterns for extra pages.',
      ],
      [
        'Elektron Model:Cycles',
        16,
        6,
        'Assign the sounds to six tracks. Copy the steps one track at a time. Use parameter locks for variations.',
      ],
    ];
    const content = h('div');
    const choice = select(
      'Machine',
      profiles.map(([name], i) => [i, name]),
      0,
      draw,
    );
    const box = details(
      'Other machines · step sheets',
      note(
        'Copy a beat to your machine by hand. Choose a model and enter one row at a time. For a guided version, choose Hardware at the top of the page.',
      ),
      row(label('Machine', choice)),
      content,
    );
    function draw() {
      if (!box.open) return;
      const [, size, lanes, tip] = profiles[choice.value];
      const p = pl.pattern;
      const used = Object.entries(p.tracks).filter(([, a]) => a.some(Boolean));
      content.replaceChildren(
        note(tip),
        note(
          'Manual reference · ' +
            p.bpm +
            ' BPM · ' +
            p.spb +
            ' steps per beat. Verify the division on your machine. Dots are rests, o is ghost, X is accent.',
        ),
      );
      if (used.length > lanes)
        content.append(note('This beat needs more voices. Combine or omit ' + (used.length - lanes) + ' tracks.'));
      if (!used.length) content.append(note('Add hits to see the step sheets.'));
      for (let start = 0; start < DL.model.total(p); start += size) {
        const sheet = h('div', { class: 'step-sheet' }, h('b', null, 'Page ' + (start / size + 1)));
        for (const [id, a] of used) {
          const cells = a.slice(start, start + size);
          sheet.append(
            row(
              DL.INST[id].name,
              h('code', null, cells.map((v) => ['.', 'o', 'x', 'X'][v]).join('')),
              cells.flatMap((v, i) => (v ? [i + 1] : [])).join(', ') || 'Rest',
            ),
          );
        }
        content.append(sheet);
      }
    }
    box.addEventListener('toggle', draw);
    pl.el.addEventListener('edit', draw);
    return box;
  }
  DL.hardware = { guide, connect, transfer };
})(window.DL);
