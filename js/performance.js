(function (DL) {
  const {
    h,
    ui: { button, select, label, row, note, slider },
  } = DL;
  const keys = ['A', 'B', 'C', 'D'];
  function song(chain, arrange) {
    const names = ['Intro', 'Verse', 'Chorus', 'Outro'];
    const pick = select(
      'Song section',
      keys.map((k, i) => [k, names[i] + ' · ' + k]),
    );
    const times = select('Repeats', [1, 2, 3, 4, 6, 8]);
    const blocks = h('div', { class: 'song-blocks' });
    function write(value) {
      if (value.length > 32 || !value.length) return DL.toast('Use between 1 and 32 loops');
      chain.value = value;
      chain.dispatchEvent(new Event('input'));
      if (!arrange.checked) arrange.click();
    }
    function draw() {
      const seq = [...chain.value];
      blocks.replaceChildren(
        ...seq.map((k, i) => {
          function move(j) {
            const copy = seq.slice();
            [copy[i], copy[j]] = [copy[j], copy[i]];
            write(copy.join(''));
          }
          const left = button('←', () => move(i - 1)),
            right = button('→', () => move(i + 1)),
            remove = button('×', () => write(seq.filter((_, n) => i !== n).join('')));
          [left, right, remove].forEach((b, n) =>
            b.setAttribute('aria-label', ['Move left', 'Move right', 'Remove'][n] + ' · loop ' + (i + 1)),
          );
          left.disabled = !i;
          right.disabled = i === seq.length - 1;
          remove.disabled = seq.length < 2;
          return h(
            'div',
            { class: 'song-loop' },
            h('b', null, i + 1 + ' · ' + names[keys.indexOf(k)]),
            row(left, right, remove),
          );
        }),
      );
    }
    const piece = () => pick.value.repeat(+times.value);
    chain.addEventListener('input', draw);
    chain.addEventListener('blur', draw);
    const el = DL.ui.details(
      'Song builder',
      row(
        pick,
        label('Repeats', times),
        button('Start sequence', () => write(piece())),
        button('Append', () => write(chain.value + piece())),
      ),
      blocks,
    );
    el.addEventListener('toggle', draw);
    el.refresh = draw;
    return el;
  }
  function stage(pl, getProject, fill, record, order) {
    const dialog = h('dialog', { class: 'stage', 'aria-label': 'Performance mode' });
    const status = h('output'),
      pads = h('div', { class: 'stage-pads' }),
      parts = row(),
      meter = h('progress', { max: 1, value: 0 });
    const play = button('Play', () => DL.transport.toggle(pl));
    const trigger = button('Fill', () => {
      fill.click();
      refresh();
    });
    const arm = button('Record', () => {
      record.click();
      refresh();
    });
    const tempo = h('div');
    const partButtons = keys.map((k) =>
      button(k, () => {
        if (!pl.live) return;
        if (!DL.transport.isPlaying(pl)) {
          pl.live.current = k;
          pl.live.queued = null;
        } else pl.live.queued = k;
        refresh();
      }),
    );
    parts.append(...partButtons);
    const muteButtons = order.map((id, i) => {
      const pad = button('1234567890-'[i] + ' · ' + DL.INST[id].name, (e) => {
        if (!e.detail) pl.inputHit(id);
      });
      pad.classList.add('strike');
      pad.addEventListener('pointerdown', (e) => {
        if (e.button === 0) pl.inputHit(id);
      });
      const mute = button('Mute', () => {
        pl.toggleMute(id);
        refresh();
      });
      mute.setAttribute('aria-label', 'Mute ' + DL.INST[id].name);
      pads.append(h('div', null, pad, mute));
      return mute;
    });
    function refresh() {
      if (!pl.live) return;
      const { current, queued } = pl.live;
      const active = pl.playingSection || current;
      const next = queued || (active !== current ? current : '');
      status.textContent = 'Section ' + active + (next ? ' → ' + next : '');
      partButtons.forEach((b, i) => {
        b.disabled = !getProject().sections[keys[i]];
        b.setAttribute('aria-pressed', String(keys[i] === active));
      });
      play.textContent = DL.transport.isPlaying(pl) ? 'Stop' : 'Play';
      trigger.setAttribute('aria-pressed', String(!!pl.fill));
      arm.setAttribute('aria-pressed', String(!!pl.record));
      muteButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(!!pl.pattern.mutes[order[i]])));
    }
    function close() {
      if (!pl.live) return;
      if (DL.transport.isPlaying(pl)) DL.transport.stop();
      pl.live = null;
      dialog.remove();
    }
    dialog.append(
      row(
        h('h2', null, 'Performance'),
        button('Exit', () => dialog.close()),
      ),
      row(play, trigger, arm, status),
      parts,
      meter,
      tempo,
      pads,
      note(
        'Sections change on the next available loop. Use number keys to play. Recording writes only to the section selected in the editor. Stage tempo and section choices are temporary.',
      ),
    );
    dialog.addEventListener('close', close);
    pl.el.addEventListener('dispose', close);
    document.addEventListener('transportchange', refresh);
    pl.el.addEventListener('dispose', () => document.removeEventListener('transportchange', refresh));
    const onStep = pl.onStep.bind(pl);
    pl.onStep = (s, p, r) => {
      onStep(s, p, r);
      if (!pl.live) return;
      if (s <= 0) refresh();
      meter.value = s < 0 ? 0 : (s + 1) / DL.model.total(p);
      order.forEach((id, i) => pads.children[i].classList.toggle('lit', !!p?.tracks[id]?.[s] && !p?.mutes[id]));
    };
    return button('Performance mode', () => {
      DL.transport.stop();
      pl.live = { current: getProject().active, bpm: pl.pattern.bpm };
      tempo.replaceChildren(slider('Stage BPM', 40, 220, pl.live.bpm, (v) => (pl.live.bpm = v)));
      document.body.append(dialog);
      dialog.showModal();
      refresh();
    });
  }
  DL.performance = { song, stage };
})(globalThis.DL);
