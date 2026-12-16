/* Drum Lab: pages and navigation.
 *
 * Routes (in the URL hash):
 *   #/                 home
 *   #/learn/<lesson>   a lesson
 *   #/library          all classic beats
 *   #/beat/<id>        one beat in detail
 *   #/sandbox[/<data>] free play, optionally loading a shared beat
 *   #/about            project and visual guide
 */
(function () {
  'use strict';
  const DL = window.DL;
  const h = DL.h;
  const M = DL.model;
  const view = document.getElementById('view');

  let players = [];
  let cleanups = [];
  let libraryGenre = 'all';

  function mount(def, opts) {
    const pl = new DL.Player(def, opts);
    players.push(pl);
    return pl;
  }

  function cleanup() {
    DL.transport.stop();
    players.forEach((p) => p.destroy());
    players = [];
    cleanups.forEach((fn) => fn());
    cleanups = [];
  }

  /* ---------- progress ---------- */
  function progress() {
    return DL.store.get('progress', { done: {}, challenges: {} });
  }
  function markDone(lessonId) {
    const pr = progress();
    pr.done[lessonId] = true;
    DL.store.set('progress', pr);
  }
  function markChallenge(key) {
    const pr = progress();
    pr.challenges[key] = true;
    DL.store.set('progress', pr);
  }
  function nextLesson() {
    const pr = progress();
    return DL.LESSONS.find((l) => !pr.done[l.id]) || DL.LESSONS[0];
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
  const deviceBtn = document.getElementById('device-toggle');
  function syncDeviceBtn() {
    const on = !!DL.device.current;
    deviceBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  function setDevice(id) {
    DL.device.set(id);
    toast(DL.device.current
      ? 'FM1 mode on: beats now show their Sloop keys'
      : 'FM1 mode off');
  }
  deviceBtn.addEventListener('click', () => setDevice(DL.device.current ? 'generic' : 'sloop'));
  DL.device.onChange(syncDeviceBtn);
  syncDeviceBtn();

  // Shown in generic mode only: an invitation to switch the device layer on.
  function deviceInvite(text) {
    return h('aside', { class: 'device-invite generic-only' },
      h('div', null, h('b', null, 'Playing an M-VAVE FM1 with the Sloop firmware? '), text),
      h('button', { type: 'button', class: 'btn small', onclick: () => setDevice('sloop') }, 'Turn on FM1 mode')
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
    if (spb === 3) bits.push('triplet grid');
    else if (spb === 8) bits.push('32 steps');
    else if ((def.swing || 50) > 50) bits.push('swing ' + def.swing + '%');
    if ((def.beats || 4) !== 4) bits.push(def.beats + ' beats per bar');
    if ((def.bars || 1) > 1) bits.push(def.bars + ' bars');
    return bits.join(' · ');
  }

  // Show the entire pattern, including later bars of breaks and saved beats.
  function miniGrid(def) {
    const p = M.fromDef(def);
    const n = M.total(p);
    const ids = DL.INSTRUMENTS.map((i) => i.id).filter((id) => p.tracks[id]);
    const cw = 320 / n, rh = 9, gap = 3;
    const height = Math.max(1, ids.length) * (rh + gap) - gap;
    let svg = '<svg class="mini" viewBox="0 0 320 ' + height + '" preserveAspectRatio="none" aria-hidden="true">';
    ids.forEach((id, r) => {
      for (let s = 0; s < n; s++) {
        const lv = p.tracks[id][s];
        const beat = Math.floor((s % (p.spb * p.beats)) / p.spb) % 4;
        svg += '<rect x="' + (s * cw + 0.8).toFixed(2) + '" y="' + r * (rh + gap) + '" width="' + (cw - 1.6).toFixed(2) +
          '" height="' + rh + '" rx="1.5" class="mb' + beat + (lv ? ' on' + lv : '') + '"/>';
      }
    });
    return svg + '<rect class="mini-cursor" width="' + cw + '" height="' + height + '" rx="2"/></svg>';
  }

  // Card with a play button that previews a library beat in place.
  function beatCard(def) {
    const art = h('a', { class: 'beat-card-art', href: '#/beat/' + def.id, html: miniGrid(def),
      tabindex: '-1', 'aria-label': 'Open ' + def.name });
    const cursor = art.querySelector('.mini-cursor');
    const btn = h('button', { type: 'button', class: 'card-play', 'aria-label': 'Play ' + def.name, html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="i-play" d="M8 5.2v13.6L19.5 12z"/><rect class="i-stop" x="6.5" y="6.5" width="11" height="11" rx="1.5"/></svg>' });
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
    return h('article', { class: 'beat-card' },
      art,
      h('div', { class: 'beat-card-body' },
        h('div', { class: 'beat-card-head' }, btn,
          h('div', null,
            h('h3', null, h('a', { href: '#/beat/' + def.id }, def.name)),
            h('p', { class: 'meta' }, feelText(def))
          )
        ),
        h('p', { class: 'beat-card-blurb' }, def.blurb)
      )
    );
  }

  /* ---------- challenge ---------- */
  function checkChallenge(player, target) {
    const n = M.total(player.pattern);
    const rows = [];
    let pass = true;
    Object.keys(target).forEach((id) => {
      const want = M.fit(M.parse(target[id]), n);
      const have = player.pattern.tracks[id] || [];
      let missing = 0, extra = 0, level = 0;
      for (let s = 0; s < n; s++) {
        const w = want[s], g = have[s] || 0;
        if (w && !g) missing++;
        else if (!w && g) extra++;
        else if ((w === 1 || w === 3) && g !== w) level++;
      }
      const ok = !missing && !extra && !level;
      if (!ok) pass = false;
      const bits = [];
      if (missing) bits.push(missing + ' missing');
      if (extra) bits.push(extra + ' too many');
      if (level) bits.push(level + ' at the wrong level');
      rows.push({ name: DL.INST[id].name, ok, text: ok ? 'correct' : bits.join(', ') });
    });
    return { pass, rows };
  }

  function challengeEl(player, ch, key) {
    const result = h('div', { class: 'challenge-result', 'aria-live': 'polite' });
    const show = (res) => {
      result.textContent = '';
      if (res.pass) {
        result.append(h('p', { class: 'ok' }, h('b', null, 'That is it. '), ch.success || ''));
        markChallenge(key);
        box.classList.add('solved');
      } else {
        result.append(h('ul', null, res.rows.map((r) =>
          h('li', { class: r.ok ? 'ok' : 'no' }, h('b', null, r.name + ': '), r.text)
        )));
      }
    };
    const box = h('div', { class: 'challenge' + (progress().challenges[key] ? ' solved' : '') },
      h('div', { class: 'challenge-goal' }, h('span', { class: 'tag' }, 'Your turn'), h('span', { html: ch.goal })),
      h('div', { class: 'challenge-actions' },
        h('button', { type: 'button', class: 'mbtn primary', onclick: () => show(checkChallenge(player, ch.target)) }, 'Check my beat'),
        h('button', {
          type: 'button', class: 'mbtn',
          onclick: () => {
            player.applyTracks(ch.target);
            result.textContent = '';
            result.append(h('p', null, 'Here is the answer. Press play, then Reset and try it yourself.'));
          },
        }, 'Show answer')
      ),
      result
    );
    return box;
  }

  /* ---------- views ---------- */
  function renderHome() {
    document.title = 'Drum Lab';
    const pr = progress();
    const doneCount = DL.LESSONS.filter((l) => pr.done[l.id]).length;
    const next = nextLesson();
    const started = doneCount > 0;

    const demo = mount(DL.PATTERN_MAP.house, { sandboxLink: true, heroWheel: true });
    const choose = h('select', {
      'aria-label': 'Choose a beat',
      onchange: () => {
        demo.def = DL.PATTERN_MAP[choose.value];
        demo.setPattern(M.fromDef(demo.def));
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
          h('a', { class: 'btn', href: '#/sandbox' }, DL.icon('grid'), 'Open sandbox')
        )
      ),
      demo.visuals.wheel
    );

    const demoWrap = h('section', { class: 'home-demo' }, demo.el,
      h('p', { class: 'caption' }, 'Choose a beat by name, click squares to edit it, or mute a drum by clicking its name. ',
        h('a', { href: '#/about' }, 'How to read the wheel'))
    );

    const doors = h('section', { class: 'doors' },
      h('a', { class: 'door', href: '#/learn/' + next.id },
        h('span', { class: 'door-num' }, String(DL.LESSONS.length)), h('h2', null, 'Lessons'),
        h('p', null, 'From "what is a beat" to building your own, with playable examples and small challenges.')),
      h('a', { class: 'door', href: '#/library' },
        h('span', { class: 'door-num' }, String(DL.PATTERNS.length)), h('h2', null, 'Classic beats'),
        h('p', null, 'Rock, funk, house, techno, hip-hop, trap, reggaeton, bossa nova and more, each one explained.')),
      h('a', { class: 'door', href: '#/sandbox' },
        h('span', { class: 'door-num' }, String(DL.INSTRUMENTS.length)), h('h2', null, 'Drums to play with'),
        h('p', null, 'A free grid with every sound, swing, triplets and up to four bars. Save what you make.'))
    );

    const outline = h('section', { class: 'outline' }, h('h2', null, 'The course'),
      DL.PARTS.map((part, pi) =>
        h('div', { class: 'outline-part' },
          h('h3', null, 'Part ' + (pi + 1) + ': ' + part.name),
          h('ol', { start: DL.LESSONS.findIndex((l) => l.part === part.id) + 1 },
            DL.LESSONS.filter((l) => l.part === part.id).map((l) =>
              h('li', { class: pr.done[l.id] ? 'done' : '' },
                h('a', { href: '#/learn/' + l.id }, l.title),
                h('span', { class: 'outline-sum' }, l.summary))
            )
          )
        )
      )
    );

    view.append(hero, demoWrap, doors,
      deviceInvite('FM1 mode adds the keys to press under every beat, and FM1 notes to the lessons.'),
      outline);
  }

  function renderBlock(b, lesson, i) {
    switch (b.t) {
      case 'p': return h('p', { html: b.html });
      case 'h': return h('h2', null, b.text);
      case 'ul': return h('ul', null, b.items.map((it) => h('li', { html: it })));
      case 'ol': return h('ol', null, b.items.map((it) => h('li', { html: it })));
      case 'keymap': return DL.DEVICES.sloop.keymapEl();
      case 'note': return h('aside', { class: 'note', html: b.html });
      case 'table':
        return h('div', { class: 'table-wrap' }, h('table', null,
          h('thead', null, h('tr', null, b.head.map((c) => h('th', null, c)))),
          h('tbody', null, b.rows.map((r) => h('tr', null, r.map((c) => h('td', null, c)))))
        ));
      case 'beat': {
        const isRef = typeof b.def === 'string';
        const def = isRef ? DL.PATTERN_MAP[b.def] : b.def;
        if (!def) return h('p', null, 'Missing beat: ' + b.def);
        const pl = mount(def, Object.assign({ sandboxLink: isRef }, b.opts || {}));
        const fig = h('figure', { class: 'exhibit' }, pl.el);
        if (b.challenge) pl.el.append(challengeEl(pl, b.challenge, lesson.id + ':' + i));
        if (b.caption || isRef) {
          const cap = h('figcaption', { html: b.caption || '' });
          if (isRef) cap.append(' ', h('a', { href: '#/beat/' + def.id, class: 'more' }, 'How it is built'));
          fig.append(cap);
        }
        return fig;
      }
    }
    return null;
  }

  function renderLearn(id) {
    const lesson = DL.LESSON_MAP[id];
    if (!lesson) {
      location.replace('#/learn/' + nextLesson().id);
      return;
    }
    document.title = lesson.title + ' · Drum Lab';
    const pr = progress();
    const partIndex = DL.PARTS.findIndex((p) => p.id === lesson.part);

    const toc = h('details', { class: 'toc' }, h('summary', null, 'All lessons'),
      DL.PARTS.map((part, pi) =>
        h('div', { class: 'toc-part' },
          h('h3', null, 'Part ' + (pi + 1) + ' · ' + part.name),
          h('ol', null, DL.LESSONS.filter((l) => l.part === part.id).map((l) =>
            h('li', null, h('a', {
              href: '#/learn/' + l.id,
              class: (l.id === lesson.id ? 'current ' : '') + (pr.done[l.id] ? 'done' : ''),
              'aria-current': l.id === lesson.id ? 'page' : null,
            }, h('span', { class: 'toc-n' }, String(l.index + 1)), l.title))
          ))
        )
      )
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
    const article = h('article', { class: 'lesson prose' },
      h('p', { class: 'eyebrow' }, 'Part ' + (partIndex + 1) + ' · ' + DL.PARTS[partIndex].name + ' · Lesson ' + (lesson.index + 1) + ' of ' + DL.LESSONS.length),
      h('h1', null, lesson.title),
      h('p', { class: 'lead' }, lesson.summary),
      lesson.blocks.map((b, i) => renderBlock(b, lesson, i)),
      lesson.id === 'device' ? deviceInvite('Turn on FM1 mode and this page fills in with the exact buttons.') : null,
      // Notes for each device, shown only while that device is switched on.
      Object.keys(DL.DEVICES).map((id) => {
        const dev = DL.DEVICES[id];
        const notes = dev.lessonNotes[lesson.id];
        if (!notes) return null;
        return h('section', { class: 'device-notes', 'data-device': id },
          h('p', { class: 'device-notes-tag' }, h('span', { class: 'tag' }, dev.short), dev.label),
          notes.map((b) => renderBlock(b, lesson, -1))
        );
      }),
      h('nav', { class: 'lesson-nav' },
        prev ? h('a', { class: 'btn', href: '#/learn/' + prev.id }, '← ' + prev.title) : h('span'),
        next
          ? h('a', { class: 'btn primary', href: '#/learn/' + next.id, onclick: () => markDone(lesson.id) }, 'Next: ' + next.title + ' →')
          : h('a', { class: 'btn primary', href: '#/sandbox', onclick: () => markDone(lesson.id) }, 'Finish and open the sandbox →')
      )
    );
    view.append(h('div', { class: 'learn' }, toc, article));
  }

  function renderLibrary() {
    document.title = 'Beat library · Drum Lab';
    const list = h('div', { class: 'library-list' });
    const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Filter by style' });
    const draw = () => {
      DL.transport.stop();
      list.textContent = '';
      chips.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.g === libraryGenre ? 'true' : 'false'));
      DL.GENRES.filter((g) => libraryGenre === 'all' || g.id === libraryGenre).forEach((g) => {
        list.append(h('section', { class: 'library-genre' },
          h('h2', null, g.name),
          h('div', { class: 'card-grid' }, DL.PATTERNS.filter((p) => p.genre === g.id).map(beatCard))
        ));
      });
    };
    [{ id: 'all', name: 'All styles' }].concat(DL.GENRES).forEach((g) => {
      chips.append(h('button', {
        type: 'button', class: 'chip', 'data-g': g.id,
        onclick: () => {
          libraryGenre = g.id;
          draw();
        },
      }, g.name));
    });
    view.append(
      h('header', { class: 'page-head' },
        h('h1', null, 'Beat library'),
        h('p', { class: 'lead' }, DL.PATTERNS.length + ' classic drum patterns. Press play to preview one, or open it to see how it is built and change it.')
      ),
      chips, list
    );
    draw();
  }

  function renderBeat(id) {
    const def = DL.PATTERN_MAP[id];
    if (!def) {
      location.replace('#/library');
      return;
    }
    document.title = def.name + ' · Drum Lab';
    const pl = mount(def, { kitSelect: true, stepNumbers: (def.spb || 4) <= 4, sandboxLink: true, deviceOpen: true, visualsOpen: true });
    const siblings = DL.PATTERNS.filter((p) => p.genre === def.genre);
    const at = siblings.indexOf(def);
    const prev = siblings[at - 1], next = siblings[at + 1];
    const lessons = DL.LESSONS.filter((l) => l.blocks.some((b) => b.t === 'beat' && b.def === id));

    view.append(
      h('article', { class: 'beat-page prose' },
        h('p', { class: 'eyebrow' }, h('a', { href: '#/library' }, 'Beat library'), ' · ' + genreName(def.genre)),
        h('h1', null, def.name),
        h('p', { class: 'lead' }, def.blurb),
        pl.el,
        h('h2', null, 'How it is built'),
        h('ul', null, def.notes.map((n) => h('li', null, n))),
        h('p', { class: 'meta' }, 'Step numbers count from 1 to ' + (def.spb || 4) * (def.beats || 4) + ' inside each bar, like the buttons on a step sequencer.'),
        lessons.length
          ? h('p', null, 'Explained in: ', lessons.map((l, i) => [i ? ', ' : '', h('a', { href: '#/learn/' + l.id }, l.title)]))
          : null,
        h('nav', { class: 'lesson-nav' },
          prev ? h('a', { class: 'btn', href: '#/beat/' + prev.id }, '← ' + prev.name) : h('span'),
          next ? h('a', { class: 'btn', href: '#/beat/' + next.id }, next.name + ' →') : h('span')
        )
      )
    );
  }

  function renderSandbox(arg) {
    document.title = 'Sandbox · Drum Lab';
    const blank = { name: 'My beat', bpm: 110, kit: 'electro', tracks: {} };
    let def = arg ? M.decode(arg) : null;
    if (arg && !def) toast('That link could not be read, starting fresh');
    if (!def) def = DL.store.get('sandbox', null) || blank;

    const save = (p) => DL.store.set('sandbox', M.toDef(p));
    const pl = mount(def, { allTracks: true, kitSelect: true, stepNumbers: true, reset: false, deviceOpen: true, onChange: save });

    const nameIn = h('input', {
      type: 'text', class: 'field', maxlength: 60, value: pl.pattern.name, 'aria-label': 'Beat name',
      oninput: (e) => {
        pl.pattern.name = e.target.value || 'Untitled beat';
        pl.nameEl.textContent = pl.pattern.name;
        save(pl.pattern);
      },
    });

    const select = (label, options, onchange) => {
      const el = h('select', { class: 'field', onchange: (e) => onchange(e.target.value) },
        options.map((o) => h('option', { value: o[0] }, o[1])));
      return { el, wrap: h('label', { class: 'field-wrap' }, h('span', null, label), el) };
    };
    const grid = select('Grid', [['4', 'Sixteenths (4 per beat)'], ['3', 'Triplets (3 per beat)'], ['8', '32nds (8 per beat)']],
      (v) => resize(+v, pl.pattern.beats, pl.pattern.bars));
    const beats = select('Beats per bar', [['4', '4'], ['3', '3']], (v) => resize(pl.pattern.spb, +v, pl.pattern.bars));
    const bars = select('Bars', [['1', '1'], ['2', '2'], ['4', '4']], (v) => resize(pl.pattern.spb, pl.pattern.beats, +v));

    function resize(spb, nb, nbars) {
      M.resize(pl.pattern, spb, nb, nbars);
      pl.setPattern(pl.pattern);
    }
    function syncFields() {
      const p = pl.pattern;
      nameIn.value = p.name;
      grid.el.value = String(p.spb);
      beats.el.value = String(p.beats);
      bars.el.value = String(p.bars);
    }
    function load(d) {
      pl.setPattern(M.fromDef(d));
      syncFields();
    }

    const start = h('select', {
      class: 'field', 'aria-label': 'Start from a classic beat',
      onchange: (e) => {
        const v = e.target.value;
        if (v === 'blank') load(blank);
        else if (DL.PATTERN_MAP[v]) load(DL.PATTERN_MAP[v]);
        e.target.value = '';
      },
    },
      h('option', { value: '' }, 'Choose…'),
      h('option', { value: 'blank' }, 'Empty grid'),
      beatOptions()
    );

    /* saved beats */
    const savedList = h('div', { class: 'saved-list' });
    const drawSaved = () => {
      const saved = DL.store.get('saved', []);
      savedList.textContent = '';
      if (!saved.length) {
        savedList.append(h('p', { class: 'meta' }, 'Nothing saved yet. Beats you save are kept in this browser.'));
        return;
      }
      saved.forEach((s, i) => {
        savedList.append(h('div', { class: 'saved-item' },
          h('div', { class: 'saved-art', html: miniGrid(s) }),
          h('div', { class: 'saved-name' }, h('b', null, s.name), h('span', { class: 'meta' }, feelText(s))),
          h('button', { type: 'button', class: 'btn small', onclick: () => load(s) }, 'Load'),
          h('button', {
            type: 'button', class: 'btn small', 'aria-label': 'Delete ' + s.name,
            onclick: () => {
              const cur = DL.store.get('saved', []);
              cur.splice(i, 1);
              DL.store.set('saved', cur);
              drawSaved();
            },
          }, 'Delete')
        ));
      });
    };

    const actions = h('div', { class: 'sandbox-actions' },
      h('button', {
        type: 'button', class: 'btn primary',
        onclick: () => {
          const saved = DL.store.get('saved', []);
          const d = M.toDef(pl.pattern);
          const at = saved.findIndex((s) => s.name === d.name);
          if (at >= 0) saved[at] = d;
          else saved.unshift(d);
          DL.store.set('saved', saved);
          drawSaved();
          toast(at >= 0 ? 'Updated "' + d.name + '"' : 'Saved "' + d.name + '"');
        },
      }, 'Save beat'),
      h('button', {
        type: 'button', class: 'btn',
        onclick: () => copyText(location.href.split('#')[0] + '#/sandbox/' + M.encode(pl.pattern), 'Link copied'),
      }, 'Copy link'),
      h('button', { type: 'button', class: 'btn', onclick: () => copyText(M.toText(pl.pattern), 'Copied as text') }, 'Copy as text'),
      h('button', {
        type: 'button', class: 'btn',
        onclick: () => {
          const p = pl.pattern;
          if (!Object.keys(p.tracks).some((id) => p.tracks[id].some(Boolean))) return toast('Nothing to save yet');
          // General MIDI drum notes, or the device's own layout when one is switched on.
          const dev = DL.device.current;
          toast('Saved ' + DL.midi.download(p, dev ? dev.noteMap(p) : null));
        },
      }, 'Download MIDI'),
      h('button', {
        type: 'button', class: 'btn',
        onclick: () => {
          const p = pl.pattern;
          Object.keys(p.tracks).forEach((id) => p.tracks[id].fill(0));
          pl.setPattern(p);
        },
      }, 'Clear')
    );

    view.append(
      h('header', { class: 'page-head' },
        h('h1', null, 'Sandbox'),
        h('p', { class: 'lead' }, 'Every drum, any grid. Start from nothing or from a classic, and change it until it is yours.')
      ),
      h('div', { class: 'sandbox-setup' },
        h('label', { class: 'field-wrap grow' }, h('span', null, 'Name'), nameIn),
        h('label', { class: 'field-wrap' }, h('span', null, 'Start from'), start),
        grid.wrap, beats.wrap, bars.wrap
      ),
      pl.el,
      actions,
      h('ul', { class: 'tips' },
        h('li', null, 'Click a square to add or remove a hit. With a mouse you can drag across several.'),
        h('li', null, 'Choose Accent or Ghost under the grid to draw loud and soft hits.'),
        h('li', null, 'Click a drum name to mute it. Press the space bar to play and stop.'),
        h('li', null, 'Going from 1 bar to 2 or 4 copies what you have, ready for a variation.'),
        h('li', null, 'Download MIDI saves the beat as a drum file for a DAW or a drum machine. Swing is not written into the file.')
      ),
      h('section', { class: 'saved' }, h('h2', null, 'Saved beats'), savedList)
    );
    syncFields();
    drawSaved();
    if (arg && def) save(pl.pattern);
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
      h('p', null, 'Start at 1 at the top and read clockwise. One turn is one bar. The outer ring is the top row of the grid. Each drum below it gets a ring closer to the center.'),
      h('div', { class: 'beat-key' }, ['Red', 'Orange', 'Yellow', 'White'].map((color, i) =>
        h('span', { class: 'b' + i }, h('span', { class: 'sr' }, color + ' '), 'Beat ' + (i + 1)))),
      h('p', null, 'Press play and follow the kick on 1 and 3. The snare answers on 2 and 4. Mute the closed hat to hear just that conversation.'),
      example.el,
      h('h2', null, 'What lands together?'),
      h('p', null, 'Open ', h('b', null, 'Visuals'), ' on any player to see the hits stacked by step. Each block is one drum. A taller block means a stronger hit. Select a column to hear that step on its own.'),
      h('p', null, 'Try drawing an accent on the first hat and a ghost on the next. Look for the arrow on the loud hit and the small dot on the soft one. Compare their heights in the chart.'),
      h('h2', null, 'Where to start'),
      h('p', null, 'Follow the ', h('a', { href: '#/learn' }, DL.LESSONS.length + ' lessons'),
        ', explore ', h('a', { href: '#/library' }, DL.PATTERNS.length + ' classic beats'),
        ' or make your own in the ', h('a', { href: '#/sandbox' }, 'sandbox'), '. The optional ',
        h('a', { href: '#/learn/device' }, 'FM1 guide'), ' maps the steps to an M-VAVE FM-1 running Sloop.'),
      h('h2', null, 'What stays in your browser'),
      h('p', null, 'Your browser synthesizes the drums and stores your progress and saved beats on this device. Clearing site data removes them. Copy a beat link to keep a backup or share it with someone. The link contains the pattern itself.')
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
    else if (name === 'library') renderLibrary();
    else if (name === 'beat') renderBeat(arg);
    else if (name === 'sandbox') renderSandbox(arg);
    else if (name === 'about') renderAbout();
    else renderHome();
    window.scrollTo(0, 0);
  }

  // Space bar plays or stops, unless you are typing or on a control.
  document.addEventListener('keydown', (e) => {
    if (e.code !== 'Space' || e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (['input', 'select', 'textarea', 'button', 'a', 'summary'].includes(tag)) return;
    if (!players.length) return;
    e.preventDefault();
    if (DL.transport.isPlaying()) DL.transport.stop();
    // Return to the grid that was played last, if it is still on the page.
    else DL.transport.play(players.includes(DL.transport.last) ? DL.transport.last : players[0]);
  });

  window.addEventListener('hashchange', route);
  route();
})();
