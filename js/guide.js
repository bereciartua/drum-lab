/* Shared, keyboard-accessible tool panels. Keep the real controls mounted so
   changing tasks never discards a pattern, a slider value or a MIDI connection. */
(function (DL) {
  const {
    h,
    ui: { row, button, note },
  } = DL;
  let seq = 0;
  function panels(title, collapsible = false) {
    const buttons = h('div', { class: 'task-switch', role: 'group', 'aria-label': title });
    const body = h('div', { class: 'task-body' });
    const el = h('div', { class: 'tasks' }, buttons, body);
    const items = [];
    let current = null;
    function select(item) {
      if (current === item) return;
      current = item;
      for (const entry of items) {
        const on = item === entry;
        entry.btn.setAttribute(collapsible ? 'aria-expanded' : 'aria-pressed', String(on));
        entry.panel.hidden = !on;
        if (entry.panel.tagName === 'DETAILS') entry.panel.open = on;
      }
      if (item) item.show?.();
      el.dispatchEvent(new Event('toolchange', { bubbles: true }));
    }
    function add(label, panel, show) {
      const id = 'tools-' + ++seq;
      const btn = button(label, () => select(collapsible && entry === current ? null : entry), 'task-choice');
      const entry = { btn, panel, show };
      btn.id = id + '-button';
      btn.setAttribute('aria-controls', id);
      btn.setAttribute(collapsible ? 'aria-expanded' : 'aria-pressed', 'false');
      panel.classList.add('task-page');
      panel.id = id;
      panel.setAttribute('aria-labelledby', btn.id);
      panel.hidden = true;
      buttons.append(btn);
      body.append(panel);
      items.push(entry);

      return entry;
    }
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && collapsible && current) {
        e.stopPropagation();
        current.btn.focus();
        select(null);
      }
    });
    return {
      el,
      buttons,
      add,
      select,
      get current() {
        return current;
      },
    };
  }

  // A native dialog keeps Tab inside the reference and restores focus on close.
  const root = document.documentElement;
  root.classList.toggle('alternate-beats', DL.store.get('alternateBeats', false) === true);
  root.classList.toggle('large-steps', DL.store.get('largeSteps', false) === true);
  function shortcuts(es) {
    if (document.querySelector('dialog[open]')) return;
    const option = (name, key, cls) => DL.ui.toggle(name, root.classList.contains(cls), (value) => {
      root.classList.toggle(cls, value);
      if (!DL.store.set(key, value)) DL.toast('Display changed for this tab only.');
      if (key === 'largeSteps') document.dispatchEvent(new Event('stepsizechange'));
    });
    const keys = [
      ['?', es ? 'Abrir esta guía' : 'Open this guide'],
      ['Tab', es ? 'Ir al control o la fila siguiente' : 'Move to the next control or drum row'],
      ['← ↑ ↓ →', es ? 'Moverse por la cuadrícula' : 'Move between steps and drums'],
      ['Home / End', es ? 'Primer o último paso del patrón' : 'Jump to the first or last step'],
      [es ? 'Espacio / Intro' : 'Space / Enter', es ? 'Editar el paso seleccionado' : 'Edit the focused step'],
      [es ? 'Espacio' : 'Space', es ? 'Reproducir o parar fuera de los controles' : 'Play or stop outside controls'],
      ['Esc', es ? 'Cerrar el panel o salir de la vista ampliada' : 'Close a panel or leave expanded view'],
    ];
    const dialog = h('dialog', { class: 'key-guide', lang: es ? 'es' : 'en', 'aria-labelledby': 'keys-title' },
      h('h2', { id: 'keys-title' }, es ? 'Teclado y pantalla' : 'Keyboard & display'),
      h('dl', null, keys.map(([key, action]) => [h('dt', null, h('kbd', null, key)), h('dd', null, action)])),
      option(es ? 'Un tiempo por página al hacer zoom' : 'Show one beat per page when zoomed', 'largeSteps', 'large-steps'),
      option(es ? 'Colores alternativos para los tiempos' : 'Use alternate beat colors', 'alternateBeats', 'alternate-beats'),
      h('div', { class: 'beat-samples', 'aria-hidden': 'true' }, [0, 1, 2, 3].map((i) => h('span', { class: 'b' + i }, i + 1))),
      DL.ui.button(es ? 'Cerrar' : 'Close', () => dialog.close(), 'btn primary'));
    document.body.append(dialog);
    dialog.addEventListener('close', () => dialog.remove());
    dialog.showModal();
  }
  document.querySelector('.keyboard-help').onclick = () => shortcuts(false);
  document.addEventListener('keydown', (e) => {
    if (e.key !== '?' || e.ctrlKey || e.altKey || e.metaKey || e.repeat ||
        e.target.closest('input, textarea, select, [contenteditable], dialog')) return;
    e.preventDefault();
    shortcuts(!!e.target.closest('[lang=es]'));
  });

  function playerTools(pl, aids) {
    const es = pl.opts.es;
    const nav = panels(es ? 'Ayuda y herramientas' : 'Beat tools', true);
    nav.el.classList.add('player-extras');
    const labels = es
      ? [
          [
            'Toca el ritmo',
            'Pulsa ▶ para repetir el patrón. Vuelve a pulsar para parar. Cada fila es un instrumento. Pulsa su nombre para silenciarlo.',
          ],
          [
            'Dibuja',
            'Pulsa una casilla para añadir o quitar un golpe. Acento suena fuerte y Fantasma suena suave. Vuelve a Normal para borrar cualquier golpe.',
          ],
          [
            'Cambia el sonido',
            'Tempo cambia la velocidad. Swing retrasa algunas notas entre pulsos. El 50 % mantiene el ritmo recto. ' +
              (pl.kitIn ? 'Kit cambia los sonidos.' : ''),
          ],
          [
            'Acércate',
            'Amplía la cuadrícula para ver menos pasos y usa las flechas para cambiar de página. Esc sale de la vista ampliada.',
          ],
          ['Practica una parte', 'En Bucle y velocidad, repite un compás o varios pasos al 50 %, 75 % o 100 %. Grupos muestra la distancia entre golpes.'],
        ]
      : [
          [
            'Play a loop',
            'Press ▶ to start. Press it again to stop. Each row is a drum. Tap its name to silence it, then tap again to bring it back.',
          ],
          [
            'Draw a beat',
            'Tap a square to add a hit. Accent makes it loud and Ghost makes it soft. Use Normal to erase a hit. Move with the arrow keys and press Space to draw.',
          ],
          [
            'Change the feel',
            'Tempo sets speed in beats per minute. Swing delays some notes between beats. Start at 50% for even spacing.' +
              (pl.kitIn ? ' Kit changes the drum sounds.' : ''),
          ],
          [
            'See more detail',
            'Zoom shows fewer steps at once. Use the arrows to change pages. Expand fills the screen. Press Escape to return.',
          ],
          ['Practice a passage', 'Use Loop & speed to repeat a bar or a range of steps at 50%, 75% or full speed. Choose Groups to see the spacing between hits.'],
        ];
    const guide = h(
      'div',
      { class: 'player-guide' },
      labels.map(([topic, text], i) =>
        h('div', null, h('b', null, h('i', { 'aria-hidden': 'true' }, i + 1), topic), h('p', null, text)),
      ),
    );
    guide.append(h('div', null, DL.ui.button(es ? 'Teclado y pantalla' : 'Keyboard & display', () => shortcuts(es)),
      h('p', null, es ? 'Atajos, tamaño de pasos y colores. Pulsa ? para abrir.' : 'Shortcuts, step size and beat colors. Press ? to open.')));
    const help = nav.add(es ? 'Cómo tocar' : 'How to play', guide);
    help.btn.prepend(h('span', { class: 'question', 'aria-hidden': 'true' }, '?'));
    const listen = nav.add(es ? 'Escuchar y explorar' : 'Listen & explore', aids);
    if (pl.pattern.name === 'Swing test') nav.select(listen);
    pl.extras = nav;
    pl.el.insertBefore(nav.el, pl.devEl);
    // Active listening aids stay discoverable when their panel is closed.
    function state() {
      const labels = [];
      if (pl.click) labels.push(es ? 'Clic' : 'Click');
      if (!pl.opts.allTracks && pl.pattern.solo) labels.push(es ? 'Solo' : 'Solo');
      if (!DL.audio.volume) labels.push(es ? 'Sin volumen' : 'Volume off');
      listen.btn.dataset.state = labels.join(' · ');
    }
    aids.addEventListener('change', state);
    pl.el.addEventListener('edit', state);
    document.addEventListener('volumechange', state);
    pl.el.addEventListener('dispose', () => document.removeEventListener('volumechange', state));
    state();
  }

  function walkthrough(pl) {
    const title = h('strong'),
      instruction = h('span');
    const text = h('div', { class: 'coach-copy', role: 'status' }, title, instruction);
    const action = button('Guide me', begin, 'coach-action');
    const exit = button('Skip', stop, 'coach-exit');
    const el = h('div', { class: 'coach' }, text, action, exit);
    const tasks = [
      ['kick', [0, 8], 'Kick', 'Tap the outlined squares on the Kick row, steps 1 and 9.'],
      ['snare', [4, 12], 'Snare', 'Add the Snare on steps 5 and 13. It answers the kick.'],
      ['chh', [0, 2, 4, 6, 8, 10, 12, 14], 'Closed hat', 'Tap the outlined steps on Closed hat for an even tick.'],
    ];
    let active = false,
      pattern,
      offeredFor,
      finished = false;
    function begin() {
      pl.leaveTool?.();
      if (finished) {
        DL.transport.toggle(pl);
        stop();
        return;
      }
      active = true;
      pattern = pl.pattern;
      pl.showCore?.();
      draw();
    }
    function stop() {
      active = false;
      finished = false;
      pl.manualPage = false;
      DL.store.set('coachDismissed', true);
      draw();
    }
    function draw() {
      const p = pl.pattern;
      pl.grid.querySelectorAll('.suggest-hit').forEach((c) => c.classList.remove('suggest-hit'));
      const basic = p.spb === 4 && p.beats === 4 && p.bars === 1;
      if (active && (pattern !== p || !basic)) {
        active = finished = false;
        pl.manualPage = false;
      }
      if (basic && !Object.values(p.tracks).some((a) => a.some(Boolean))) offeredFor = p;
      el.hidden = !active && (!basic || DL.store.get('coachDismissed', false) || offeredFor !== p);
      if (el.hidden) return;
      if (!active) {
        title.textContent = 'First beat?';
        instruction.textContent = 'Try a rock beat in three steps.';
        action.hidden = false;
        action.textContent = 'Guide me';
        exit.textContent = 'Dismiss';
        return;
      }
      const index = tasks.findIndex(([id, steps]) => steps.some((s) => !p.tracks[id][s]));
      finished = index === -1;
      action.hidden = !finished;
      exit.textContent = finished ? 'Done' : 'End guide';
      if (finished) {
        title.textContent = 'Your beat is ready';
        instruction.textContent = 'Try changing Tempo while the beat plays.';
        action.textContent = DL.transport.isPlaying(pl) ? 'Stop beat' : 'Play beat';
        return;
      }
      const [id, steps, name, hint] = tasks[index];
      title.textContent = index + 1 + ' of 3 · ' + name;
      instruction.textContent = hint;
      const remaining = steps.filter((s) => !p.tracks[id][s]);
      for (const s of remaining) pl.cellMap[id][s].classList.add('suggest-hit');
      if (!remaining.some((s) => pl.cellMap[id][s].getClientRects().length)) {
        const keepFocus = pl.grid.contains(document.activeElement);
        pl.manualPage = true;
        pl.showStep(remaining[0]);
        if (keepFocus) pl.cellMap[id][remaining[0]].focus({ preventScroll: true });
      }
    }
    pl.endGuide = () => {
      if (active) stop();
    };
    pl.el.addEventListener('edit', draw);
    document.addEventListener('transportchange', draw);
    pl.el.addEventListener('dispose', () => document.removeEventListener('transportchange', draw));
    const restart = button('Guide me through a beat', begin, 'mbtn');
    const helpText = note('');
    function check() {
      const p = pl.pattern;
      const available =
        p.spb === 4 &&
        p.beats === 4 &&
        p.bars === 1 &&
        tasks.some(([id, steps]) => steps.some((s) => !p.tracks[id][s]));
      restart.hidden = !available;
      helpText.textContent = available
        ? 'Follow three steps on this grid. Your existing hits stay in place.'
        : 'For a fresh walkthrough, choose Start from → Empty grid, then return here.';
    }
    const guide = pl.el.querySelector('.player-guide');
    guide.append(h('div', { class: 'replay-guide' }, helpText, restart));
    restart.addEventListener('click', () => {
      pl.extras.select(null);
      pl.el.scrollIntoView({ block: 'center' });
    });
    pl.el.addEventListener('edit', check);
    check();
    draw();
    return el;
  }
  const icons = {
    edit: 'M4 20h4L21 7l-4-4L4 16z M14 6l4 4',
    sound: 'M4 8h8m4 0h4M4 16h3m4 0h9 M12 6h4v4h-4z M7 14h4v4H7z',
    play: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    song: 'M3 5h8v5H3zM13 5h8v5h-8zM3 14h5v5H3zM10 14h11v5H10z',
    share: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
    saved: 'M3 6h7l2 2h9v12H3z M3 11h18',
  };
  function toolbox(groups, onClose) {
    const menu = h('div', { class: 'tool-menu' });
    const head = h('h2', null, 'Beat tools');
    const stage = h('div', { class: 'tool-stage', hidden: true });
    const root = h('section', { class: 'toolbox' }, head, menu, stage);
    const previous = button('‹ All tools', () => close(true), 'tool-back');
    const label = h('h2', { tabindex: -1 });
    stage.append(h('div', { class: 'tool-heading' }, previous, label));
    let current = null;
    function close(focus) {
      if (!current) return;
      current.pages.select(null);
      current.pages.el.hidden = true;
      stage.hidden = true;
      head.hidden = menu.hidden = false;
      onClose();
      if (focus) current.open.focus();
      current = null;
    }
    for (const [icon, name, hint, tabs] of groups) {
      const pages = panels(name);
      for (const [title, content, show] of tabs) pages.add(title, content, show);
      pages.el.hidden = true;
      if (tabs.length === 1) pages.buttons.hidden = true;
      stage.append(pages.el);
      const open = button(
        [
          h('span', {
            class: 'tool-icon',
            'aria-hidden': 'true',
            html: '<svg viewBox="0 0 24 24"><path d="' + icons[icon] + '"/></svg>',
          }),
          h('span', null, h('strong', null, name), h('small', null, hint)),
          h('span', { 'aria-hidden': 'true' }, '›'),
        ],
        () => {
          head.hidden = menu.hidden = true;
          stage.hidden = pages.el.hidden = false;
          current = { pages, open };
          pages.buttons.firstChild.click();
          label.textContent = name;
          label.focus({ preventScroll: true });
          if (root.getBoundingClientRect().top > window.innerHeight - 300) root.scrollIntoView({ block: 'start' });
        },
        'tool-link',
      );
      menu.append(open);
    }
    stage.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close(true);
    });
    root.close = () => close(false);
    return root;
  }
  DL.guide = { panels, playerTools, walkthrough, toolbox };
})(window.DL);
