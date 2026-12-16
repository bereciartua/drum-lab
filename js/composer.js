/* The editors work directly on the current section and the A–D sequence. */
(function (DL) {
  'use strict';
  const {
    h,
    model: M,
    ui: { button, label, select, note, row },
  } = DL;
  const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
  function velocity(pl, drum) {
    const bar = select('Velocity bar', [], null, refresh);
    const strip = h('div', { class: 'velocity-strip' });
    const summary = h('span', { class: 'editor-stat' });
    let drawn,
      first,
      current = -1;
    const clear = button(
      'Reset velocities',
      () => {
        const p = pl.pattern;
        for (let i = first; i < first + p.beats * p.spb; i++) {
          const hit = p.hits[drum() + ':' + i];
          if (hit) delete hit.velocity;
        }
        pl.changed();
      },
      'btn small',
    );
    const panel = h(
      'div',
      null,
      note(
        'Drag a bar to change its loudness. Raise an empty step to add a hit. Set it to zero for a rest. Reset restores the original loudness of hits in this bar.',
      ),
      row(label('Bar', bar), clear, summary),
      h('div', { class: 'velocity-frame' }, strip),
      note(
        'Use ↑ and ↓ for fine changes, ← and → to move between steps. The numbers above the bars are MIDI velocities.',
      ),
    );
    function lane(p, id, s, i) {
      const value = h('b', { 'aria-hidden': 'true' });
      const input = h('input', {
        type: 'range',
        min: 0,
        max: 127,
        step: 1,
        'aria-orientation': 'vertical',
        'aria-label': DL.INST[id].name + ' velocity, bar ' + bar.value + ', step ' + (i + 1),
        onkeydown(e) {
          if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
          e.preventDefault();
          strip.children[i + (e.key === 'ArrowRight' ? 1 : -1)]?.querySelector('input').focus();
        },
        oninput() {
          const v = +input.value;
          const key = id + ':' + s;
          if (v) {
            p.tracks[id][s] ||= 2;
            (p.hits[key] ||= {}).velocity = v;
          } else {
            p.tracks[id][s] = 0;
            delete p.hits[key];
          }
          const cell = pl.cellMap[id][s];
          const level = p.tracks[id][s];
          cell.classList.remove('l0', 'l1', 'l2', 'l3');
          cell.classList.add('l' + level);
          cell.setAttribute('aria-label', pl.cellLabel(id, s, level));
          pl.changed();
        },
        onchange() {
          if (+input.value && !DL.transport.isPlaying() && DL.audio.ensure())
            DL.audio.trigger(id, DL.audio.ctx.currentTime + 0.01, +input.value / 127, p.kit, p.mix[id]);
        },
      });
      const beat = Math.floor(i / p.spb);
      return h(
        'div',
        { class: 'velocity-step b' + (beat % 4) + (i % p.spb === 0 ? ' downbeat' : '') },
        value,
        h('div', { class: 'velocity-rail' }, h('i'), input),
        h('span', null, i + 1),
      );
    }
    function refresh() {
      if (panel.hidden) return;
      const p = pl.pattern,
        id = drum(),
        n = p.beats * p.spb;
      if (bar.options.length !== p.bars) {
        const prev = +bar.value || 1;
        bar.replaceChildren(...range(p.bars, (i) => new Option('Bar ' + (i + 1), i + 1)));
        bar.value = Math.min(prev, p.bars);
      }
      const start = (+bar.value - 1) * n;
      if (drawn?.p !== p || drawn.id !== id || first !== start || n !== strip.children.length) {
        drawn = { p, id };
        first = start;
        strip.replaceChildren(...range(n, (i) => lane(p, id, start + i, i)));
        strip.style.setProperty('--steps', n);
        strip.parentElement.scrollLeft = 0;
      }
      let count = 0,
        overrides = 0;
      for (const [i, col] of [...strip.children].entries()) {
        const s = start + i,
          level = p.tracks[id][s];
        const override = p.hits[id + ':' + s]?.velocity;
        const v = level ? override || DL.midi.VELOCITY[level] : 0;
        if (v) count++;
        if (override) overrides++;
        col.firstChild.textContent = v || '–';
        col.style.setProperty('--height', (v * 100) / 127 + '%');
        const input = col.querySelector('input');
        input.value = v;
        input.setAttribute('aria-valuetext', v ? v + ' of 127' : 'Rest');
        col.classList.toggle('override', !!override);
      }
      summary.textContent = count + ' hits · ' + overrides + ' adjusted';
      clear.disabled = !overrides;
    }
    pl.el.addEventListener('edit', refresh);
    panel.refresh = refresh;
    panel.step = (s) => {
      if (panel.hidden) return;
      strip.children[current]?.classList.remove('is-current');
      current = s - first;
      strip.children[current]?.classList.add('is-current');
    };
    return panel;
  }

  const keys = ['A', 'B', 'C', 'D'];
  const roles = ['Intro', 'Verse', 'Chorus', 'Fill', 'Bridge', 'Outro', 'Break'];
  function song({ pl, getProject, chain, arrange, section, changed }) {
    const pick = select('Song section', keys);
    const times = select('Repeats', [1, 2, 3, 4, 6, 8]);
    const role = select('Section label', roles, null, (value) => {
      const project = getProject();
      (project.labels ||= {})[pick.value] = value;
      changed();
      draw();
    });
    const blocks = h('div', { class: 'song-blocks' });
    const scroller = h(
      'div',
      { class: 'song-track', tabindex: 0, role: 'region', 'aria-label': 'Arrangement timeline' },
      blocks,
    );
    const overview = h('div', { class: 'song-overview', 'aria-hidden': 'true' });
    const total = h('span', { class: 'editor-stat' });
    const now = h('output', { class: 'song-now' });
    const play = button(
      'Play song',
      () => {
        if (DL.transport.isPlaying(pl)) return DL.transport.stop();
        if (pl.loopRange) return DL.toast('Choose Full pattern in Loop & speed first.');
        if (!arrange.checked) arrange.click();
        DL.transport.play(pl);
      },
      'btn primary small',
    );
    const title = (k) => getProject().labels?.[k] || roles[keys.indexOf(k)];
    function write(value, focus) {
      if (!value.length || value.length > 32) return DL.toast('Use between 1 and 32 loops');
      const resume = DL.transport.isPlaying(pl);
      if (resume) DL.transport.stop();
      arrange.checked = true;
      chain.value = value;
      chain.dispatchEvent(new Event('input'));
      if (focus != null) blocks.children[focus]?.querySelector('.block-handle').focus();
      if (resume) DL.transport.play(pl);
    }
    function move(from, to) {
      if (to === from) return;
      const seq = [...getProject().song];
      seq.splice(to, 0, ...seq.splice(from, 1));
      write(seq.join(''), to);
    }
    function drag(handle, index) {
      let target;
      function clear() {
        blocks.querySelector('.drop-at')?.classList.remove('drop-at');
        handle.classList.remove('dragging');
      }
      handle.onpointerdown = (e) => {
        if (e.button !== 0 || !e.isPrimary) return;
        handle.setPointerCapture(e.pointerId);
        target = index;
        handle.classList.add('dragging');
      };
      handle.onpointermove = (e) => {
        if (!handle.hasPointerCapture(e.pointerId)) return;
        const rect = scroller.getBoundingClientRect();
        if (e.clientX < rect.left + 24) scroller.scrollLeft -= 18;
        if (e.clientX > rect.right - 24) scroller.scrollLeft += 18;
        const list = [...blocks.children];
        target = list.findIndex((el) => e.clientX < el.getBoundingClientRect().right);
        if (target < 0) target = list.length - 1;
        list.forEach((el, i) => el.classList.toggle('drop-at', i === target && target !== index));
      };
      handle.onpointerup = (e) => {
        if (!handle.hasPointerCapture(e.pointerId)) return;
        clear();
        move(index, target);
      };
      handle.onlostpointercapture = clear;
      handle.onkeydown = (e) => {
        if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
        e.preventDefault();
        move(
          index,
          Math.max(0, Math.min(blocks.children.length - 1, index + (e.key === 'ArrowLeft' ? -1 : 1))),
        );
      };
    }
    let lastStep = -1,
      playing = -1;
    function draw() {
      const project = getProject();
      const seq = [...project.song];
      for (const o of pick.options) o.textContent = o.value + ' · ' + title(o.value);
      role.value = title(pick.value);
      let bars = 0,
        seconds = 0;
      blocks.replaceChildren();
      overview.replaceChildren();
      seq.forEach((k, i) => {
        const d = section(k),
          n = d.bars || 1;
        const info = bars + 1 + (n === 1 ? '' : '–' + (bars + n));
        bars += n;
        seconds += (n * (d.beats || 4) * 60) / (d.bpm || 110);
        const accent = ' b' + keys.indexOf(k);
        const handle = h(
          'button',
          {
            type: 'button',
            class: 'block-handle',
            title: 'Drag or use left and right arrows',
            'aria-description': 'Move loop ' + (i + 1) + ' with the left and right arrow keys',
          },
          h('small', null, '⠿  ' + (n === 1 ? 'BAR ' : 'BARS ') + info),
          h('strong', null, k + ' · ' + title(k)),
          h('span', null, project.sections[k] ? d.name : 'Plays A'),
        );
        drag(handle, i);
        const left = button('←', () => move(i, i - 1)),
          right = button('→', () => move(i, i + 1));
        const remove = button('×', () =>
          write(seq.filter((_, j) => j !== i).join(''), Math.min(i, seq.length - 2)),
        );
        [left, right, remove].forEach((b, j) => {
          const name = ['Move left', 'Move right', 'Remove'][j] + ' · loop ' + (i + 1);
          b.title = name;
          b.setAttribute('aria-label', name);
        });
        left.disabled = !i;
        right.disabled = i === seq.length - 1;
        remove.disabled = seq.length < 2;
        blocks.append(
          h(
            'div',
            { class: 'song-loop' + accent, style: 'flex:' + n + ' 0 ' + n * 148 + 'px' },
            handle,
            h('div', { class: 'song-actions' }, left, right, remove),
          ),
        );
        overview.append(h('i', { class: 'song-part' + accent, style: 'flex:' + n }));
      });
      total.textContent = bars + ' bars · ' + seconds.toFixed(1) + ' s at full speed';
      step(lastStep, playing);
    }
    function step(s, index) {
      lastStep = s;
      playing = index;
      const project = getProject();
      const active = s >= 0 && project.arrange && !pl.loopRange && !pl.live && index >= 0;
      const i = active ? index % project.song.length : -1;
      const key = project.song[i];
      const d = key && section(key);
      const pos = d ? (s / ((d.beats || 4) * (d.bars || 1) * (d.spb || 4))) * 100 : 0;
      for (const parent of [overview, blocks]) {
        const prev = parent.querySelector('.playing');
        if (parent.children[i] !== prev) prev?.classList.remove('playing');
        const item = parent.children[i];
        if (item) {
          item.classList.add('playing');
          item.style.setProperty('--cursor', pos + '%');
        }
      }
      const message = active ? 'Loop ' + (i + 1) + ' · ' + title(key) : '';
      if (now.textContent !== message) now.textContent = message;
      const text = s >= 0 ? 'Stop song' : 'Play song';
      if (play.textContent !== text) play.textContent = text;
    }
    const piece = () => pick.value.repeat(+times.value);
    pick.addEventListener('change', () => (role.value = title(pick.value)));
    chain.addEventListener('input', draw);
    chain.addEventListener('blur', draw);
    arrange.addEventListener('change', draw);
    const panel = h(
      'div',
      null,
      note(
        'Choose a section and a label. Start sequence replaces the order. Append adds loops. Drag a block or use the arrows to move it. Each block spans its bars.',
      ),
      row(
        label('Section', pick),
        label('Label', role),
        label('Repeats', times),
        button('Start sequence', () => write(piece()), 'btn small'),
        button('Append', () => write(chain.value + piece()), 'btn small'),
      ),
      row(play, total, now),
      overview,
      scroller,
      note(
        'Unedited letters play section A. Create a variation in Sections, then return here. The thin line follows the playing step.',
      ),
    );
    panel.refresh = draw;
    panel.step = step;
    return panel;
  }
  DL.composer = { velocity, song, roles };
})(window.DL);
