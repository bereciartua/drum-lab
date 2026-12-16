(function (DL) {
  const {
    h,
    model: M,
    ui: { button, row, note, details, select, slider, toggle, tap },
  } = DL;
  const coordinate = (n, i, r) => [
    130 + Math.sin((i * 2 * Math.PI) / n) * r,
    130 - Math.cos((i * 2 * Math.PI) / n) * r,
  ];
  function circle(p, ids) {
    const n = M.total(p);
    const box = h('div', { class: 'wheel' });
    let svg = '<svg viewBox="0 0 260 260" role="img" aria-label="Clockwise rhythm starting at twelve o’clock">';
    ids.forEach((id, i) => {
      const r = 113 - i * Math.min(19, 84 / ids.length);
      svg += '<circle cx="130" cy="130" r="' + r + '" fill="none" stroke="#44474c"/>';
      for (let s = 0; s < n; s++) {
        const [x, y] = coordinate(n, DL.timing.at(p, s) * p.spb, r),
          lv = p.tracks[id][s];
        svg +=
          '<circle cx="' +
          x +
          '" cy="' +
          y +
          '" r="' +
          (lv ? Math.max(2, 7 - i * 0.35) * (0.45 + 0.23 * lv) : 1.3) +
          '" fill="' +
          (lv ? 'var(--b' + (i % 4) + ')' : '#969186') +
          '"/>';
      }
    });
    box.innerHTML = svg + '<path d="M130 130 V8" stroke="#eee7" stroke-width="2"/></svg>';
    box.append(row(ids.map((id, i) => h('span', { style: 'color:var(--b' + (i % 4) + ')' }, DL.INST[id].name))));
    return box;
  }

  function timing(p) {
    const box = h('div', { class: 'time-lines' });
    const n = p.spb;
    for (const swing of [false, true]) {
      const line = h('div', { class: 'time-line' }, h('b', null, swing ? 'Played' : 'Even'));
      const strip = h('div');
      for (let i = 0; i <= n; i++) {
        const left = DL.timing.at(p, i, swing) * 100;
        strip.append(h('i', { style: 'left:' + left + '%', class: left === (100 * i) / n ? '' : 'moved' }));
      }
      line.append(strip);
      box.append(line);
    }
    const affected = Object.values(p.tracks).some((a) =>
      a.some((v, s) => v && DL.timing.at({ ...p, swing: 67 }, s) !== s / n),
    );
    box.append(
      note(
        ![4, 8].includes(n)
          ? 'This subdivision stays straight.'
          : !affected
            ? 'No hits fall on the subdivisions that swing moves. Add a hat on step ' +
              (n === 4 ? 2 : 3) +
              ' to hear it.'
            : 'One beat, enlarged. Orange dots show subdivisions moved by swing.',
      ),
    );
    return box;
  }

  function enhance(pl) {
    const el = pl.el;
    const es = pl.opts.es;
    const mobile = matchMedia('(max-width: 640px)');
    const large = () => document.documentElement.classList.contains('large-steps');
    let zoom = mobile.matches || large(),
      start = 0;
    const pageName = h('span', { class: 'page-number' });
    const zoomBtn = button('', () => {
      pl.manualPage = false;
      zoom = !zoom;
      start = 0;
      pl.refreshView();
    });
    const prev = button('‹', () => change(-1)),
      next = button('›', () => change(1));
    prev.title = es ? 'Pasos anteriores' : 'Previous steps';
    next.title = es ? 'Pasos siguientes' : 'Next steps';
    prev.setAttribute('aria-label', prev.title);
    next.setAttribute('aria-label', next.title);
    const pager = row(zoomBtn, prev, pageName, next);
    const announcement = h('span', { class: 'sr-only', role: 'status' });
    pager.append(announcement);
    pager.classList.add('page-tools');
    const size = () => large() ? pl.pattern.spb : pl.pattern.spb * Math.floor(8 / pl.pattern.spb);
    function change(n) {
      const len = M.total(pl.pattern);
      pl.manualPage = DL.transport.isPlaying(pl);
      start = ((Math.floor(start / size()) + n + Math.ceil(len / size())) % Math.ceil(len / size())) * size();
      pl.refreshView();
      announcement.textContent = (es ? 'Pasos ' : 'Steps ') + pageName.textContent;
    }
    pl.showStep = (s) => {
      if (zoom && (s < start || s >= start + size())) {
        start = Math.floor(s / size()) * size();
        pl.refreshView();
      }
    };
    pl.refreshView = () => {
      const p = pl.pattern,
        n = M.total(p);
      start = start >= n ? 0 : Math.floor(start / size()) * size();
      const end = Math.min(n, start + size());
      if (!zoom) start = 0;
      pl.grid.classList.toggle('zoom', zoom);
      zoomBtn.textContent = zoom ? (es ? 'Cuadrícula entera' : 'Full grid') : es ? 'Acercar' : 'Zoom';
      pageName.textContent = start + 1 + '–' + end + '/' + n;
      for (const item of [prev, next, pageName]) item.hidden = !zoom || n <= size();
      for (const line of pl.grid.children) {
        const beatCount = line.querySelector('.row').querySelectorAll('.beat').length;
        const first = Number(line.querySelector('.cell').dataset.s);
        line.hidden = zoom && (first >= end || first + beatCount * p.spb <= start);
        for (const r of line.children) {
          if (r.classList.contains('track')) {
            const cells = pl.cellMap[r.firstChild.dataset.mute];
            for (const cell of r.querySelectorAll('.cell[tabindex="0"]')) cell.tabIndex = -1;
            if (!line.hidden && (zoom || first === 0)) cells[Math.max(start, first)].tabIndex = 0;
          }
          Array.from(r.lastChild.children).forEach((beat, i) => {
            const pos = first + i * p.spb;
            beat.hidden = zoom && (pos < start || pos >= end);
          });
        }
      }
      pl.refreshPractice?.();
    };
    const resize = () => {
      zoom = mobile.matches || large();
      start = pl.grid.contains(document.activeElement) ? Number(document.activeElement.dataset.s || 0) : 0;
      pl.refreshView();
    };
    mobile.addEventListener('change', resize);
    document.addEventListener('stepsizechange', resize);
    el.addEventListener('dispose', () => {
      mobile.removeEventListener('change', resize);
      document.removeEventListener('stepsizechange', resize);
    });
    pl.refreshView();
    const trackFocus = pl.opts.allTracks
      ? null
      : select('Solo drum', [['', 'All drums'], ...DL.INSTRUMENTS.map((i) => [i.id, i.name])], '', (v) => {
          pl.pattern.solo = v;
          pl.visuals.render();
          for (const r of pl.grid.querySelectorAll('.track'))
            r.classList.toggle('quiet', !!v && r.firstChild.dataset.mute !== v);
        });
    const count = h('span', { class: 'count-live', 'aria-hidden': 'true' });
    const click = select(
      'Metronome',
      [
        ['', 'Click off'],
        ['beat', 'Beat click'],
        ['steps', 'Subdivision click'],
      ],
      '',
      (v) => (pl.click = v),
    );
    const mode = select('Visual aid', ['Timing', 'Circle', 'Notation', 'Rhythm DNA'], 'Timing', draw);
    const art = h('div', { class: 'visual' });
    const viewTips = {
      Timing: es
        ? 'Compara las dos filas para ver qué golpes se retrasan al aumentar el swing.'
        : 'Compare the two rows to see which steps move later as you increase Swing.',
      Circle: es
        ? 'Cada vuelta es un patrón. Cada anillo representa un instrumento. Los puntos más grandes suenan más fuerte.'
        : 'One turn plays the whole pattern. Each ring is a drum. Larger dots mean louder hits.',
      Notation: es
        ? 'Lee de izquierda a derecha. El pentagrama muestra lo que dibujaste antes de aplicar el swing.'
        : 'Read from left to right. The staff shows the hits you drew before swing changes their timing.',
      'Rhythm DNA': es
        ? 'Cambia un golpe y compara las dos mitades del patrón.'
        : 'Try copying the first half of the beat into the second. Matching hits and rests increase the agreement score.',
    };
    const volume = slider('Volume', 0, 100, Math.round(DL.audio.volume * 100), (v) => {
      DL.audio.volume = v / 100;
      document.dispatchEvent(new Event('volumechange'));
    });
    function syncVolume() {
      const value = Math.round(DL.audio.volume * 100);
      volume.querySelector('input').value = value;
      volume.querySelector('output').textContent = value;
    }
    document.addEventListener('volumechange', syncVolume);
    el.addEventListener('dispose', () => document.removeEventListener('volumechange', syncVolume));
    const aids = details(
      'Listen & explore',
      row(
        DL.ui.label(es ? 'Vista' : 'View', mode),
        DL.ui.label(es ? 'Metrónomo' : 'Metronome', click),
        DL.ui.label(
          es ? 'Contar' : 'Count',
          select(
            'Count subdivision',
            [
              [0, 'Count grid'],
              [1, 'Beats'],
              [2, 'Eighths'],
              [3, 'Triplets'],
              [4, 'Sixteenths'],
            ],
            0,
            (v) => (pl.subdivision = +v),
          ),
        ),
        trackFocus ? DL.ui.label(es ? 'Solo' : 'Hear only', trackFocus) : null,
        tap((v) => {
          pl.pattern.bpm = v;
          pl.sync();
          pl.changed();
        }),
        count,
      ),
      note(
        es
          ? 'Activa el clic para oír el pulso. Marca el tempo varias veces para cambiar la velocidad.'
          : 'Turn on the click to hear a steady pulse. Subdivision click follows Count. Tap tempo several times to set the speed.',
      ),
      volume,
      art,
    );
    function draw() {
      if (!aids.open) return;
      if (trackFocus) {
        for (const opt of trackFocus.options) opt.hidden = !!opt.value && !pl.pattern.tracks[opt.value];
        trackFocus.value = pl.pattern.solo || '';
      }
      const p = pl.pattern,
        ids = pl.trackIds().filter((id) => p.tracks[id].some(Boolean));
      art.replaceChildren(
        note(viewTips[mode.value]),
        mode.value === 'Circle'
          ? circle(p, ids)
          : mode.value === 'Notation'
            ? DL.notation(p, ids)
            : mode.value === 'Timing'
              ? timing(p)
              : note(DL.catalogue.dna(p)),
      );
    }

    aids.addEventListener('toggle', draw);
    el.addEventListener('edit', draw);
    pl.onCount = (beat, i, n) => {
      if (!aids.open) return;
      count.textContent =
        beat +
        1 +
        ' ' +
        {
          1: [''],
          2: ['', '&'],
          3: ['', 'trip', 'let'],
          4: ['', 'e', '&', 'a'],
          6: ['', '+', 'trip', '+', 'let', '+'],
          8: ['', '+', 'e', '+', '&', '+', 'a', '+'],
        }[n][i];
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
        count.animate?.([{ transform: 'translateY(-5px)' }, { transform: 'translateY(0)' }], 120);
    };
    pl.updateVisual = (s) => {
      const p = pl.pattern;
      if (s < 0) pl.manualPage = false;
      if (s >= 0 && s < M.total(p) && zoom && !pl.manualPage &&
          !pl.grid.querySelector('.cell:focus-visible')) pl.showStep(s);
      if (!aids.open) return;
      if (s < 0) count.textContent = '';
      const hand = art.querySelector('.wheel svg path');
      if (hand)
        hand.setAttribute(
          'transform',
          'rotate(' + (DL.timing.at(p, Math.max(0, s)) * 360) / (p.beats * p.bars) + ' 130 130)',
        );
    };
    // Keep the player in its original context while excluding background
    // controls from keyboard and screen-reader navigation in expanded view.
    const background = [];
    function restore() {
      for (const node of background.splice(0)) node.inert = false;
      for (const attr of ['role', 'aria-modal', 'aria-label']) el.removeAttribute(attr);
    }
    const expand = button(es ? 'Expandir' : 'Expand', () => {
      const big = el.classList.toggle('expanded');
      expand.textContent = big ? (es ? 'Reducir' : 'Collapse') : es ? 'Expandir' : 'Expand';
      expand.setAttribute('aria-expanded', String(big));
      if (big) {
        for (let node = el; node !== document.body; node = node.parentElement) {
          for (const other of node.parentElement.children) {
            if (other === node || other.inert || other.matches('#toast, script')) continue;
            other.inert = true;
            background.push(other);
          }
        }
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-modal', 'true');
        el.setAttribute('aria-label', es ? 'Secuenciador ampliado' : 'Expanded sequencer');
        el.focus();
      } else {
        restore();
        expand.focus();
      }
    });
    expand.setAttribute('aria-expanded', 'false');
    pager.prepend(expand);
    el.addEventListener('dispose', restore);
    el.tabIndex = -1;
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && el.classList.contains('expanded')) expand.click();
    });
    el.querySelector('.player-bar').append(pager);
    DL.guide.playerTools(pl, aids);
    DL.rehearsal(pl);
  }

  // Swap on the audio boundary, then draw the new version on its downbeat.
  function compare(pl, other) {
    const original = M.toDef(pl.pattern);
    const candidates = DL.PATTERNS.filter(
      (d) =>
        d.id !== original.id &&
        (d.spb || 4) === original.spb &&
        (d.beats || 4) === original.beats &&
        (d.bars || 1) === original.bars &&
        (d.unit || 4) === original.unit,
    );
    const explanation = note('');
    const chooseB =
      other.id && candidates.length > 1
        ? select(
            'Compare with',
            candidates.map((d) => [d.id, d.name]),
            other.id,
            (v) => {
              close();
              reveal();
              other = DL.PATTERN_MAP[v];
              box.querySelector('summary').textContent = 'Compare · ' + other.name;
              prepare();
            },
          )
        : null;
    let before;
    let blind = false,
      auto = false,
      choice = 0,
      shown = -1,
      rounds = 1,
      used = false;
    const status = note('Choose A or B. Changes land on the next loop.');
    const diff = toggle('Show differences', false, mark);
    pl.el.addEventListener('edit', mark);
    let pair,
      morph = null;
    function interpolate(percent) {
      reveal();
      auto = false;
      const blend = M.fromDef(M.toDef(pair[0]));
      const changes = [];
      for (const id in pair[0].tracks) {
        blend.tracks[id] ||= Array(M.total(blend)).fill(0);
        pair[0].tracks[id].forEach((v, i) => {
          if (pair[1].tracks[id][i] !== v) changes.push([id, i]);
        });
      }
      changes.sort((a, b) => a[1] - b[1]);
      const n = Math.round((changes.length * percent) / 100);
      for (const [id, i] of changes.slice(0, n)) blend.tracks[id][i] = pair[1].tracks[id][i];
      blend.name = 'Blend · ' + n + ' of ' + changes.length + ' changes';
      blend.swing = Math.round(pair[0].swing + ((pair[1].swing - pair[0].swing) * percent) / 100);
      morph = blend;
      play();
    }
    function prepare() {
      explanation.textContent =
        'A · ' +
        original.name +
        '   /   B · ' +
        other.name +
        '. Both use the same tempo and kit. Close the comparison to restore your edits.';
      const b = M.fromDef({ ...other, bpm: original.bpm, kit: original.kit });
      pair = [M.fromDef(original), b];
      const ids = new Set(pair.flatMap((p) => Object.keys(p.tracks)));
      for (const id of ids) for (const p of pair) p.tracks[id] ||= Array(M.total(p)).fill(0);
    }
    prepare();
    function mark() {
      const show = diff.querySelector('input').checked && !blind;
      for (const c of pl.grid.querySelectorAll('.cell')) {
        const { t, s } = c.dataset;
        c.classList.toggle('different', show && pair[0].tracks[t]?.[s] !== pair[1].tracks[t]?.[s]);
      }
    }
    function play() {
      if (!used) before = pl.pattern;
      used = true;
      pl.patternFor = (r) => {
        const index = auto ? Math.floor(r / rounds) % 2 : choice;
        const p = morph || pair[index];
        p.bpm = pl.pattern.bpm;
        p.mutes = pl.pattern.mutes;
        p.kit = pl.pattern.kit;
        p.solo = pl.pattern.solo;
        return p;
      };
      pl.boundary = (r, p) => {
        const idx = pair.indexOf(p);
        return () => {
          if (pl.pattern !== p || shown !== idx) {
            shown = idx;
            pl.pattern = p;
            pl.sync();
            pl.renderGrid();
            pl.queueDevice();
            pl.el.dispatchEvent(new Event('edit'));
            mark();
          }
          if (!blind)
            status.textContent = (idx < 0 ? '' : idx ? 'B · ' : 'A · ') + p.name + (auto ? ' · alternating' : '');
        };
      };
      if (!DL.transport.isPlaying(pl)) DL.transport.play(pl);
    }
    function reveal() {
      blind = false;
      morph = null;
      pl.el.classList.remove('blind');
      mark();
    }
    function pick(i) {
      if (blind) {
        reveal();
        status.textContent =
          (i === choice ? 'Correct. ' : 'Listen again. ') + 'It was ' + (choice ? 'B' : 'A') + '.';
        return;
      }
      morph = null;
      auto = false;
      choice = i;
      play();
    }
    function close() {
      const slider = box.querySelector('input[type=range]');
      slider.value = 0;
      slider.nextElementSibling.textContent = '0';
      if (!used) {
        diff.querySelector('input').checked = false;
        mark();
        return;
      }
      if (DL.transport.isPlaying(pl)) DL.transport.stop();
      reveal();
      used = false;
      shown = -1;
      delete pl.patternFor;
      delete pl.boundary;
      diff.querySelector('input').checked = false;
      pl.setPattern(before);
      status.textContent = 'Choose A or B. Changes land on the next loop.';
      prepare();
      mark();
    }
    const box = details(
      'Compare · ' + other.name,
      explanation,
      chooseB ? DL.ui.label(pl.opts.es ? 'Ritmo B' : 'Beat B', chooseB) : null,
      row(
        button('A', () => pick(0)),
        button('B', () => pick(1)),
        button('Alternate', () => {
          reveal();
          auto = true;
          play();
        }),
        select(
          'Switch after',
          [
            ['1', '1 loop'],
            ['2', '2 loops'],
          ],
          1,
          (v) => (rounds = +v),
        ),
        button('Blind test', () => {
          if (DL.transport.isPlaying(pl)) DL.transport.stop();
          morph = null;
          blind = true;
          auto = false;
          choice = Math.floor(Math.random() * 2);
          pl.el.classList.add('blind');
          status.textContent = 'Which version is playing? Choose A or B.';
          play();
        }),
        diff,
      ),
      note(
        pl.opts.es
          ? 'Alternar cambia de ritmo al repetir. En la prueba a ciegas, escucha y elige A o B. Mueve el control para pasar de A a B golpe a golpe.'
          : 'Alternate switches after each group of loops. In Blind test, listen and guess A or B. Drag Morph to change A into B one hit at a time.',
      ),
      slider('Morph A → B (%)', 0, 100, 0, interpolate),
      status,
    );
    box.addEventListener('toggle', () => {
      if (!box.open) close();
    });
    pl.el.addEventListener('resetbeat', close);
    pl.el.addEventListener('buildbeat', () => {
      close();
      if (pl.extras.current?.panel === box) pl.extras.select(null);
    });
    pl.extras.add(pl.opts.es ? 'Comparar' : 'Compare', box);
  }

  function build(pl) {
    const original = M.toDef(pl.pattern);
    const ids = [
      'kick',
      'snare',
      'clap',
      'chh',
      'ohh',
      'rim',
      'toml',
      'tomh',
      'cowbell',
      'clave',
      'shaker',
    ].filter((id) => original.tracks[id]);
    const status = note(
      pl.opts.es
        ? 'Pulsa Empezar para oír un instrumento. Añade las demás voces una por una.'
        : 'Press Start to hear one drum. Add layer brings in another drum. Full beat plays them all.',
    );
    let stage = 0;
    function go(n) {
      pl.el.dispatchEvent(new Event('buildbeat'));
      stage = Math.min(ids.length, Math.max(1, n));
      const p = M.fromDef(original);
      ids.slice(stage).forEach((id) => p.tracks[id].fill(0));
      p.bpm = pl.pattern.bpm;
      p.kit = pl.pattern.kit;
      pl.setPattern(p);
      status.textContent =
        stage +
        ' / ' +
        ids.length +
        ' · ' +
        DL.INST[ids[stage - 1]].name +
        ' · ' +
        (stage === ids.length ? 'Full groove' : 'Hear how it fits the previous layers.');
      for (const c of pl.cellMap[ids[stage - 1]]) if (!c.classList.contains('l0')) c.classList.add('fresh');
      if (!DL.transport.isPlaying(pl)) DL.transport.play(pl);
    }
    const box = details(
      'Build this beat',
      row(
        button('Start', () => go(1)),
        button('Back', () => go(stage - 1)),
        button('Add layer', () => go(stage + 1)),
        button('Full beat', () => go(ids.length)),
      ),
      status,
    );
    pl.extras.add(pl.opts.es ? 'Por capas' : 'Build this beat', box);
  }
  Object.assign(DL, { enhance, compare, build });
})(window.DL);
