/* Drum Lab: the same bar as a rhythm wheel and a stack of hits at each step.
 * Only the playhead moves on a clock tick. Rebuild the pictures on edits or
 * a change of bar. Closed lesson players don't build either picture.
 */
(function () {
  'use strict';
  const DL = window.DL;
  const h = DL.h;
  const drumName = (id, es) => es ? DL.es.drums[id] : DL.INST[id].name;
  const quiet = (p, id) => p.mutes[id] || (p.solo && p.solo !== id);

  // Zero is twelve o'clock. Advance clockwise, with beat 1 centred at the top.
  function point(r, angle) {
    const a = angle * Math.PI / 180;
    return (r * Math.sin(a)).toFixed(2) + ',' + (-r * Math.cos(a)).toFixed(2);
  }

  function sector(inner, outer, half) {
    return `M${point(inner, -half)} L${point(outer, -half)}
      A${outer} ${outer} 0 0 1 ${point(outer, half)} L${point(inner, half)}
      A${inner} ${inner} 0 0 0 ${point(inner, -half)}Z`;
  }

  // Fan the labels out on either side of the disc. The ring order matches
  // the grid, so an instrument doesn't move when it is muted.
  function label(i, count, radius, name, muted) {
    const side = i % 2 ? 1 : -1;
    const rows = Math.ceil((count - i % 2) / 2);
    const spread = rows > 2 ? 57 : 47;
    let angle = rows === 1 ? 55 : 90 - spread + 2 * spread * Math.floor(i / 2) / (rows - 1);
    if (angle === 90) angle -= 7; // clear the number at three or nine o'clock
    const y = -Math.cos(angle * Math.PI / 180) * 182;
    const edge = point(182, angle * side);
    const anchor = point(radius, angle * side);
    return `<g class="wheel-label${muted ? ' muted' : ''}">
      <polyline points="${anchor} ${edge} ${side * 244},${y}" />
      <polyline class="leader-inner" points="${anchor} ${point(162, angle * side)}" />
      <circle transform="translate(${anchor})" r="3"/>
      <text x="${side * 244}" y="${y - 7}" text-anchor="${side < 0 ? 'start' : 'end'}">${name}</text>
    </g>`;
  }

  function wheelSvg(p, ids, start, es) {
    const n = p.beats * p.spb;
    const angle = 360 / n;
    const depth = 96 / Math.max(1, ids.length);
    let svg = '<svg viewBox="-250 -176 500 352" aria-hidden="true">' +
      '<circle class="disc" r="162"/><circle class="rim" r="159"/><circle class="rim" r="40"/>';
    for (let i = 0; i < n; i++) {
      const beat = Math.floor(i / p.spb);
      svg += `<g class="b${beat % 4}" transform="rotate(${angle * i})">`;
      if (i % p.spb === 0) {
        svg += `<text y="-149" transform="rotate(${-angle * i} 0 -149)">${beat + 1}</text>`;
      } else {
        svg += '<path class="tick" d="M0 -153v8"/>';
      }
      for (let k = 1; k < 4; k++) svg += `<path class="tick minor" transform="rotate(${angle * k / 4})" d="M0 -154v4"/>`;
      svg += '</g>';
    }
    let labels = '';
    ids.forEach((id, i) => {
      const r = 139 - depth * (i + 0.5);
      const half = (depth - Math.min(4, depth / 5)) / 2;
      const cell = sector(r - half, r + half, angle / 2 - Math.min(1, angle / 10));
      const mark = Math.min(4.5, half * 0.64, r * angle / 200);
      svg += `<g class="wheel-ring${quiet(p, id) ? ' muted' : ''}" data-ring="${id}">`;
      for (let s = 0; s < n; s++) {
        const lv = p.tracks[id][start + s];
        svg += `<g class="b${Math.floor(s / p.spb) % 4}" transform="rotate(${s * angle})">
          <path class="slice l${lv}" d="${cell}"/>`;
        if (lv === 1) svg += `<circle cy="${-r}" r="${mark}"/>`;
        if (lv === 3) svg += `<path class="accent-mark" transform="translate(0 ${-r}) scale(${mark})" d="M-.5 -1L.65 0 -.5 1"/>`;
        svg += '</g>';
      }
      svg += '</g>';
      labels += label(i, ids.length, r, drumName(id, es), quiet(p, id));
    });
    return svg + `<path class="playhead" visibility="hidden" d="${sector(42, 140, angle / 2)}"/>` + labels + '</svg>';
  }

  function hitsAt(p, ids, s) {
    // Inspect the written grid, before probability, repeats and timing effects.
    return ids.filter((id) => !quiet(p, id) && p.tracks[id][s])
      .map((id) => {
        const level = p.tracks[id][s];
        const velocity = p.hits[id + ':' + s]?.velocity;
        const gain = velocity ? velocity / 127 : DL.model.LEVEL_GAIN[level];
        return { id, level, velocity, gain };
      });
  }

  function audition(p, hits) {
    if (DL.transport.isPlaying()) DL.transport.stop();
    const ctx = DL.audio.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + 0.01;
    hits.forEach(({ id, gain }) => DL.audio.trigger(id, t, gain, p.kit, p.mix[id]));
  }

  class Visuals {
    constructor(player) {
      this.player = player;
      const es = this.es = player.opts.es;
      this.bar = 0;
      this.face = h('div', { class: 'wheel-face' });
      this.play = player.playBtn.cloneNode(true);
      this.play.addEventListener('click', () => DL.transport.toggle(player));
      this.wheel = h('div', { class: 'rhythm-wheel' }, this.face, this.play);

      this.columns = h('div', { class: 'hit-columns' });
      this.detail = h('div', { class: 'hit-detail' });
      this.bars = h('select', { 'aria-label': es ? 'Compás para visualizar' : 'Bar to visualize', onchange: () => {
        this.bar = +this.bars.value;
        this.render();
      } });
      this.loop = h('button', {
        type: 'button', class: 'mbtn', onclick: () => player.loopBar(this.bar),
      }, es ? 'Repetir compás' : 'Loop this bar');
      this.setPlaying(false);
      this.panel = h('div', { class: 'visuals', hidden: !player.opts.visualsOpen },
        player.opts.heroWheel ? null : this.wheel,
        h('div', { class: 'hit-chart' },
          h('div', { class: 'hit-heading' }, h('strong', null, es ? 'Golpes por paso' : 'Hits by step'),
            h('div', { class: 'bar-pick' }, this.bars, this.loop)),
          h('p', null, es
            ? 'Cada bloque es un instrumento. Cuanto más alto, más fuerte. Pulsa un paso para escucharlo.'
            : 'Each block is one drum. Taller blocks mean stronger hits. Select a step to hear it.'),
          this.columns, this.detail
        )
      );
      this.toggle = h('button', {
        type: 'button', class: 'mbtn visual-toggle', 'aria-expanded': String(!this.panel.hidden),
        onclick: () => {
          this.panel.hidden = !this.panel.hidden;
          this.toggle.setAttribute('aria-expanded', String(!this.panel.hidden));
          this.render();
        },
      }, DL.icon('bars'), es ? 'Gráficos' : 'Visuals', DL.icon('down'));

      player.el.addEventListener('edit', () => this.render());
      player.el.addEventListener('mutechange', () => this.render());

      // Point to a square or tab to it to locate that step on the wheel.
      const inspect = (e) => {
        const cell = e.target.closest('.cell');
        if (cell && !DL.transport.isPlaying(player)) this.showStep(+cell.dataset.s);
      };
      player.grid.addEventListener('pointerover', inspect);
      player.grid.addEventListener('focusin', inspect);
      player.grid.addEventListener('pointerleave', () => {
        if (!DL.transport.isPlaying(player)) this.showStep(-1);
      });
      this.columns.addEventListener('keydown', (e) => {
        const move = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!move) return;
        e.preventDefault();
        const n = this.buttons.length;
        this.buttons[(this.buttons.indexOf(e.target) + move + n) % n].focus();
      });
    }

    setPlaying(playing) {
      this.play.classList.toggle('playing', playing);
      this.play.setAttribute('aria-label', this.es
        ? (playing ? 'Parar la rueda' : 'Reproducir la rueda')
        : (playing ? 'Stop rhythm wheel' : 'Play rhythm wheel'));
      this.bars.disabled = playing;
    }

    render(step = this.player.nowStep, p = this.player.pattern) {
      if (this.panel.hidden && !this.player.opts.heroWheel) return;
      this.displayed = p;
      const n = p.beats * p.spb;
      if (step >= DL.model.total(p)) step = -1;
      this.bar = step >= 0 ? Math.floor(step / n) : Math.min(this.bar, p.bars - 1);
      const start = this.bar * n;
      // The sandbox always provides 11 rows. Keep just the parts in use
      // across the loop so the rings stay in place from bar to bar.
      let ids = DL.INSTRUMENTS.map((inst) => inst.id).filter((id) => p.tracks[id]);
      if (this.player.opts.allTracks) {
        const used = ids.filter((id) => p.tracks[id].some(Boolean));
        if (used.length) ids = used;
      }
      this.face.innerHTML = wheelSvg(p, ids, start, this.es);
      this.head = this.face.querySelector('.playhead');
      if (!this.panel.hidden) {
        this.bars.hidden = p.bars === 1;
        if (this.bars.length !== p.bars) {
          this.bars.replaceChildren(...Array.from({ length: p.bars }, (_, i) =>
            h('option', { value: i }, (this.es ? 'Compás ' : 'Bar ') + (i + 1))));
        }
        this.bars.value = String(this.bar);
        this.loop.hidden = p.bars === 1 || p !== this.player.pattern;
        this.loop.setAttribute('aria-pressed', String(this.player.loopBarIndex === this.bar));
        this.drawChart(p, ids, start, n);
      }
      this.showStep(step, p);
    }

    drawChart(p, ids, start, n) {
      // Keep the scale constant across bars, even through a quiet break.
      const loop = Array.from({ length: DL.model.total(p) }, (_, i) => hitsAt(p, ids, i));
      const peak = Math.max(1, ...loop.map((hits) => hits.reduce((sum, hit) => sum + hit.gain, 0)));
      const steps = loop.slice(start, start + n);
      const levels = this.es ? ['', 'fantasma', '', 'acento'] : ['', 'ghost', '', 'accent'];
      const stepName = this.es ? 'Paso ' : 'Step ';
      const descriptions = steps.map((hits) => hits.map(({ id, level, velocity }) => {
        const strength = velocity || levels[level];
        return drumName(id, this.es) + (strength ? ' (' + strength + ')' : '');
      }).join(' · ') || (this.es ? 'Silencio' : 'Rest'));
      this.buttons = steps.map((hits, i) => {
        const preview = () => {
          if (!DL.transport.isPlaying(this.player)) this.showStep(start + i);
        };
        return h('button', {
          type: 'button', class: 'hit-step b' + (Math.floor(i / p.spb) % 4),
          tabindex: i ? '-1' : '0',
          'aria-label': stepName + (i + 1) + ', ' + descriptions[i],
          onfocus: preview, onpointerenter: preview,
          onclick: () => {
            audition(p, hits);
            if (p === this.player.pattern) this.showStep(start + i);
          },
        }, h('span', { class: 'stack' }, hits.map(({ gain }) =>
          h('i', { style: 'height:' + (gain * 100 / peak) + '%' }))),
        h('span', { class: 'hit-number' }, i + 1));
      });
      this.columns.classList.toggle('compact', n > 16);
      this.columns.classList.toggle('dense', n > 32);
      this.columns.replaceChildren(...this.buttons);
      // Overlay descriptions so the grid never jumps during playback.
      this.detail.replaceChildren(...descriptions.map((text, i) =>
        h('span', null, h('b', null, stepName + (i + 1)), text)));
    }

    showStep(step, p = this.player.pattern) {
      if (this.panel.hidden && !this.player.opts.heroWheel) return;
      const n = p.beats * p.spb;
      // A song can play a section with a different meter from the one being edited.
      if (this.displayed !== p || (step >= 0 && Math.floor(step / n) !== this.bar)) return this.render(step, p);
      const i = step % n;
      this.head.setAttribute('visibility', i < 0 ? 'hidden' : 'visible');
      this.head.setAttribute('transform', 'rotate(' + (360 * i / n) + ')');
      if (this.panel.hidden) return;
      if (this.current) this.current.classList.remove('now');
      if (this.description) this.description.classList.remove('selected');
      this.current = this.buttons[i];
      if (this.current) this.current.classList.add('now');
      this.description = this.detail.children[Math.max(0, i)];
      this.description.classList.add('selected');
    }
  }

  DL.Visuals = Visuals;
})();
