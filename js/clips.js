/* Audio stays local. Both importers use the same trim, waveform and audition controls. */
(function (DL) {
  'use strict';
  const {
    h,
    model: M,
    ui: { button, row, label, note, select, slider },
  } = DL;
  const rate = DL.samples.rate;
  const nameOf = (file) => file.name.replace(/\.[^.]+$/, '').slice(0, 60) || 'Imported sound';
  async function decode(file) {
    if (file.size > 12 * 1024 * 1024) throw Error('Choose an audio file under 12 MB.');
    const context = new OfflineAudioContext(1, 1, rate);
    let sound;
    try {
      sound = await context.decodeAudioData(await file.arrayBuffer());
    } catch {
      throw Error('Could not decode audio. Try a WAV or MP3 file.');
    }
    if (sound.duration > 30 || sound.duration < 0.005)
      throw Error('Choose a clip between 5 ms and 30 seconds.');
    const buffer = context.createBuffer(1, sound.length, rate);
    const out = buffer.getChannelData(0);
    for (let i = 0; i < sound.numberOfChannels; i++) {
      const channel = sound.getChannelData(i);
      for (let j = 0; j < out.length; j++) out[j] += channel[j] / sound.numberOfChannels;
    }
    return buffer;
  }
  function waveform(pcm) {
    const n = 640;
    let path = '',
      peak = 0.001;
    for (const v of pcm) peak = Math.max(peak, Math.abs(v));
    for (let i = 0; i < n; i++) {
      let max = 0;
      for (let j = Math.floor((i * pcm.length) / n); j < ((i + 1) * pcm.length) / n; j++)
        max = Math.max(max, Math.abs(pcm[j]));
      const y = Math.max(0.5, (max * 48) / peak).toFixed(2);
      path += 'M' + i + ' ' + -y + 'V' + y;
    }
    return (
      '<svg viewBox="0 -50 640 100" preserveAspectRatio="none" aria-hidden="true"><path stroke="currentColor" d="' +
      path +
      '"/></svg>'
    );
  }
  function clip(pl, type, update) {
    let sound,
      src,
      frame,
      timer,
      disposed = false;
    const head = h('i', { class: 'clip-head', hidden: true });
    const art = h('div', { class: 'clip-art' });
    const marks = h('div', { class: 'clip-marks' });
    const selection = h('div', { class: 'clip-selection' });
    const status = h('p', { role: 'status', class: 'hint' });
    const title = h('strong', { class: 'clip-name' });
    const length = h('output');
    const listen = button('Preview selection', preview, 'btn small');
    const from = slider(type + ' start (ms)', 0, 1, 0, () => trim(true));
    const through = slider(type + ' end (ms)', 0, 1, 1, () => trim(false));
    const start = from.querySelector('input'),
      end = through.querySelector('input');
    const name = h('input', {
      type: 'file',
      accept: 'audio/*,.wav,.mp3,.m4a,.ogg',
      'aria-label': 'Import ' + type.toLowerCase(),
      onclick() {
        name.value = '';
      },
      async onchange() {
        const file = name.files[0];
        if (!file) return;
        name.disabled = true;
        stop();
        status.textContent = 'Decoding audio…';
        try {
          const buffer = await decode(file);
          if (disposed) return;
          load(nameOf(file), buffer);
        } catch (e) {
          name.value = '';
          status.textContent = e.message;
        } finally {
          name.disabled = false;
        }
      },
    });
    const area = h(
      'div',
      { class: 'clip-editor', hidden: true },
      row(title, length, listen),
      h('div', { class: 'clip-wave', 'aria-hidden': 'true' }, art, selection, marks, head),
      h('div', { class: 'clip-trim' }, from, through),
    );
    const choose = row(label('Import ' + type.toLowerCase(), name));
    if (type === 'Drum loop') {
      const demo = button(
        'Try demo loop',
        async () => {
          demo.disabled = name.disabled = true;
          name.value = '';
          try {
            const wave = await DL.io.render([
              M.fromDef({
                bpm: 120,
                tracks: {
                  kick: 'x... .... x..x ....',
                  snare: '.... x... .... x...',
                  chh: '..x. ..x. ..x. ..x.',
                },
              }),
            ]);
            const buffer = await decode(new Blob([wave], { type: 'audio/wav' }));
            if (!disposed) load('Demo backbeat', buffer);
          } catch {
            status.textContent = 'Could not render the demo loop.';
          } finally {
            demo.disabled = name.disabled = false;
          }
        },
        'btn small',
      );
      choose.append(demo);
    }
    const el = h('div', { class: 'clip' }, choose, status, area);
    function load(text, buffer) {
      stop();
      if (!name.disabled) name.value = '';
      sound = buffer;
      title.textContent = text;
      art.innerHTML = waveform(sound.getChannelData(0));
      start.max = end.max = Math.ceil(sound.duration * 1000);
      start.value = 0;
      end.value = type === 'Sample' ? Math.min(5000, +end.max) : end.max;
      status.textContent = '';
      area.hidden = false;
      trim(false, true);
    }
    function bounds() {
      return [
        Math.round((start.value * rate) / 1000),
        Math.min(sound.length, Math.round((end.value * rate) / 1000)),
      ];
    }
    function selectionData() {
      return sound.getChannelData(0).subarray(...bounds());
    }
    function trim(left, immediate = false) {
      stop();
      const limit = type === 'Sample' ? 5000 : +end.max;
      if (left) {
        start.value = Math.min(+start.value, +end.max - 5);
        end.value = Math.min(+start.value + limit, Math.max(+end.value, +start.value + 5));
      } else {
        end.value = Math.max(5, +end.value);
        start.value = Math.max(+end.value - limit, Math.min(+start.value, +end.value - 5));
      }
      from.querySelector('output').textContent = start.value;
      through.querySelector('output').textContent = end.value;
      const [a, b] = bounds();
      selection.style.left = (a * 100) / sound.length + '%';
      selection.style.width = ((b - a) * 100) / sound.length + '%';
      length.textContent = ((b - a) / rate).toFixed(3) + ' s';
      marks.replaceChildren();
      clearTimeout(timer);
      if (immediate || type === 'Sample') update(immediate);
      else {
        update(false, true);
        timer = setTimeout(() => update(false), 90);
      }
    }
    function preview() {
      if (src) return stop();
      DL.transport.stop();
      const ctx = DL.audio.ensure();
      if (!ctx) return;
      const voice = (src = ctx.createBufferSource());
      voice.buffer = sound;
      const gain = ctx.createGain();
      gain.gain.value = DL.audio.volume;
      voice.connect(gain).connect(ctx.destination);
      const [a, b] = bounds();
      const time = ctx.currentTime;
      voice.onended = () => {
        if (voice === src) stop();
      };
      voice.start(time, a / rate, (b - a) / rate);
      listen.textContent = 'Stop preview';
      head.hidden = false;
      function show() {
        head.style.left = (Math.min(b, a + (ctx.currentTime - time) * rate) * 100) / sound.length + '%';
        frame = requestAnimationFrame(show);
      }
      show();
    }
    function stop() {
      if (src) src.stop();
      src = null;
      cancelAnimationFrame(frame);
      head.hidden = true;
      listen.textContent = 'Preview selection';
    }
    function showEvents(events) {
      const [a] = bounds();
      marks.replaceChildren(
        ...events.map((e) =>
          h('i', { class: e.id, style: 'left:' + ((a + e.time * rate) * 100) / sound.length + '%' }),
        ),
      );
    }
    document.addEventListener('transportchange', stop);
    pl.el.addEventListener('dispose', () => {
      disposed = true;
      stop();
      clearTimeout(timer);
      document.removeEventListener('transportchange', stop);
    });
    return {
      el,
      stop,
      showEvents,
      load,
      selectionData,
      get title() {
        return title.textContent;
      },
    };
  }
  function samples(pl) {
    const bank = DL.samples.bank;
    const drum = select(
      'Sample drum',
      DL.INSTRUMENTS.map((d) => [d.id, d.name]),
      'kick',
      refresh,
    );
    const library = select('Saved samples', [], null, () => {
      forget.disabled = !library.value;
      if (library.value) {
        const item = bank.get(library.value);
        editor.load(item.name, item.buffer);
        assign.textContent = 'Assign saved sample';
        existing = library.value;
        forget.disabled = false;
      }
    });
    const ownName = h('input', {
      type: 'text',
      maxlength: 60,
      'aria-label': 'Sample name',
      oninput: () => {
        existing = '';
        assign.textContent = 'Save and assign';
      },
    });
    const status = h('p', { role: 'status', class: 'hint' });
    let existing = '';
    const editor = clip(pl, 'Sample', (fresh) => {
      existing = '';
      if (fresh) ownName.value = editor.title;
      assign.textContent = 'Save and assign';
      actions.hidden = false;
    });
    const assign = button(
      'Save and assign',
      async () => {
        const p = pl.pattern,
          id = drum.value;
        assign.disabled = true;
        editor.stop();
        try {
          const key =
            existing || (await DL.samples.add(ownName.value.trim() || editor.title, editor.selectionData()));
          if (p !== pl.pattern || !panel.isConnected) return;
          (p.mix[id] ||= {}).sample = key;
          existing = key;
          assign.textContent = 'Assign saved sample';
          pl.changed();
          refresh();
          DL.audio.audition(id, 2, p.kit, p.mix[id]);
        } catch (e) {
          DL.toast(e.message);
        } finally {
          assign.disabled = false;
        }
      },
      'btn primary small',
    );
    const release = button(
      'Use kit sound',
      () => {
        delete pl.pattern.mix[drum.value].sample;
        pl.changed();
        refresh();
      },
      'btn small',
    );
    const forget = button(
      'Delete sample',
      async () => {
        const key = library.value;
        if (
          !key ||
          !confirm(
            'Delete this sample from this browser? All beats that use it will fall back to kit sounds.',
          )
        )
          return;
        try {
          await DL.samples.remove(key);
          if (existing === key) {
            existing = '';
            assign.textContent = 'Save and assign';
          }
          refresh();
        } catch {
          DL.toast('Could not remove the sample.');
        }
      },
      'btn small',
    );
    const actions = row(label('Sample name', ownName), assign);
    actions.hidden = true;
    const panel = h(
      'div',
      null,
      note(
        'Assign a short recording to one drum in this section. Trim up to five seconds. The kit sound returns when you remove the assignment.',
      ),
      row(
        label('Drum', drum),
        button(
          'Hear drum',
          () => DL.audio.audition(drum.value, 2, pl.pattern.kit, pl.pattern.mix[drum.value]),
          'btn small',
        ),
        release,
      ),
      status,
      row(label('Sample library', library), forget),
      editor.el,
      actions,
      note(
        'Files stay in this browser. WAV and JSON backups include audio. Links and MIDI use the kit. Imports are mixed to mono. Maximum file size is 12 MB and 30 seconds.',
      ),
    );
    function refresh() {
      const id = drum.value;
      const key = pl.pattern.mix[id]?.sample;
      const current = bank.get(key);
      release.disabled = !key;
      status.textContent =
        DL.INST[id].name +
        ' · ' +
        (current?.name || (key ? 'Sample unavailable, playing the kit sound' : 'Using kit sound'));
      const selected = existing || library.value;
      library.replaceChildren(
        new Option('Choose a sample…', ''),
        ...[...bank.values()].map((item) => new Option(item.name, item.key)),
      );
      library.value = bank.has(selected) ? selected : '';
      library.disabled = !bank.size;
      forget.disabled = !library.value;
    }
    DL.samples.ready.then(refresh);
    panel.refresh = refresh;
    panel.stop = editor.stop;
    return panel;
  }
  function loop(pl, loadSection) {
    let events = [],
      result;
    const bars = select('Detected bars', [1, 2, 3, 4], 1, () => {
      bpm.value = Math.round((+bars.value * 240 * rate) / editor.selectionData().length);
      draw();
    });
    const bpm = h('input', {
      type: 'number',
      min: 40,
      max: 220,
      step: 1,
      'aria-label': 'Detected BPM',
      onchange: draw,
    });
    const sensitivity = slider('Detection sensitivity', 0, 100, 50, () => analyse(false));
    const status = h('p', { role: 'status', class: 'hint' });
    const grid = h('div', { class: 'transcription' });
    const editor = clip(pl, 'Drum loop', (_, pending) => {
      if (pending) {
        stop();
        apply.disabled = hear.disabled = true;
      } else analyse(true);
    });
    const hear = button('Play detected beat', () => DL.transport.toggle(source), 'btn small');
    const apply = button(
      'Use in this section',
      () => {
        if (!result) return;
        stop();
        loadSection(M.toDef(result));
        pl.showCore();
        pl.el.scrollIntoView({ block: 'start' });
      },
      'btn primary small',
    );
    const controls = h(
      'div',
      { hidden: true },
      h(
        'div',
        { class: 'clip-legend' },
        ['kick', 'snare', 'chh'].map((id) => h('span', null, h('i', { class: id }), DL.INST[id].name)),
      ),
      row(label('Bars in 4/4', bars), label('Tempo', bpm), sensitivity),
      status,
      grid,
      row(hear, apply),
      note(
        'Turn steps on or off before importing. Changing trim, sensitivity, tempo or bars replaces these corrections. Use in this section replaces the current grid. Undo restores it.',
      ),
    );
    const panel = h(
      'div',
      null,
      note(
        'Use a clean 4/4 drum loop with one to four complete bars. Trim to the first downbeat and end of the last bar. Files up to 30 seconds and 12 MB stay on this device.',
      ),
      editor.el,
      controls,
      note(
        'Volume changes in low, middle and high frequencies suggest kick, snare and closed hat hits. Layered drums, vocals, swing and room sound can confuse the detector. Check the tempo and bar count by ear.',
      ),
    );
    const source = {
      fixedTempo: true,
      onStep(s) {
        grid.querySelectorAll('.now').forEach((el) => el.classList.remove('now'));
        grid.querySelectorAll('[data-slot="' + s + '"]').forEach((el) => el.classList.add('now'));
      },
      onPlay() {
        hear.textContent = 'Stop detected beat';
      },
      onStop() {
        hear.textContent = 'Play detected beat';
      },
    };
    function stop() {
      editor.stop();
      if (DL.transport.isPlaying(source)) DL.transport.stop();
    }
    function analyse(resetTempo) {
      stop();
      const pcm = editor.selectionData();
      events = DL.transcribe.detect(pcm, rate, +sensitivity.querySelector('input').value);
      editor.showEvents(events);
      const estimate = DL.transcribe.estimate(events, pcm.length / rate);
      controls.hidden = false;
      if (resetTempo) {
        bars.value = estimate?.bars || 1;
        bpm.value = estimate?.bpm || '';
      }
      draw();
    }
    function draw() {
      stop();
      grid.replaceChildren();
      result = null;
      apply.disabled = hear.disabled = true;
      if (!events.length) {
        status.textContent = 'No clear attacks. Try a louder passage or increase detection sensitivity.';
        return;
      }
      if (!bpm.value || !bpm.validity.valid) {
        status.textContent = 'Trim the loop or enter a tempo from 40 to 220 BPM.';
        return;
      }
      result = source.pattern = DL.transcribe.grid(events, +bars.value, +bpm.value, editor.title);
      const n = M.total(result);
      const delta = editor.selectionData().length / rate - (n * 15) / result.bpm;
      status.textContent =
        events.length +
        ' suggested hits · ' +
        n +
        ' sixteenth notes at ' +
        result.bpm +
        ' BPM.' +
        (Math.abs(delta) > 0.05
          ? ' The selected audio and grid lengths differ by ' + Math.abs(delta).toFixed(2) + ' s.'
          : '');
      for (let bar = 0; bar < result.bars; bar++) {
        const sheet = h(
          'div',
          { class: 'clip-sheet' },
          h(
            'div',
            { class: 'clip-row clip-count' },
            h('span', null, 'Bar ' + (bar + 1)),
            Array.from({ length: 16 }, (_, i) => h('b', null, i + 1)),
          ),
        );
        for (const id of ['chh', 'snare', 'kick']) {
          const cells = Array.from({ length: 16 }, (_, i) => {
            const step = bar * 16 + i;
            const track = result.tracks[id];
            const cell = h('button', {
              type: 'button',
              class: 'b' + Math.floor(i / 4),
              'data-slot': step,
              'aria-label': DL.INST[id].name + ', bar ' + (bar + 1) + ', step ' + (i + 1),
              onclick() {
                track[step] = track[step] ? 0 : 2;
                paint();
              },
            });
            function paint() {
              cell.setAttribute('aria-pressed', String(!!track[step]));
              cell.textContent = ['', '•', '●', '>'][track[step]];
              cell.setAttribute('aria-description', ['Rest', 'Ghost', 'Normal', 'Accent'][track[step]]);
            }
            paint();
            return cell;
          });
          sheet.append(h('div', { class: 'clip-row' }, h('span', null, DL.INST[id].name), cells));
        }
        grid.append(sheet);
      }
      apply.disabled = hear.disabled = false;
    }
    panel.stop = stop;
    return panel;
  }
  DL.clips = { samples, loop };
})(window.DL);
