/* Temporary listening controls and counting guides. Ranges are zero-based,
 * with an exclusive end. The UI counts from one and includes both endpoints. */
(function (DL) {
  'use strict';
  const { h, model: M, ui: { button, label, select, row, note } } = DL;

  function guides(p, suggested, es) {
    const size = p.beats * p.spb;
    const options = new Map();
    const steps = es ? 'Pasos' : 'Steps';
    const beats = es ? 'Pulsos' : 'Beats';
    const hits = es ? 'Golpes' : 'Hits';
    const add = (key, title, explanation, lanes) => options.set(key, { title, explanation, lanes });
    add('off', es ? 'Sin grupos' : 'Off',
      es ? 'Elige una agrupación para verla sobre la cuadrícula.' : 'Choose a grouping to see its brackets above the grid.', []);
    if (size % 8 === 0) {
      add('tresillo', '3 + 3 + 2 · Tresillo',
        es ? 'Cuenta tres pasos, tres más y luego dos. Toca el primer paso de cada grupo.'
           : 'Count three steps, three more, then two. Try a hit at the start of each bracket.',
        [[steps, [3, 3, 2]]]);
    }
    if (size === 16) {
      for (const side of [3, 2]) {
        const counts = [side, 5 - side];
        add('clave' + side, 'Clave · ' + counts.join('–'),
          es ? 'Los números indican cuántos golpes de clave hay en cada mitad del compás.'
             : 'Here the numbers count clave strikes in each half of the bar. Listen for the three-stroke and two-stroke sides.',
          [[hits, [8, 8], counts]]);
      }
    }
    if (p.beats === 5 || p.beats === 7) {
      const parts = p.beats === 5 ? [3, 2] : [2, 2, 3];
      add('meter', parts.join(' + ') + ' · ' + beats,
        es ? 'Cuenta los pulsos en cada grupo. Acentúa el primero de cada uno.'
           : 'Count the beats in each bracket. Emphasize the first beat of each group.',
        [[beats, parts.map((n) => n * p.spb), parts]]);
    }
    if (size === 12) {
      add('bell', '2 + 2 + 1 + 2 + 2 + 2 + 1',
        es ? 'Cuenta los pasos entre los siete golpes de la campana.' : 'Count the steps between the seven bell strokes.',
        [[steps, [2, 2, 1, 2, 2, 2, 1]]]);
    }
    for (const [a, b] of [[3, 2], [4, 3]]) {
      if (size % a || size % b) continue;
      const lane = (n) => [n + (es ? ' pulsos' : ' pulses'), Array(n).fill(size / n), Array.from({ length: n }, (_, i) => i + 1)];
      add(a + 'v' + b, a + (es ? ' contra ' : ' against ') + b,
        es ? 'Cada fila divide el mismo compás en partes iguales. Prueba una voz por fila al inicio de cada grupo.'
           : 'Each row divides the same bar evenly. Try one drum per row, hitting at the start of each bracket.',
        [lane(a), lane(b)]);
    }
    for (const id of Object.keys(p.tracks)) {
      const name = es ? DL.es.drums[id] : DL.INST[id].name;
      add('track-' + id, (es ? 'Espaciado · ' : 'Hit spacing · ') + name,
        es ? 'Cada grupo va de un golpe al siguiente o al final del compás. Un guion indica silencio inicial.'
           : 'Count steps from each hit to the next or to the end of the bar. A dash marks silence before the first hit.',
        [[steps, null, null, id]]);
    }
    const defaults = {
      tresillo: 'tresillo', dembow: 'tresillo', afrobeats: 'tresillo',
      'son-clave-32': 'clave3', 'son-clave-23': 'clave2', 'rumba-clave': 'clave3', 'bo-diddley': 'clave3',
      'bell-12-8': 'bell', five: 'meter', seven: 'meter', 'seven-eight': 'meter',
    };
    const key = defaults[suggested];
    return { options, initial: options.has(key) ? key : 'off' };
  }

  // Copy the count row's beat containers so brackets line up across the
  // larger beat gaps, bar breaks, horizontal scrolling and zoom pages.
  function drawGuides(pl, lanes) {
    const grid = pl.grid;
    grid.querySelectorAll('.group-guide').forEach((el) => el.remove());
    if (!lanes.length) return;
    for (const line of grid.children) {
      if (line.hidden) continue;
      const count = line.querySelector('.guide-count');
      const start = Number(line.querySelector('.cell').dataset.s);
      for (const [unit, lengths, names, track] of lanes) {
        const guide = count.cloneNode(true);
        guide.className = 'row guide group-guide';
        guide.firstChild.textContent = unit;
        const cells = guide.querySelectorAll('.count');
        let widths = lengths, labels = names || lengths;
        if (track) {
          const hits = pl.pattern.tracks[track];
          const size = pl.pattern.beats * pl.pattern.spb;
          widths = [];
          labels = [];
          for (let s = start; s < start + cells.length;) {
            const first = s++;
            while (s < start + cells.length && s % size && !hits[s]) s++;
            widths.push(s - first);
            labels.push(hits[first] ? s - first : '–');
          }
        }
        // The page may start or end inside a group. Leave that end open.
        for (let i = 0, group = 0; i < cells.length; group++) {
          const k = group % widths.length;
          const next = i + widths[k];
          const pieces = [];
          for (let j = i; j < next; j++) {
            const el = cells[j];
            el.className = 'group-part tone-' + (group % 2);
            el.textContent = '';
            if (el.parentElement.hidden) continue;
            el.classList.toggle('first', j === i);
            el.classList.toggle('last', j === next - 1);
            pieces.push(el);
          }
          if (pieces.length) {
            const center = pieces[Math.floor((pieces.length - 1) / 2)];
            center.append(h('b', { class: pieces.length % 2 ? '' : 'between' }, labels[k]));
          }
          i = next;
        }
        line.insertBefore(guide, count);
      }
    }
  }

  function rehearsal(pl) {
    const es = pl.opts.es;
    const full = es ? 'Patrón entero' : 'Full pattern';
    const bar = es ? 'Compás ' : 'Bar ';
    const custom = es ? 'Rango de pasos' : 'Step range';
    const range = select(es ? 'Bucle' : 'Loop', [], '', () => {
      if (range.value === 'custom' && pl.loopRange) {
        from.value = pl.loopRange.start + 1;
        through.value = pl.loopRange.end;
      }
      changeRange();
    });
    const number = (name) => h('input', { type: 'number', min: 1, step: 1, 'aria-label': name,
      onchange: (event) => changeRange(event.target) });
    const first = es ? 'Desde el paso' : 'From step';
    const last = es ? 'Hasta el paso' : 'Through step';
    const from = number(first), through = number(last);
    const limits = h('div', { class: 'loop-limits' }, label(first, from), label(last, through));
    const rates = [50, 75, 100];
    const speeds = rates.map((v) => button(v + '%', () => {
      pl.speed = v / 100;
      state();
    }));
    const tempo = h('output');
    const panel = h('div', { class: 'loop-controls' },
      row(label(es ? 'Bucle' : 'Loop', range), limits,
        h('div', { class: 'control' }, es ? 'Velocidad' : 'Playback speed',
          h('div', { class: 'rate-options' }, speeds, tempo))),
      note(es ? 'Los pasos se cuentan desde el inicio del patrón. El bucle y la velocidad no cambian la exportación.'
              : 'Count steps from the start of the pattern. The loop and speed only affect playback.'));
    const entry = pl.extras.add(es ? 'Bucle y velocidad' : 'Loop & speed', panel);
    entry.btn.setAttribute('aria-label', entry.btn.textContent);
    const grouping = select(es ? 'Agrupación' : 'Grouping', [], '', updateGroups);
    const description = note('');
    const groupPanel = h('div', { class: 'group-controls' }, row(label(es ? 'Agrupación' : 'Grouping', grouping)), description);
    pl.extras.add(es ? 'Grupos' : 'Groups', groupPanel);

    let geometry, options, tracks;
    pl.speed = 1;
    function state() {
      const active = [];
      if (pl.loopRange) active.push(pl.loopBarIndex != null ? bar + (pl.loopBarIndex + 1)
        : (es ? 'Pasos ' : 'Steps ') + (pl.loopRange.start + 1) + '–' + pl.loopRange.end);
      if (pl.externalTempo) active.push('MIDI');
      else if (pl.speed !== 1) active.push(pl.speed * 100 + '%');
      entry.btn.dataset.state = active.join(' · ');
      entry.btn.setAttribute('aria-description', entry.btn.dataset.state);
      speeds.forEach((btn, i) => {
        btn.disabled = !!pl.externalTempo;
        btn.setAttribute('aria-pressed', String(!btn.disabled && pl.speed === rates[i] / 100));
      });
      tempo.textContent = pl.externalTempo ? 'MIDI clock' : +(pl.pattern.bpm * pl.speed).toFixed(2) + ' BPM';
    }
    function markLoop() {
      const selected = pl.loopRange;
      pl.cols.forEach((column, s) => {
        const out = selected && (s < selected.start || s >= selected.end);
        for (const el of column) el.toggleAttribute('data-outside', !!out);
      });
    }
    function changeRange(input) {
      const p = pl.pattern, n = M.total(p), size = p.beats * p.spb;
      const playing = DL.transport.isPlaying(pl);
      if (playing) DL.transport.stop();
      limits.hidden = range.value !== 'custom';
      pl.loopBarIndex = null;
      if (range.value === 'custom') {
        const clamp = (el, fallback) => Math.max(1, Math.min(n, Math.round(+el.value || fallback)));
        from.value = clamp(from, 1);
        through.value = clamp(through, n);
        if (+from.value > +through.value) {
          if (input === through) from.value = through.value;
          else through.value = from.value;
        }
        pl.loopRange = { start: +from.value - 1, end: +through.value };
      } else if (range.value === 'full') pl.loopRange = null;
      else {
        pl.loopBarIndex = +range.value;
        const start = pl.loopBarIndex * size;
        pl.loopRange = { start, end: start + size };
      }
      const start = pl.loopRange?.start || 0;
      pl.showStep(start);
      pl.visuals.bar = Math.floor(start / size);
      pl.visuals.render();
      markLoop();
      state();
      pl.updateFlags?.();
      if (playing) DL.transport.play(pl);
    }
    pl.loopBar = (index) => {
      range.value = pl.loopBarIndex === index ? 'full' : String(index);
      changeRange();
    };
    function updateGroups() {
      const guide = options.get(grouping.value);
      description.textContent = guide.explanation;
      drawGuides(pl, guide.lanes);
    }
    function refresh() {
      const p = pl.pattern;
      const id = pl.opts.grouping || (pl.opts.allTracks ? p.id : pl.def.id);
      const key = [p.bars, p.spb, p.beats, p.unit, id].join('/');
      const rows = Object.keys(p.tracks).join('/');
      if (key !== geometry || rows !== tracks) {
        const data = guides(p, id, es);
        const previous = grouping.value;
        tracks = rows;
        options = data.options;
        grouping.replaceChildren(...Array.from(options, ([value, item]) => new Option(item.title, value)));
        grouping.value = key === geometry && options.has(previous) ? previous : data.initial;
      }
      if (key !== geometry) {
        geometry = key;
        range.replaceChildren(new Option(full, 'full'),
          ...Array.from({ length: p.bars > 1 ? p.bars : 0 }, (_, i) => new Option(bar + (i + 1), i)),
          new Option(custom, 'custom'));
        through.max = from.max = through.value = M.total(p);
        from.value = 1;
        limits.hidden = true;
        pl.loopRange = pl.loopBarIndex = null;
        pl.speed = 1;
      }
      updateGroups();
      markLoop();
      state();
    }
    pl.el.addEventListener('clockchange', state);
    pl.el.addEventListener('edit', () => {
      state();
      if (grouping.value.startsWith('track-')) updateGroups();
    });
    pl.refreshPractice = refresh;
    refresh();
  }
  // Keep the attempt editable. Only review differences present at the last
  // check, and never grant credit until the learner checks again.
  function mistakeGuide(pl, es) {
    const marker = { missing: '+', extra: '×', level: '↕' };
    const names = es
      ? { missing: 'Falta', extra: 'Sobra', level: 'Intensidad' }
      : { missing: 'Missing', extra: 'Extra', level: 'Wrong level' };
    const levels = es ? ['', 'fantasma', 'normal', 'acento'] : ['', 'ghost', 'normal', 'accent'];
    const legend = h('div', { class: 'error-key' });
    const instruction = button('', () => {
      move(0);
      currentCell().focus();
    });
    instruction.classList.add('error-detail');
    const prev = button('‹', () => move(-1));
    const next = button('›', () => move(1));
    prev.setAttribute('aria-label', es ? 'Error anterior' : 'Previous mistake');
    next.setAttribute('aria-label', es ? 'Siguiente error' : 'Next mistake');
    const el = h('div', { class: 'error-review', hidden: true },
      legend, h('div', { class: 'error-nav' }, prev, instruction, next));
    let pending = [], index = 0;
    const currentCell = () => pl.cellMap[pending[index].id][pending[index].s];
    function move(delta, follow = true) {
      pl.grid.querySelector('.reviewing')?.classList.remove('reviewing');
      index = (index + delta + pending.length) % pending.length;
      const { id, s, w, g } = pending[index];
      const barSize = pl.pattern.spb * pl.pattern.beats;
      const action = !w ? (es ? 'Quitar' : 'Remove') : g && w === 2
        ? (es ? 'Borrar y añadir normal' : 'Clear, then add normal')
        : (g ? (es ? 'Cambiar a ' : 'Change to ') : (es ? 'Añadir ' : 'Add ')) + levels[w];
      const where = [es ? DL.es.drums[id] : DL.INST[id].name];
      if (pl.pattern.bars > 1) where.push((es ? 'Compás ' : 'Bar ') + (Math.floor(s / barSize) + 1));
      where.push((es ? 'Paso ' : 'Step ') + (s % barSize + 1));
      instruction.textContent = [index + 1 + '/' + pending.length, ...where, action].join(' · ');
      prev.disabled = next.disabled = pending.length === 1;
      if (follow) {
        if (DL.transport.isPlaying(pl)) pl.manualPage = true;
        pl.showStep(s);
        if (!DL.transport.isPlaying(pl)) pl.visuals.showStep(s);
        const cell = currentCell(), viewport = pl.grid.parentElement;
        const box = cell.getBoundingClientRect(), frame = viewport.getBoundingClientRect();
        if (box.left < frame.left + cell.closest('.track').firstChild.offsetWidth || box.right > frame.right)
          viewport.scrollLeft += box.left - frame.left - frame.width / 2;
      }
      currentCell().classList.add('reviewing');
    }
    function clear() {
      for (const cell of pl.grid.querySelectorAll('[data-error]')) {
        delete cell.dataset.error;
        cell.classList.remove('reviewing');
        cell.querySelector('.error-symbol')?.remove();
        cell.removeAttribute('aria-description');
      }
      pending = [];
      el.hidden = true;
    }
    function show(mistakes, follow = true) {
      const selected = pending[index];
      clear();
      if (!mistakes.length) return;
      pending = mistakes;
      index = Math.max(0, pending.indexOf(selected));
      const types = new Set();
      for (const { id, s, w, g } of pending) {
        const type = !g ? 'missing' : !w ? 'extra' : 'level';
        types.add(type);
        const cell = pl.cellMap[id][s];
        cell.dataset.error = type;
        cell.setAttribute('aria-description', names[type] + (w ? ' · ' + levels[w] : ''));
        cell.append(h('span', { class: 'error-symbol', 'aria-hidden': 'true' }, marker[type]));
      }
      legend.replaceChildren(...Array.from(types, (type) =>
        h('span', { 'data-error': type }, h('b', { class: 'error-symbol' }, marker[type]), names[type])));
      el.hidden = false;
      move(0, follow);
    }
    pl.el.addEventListener('edit', () => {
      if (pending.length) show(pending.filter(({ id, s, g }) => pl.pattern.tracks[id][s] === g), false);
    });
    return { el, show, clear };
  }
  Object.assign(DL, { rehearsal, mistakeGuide });
})(window.DL);
