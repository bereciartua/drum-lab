/* Drum Lab: the playable step grid.
 *
 *   const player = new DL.Player(patternDef, options);
 *   container.append(player.el);
 */
(function () {
  'use strict';
  const DL = window.DL;
  const h = DL.h;
  const M = DL.model;

  // How each step of a beat is counted out loud ('#' becomes the beat number).
  const COUNTS = {
    2: ['#', '&'],
    3: ['#', 'trip', 'let'],
    4: ['#', 'e', '&', 'a'],
    6: ['#', '', 'trip', '', 'let', ''],
    8: ['#', '', 'e', '', '&', '', 'a', ''],
  };
  const POSITION_NAMES = { 4: ['', ' e', ' and', ' a'] };

  const PAINTS = [
    { lv: 2, name: 'Normal' },
    { lv: 3, name: 'Accent' },
    { lv: 1, name: 'Ghost' },
  ];
  const LEVEL_NAMES = ['off', 'ghost', 'on', 'accent'];

  const ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="i-play" d="M8 5.2v13.6L19.5 12z"/>' +
    '<rect class="i-stop" x="6.5" y="6.5" width="11" height="11" rx="1.5"/></svg>';

  function Player(def, opts) {
    this.opts = Object.assign(
      {
        es: false,
        editable: true,
        kitSelect: false,
        allTracks: false,
        stepNumbers: false,
        reset: true,
        sandboxLink: false,
        deviceOpen: false, // start with the device panel unfolded
        heroWheel: false, // show the wheel beside the home page introduction
        visualsOpen: false,
        onChange: null,
      },
      opts || {},
    );
    this.def = def;
    this.pattern = M.fromDef(def);
    this.paint = 2;
    this.nowStep = -1;
    this.cols = [];
    this.cellMap = {};
    this.drag = null;
    this.el = h('section', { class: 'player' });
    this._up = () => {
      this.drag = null;
      // The click that follows a mouse press is ignored once; clear the flag
      // afterwards in case the mouse was released somewhere else.
      setTimeout(() => {
        this.skipClick = false;
      }, 0);
    };
    window.addEventListener('pointerup', this._up);
    this.build();
    DL.enhance(this);
  }

  Player.prototype.trackIds = function () {
    const p = this.pattern;
    return DL.INSTRUMENTS.map((i) => i.id).filter((id) => this.opts.allTracks || p.tracks[id]);
  };

  Player.prototype.build = function () {
    const o = this.opts;

    this.playBtn = h('button', {
      class: 'play',
      type: 'button',
      'aria-label': o.es ? 'Reproducir' : 'Play',
      html: ICON,
      onclick: () => DL.transport.toggle(this),
    });
    this.nameEl = h('strong', { class: 'player-name' });
    this.metaEl = h('span', { class: 'player-meta' });

    this.bpmOut = h('output');
    this.bpmIn = h('input', {
      type: 'range',
      min: 40,
      max: 220,
      step: 1,
      'aria-label': 'Tempo in beats per minute',
      oninput: (e) => {
        this.pattern.bpm = +e.target.value;
        this.bpmOut.textContent = this.pattern.bpm;
        this.changed();
      },
    });
    this.swingOut = h('output');
    this.swingIn = h('input', {
      type: 'range',
      min: 50,
      max: 75,
      step: 1,
      'aria-label': 'Swing amount',
      oninput: (e) => {
        this.pattern.swing = +e.target.value;
        this.swingOut.textContent = this.pattern.swing + '%';
        this.changed();
      },
    });
    this.swingCtl = h(
      'label',
      { class: 'ctl' },
      h('span', { class: 'ctl-name' }, 'Swing'),
      this.swingIn,
      this.swingOut,
    );

    [this.bpmIn, this.swingIn].forEach((input) => input.addEventListener('input', () => this.fillRanges()));
    const ctls = h(
      'div',
      { class: 'player-ctls' },
      h('label', { class: 'ctl' }, h('span', { class: 'ctl-name' }, 'Tempo'), this.bpmIn, this.bpmOut),
      this.swingCtl,
    );
    if (o.kitSelect) {
      this.kitIn = h(
        'select',
        {
          'aria-label': 'Drum kit',
          onchange: (e) => {
            this.pattern.kit = e.target.value;
            this.changed();
          },
        },
        Object.keys(DL.KITS).map((id) => h('option', { value: id }, DL.KITS[id].name)),
      );
      ctls.append(h('label', { class: 'ctl' }, h('span', { class: 'ctl-name' }, 'Kit'), this.kitIn));
    }

    this.grid = h('div', { class: 'grid' });
    this.visuals = new DL.Visuals(this);
    this.el.append(
      h(
        'div',
        { class: 'player-bar' },
        this.playBtn,
        h('div', { class: 'player-title' }, this.nameEl, this.metaEl),
        ctls,
        this.visuals.toggle,
      ),
      this.visuals.panel,
      h('div', { class: 'grid-scroll' }, this.grid),
    );

    if (o.editable) {
      this.paintBtns = PAINTS.map((pt) =>
        h(
          'button',
          {
            type: 'button',
            class: 'seg-btn',
            'aria-pressed': pt.lv === this.paint ? 'true' : 'false',
            onclick: () => this.setPaint(pt.lv),
          },
          h('span', { class: 'swatch l' + pt.lv, 'aria-hidden': 'true' }),
          pt.name,
        ),
      );
      const tools = h(
        'div',
        { class: 'player-tools' },
        h(
          'div',
          { class: 'seg', role: 'group', 'aria-label': 'Hit level to draw' },
          h('span', { class: 'seg-label' }, 'Draw'),
          this.paintBtns,
        ),
      );
      const right = h('div', { class: 'tools-right' });
      if (o.reset)
        right.append(h('button', { type: 'button', class: 'mbtn', onclick: () => this.reset() }, DL.icon('reset'), 'Reset'));
      if (o.sandboxLink) {
        right.append(
          h(
            'button',
            {
              type: 'button',
              class: 'mbtn',
              onclick: () => {
                location.hash = '#/sandbox/' + M.encode(this.pattern);
              },
            },
            'Open in sandbox',
            DL.icon('arrow'),
          ),
        );
      }
      tools.append(right);
      this.el.append(tools);
      this.bindEditing();
    }
    this.grid.addEventListener('click', (e) => {
      const label = e.target.closest('.label[data-mute]');
      if (label) this.toggleMute(label.dataset.mute);
    });

    // How to enter this beat on the device that is switched on (hidden in generic mode).
    this.devEl = h('details', { class: 'device-panel' });
    this.devEl.open = !!o.deviceOpen;
    this.devEl.addEventListener('toggle', () => this.renderDevice());
    this.el.append(this.devEl);
    this._offDevice = DL.device.onChange(() => this.renderDevice());

    this.sync();
    this.renderGrid();
    this.renderDevice();
  };

  Player.prototype.renderDevice = function () {
    const dev = DL.device.current;
    this.devEl.hidden = !dev;
    this.devEl.classList.remove('recalling');
    if (this.guidedSource && DL.transport.isPlaying(this.guidedSource)) DL.transport.stop();
    if (dev) {
      dev.renderPanel(this.devEl, this.pattern, this);
      const body = this.devEl.querySelector('.dv-body');
      if (body?.querySelector('.dv-lane')) body.querySelector('.dv-setup').after(DL.hardware.guide(this));
    }
  };

  // Redraw the device panel once, however many squares one action changed.
  Player.prototype.queueDevice = function () {
    if (this._devQueued || !DL.device.current) return;
    this._devQueued = true;
    Promise.resolve().then(() => {
      this._devQueued = false;
      this.renderDevice();
    });
  };

  Player.prototype.fillRanges = function () {
    [this.bpmIn, this.swingIn].forEach((input) => {
      const fill = (input.value - input.min) / (input.max - input.min);
      input.style.setProperty('--fill', (fill * 100) + '%');
    });
  };

  // Refresh the controls from the pattern (after loading or resizing).
  Player.prototype.sync = function () {
    const p = this.pattern;
    const n = M.total(p);
    if (this.nameEl.tagName === 'INPUT') this.nameEl.value = p.name;
    else this.nameEl.textContent = p.name;
    let meta = n + ' steps';
    if (p.bars > 1) meta += ', ' + p.bars + ' bars';
    if (p.spb === 3 || p.spb === 6) meta += ', triplet grid';
    if (p.beats !== 4) meta += ', ' + p.beats + ' beats per bar';
    if (p.unit === 8) meta += ', ' + p.beats + '/8 · BPM counts eighths';
    this.metaEl.textContent = meta;
    this.bpmIn.value = p.bpm;
    this.bpmOut.textContent = p.bpm;
    this.swingIn.value = p.swing;
    this.fillRanges();
    this.swingOut.textContent = p.swing + '%';
    const canSwing = p.spb === 4 || p.spb === 8;
    this.swingIn.disabled = !canSwing;
    this.swingCtl.classList.toggle('disabled', !canSwing);
    this.swingCtl.title = canSwing ? '' : 'Swing applies to sixteenth and 32nd grids.';
    if (this.kitIn) this.kitIn.value = p.kit;
  };

  Player.prototype.renderGrid = function () {
    const p = this.pattern;
    const n = M.total(p);
    const barLen = p.spb * p.beats;
    // One line holds a single bar, or two when the bars are short enough.
    const perLine = Math.min(n, barLen <= 16 && p.bars > 1 ? barLen * 2 : barLen);
    const ids = this.trackIds();
    ids.forEach((id) => {
      if (!p.tracks[id]) p.tracks[id] = new Array(n).fill(0);
    });

    this.cols = Array.from({ length: n }, () => []);
    this.cellMap = {};
    this.trackOrder = ids;
    this.grid.textContent = '';
    this.grid.style.setProperty('--steps', perLine);
    this.grid.classList.toggle('dense', perLine > 16);

    for (let start = 0; start < n; start += perLine) {
      const end = Math.min(n, start + perLine);
      const line = h('div', { class: 'line' });
      const firstBar = Math.floor(start / barLen) + 1;
      const lastBar = Math.floor((end - 1) / barLen) + 1;
      const tag =
        p.bars > 1 ? (firstBar === lastBar ? 'Bar ' + firstBar : 'Bars ' + firstBar + '-' + lastBar) : 'Count';
      line.append(
        this.rowEl(
          'count',
          this.opts.es ? tag.replace('Count', 'Cuenta').replace('Bars', 'Compases').replace('Bar', 'Compás') : tag,
          start,
          end,
        ),
      );
      if (this.opts.stepNumbers) line.append(this.rowEl('steps', this.opts.es ? 'Paso' : 'Step', start, end));
      ids.forEach((id) => line.append(this.rowEl(id, null, start, end)));
      this.grid.append(line);
    }
    this.nowStep = -1;
    this.refreshView?.();
    this.visuals.render();
  };

  Player.prototype.rowEl = function (kind, tag, start, end) {
    const p = this.pattern;
    const barLen = p.spb * p.beats;
    const isTrack = kind !== 'count' && kind !== 'steps';
    const row = h('div', { class: 'row ' + (isTrack ? 'track' : 'guide guide-' + kind) });
    if (isTrack) {
      const inst = DL.INST[kind];
      if (p.mutes[kind]) row.classList.add('muted');
      row.append(
        h(
          'button',
          {
            type: 'button',
            class: 'label',
            'data-mute': kind,
            'aria-pressed': p.mutes[kind] ? 'true' : 'false',
            'aria-label': this.opts.es ? 'Silenciar ' + DL.es.drums[kind] : 'Mute ' + inst.name,
            title: 'Mute or unmute ' + inst.name.toLowerCase(),
          },
          h('span', { class: 'label-name' }, this.opts.es ? DL.es.drums[kind] : inst.name),
          h('span', { class: 'label-short', 'aria-hidden': 'true' }, inst.short),
        ),
      );
      this.cellMap[kind] = this.cellMap[kind] || [];
    } else {
      row.append(h('div', { class: 'label guide-label' }, tag));
    }

    const cells = h('div', { class: 'cells' });
    const counts = COUNTS[p.spb] || [];
    let beatEl = null;
    for (let s = start; s < end; s++) {
      const inBar = s % barLen;
      const beat = Math.floor(inBar / p.spb);
      const pos = inBar % p.spb;
      if (pos === 0) {
        beatEl = h('div', { class: 'beat b' + (beat % 4) + (inBar === 0 && s !== start ? ' bar-start' : '') });
        cells.append(beatEl);
      }
      let el;
      if (kind === 'count') {
        const txt = counts[pos] === '#' ? String(beat + 1) : counts[pos] || '';
        el = h('span', { class: 'count' + (pos === 0 ? ' num' : '') }, txt);
      } else if (kind === 'steps') {
        el = h('span', { class: 'count stepnum' }, String(inBar + 1));
      } else {
        const lv = p.tracks[kind][s] || 0;
        el = h('button', {
          type: 'button',
          class: 'cell l' + lv,
          'data-t': kind,
          'data-s': s,
          tabindex: s === 0 ? '0' : '-1',
          disabled: !this.opts.editable,
          'aria-label': this.cellLabel(kind, s, lv),
        });
        this.cellMap[kind][s] = el;
      }
      this.cols[s].push(el);
      beatEl.append(el);
    }
    row.append(cells);
    return row;
  };

  Player.prototype.cellLabel = function (id, s, lv) {
    const p = this.pattern;
    const inBar = s % (p.spb * p.beats);
    const beat = Math.floor(inBar / p.spb) + 1;
    if (this.opts.es)
      return (
        DL.es.drums[id] +
        ', compás ' +
        (Math.floor(s / (p.beats * p.spb)) + 1) +
        ', paso ' +
        (inBar + 1) +
        ', tiempo ' +
        beat +
        ', ' +
        ['silencio', 'fantasma', 'normal', 'acento'][lv]
      );
    const pos = (POSITION_NAMES[p.spb] || [])[inBar % p.spb] || '';
    return (
      DL.INST[id].name +
      (p.bars > 1 ? ', bar ' + (Math.floor(s / (p.beats * p.spb)) + 1) : '') +
      ', step ' +
      (inBar + 1) +
      ' (beat ' +
      beat +
      pos +
      '): ' +
      LEVEL_NAMES[lv]
    );
  };

  Player.prototype.bindEditing = function () {
    const g = this.grid;
    const nextLevel = (cur) => {
      // Normal is a plain toggle. Accent and Ghost set that level, or clear it if already set.
      if (this.paint === 2) return cur ? 0 : 2;
      return cur === this.paint ? 0 : this.paint;
    };
    g.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return; // touch and pen use click
      const c = e.target.closest('.cell');
      if (!c) return;
      const id = c.dataset.t,
        s = +c.dataset.s;
      const v = nextLevel(this.pattern.tracks[id][s]);
      this.drag = { v };
      this.skipClick = true;
      this.setStep(id, s, v, true);
    });
    g.addEventListener('pointerover', (e) => {
      if (!this.drag || e.buttons !== 1) return;
      const c = e.target.closest('.cell');
      if (c) this.setStep(c.dataset.t, +c.dataset.s, this.drag.v, false);
    });
    g.addEventListener('click', (e) => {
      const c = e.target.closest('.cell');
      if (!c) return;
      if (this.skipClick) {
        this.skipClick = false;
        return;
      }
      const id = c.dataset.t,
        s = +c.dataset.s;
      this.setStep(id, s, nextLevel(this.pattern.tracks[id][s]), true);
    });
    // Keep one Tab stop per drum, at the last step visited in that row.
    g.addEventListener('focusin', (e) => {
      const cell = e.target.closest('.cell');
      if (!cell) return;
      for (const other of this.cellMap[cell.dataset.t])
        if (other.tabIndex === 0 && other !== cell) other.tabIndex = -1;
      cell.tabIndex = 0;
    });
    g.addEventListener('keydown', (e) => {
      const c = e.target.closest && e.target.closest('.cell');
      if (!c) return;
      const dx = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      const dy = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
      if (!dx && !dy && e.key !== 'Home' && e.key !== 'End') return;
      e.preventDefault();
      const n = M.total(this.pattern);
      const order = this.trackOrder.filter((id) => !this.cellMap[id][0].closest('.track').hidden);
      const ti = order.indexOf(c.dataset.t) + dy;
      const s = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : (+c.dataset.s + dx + n) % n;
      const id = order[Math.max(0, Math.min(order.length - 1, ti))];
      const target = this.cellMap[id]?.[s];
      if (target) {
        this.showStep?.(s);
        target.focus();
      }
    });
  };

  Player.prototype.setStep = function (id, s, v, audition) {
    const a = this.pattern.tracks[id];
    if (!a || a[s] === v) return;
    a[s] = v;
    delete this.pattern.hits[id + ':' + s];
    const el = this.cellMap[id] && this.cellMap[id][s];
    if (el) {
      el.className = 'cell l' + v + (s === this.nowStep ? ' now' : '');
      el.setAttribute('aria-label', this.cellLabel(id, s, v));
    }
    if (audition && v && !DL.transport.isPlaying(this))
      DL.audio.audition(id, v, this.pattern.kit, this.pattern.mix[id]);
    this.changed();
  };

  Player.prototype.setPaint = function (lv) {
    this.paint = lv;
    this.paintBtns.forEach((b, i) => b.setAttribute('aria-pressed', PAINTS[i].lv === lv ? 'true' : 'false'));
  };

  Player.prototype.toggleMute = function (id) {
    const p = this.pattern;
    p.mutes[id] = !p.mutes[id];
    this.el.dispatchEvent(new CustomEvent('mutechange', { detail: id }));
    this.grid.querySelectorAll('.label[data-mute="' + id + '"]').forEach((b) => {
      b.setAttribute('aria-pressed', p.mutes[id] ? 'true' : 'false');
      b.parentNode.classList.toggle('muted', !!p.mutes[id]);
    });
  };

  Player.prototype.changed = function () {
    this.queueDevice();
    this.el.dispatchEvent(new Event('edit'));
    if (this.opts.onChange) this.opts.onChange(this.pattern);
  };

  // Replace the whole pattern (sandbox loading, resizing).
  Player.prototype.setPattern = function (pattern) {
    const wasPlaying = DL.transport.isPlaying(this);
    this.pattern = pattern;
    this.sync();
    this.renderGrid();
    if (wasPlaying) this.playBtn.classList.add('playing');
    this.changed();
  };

  // Overwrite some tracks from strings (used by "Show answer").
  Player.prototype.applyTracks = function (tracks) {
    const n = M.total(this.pattern);
    Object.keys(tracks).forEach((id) => {
      this.pattern.tracks[id] = M.fit(M.parse(tracks[id]), n);
    });
    this.renderGrid();
    this.changed();
  };

  Player.prototype.reset = function () {
    this.el.dispatchEvent(new Event('resetbeat'));
    const mutes = this.pattern.mutes;
    this.pattern = M.fromDef(this.def);
    this.pattern.mutes = mutes;
    this.sync();
    this.renderGrid();
    this.changed();
  };

  /* --- called by the transport --- */
  Player.prototype.onPlay = function () {
    this.playBtn.classList.add('playing');
    this.playBtn.setAttribute('aria-label', this.opts.es ? 'Parar' : 'Stop');
    this.el.classList.add('is-playing');
    this.visuals.setPlaying(true);
  };
  Player.prototype.onStop = function () {
    this.playBtn.classList.remove('playing');
    this.playBtn.setAttribute('aria-label', this.opts.es ? 'Reproducir' : 'Play');
    this.el.classList.remove('is-playing');
    this.visuals.setPlaying(false);
  };
  Player.prototype.onStep = function (s, playingPattern) {
    const prev = this.cols[this.nowStep];
    if (prev) prev.forEach((el) => el.classList.remove('now'));
    this.nowStep = s;
    this.updateVisual?.(s);
    this.visuals.showStep(s, playingPattern);
    const cur = this.cols[s];
    if (cur) cur.forEach((el) => el.classList.add('now'));
  };

  Player.prototype.destroy = function () {
    if (DL.transport.isPlaying(this)) DL.transport.stop();
    window.removeEventListener('pointerup', this._up);
    this._offDevice();
    this.el.dispatchEvent(new Event('dispose'));
  };

  DL.Player = Player;
})();
