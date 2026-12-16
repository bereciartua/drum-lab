/* Divide one shared cycle into two equal trains of pulses. */
(function (DL) {
  'use strict';
  const {
    h,
    model: M,
    ui: { select, label, row, button, note, slider },
  } = DL;

  function cycle(a, b) {
    let gcd = a,
      remainder = b;
    while (remainder) [gcd, remainder] = [remainder, gcd % remainder];
    const size = (a * b) / gcd;
    const hits = (count) => Array.from({ length: size }, (_, i) => (i % (size / count) === 0 ? 2 : 0));
    return { size, outer: hits(a), inner: hits(b), together: gcd };
  }

  function playground(view, cleanups) {
    document.title = 'Polyrhythm playground · Drum Lab';
    const counts = [2, 3, 4, 5, 6, 7, 8];
    const drums = DL.INSTRUMENTS.map((d) => [d.id, d.name]);
    const rings = h('div', { class: 'poly-rings' });
    const lanes = h('div', { class: 'poly-lanes' });
    const info = h('div', { class: 'poly-info' });
    const explain = note('');
    const progress = h('p', { class: 'hint' });
    const guide = h('p', { role: 'status', class: 'poly-instructions' });
    const feedback = h('div', { class: 'poly-feedback' });
    let data,
      frame,
      pointer,
      trial,
      current = -1;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const sides = ['Outer', 'Inner'].map((name, i) => {
      const count = select(name + ' pulses', counts, i ? 2 : 3, build);
      const drum = select(name + ' sound', drums, i ? 'kick' : 'rim', () => {
        const other = sides[1 - i];
        if (drum.value === other.drum.value) other.drum.value = drum.dataset.prev;
        build();
      });
      const mute = button(
        'Mute',
        () => {
          mute.setAttribute('aria-pressed', String(mute.getAttribute('aria-pressed') !== 'true'));
          source.pattern.mutes[drum.value] = mute.getAttribute('aria-pressed') === 'true';
          mute.textContent = source.pattern.mutes[drum.value] ? 'Muted' : 'Mute';
        },
        'btn small',
      );
      mute.setAttribute('aria-label', 'Mute ' + name.toLowerCase() + ' ring');
      mute.setAttribute('aria-pressed', 'false');
      return {
        count,
        drum,
        mute,
        el: h(
          'div',
          { class: 'poly-voice b' + (i ? 2 : 0) },
          h('strong', null, name),
          label('Pulses', count),
          label('Sound', drum),
          mute,
        ),
      };
    });
    const presets = [
      [3, 2],
      [4, 3],
      [5, 4],
    ].map(([a, b]) =>
      button(
        a + ' against ' + b,
        () => {
          sides[0].count.value = a;
          sides[1].count.value = b;
          build();
        },
        'chip',
      ),
    );
    const play = button('Play rhythm', () => DL.transport.toggle(source), 'btn primary');
    const bpm = slider('Inner BPM', 40, 160, 76, (v) => {
      if (DL.transport.isPlaying(source)) DL.transport.stop();
      source.pattern.bpm = v;
    });
    const begin = button(
      'Start exercise',
      () => {
        DL.transport.stop();
        trial = { taps: [] };
        feedback.replaceChildren();
        guide.textContent = 'Listen for one turn. Start tapping when the outer ring goes quiet.';
        DL.transport.play(source);
        if (!DL.transport.isPlaying(source)) trial = null;
      },
      'btn small',
    );
    function strike() {
      if (!trial || trial.zero == null) return;
      const now = DL.audio.ctx.currentTime;
      const at = (now - trial.zero) * 1000;
      if (at < -180 || at > duration() * 1000 || trial.taps.length >= 32) return;
      trial.taps.push(at);
      DL.audio.trigger(sides[0].drum.value, now + 0.003, 0.72, 'electro');
      pad.textContent = 'Tap · ' + trial.taps.length;
    }
    const pad = button(
      'Tap the outer rhythm',
      (e) => {
        if (e.detail === 0) strike();
      },
      'btn poly-pad',
    );
    pad.addEventListener('pointerdown', (e) => {
      if (e.isPrimary && e.button === 0) strike();
    });
    pad.onkeydown = (e) => {
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        if (!e.repeat) strike();
      }
    };
    pad.disabled = true;
    const duration = () => (source.pattern.beats * 60) / source.pattern.bpm;
    const source = {
      fixedTempo: true,
      patternFor(r) {
        if (!trial) return this.pattern;
        const mutes =
          r === 1
            ? { [sides[0].drum.value]: true }
            : r > 1
              ? { [sides[0].drum.value]: true, [sides[1].drum.value]: true }
              : {};
        return { ...this.pattern, mutes };
      },
      onPlay() {
        play.textContent = 'Stop';
        if (trial) {
          begin.disabled = true;
          pad.disabled = false;
          pad.focus({ preventScroll: true });
          for (const side of sides) side.mute.disabled = true;
          bpm.querySelector('input').disabled = true;
        }
      },
      onStep(step, p, round) {
        highlight(step);
        if (step < 0) return;
        const start = this.playTime - (duration() * step) / data.size;
        if (trial) {
          if (trial.zero == null) trial.zero = start + duration() * (1 - round);
          if (round === 1 && !trial.started) {
            trial.started = true;
            guide.textContent = 'Your turn! Tap the outer rhythm over the inner pulse.';
          }
          if (round >= 2) return finish();
        }
        if (reduced.matches)
          pointer.setAttribute('transform', 'rotate(' + (step * 360) / data.size + ' 160 160)');
        else if (!frame) {
          const rotate = () => {
            const angle = (360 * (DL.audio.ctx.currentTime - start)) / duration();
            pointer.setAttribute('transform', 'rotate(' + angle + ' 160 160)');
            frame = requestAnimationFrame(rotate);
          };
          rotate();
        }
      },
      onStop() {
        cancelAnimationFrame(frame);
        frame = null;
        pointer.removeAttribute('transform');
        play.textContent = 'Play rhythm';
        if (trial) guide.textContent = 'Exercise stopped. Start again when you’re ready.';
        trial = null;
        begin.disabled = false;
        pad.disabled = true;
        pad.textContent = 'Tap the outer rhythm';
        for (const side of sides) side.mute.disabled = false;
        bpm.querySelector('input').disabled = false;
      },
    };
    function finish() {
      const n = +sides[0].count.value;
      const times = Array.from({ length: n }, (_, i) => (i * duration() * 1000) / n);
      const score = DL.rhythm.score(times, trial.taps, Math.min(140, (duration() * 440) / n));
      trial = null;
      DL.transport.stop();
      const pass = !score.missed && !score.extra;
      guide.textContent =
        (pass ? 'Matched! ' : '') +
        score.matches.length +
        ' of ' +
        n +
        ' taps matched · ' +
        score.missed +
        ' missed · ' +
        score.extra +
        ' extra';
      feedback.replaceChildren(
        ...times.map((_, i) =>
          DL.rhythm.offsetRow('Tap ' + (i + 1), score.matches.find((m) => m.target === i)?.delta, 160),
        ),
      );
      if (pass) {
        const results = DL.store.get('practice', {});
        results[resultKey()] = true;
        if (!DL.store.set('practice', results)) DL.toast('Progress could not be saved');
        showResult();
      }
      begin.focus({ preventScroll: true });
    }
    const resultKey = () => 'poly:' + sides.map((s) => s.count.value).join(':');
    function showResult() {
      progress.textContent = DL.store.get('practice', {})[resultKey()]
        ? '✓ You’ve matched this rhythm. Try a new ratio.'
        : '';
    }
    function highlight(i) {
      if (i === current) return;
      for (const container of [rings, lanes]) {
        container.querySelectorAll('.lit').forEach((el) => el.classList.remove('lit'));
        if (i >= 0)
          container.querySelectorAll('[data-pulse="' + i + '"]').forEach((el) => el.classList.add('lit'));
      }
      current = i;
    }
    function build() {
      if (DL.transport.isPlaying(source)) DL.transport.stop();
      const [a, b] = sides.map((s) => +s.count.value);
      data = cycle(a, b);
      const { outer, inner, size, together } = data;
      const tracks = {},
        mutes = {};
      for (const [i, side] of sides.entries()) {
        const id = side.drum.value;
        side.drum.dataset.prev = id;
        tracks[id] = i ? inner : outer;
        mutes[id] = side.mute.getAttribute('aria-pressed') === 'true';
      }
      source.pattern = {
        ...M.fromDef({ bpm: +bpm.querySelector('input').value }),
        beats: b,
        spb: size / b,
        tracks,
        mutes,
      };
      presets.forEach((btn) =>
        btn.setAttribute('aria-pressed', String(btn.textContent === a + ' against ' + b)),
      );
      const position = (step, r) => {
        const rad = (step * 2 * Math.PI) / size;
        return [160 + r * Math.sin(rad), 160 - r * Math.cos(rad)];
      };
      let svg = '<svg viewBox="0 0 320 320" aria-hidden="true">';
      for (const radius of [92, 132])
        svg += '<circle class="poly-orbit" cx="160" cy="160" r="' + radius + '"/>';
      for (let i = 0; i < size; i++) {
        const [x, y] = position(i, 154);
        svg += '<circle cx="' + x + '" cy="' + y + '" r="2" fill="#777b80"/>';
        if (outer[i] && inner[i]) {
          const [x1, y1] = position(i, 92),
            [x2, y2] = position(i, 132);
          svg +=
            '<line x1="' +
            x1 +
            '" y1="' +
            y1 +
            '" x2="' +
            x2 +
            '" y2="' +
            y2 +
            '" stroke="var(--m-ink)" stroke-width="4"/>';
        }
      }
      for (const [j, hits] of [outer, inner].entries()) {
        let count = 0;
        hits.forEach((hit, i) => {
          if (!hit) return;
          const [x, y] = position(i, j ? 92 : 132);
          svg +=
            '<g data-pulse="' +
            i +
            '" class="b' +
            (j ? 2 : 0) +
            '" transform="translate(' +
            x +
            ' ' +
            y +
            ')"><circle r="16" fill="var(--c)"/><text y="5">' +
            ++count +
            '</text></g>';
        });
      }
      rings.innerHTML =
        svg +
        '<text x="160" y="170" class="poly-ratio">' +
        a +
        ' : ' +
        b +
        '</text><path class="poly-hand" d="M160 112 V9"/></svg>';
      pointer = rings.querySelector('path');
      rings.querySelector('g').before(pointer);
      lanes.style.setProperty('--ticks', size);
      lanes.replaceChildren(
        ...[outer, inner].map((hits, j) =>
          h(
            'div',
            { class: 'poly-row b' + (j ? 2 : 0) },
            hits.map((hit, i) =>
              h('i', { 'data-pulse': i, class: hit ? 'pulse' : '', title: 'Step ' + (i + 1) }),
            ),
          ),
        ),
      );
      info.replaceChildren(
        h('b', null, size + ' equal steps'),
        h('b', null, together + (together === 1 ? ' meeting' : ' meetings') + ' per turn'),
      );
      const list = (hits) => hits.flatMap((v, i) => (v ? [i + 1] : [])).join(', ');
      const meets = outer.map((v, i) => v && inner[i]);
      explain.textContent =
        'Outer hits on ' +
        list(outer) +
        '. Inner hits on ' +
        list(inner) +
        '. Both play on ' +
        list(meets) +
        '. The white connectors mark where they meet.';
      guide.textContent =
        'Listen for one turn, then tap the outer part for one turn while the inner drum keeps playing. Use the pad or Space.';
      feedback.replaceChildren();
      showResult();
    }
    build();
    view.append(
      h(
        'article',
        { class: 'poly' },
        h('p', { class: 'eyebrow' }, h('a', { href: '#/practice' }, 'Practice'), ' · Rhythm lab'),
        h('h1', null, 'Polyrhythm playground'),
        h(
          'p',
          { class: 'lead' },
          'Fit two different pulse counts into one turn. Start at the top and follow both rings clockwise.',
        ),
        h('div', { class: 'poly-presets' }, presets),
        h(
          'div',
          { class: 'poly-stage' },
          h(
            'div',
            { class: 'poly-visual' },
            rings,
            h('div', { class: 'poly-strips', 'aria-hidden': 'true' }, lanes),
          ),
          h(
            'section',
            { class: 'poly-controls' },
            h('h2', null, 'Layer two rhythms'),
            sides.map((s) => s.el),
            bpm,
            row(play),
            info,
            explain,
          ),
        ),
        h(
          'section',
          { class: 'practice-card poly-trial' },
          h('h2', null, 'Keep the outer rhythm'),
          guide,
          row(begin, pad),
          feedback,
          progress,
        ),
      ),
    );
    cleanups.push(() => cancelAnimationFrame(frame));
  }
  DL.poly = { cycle, playground };
})(globalThis.DL);
