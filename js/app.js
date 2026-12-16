/* Drum Lab: pages and navigation.
 *
 * Routes (in the URL hash):
 *   #/                 home
 *   #/learn/<lesson>   a lesson
 *   #/library          all classic beats
 *   #/beat/<id>        one beat in detail
 *   #/sandbox[/<data>] free play, optionally loading a shared beat
 *   #/about            project and visual guide
 *   #/practice[/<id>] exercise, daily challenge or shared task
 *   #/progress        course milestones, exercises and favorites
 */
(function () {
  'use strict';
  const DL = window.DL;
  const h = DL.h;
  const M = DL.model;
  const learning = DL.learning;
  const view = document.getElementById('view');

  let players = [];
  let cleanups = [];
  let libraryGenre = 'all';
  let favoritesOnly = false;

  function mount(def, opts) {
    const pl = new DL.Player(def, opts);
    players.push(pl);
    return pl;
  }

  function cleanup() {
    DL.transport.stop();
    DL.transport.last = null;
    players.forEach((p) => p.destroy());
    players = [];
    cleanups.forEach((fn) => fn());
    cleanups = [];
  }

  /* ---------- small UI helpers ---------- */
  let toastTimer = null;
  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }
  DL.toast = toast;

  /* ---------- device mode ---------- */

  const machine = document.getElementById('machine');
  const hardwareGuides = h('optgroup', { label: 'Show a step-by-step guide' });
  for (const dev of Object.values(DL.DEVICES)) hardwareGuides.append(new Option(dev.short, dev.id));
  machine.append(hardwareGuides);
  machine.onchange = () => setDevice(machine.value);
  function syncDeviceBtn() {
    machine.value = DL.device.id;
    machine.options[0].textContent = DL.device.current ? 'No hardware' : 'Hardware';
  }
  function setDevice(id) {
    DL.device.set(id);
    toast(DL.device.current ? DL.device.current.short + ' guide enabled below each grid' : 'Device mode off');
  }

  DL.device.onChange(syncDeviceBtn);
  syncDeviceBtn();

  // Shown in generic mode only: an invitation to switch the device layer on.
  function deviceInvite(text) {
    return h(
      'aside',
      { class: 'device-invite generic-only' },
      h('div', null, h('b', null, 'Playing an M-VAVE FM1 with the Sloop firmware? '), text),
      h('button', { type: 'button', class: 'btn small', onclick: () => setDevice('sloop') }, 'Turn on FM1 mode'),
    );
  }

  function copyText(text, okMsg) {
    const fallback = () => {
      const ta = h('textarea', { style: 'position:fixed;opacity:0' });
      ta.value = text;
      document.body.append(ta);
      ta.select();
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch (e) {
        ok = false;
      }
      ta.remove();
      toast(ok ? okMsg : 'Could not copy');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => toast(okMsg), fallback);
    } else fallback();
  }

  function genreName(id) {
    const g = DL.GENRES.find((x) => x.id === id);
    return g ? g.name : '';
  }

  function beatOptions() {
    return DL.GENRES.map((g) => h('optgroup', { label: g.name },
      DL.PATTERNS.filter((p) => p.genre === g.id).map((p) => h('option', { value: p.id }, p.name))));
  }

  function feelText(def) {
    const bits = [def.bpm + ' BPM'];
    const spb = def.spb || 4;
    if (def.unit === 8) bits.push(def.beats + '/8 · eighth-note pulse');
    if (spb === 3) bits.push('triplet grid');
    else if (spb === 8) bits.push('32 steps');
    else if ((def.swing || 50) > 50) bits.push('swing ' + def.swing + '%');
    if (def.unit !== 8 && (def.beats || 4) !== 4) bits.push(def.beats + ' beats per bar');
    if ((def.bars || 1) > 1) bits.push(def.bars + ' bars');
    return bits.join(' · ');
  }

  // Show every bar in library previews and saved beats.
  function miniGrid(def) {
    const p = M.fromDef(def);
    const n = M.total(p);
    const ids = DL.INSTRUMENTS.map((i) => i.id).filter((id) => p.tracks[id]);
    const cw = 320 / n,
      inset = Math.min(0.8, cw / 5),
      rh = 9,
      gap = 3;
    const height = Math.max(1, ids.length) * (rh + gap) - gap;
    let svg = '<svg class="mini" viewBox="0 0 320 ' + height + '" preserveAspectRatio="none" aria-hidden="true">';
    ids.forEach((id, r) => {
      for (let s = 0; s < n; s++) {
        const lv = p.tracks[id][s];
        const beat = Math.floor((s % (p.spb * p.beats)) / p.spb) % 4;
        svg +=
          '<rect x="' +
          (s * cw + inset).toFixed(2) +
          '" y="' +
          r * (rh + gap) +
          '" width="' +
          (cw - 2 * inset).toFixed(2) +
          '" height="' +
          rh +
          '" rx="1.5" class="mb' +
          beat +
          (lv ? ' on' + lv : '') +
          '"/>';
      }
    });
    return svg + '<rect class="mini-cursor" width="' + cw + '" height="' + height + '" rx="2"/></svg>';
  }

  // Card with a play button that previews a library beat in place.
  function beatCard(def, onFavorite, favorites) {
    const art = h('a', { class: 'beat-card-art', href: '#/beat/' + def.id, html: miniGrid(def),
      tabindex: '-1', 'aria-label': 'Open ' + def.name });
    const cursor = art.querySelector('.mini-cursor');
    const btn = h('button', {
      type: 'button',
      class: 'card-play',
      'aria-label': 'Play ' + def.name,
      html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="i-play" d="M8 5.2v13.6L19.5 12z"/><rect class="i-stop" x="6.5" y="6.5" width="11" height="11" rx="1.5"/></svg>',
    });
    const source = {
      pattern: M.fromDef(def),
      onStep(s) {
        cursor.classList.toggle('now', s >= 0);
        cursor.setAttribute('x', s * 320 / M.total(this.pattern));
      },
      onPlay() {
        btn.classList.add('playing');
        btn.setAttribute('aria-label', 'Stop ' + def.name);
      },
      onStop() {
        btn.classList.remove('playing');
        btn.setAttribute('aria-label', 'Play ' + def.name);
      },
    };
    btn.addEventListener('click', () => DL.transport.toggle(source));
    return h(
      'article',
      { class: 'beat-card' },
      art,
      h(
        'div',
        { class: 'beat-card-body' },
        h(
          'div',
          { class: 'beat-card-head' },
          btn,
          h(
            'div',
            null,
            h('h3', null, h('a', { href: '#/beat/' + def.id }, def.name)),
            h('p', { class: 'meta' }, feelText(def) + ' · ' + DL.catalogue.level(def)),
          ),
        ),
        h('p', { class: 'beat-card-blurb' }, def.blurb),
      ),
      h('div', { class: 'beat-actions' }, learning.favoriteButton(def, onFavorite, favorites), learning.practiceLink(def)),
    );
  }

  /* ---------- challenge ---------- */
  function checkChallenge(player, target, es = false) {
    const n = M.total(player.pattern);
    const rows = [];
    let pass = true;
    const mistakes = [];
    Object.keys(target).forEach((id) => {
      const want = M.fit(M.parse(target[id]), n);
      const have = player.pattern.tracks[id] || [];
      let missing = 0,
        extra = 0,
        level = 0;
      for (let s = 0; s < n; s++) {
        const w = want[s],
          g = have[s] || 0;
        if (w === g) continue;
        mistakes.push({ id, s, w, g });
        if (w && !g) missing++;
        else if (!w && g) extra++;
        else level++;
      }
      const ok = !missing && !extra && !level;
      if (!ok) pass = false;
      const bits = [];
      if (missing) bits.push(missing + (es ? ' por añadir' : ' missing'));
      if (extra) bits.push(extra + (es ? ' de más' : ' too many'));
      if (level) bits.push(level + (es ? ' con otra intensidad' : ' at the wrong level'));
      rows.push({
        name: es ? DL.es.drums[id] : DL.INST[id].name,
        ok,
        text: ok ? (es ? 'correcto' : 'correct') : bits.join(', '),
      });
    });
    return { pass, rows, mistakes };
  }

  function challengeEl(player, ch, key, onResult) {
    const es = !!ch.es;
    const lesson = DL.LESSON_MAP[key.split(':')[0]];
    const review = DL.mistakeGuide(player, es);
    let revealed = false,
      missed = false,
      credited = false,
      hints = 0;
    function markMissed() {
      if (!missed && !credited && lesson && learning.record(key, false)) onResult?.(false);
      missed = true;
    }
    const hint = () => {
      review.clear();
      hints++;
      const res = checkChallenge(player, ch.target, es);
      if (res.pass) return show(res);
      const { id, s, w, g } = res.mistakes[0],
        p = player.pattern;
      const beat = (Math.floor(s / p.spb) % p.beats) + 1;
      const bar = Math.floor(s / (p.spb * p.beats)) + 1;
      const text = DL.INST[id].name + ' · bar ' + bar;
      const action = !g
        ? 'Add a hit'
        : !w
          ? 'Remove this hit'
          : 'Change to ' + ['', 'ghost', 'normal', 'accent'][w];
      result.textContent =
        hints === 1
          ? text + ' · listen to the ' + (beat <= p.beats / 2 ? 'first' : 'second') + ' half.'
          : hints === 2
            ? text + ' · check beat ' + beat + '.'
            : text + ' · ' + action + ' on step ' + ((s % (p.spb * p.beats)) + 1) + '.';
      if (es)
        result.textContent =
          DL.es.drums[id] +
          ' · compás ' +
          bar +
          ' · ' +
          (hints === 1
            ? 'escucha la ' + (beat <= p.beats / 2 ? 'primera' : 'segunda') + ' mitad.'
            : hints === 2
              ? 'revisa el tiempo ' + beat + '.'
              : ['Quita el golpe', 'Usa Fantasma', 'Usa Normal', 'Usa Acento'][w] +
                ' en el paso ' +
                ((s % (p.spb * p.beats)) + 1) +
                '.');
      if (hints >= 3) {
        player.showStep(s);
        player.cellMap[id][s].classList.add('different');
      }
    };
    const result = h('div', { class: 'challenge-result', 'aria-live': 'polite' });
    const show = (res) => {
      result.textContent = '';
      review.show(res.mistakes);
      if (res.pass) {
        result.append(
          h('p', { class: 'ok' }, h('b', null, es ? '¡Correcto! ' : 'That is it. '), ch.success || ''),
        );
        if (revealed)
          result.textContent = es
            ? 'Ya viste la solución. Reinicia y vuelve a intentarlo para registrar el logro.'
            : 'Answer shown. Reset and rebuild it for independent credit.';
        else {
          if (!credited) {
            credited = learning.record(key, true, !hints && !missed);
            onResult?.(true);
          }
          box.classList.add('solved');
          if (lesson && credited) {
            const state = learning.status(learning.load(), lesson);
            result.append(h('p', { class: 'milestone' },
              state.mastered ? (es ? '¡Lección dominada!' : 'Lesson mastered!')
                : es ? 'Lección completada. Reinicia y acierta a la primera sin pistas para dominarla.'
                  : 'Lesson completed. Reset and solve it on your first check without hints to earn mastery.'));
          }
        }
      } else {
        markMissed();
        result.append(
          h(
            'ul',
            null,
            res.rows.map((r) => h('li', { class: r.ok ? 'ok' : 'no' }, h('b', null, r.name + ': '), r.text)),
          ),
        );
      }
    };
    const box = h(
      'div',
      { class: 'challenge' },
      h(
        'div',
        { class: 'challenge-goal' },
        h('span', { class: 'tag' }, es ? 'Tu turno' : 'Your turn'),
        h('span', { html: ch.goal }),
      ),
      h(
        'div',
        { class: 'challenge-actions' },
        DL.ui.button(es ? 'Pista' : 'Hint', hint),
        h(
          'button',
          { type: 'button', class: 'mbtn primary', onclick: () => show(checkChallenge(player, ch.target, es)) },
          es ? 'Comprobar' : 'Check my beat',
        ),
        h(
          'button',
          {
            type: 'button',
            class: 'mbtn',
            onclick: () => {
              revealed = true;
              markMissed();
              review.clear();
              player.applyTracks(ch.target);
              result.textContent = '';
              result.append(
                h(
                  'p',
                  null,
                  es
                    ? 'Escucha la solución. Pulsa Reiniciar y vuelve a intentarlo.'
                    : 'Here is the answer. Press play, then Reset and try it yourself.',
                ),
              );
            },
          },
          es ? 'Ver solución' : 'Show answer',
        ),
      ),
      result,
      review.el,
    );
    player.el.addEventListener('edit', () => {
      box.classList.remove('solved');
      result.textContent = '';
      player.grid.querySelectorAll('.different').forEach((c) => c.classList.remove('different'));
    });
    player.el.addEventListener('resetbeat', () => {
      review.clear();
      revealed = false;
      credited = false;
      missed = false;
      hints = 0;
    });
    return box;
  }

  /* ---------- views ---------- */
  function renderHome() {
    document.title = 'Drum Lab';
    const pr = learning.load();
    const states = DL.LESSONS.map((l) => learning.status(pr, l));
    const doneCount = states.filter((s) => s.completed).length;
    const next = learning.next(pr);
    const started = states.some((s) => s.read || s.review);

    const demo = mount(DL.PATTERN_MAP.house, { sandboxLink: true, heroWheel: true });
    const choose = h('select', {
      'aria-label': 'Choose a beat',
      onchange: () => {
        const playing = DL.transport.isPlaying(demo);
        if (playing) DL.transport.stop();
        demo.def = DL.PATTERN_MAP[choose.value];
        demo.setPattern(M.fromDef(demo.def));
        if (playing) DL.transport.play(demo);
      },
    }, beatOptions());
    choose.value = demo.def.id;
    const choice = h('label', { class: 'beat-choice' });
    demo.nameEl.replaceWith(choice);
    choice.append(demo.nameEl, DL.icon('down'), choose);

    const hero = h('section', { class: 'hero' },
      h('div', { class: 'hero-copy' },
        h('p', { class: 'eyebrow' }, 'A hands-on guide to drum programming'),
        h('h1', null, 'Learn how beats are built', h('span', null, '.')),
        h('p', { class: 'lead' }, 'Press play, change a hit and watch the rhythm take shape. Build your first drum beat one step at a time.'),
        h('div', { class: 'hero-actions' },
          h('a', { class: 'btn primary', href: '#/learn/' + next.id }, started ? 'Continue lesson ' + (next.index + 1) : 'Start with lesson 1', DL.icon('arrow')),
          h('a', { class: 'btn', href: '#/sandbox' }, DL.icon('grid'), 'Open sandbox'),
          h('a', { class: 'daily-link', href: '#/practice/daily' }, 'Daily challenge')
        )
      ),
      demo.visuals.wheel
    );

    const demoWrap = h('section', { class: 'home-demo' }, demo.el,
      h('p', { class: 'caption' }, 'Choose a beat by name, click squares to edit it, or mute a drum by clicking its name. ',
        h('a', { href: '#/about' }, 'How to read the wheel'))
    );

    const doors = h(
      'section',
      { class: 'doors' },
      h(
        'a',
        { class: 'door', href: '#/learn/' + next.id },
        h('span', { class: 'door-num' }, String(DL.LESSONS.length)),
        h('h2', null, 'Lessons'),
        h('p', null, 'From "what is a beat" to building your own, with playable examples and small challenges.'),
      ),
      h(
        'a',
        { class: 'door', href: '#/library' },
        h('span', { class: 'door-num' }, String(DL.PATTERNS.length)),
        h('h2', null, 'Beats and studies'),
        h(
          'p',
          null,
          'Rock, funk, house, techno, hip-hop, trap, reggaeton, bossa nova and more, each one explained.',
        ),
      ),
      h(
        'a',
        { class: 'door', href: '#/sandbox' },
        h('span', { class: 'door-num' }, String(DL.INSTRUMENTS.length)),
        h('h2', null, 'Drums to play with'),
        h('p', null, 'A free grid with every sound, swing, triplets and up to four bars. Save what you make.'),
      ),
    );

    const outline = h(
      'section',
      { class: 'outline' },
      h('h2', null, 'The course'),
      h(
        'p',
        { class: 'meta' },
        doneCount +
          ' of ' +
          DL.LESSONS.length +
          ' lessons complete · ' +
          states.filter((s) => s.mastered).length + ' mastered · ',
        h('a', { href: '#/progress' }, 'View progress →'),
      ),
      h('progress', { max: DL.LESSONS.length, value: String(doneCount), 'aria-label': 'Course progress' }),
      DL.PARTS.map((part, pi) =>
        h(
          'div',
          { class: 'outline-part' },
          h('h3', null, 'Part ' + (pi + 1) + ': ' + part.name),
          h(
            'ol',
            { start: DL.LESSONS.findIndex((l) => l.part === part.id) + 1 },
            DL.LESSONS.filter((l) => l.part === part.id).map((l) =>
              h(
                'li',
                { class: states[l.index].completed ? 'done' : '' },
                h('a', { href: '#/learn/' + l.id }, l.title),
                h('span', { class: 'outline-sum' }, l.summary),
              ),
            ),
          ),
        ),
      ),
    );

    view.append(
      hero,
      demoWrap,
      doors,
      deviceInvite('FM1 mode adds the keys to press under every beat, and FM1 notes to the lessons.'),
      outline,
    );
  }

  function renderBlock(b, lesson, i, onResult) {
    switch (b.t) {
      case 'p':
        return h('p', { html: b.html });
      case 'h':
        return h('h2', null, b.text);
      case 'ul':
        return h(
          'ul',
          null,
          b.items.map((it) => h('li', { html: it })),
        );
      case 'ol':
        return h(
          'ol',
          null,
          b.items.map((it) => h('li', { html: it })),
        );
      case 'keymap':
        return DL.DEVICES.sloop.keymapEl();
      case 'note':
        return h('aside', { class: 'note', html: b.html });
      case 'table':
        return h(
          'div',
          { class: 'table-wrap' },
          h(
            'table',
            null,
            h(
              'thead',
              null,
              h(
                'tr',
                null,
                b.head.map((c) => h('th', null, c)),
              ),
            ),
            h(
              'tbody',
              null,
              b.rows.map((r) =>
                h(
                  'tr',
                  null,
                  r.map((c) => h('td', null, c)),
                ),
              ),
            ),
          ),
        );
      case 'beat': {
        const isRef = typeof b.def === 'string';
        const def = isRef ? DL.PATTERN_MAP[b.def] : b.def;
        if (!def) return h('p', null, 'Missing beat: ' + b.def);
        const pl = mount(def, Object.assign({ es: DL.course.es, sandboxLink: true }, b.opts || {}));
        const comparisons = {
          'Kick on 1 and 3': 'Add the "& of 3"',
          'Flat sixteenths': 'Shaped sixteenths',
          'Hats on eighths': 'Hats on sixteenths',
          Square: 'Anticipated',
          'Quarter notes': 'Eighth notes',
        };
        const other = lesson.blocks.find(
          (x) => x.t === 'beat' && x.def.name && x.def.name === comparisons[def.name],
        );
        if (other) DL.compare(pl, other.def);
        if (isRef && !b.challenge) {
          DL.build(pl);
          const related = DL.catalogue.related(def);
          if (related.length) DL.compare(pl, related[0].other);
        }
        if (def.name === 'Swing test') DL.compare(pl, { ...def, name: 'Swing at 67%', swing: 67 });
        const es = DL.course.es;
        if (b.sound) DL.soundLab(pl, b.sound, es);
        if (es) DL.es.player(pl);
        const fig = h('figure', { class: 'exhibit' }, pl.el);
        if (b.challenge) {
          const challenge = challengeEl(
            pl,
            es
              ? {
                  ...b.challenge,
                  es: true,
                  goal: DL.course.goals[lesson.index],
                  success: 'Escucha una vuelta y crea una variación.',
                }
              : b.challenge,
            lesson.id + ':' + i,
            onResult,
          );
          pl.el.append(challenge);
        }
        if (b.caption || isRef) {
          const cap = h('figcaption', { html: b.caption || '' });
          if (isRef)
            cap.append(
              ' ',
              h('a', { href: '#/beat/' + def.id, class: 'more' }, es ? 'Cómo se construye' : 'How it is built'),
            );
          fig.append(cap);
        }
        return fig;
      }
    }
    return null;
  }

  function renderLearn(id) {
    const lesson = Object.hasOwn(DL.LESSON_MAP, id) && DL.LESSON_MAP[id];
    if (!lesson) {
      location.replace('#/learn/' + learning.next(learning.load()).id);
      return;
    }
    const { es, title, part: partName } = DL.course;
    document.title = title(lesson) + ' · Drum Lab';
    const pr = learning.load();
    const partIndex = DL.PARTS.findIndex((p) => p.id === lesson.part);

    const toc = h(
      'details',
      { class: 'toc' },
      h('summary', null, es ? 'Todas las lecciones' : 'All lessons'),
      DL.PARTS.map((part, pi) =>
        h(
          'div',
          { class: 'toc-part' },
          h('h3', null, (es ? 'Parte ' : 'Part ') + (pi + 1) + ' · ' + partName(part)),
          h(
            'ol',
            null,
            DL.LESSONS.filter((l) => l.part === part.id).map((l) =>
              h(
                'li',
                null,
                h(
                  'a',
                  {
                    href: '#/learn/' + l.id,
                    class: (l.id === lesson.id ? 'current ' : '') + (learning.status(pr, l).completed ? 'done' : ''),
                    'aria-current': l.id === lesson.id ? 'page' : null,
                  },
                  h('span', { class: 'toc-n' }, String(l.index + 1)),
                  title(l),
                ),
              ),
            ),
          ),
        ),
      ),
    );
    const mq = window.matchMedia('(min-width: 900px)');
    const syncToc = () => {
      toc.open = mq.matches;
    };
    syncToc();
    mq.addEventListener('change', syncToc);
    cleanups.push(() => mq.removeEventListener('change', syncToc));

    const prev = DL.LESSONS[lesson.index - 1];
    const next = DL.LESSONS[lesson.index + 1];
    const status = h('a', { class: 'lesson-status', href: '#/progress' });
    function updateStatus() {
      const state = learning.status(learning.load(), lesson);
      toc.querySelector('.current').classList.toggle('done', state.completed);
      status.textContent = learning.label(state, es) + (es ? ' · Mi progreso →' : ' · My progress →');
    }
    updateStatus();
    const article = h(
      'article',
      { class: 'lesson prose', lang: es ? 'es' : 'en' },
      DL.course.selector(),
      h(
        'p',
        { class: 'eyebrow' },
        (es ? 'Parte ' : 'Part ') +
          (partIndex + 1) +
          ' · ' +
          partName(DL.PARTS[partIndex]) +
          (es ? ' · Lección ' : ' · Lesson ') +
          (lesson.index + 1) +
          (es ? ' de ' : ' of ') +
          DL.LESSONS.length,
      ),
      h('h1', null, title(lesson)),
      status,
      h('p', { class: 'lead' }, es ? DL.course.spanish[lesson.index][1] : lesson.summary),
      lesson.blocks.map((b, i) => renderBlock(es ? DL.es.translate(lesson, b, i) : b, lesson, i, updateStatus)),
      DL.course.exercise(lesson, (b) => renderBlock(b, lesson, 'extra', updateStatus)),
      lesson.id === 'device' && !es
        ? deviceInvite('Turn on FM1 mode and this page fills in with the exact buttons.')
        : null,
      // Notes for each device, shown only while that device is switched on.
      Object.keys(DL.DEVICES).map((id) => {
        const dev = DL.DEVICES[id];
        const notes = es ? DL.es.device(dev, lesson) : dev.lessonNotes[lesson.id];
        if (!notes) return null;
        return h(
          'section',
          { class: 'device-notes', 'data-device': id },
          h('p', { class: 'device-notes-tag' }, h('span', { class: 'tag' }, dev.short), dev.label),
          notes.map((b) => renderBlock(b, lesson, -1)),
        );
      }),
      h(
        'nav',
        { class: 'lesson-nav' },
        prev ? h('a', { class: 'btn', href: '#/learn/' + prev.id }, '← ' + title(prev)) : h('span'),
        next
          ? h(
              'a',
              { class: 'btn primary', href: '#/learn/' + next.id, onclick: () => learning.markRead(lesson.id) },
              (es ? 'Siguiente · ' : 'Next · ') + title(next) + ' →',
            )
          : h(
              'a',
              { class: 'btn primary', href: '#/practice/13', onclick: () => learning.markRead(lesson.id) },
              es ? 'Proyecto final →' : 'Start the final project →',
            ),
      ),
    );
    view.append(h('div', { class: 'learn' }, toc, article));
  }

  function renderLibrary() {
    document.title = 'Beat library · Drum Lab';
    const list = h('div', { class: 'library-list' });
    const filters = DL.catalogue.filters(
      () => draw(),
      () => {
        libraryGenre = 'all';
        favoritesOnly = false;
      },
    );
    const favorites = h('button', { type: 'button', class: 'chip', onclick: () => {
      favoritesOnly = !favoritesOnly;
      draw();
    } });
    function syncFavorites(data) {
      const n = DL.PATTERNS.filter((d) => data.favorites[d.id]).length;
      favorites.textContent = 'Favorites (' + n + ')';
      favorites.setAttribute('aria-pressed', String(favoritesOnly));
    }
    function changed(data) {
      if (!favoritesOnly) return syncFavorites(data);
      const index = [...list.querySelectorAll('.favorite')].indexOf(document.activeElement);
      draw();
      const remaining = list.querySelectorAll('.favorite');
      (remaining[Math.min(index, remaining.length - 1)] || favorites).focus();
    }
    const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Filter by style' });
    const draw = () => {
      DL.transport.stop();
      list.textContent = '';
      const data = learning.load();
      syncFavorites(data);
      chips
        .querySelectorAll('button')
        .forEach((b) => b.setAttribute('aria-pressed', b.dataset.g === libraryGenre ? 'true' : 'false'));
      DL.GENRES.filter((g) => libraryGenre === 'all' || g.id === libraryGenre).forEach((g) => {
        const group = DL.PATTERNS.filter((p) =>
          p.genre === g.id && (!favoritesOnly || data.favorites[p.id]) && filters.match(p));
        if (!group.length) return;
        list.append(
          h(
            'section',
            { class: 'library-genre' },
            h('h2', null, g.name),
            h('div', { class: 'card-grid' }, group.map((def) => beatCard(def, changed, data.favorites))),
          ),
        );
      });
      filters.update(list.querySelectorAll('.beat-card').length, libraryGenre !== 'all' || favoritesOnly);
      if (!list.children.length) list.append(DL.ui.note(
        favoritesOnly && !DL.PATTERNS.some((d) => data.favorites[d.id])
          ? 'No favorites yet. Turn off Favorites and star a beat to save it here.'
          : 'No matching beats. Try clearing a filter.'));
    };
    filters.el.querySelector('.tools-row input').after(favorites);
    [{ id: 'all', name: 'All styles' }].concat(DL.GENRES).forEach((g) => {
      chips.append(
        h(
          'button',
          {
            type: 'button',
            class: 'chip',
            'data-g': g.id,
            onclick: () => {
              libraryGenre = g.id;
              draw();
            },
          },
          g.name,
        ),
      );
    });
    view.append(
      h(
        'header',
        { class: 'page-head' },
        h('h1', null, 'Beat library'),
        h(
          'p',
          { class: 'lead' },
          DL.PATTERNS.length +
            ' beats and studies. Press play to preview one, or open it to see how it is built and change it.',
        ),
      ),
      filters.el,
      chips,
      DL.catalogue.tree(),
      list,
    );
    draw();
  }

  function renderBeat(id) {
    const def = Object.hasOwn(DL.PATTERN_MAP, id) && DL.PATTERN_MAP[id];
    if (!def) {
      location.replace('#/library');
      return;
    }
    document.title = def.name + ' · Drum Lab';
    const pl = mount(def, {
      kitSelect: true,
      stepNumbers: (def.spb || 4) <= 4,
      sandboxLink: true,
      deviceOpen: true,
      visualsOpen: !matchMedia('(max-width: 640px)').matches,
    });
    const related = DL.catalogue.related(def);
    DL.build(pl);
    if (related.length) DL.compare(pl, related[0].other);
    else {
      const variation = M.fromDef(def);
      const [id, track] =
        Object.entries(variation.tracks).find(([, a]) => a.includes(0)) || Object.entries(variation.tracks)[0];
      const last = track.lastIndexOf(0);
      if (last >= 0) track[last] = 2;
      else track[track.length - 1] = 0;
      variation.name = DL.INST[id].name + ' variation';
      variation.id = null;
      DL.compare(pl, M.toDef(variation));
    }
    const siblings = DL.PATTERNS.filter((p) => p.genre === def.genre);
    const at = siblings.indexOf(def);
    const prev = siblings[at - 1],
      next = siblings[at + 1];
    const lessons = DL.LESSONS.filter((l) => l.blocks.some((b) => b.t === 'beat' && b.def === id));

    view.append(
      h(
        'article',
        { class: 'beat-page prose' },
        h('div', { class: 'beat-heading' },
          h('p', { class: 'eyebrow' }, h('a', { href: '#/library' }, 'Beat library'), ' · ' + genreName(def.genre)),
          h('div', { class: 'beat-actions' }, learning.favoriteButton(def), learning.practiceLink(def))),
        h('h1', null, def.name),
        h('p', { class: 'lead' }, def.blurb),
        pl.el,
        h('h2', null, 'How it is built'),
        h(
          'ul',
          null,
          def.notes.map((n) => h('li', null, n)),
        ),
        h(
          'p',
          { class: 'meta' },
          'Step numbers count from 1 to ' +
            (def.spb || 4) * (def.beats || 4) +
            ' inside each bar, like the buttons on a step sequencer.',
        ),
        DL.catalogue.listen[id]
          ? h('aside', { class: 'note' }, h('b', null, 'Listen for it · '), DL.catalogue.listen[id])
          : null,
        related.length
          ? h(
              'section',
              null,
              h('h2', null, 'Related beats'),
              related.map(({ other, changes }) =>
                h(
                  'p',
                  null,
                  h('a', { href: '#/beat/' + other.id }, other.name),
                  ' · ',
                  changes.slice(0, 2).join(', '),
                  changes.length > 2 ? ' and ' + (changes.length - 2) + ' more differences' : '',
                ),
              ),
            )
          : null,
        lessons.length
          ? h(
              'p',
              null,
              'Explained in: ',
              lessons.map((l, i) => [i ? ', ' : '', h('a', { href: '#/learn/' + l.id }, l.title)]),
            )
          : null,
        h(
          'nav',
          { class: 'lesson-nav' },
          prev ? h('a', { class: 'btn', href: '#/beat/' + prev.id }, '← ' + prev.name) : h('span'),
          next ? h('a', { class: 'btn', href: '#/beat/' + next.id }, next.name + ' →') : h('span'),
        ),
      ),
    );
  }

  function renderAbout() {
    document.title = 'About · Drum Lab';
    const example = mount(DL.PATTERN_MAP['basic-rock'], { visualsOpen: true, sandboxLink: true });
    view.append(h('article', { class: 'about prose' },
      h('h1', null, 'About Drum Lab'),
      h('p', { class: 'lead' }, 'Drum Lab is a place to learn drum programming by ear and by eye. You can take a beat apart, listen to each drum and put it back together. No gear or music theory required.'),
      h('a', { class: 'btn', href: document.querySelector('.github').href, target: '_blank', rel: 'noopener noreferrer' },
        'View the project on GitHub', DL.icon('external')),
      h('h2', null, 'How to read the wheel'),
      h('p', null, 'Start at 1 at the top and read clockwise. One turn is one bar. The outer ring is the top row of the grid. Each drum below it gets a ring closer to the center. After beat 4 the colors repeat on longer bars.'),
      h('div', { class: 'beat-key' }, ['Red', 'Orange', 'Yellow', 'White'].map((color, i) =>
        h('span', { class: 'b' + i }, h('span', { class: 'sr' }, color + ' '), 'Beat ' + (i + 1)))),
      h('p', null, 'Press play and follow the kick on 1 and 3. The snare answers on 2 and 4. Mute the closed hat to hear just that conversation.'),
      example.el,
      h('h2', null, 'What lands together?'),
      h('p', null, 'Open ', h('b', null, 'Visuals'), ' on any player to see the hits stacked by step. Each block is one drum. A taller block means a stronger hit. Select a column to hear that step on its own.'),
      h('p', null, 'Try drawing an accent on the first hat and a ghost on the next. Look for the arrow on the loud hit and the small dot on the soft one. Compare their heights in the chart.'),
      h('p', null, 'The wheel and chart show the hits you drew. For a view of the whole loop with swing, open ',
        h('b', null, 'Listen & explore'), ' and choose Circle. You can also compare timing, read drum notation or inspect the rhythm statistics.'),
      h('h2', null, 'Where to start'),
      h('p', null, 'Follow the ', h('a', { href: '#/learn' }, DL.LESSONS.length + ' lessons'),
        ', explore ', h('a', { href: '#/library' }, DL.PATTERNS.length + ' beats and studies'),
        ', train your ear in ', h('a', { href: '#/practice' }, 'Practice'), ' or make your own in the ', h('a', { href: '#/sandbox' }, 'sandbox'), '. Choose a profile from Hardware for step-by-step instructions. The ',
        h('a', { href: '#/learn/device' }, 'FM1 guide'), ' maps the steps to an M-VAVE FM-1 running Sloop.'),
      h('h2', null, 'What stays in your browser'),
      h('p', null, 'Your browser synthesizes the built-in drums and stores your ', h('a', { href: '#/progress' }, 'progress and favorites'),
        ' alongside saved beats and imported samples on this device. Clearing site data removes them. A link shares one section with kit sounds. Choose My beats → Backups in the Sandbox to keep projects, samples and progress.')
    ));
  }

  /* ---------- router ---------- */
  function route() {
    cleanup();
    view.textContent = '';
    const hash = location.hash.replace(/^#\/?/, '');
    const slash = hash.indexOf('/');
    const name = slash < 0 ? hash : hash.slice(0, slash);
    const arg = slash < 0 ? '' : hash.slice(slash + 1);

    const section = name === 'beat' ? 'library' : name || 'home';
    document.querySelectorAll('.nav a').forEach((a) => {
      if (a.dataset.nav === section) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });

    if (name === 'learn') renderLearn(arg);
    else if (name === 'progress') learning.dashboard(view);
    else if (name === 'library') renderLibrary();
    else if (name === 'beat') renderBeat(arg);
    else if (name === 'sandbox') DL.workspace({ view, mount, arg, copyText, cleanups, miniGrid });
    else if (name === 'about') renderAbout();
    else if (name === 'practice') DL.practice.practice({ view, mount, arg, challengeEl, cleanups, beatOptions });
    else renderHome();
    window.scrollTo(0, 0);
    view.focus({ preventScroll: true });
  }

  // Space bar plays or stops, unless you are typing or on a control.
  document.addEventListener('keydown', (e) => {
    if (e.code !== 'Space' || e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (['input', 'select', 'textarea', 'button', 'a', 'summary'].includes(tag)) return;
    if (!players.length) return;
    e.preventDefault();
    if (DL.transport.isPlaying()) DL.transport.stop();
    else {
      const expanded = players.find((p) => p.el.classList.contains('expanded'));
      DL.transport.play(expanded || (players.includes(DL.transport.last) ? DL.transport.last : players[0]));
    }
  });

  DL.route = route;
  document.querySelector('.skip').addEventListener('click', (e) => {
    e.preventDefault();
    view.focus();
    window.scrollTo(0, 0);
  });
  const dock = h('aside', { class: 'dock', hidden: true });
  document.body.append(dock);
  document.addEventListener('transportchange', () => {
    const pl = DL.transport.source;
    dock.hidden = !pl;
    if (!pl) return;
    dock.replaceChildren(
      DL.ui.button('Stop', () => DL.transport.stop()),
      pl.el
        ? DL.ui.button('Back to grid', () => pl.el.scrollIntoView({ block: 'center' }))
        : h('span', null, 'Playing'),
      pl.fixedTempo
        ? null
        : DL.ui.slider('BPM', 40, 220, pl.pattern.bpm, (v) => {
            pl.pattern.bpm = v;
            pl.sync?.();
            pl.changed?.();
          }),
    );
  });
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => console.info('Offline mode unavailable.'));
  }
  window.addEventListener('hashchange', route);
  route();
})();
