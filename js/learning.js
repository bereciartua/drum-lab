/* Local course milestones and library practice. Keep older backup keys intact. */
(function (DL) {
  'use strict';
  const { h, store, LESSONS, PATTERNS } = DL;
  const fields = ['done', 'challenges', 'mastered', 'review', 'favorites'];
  function load(backup) {
    const saved = store.get('progress', {});
    const data = {};
    for (const field of fields) data[field] = { ...backup?.[field], ...saved?.[field] };
    return data;
  }
  function save(data) {
    if (store.set('progress', data)) return true;
    DL.toast('Progress could not be saved');
    return false;
  }

  // Every lesson has one inline or generated exercise. Old "done" entries
  // came from the Next link, so only a checked challenge proves completion.
  function status(data, lesson) {
    const { id, blocks } = lesson;
    const index = blocks.findIndex((b) => b.challenge);
    const key = id + ':' + (index < 0 ? 'extra' : index);
    const completed = !!data.challenges[key];
    return {
      read: completed || !!data.done[id],
      completed,
      mastered: completed && !!data.mastered[id],
      review: !!data.review[id] || (!completed && !!data.done[id]),
    };
  }
  function label(state, es = false) {
    if (state.mastered) return es ? 'Dominada' : 'Mastered';
    if (state.completed) return es ? 'Completada' : 'Completed';
    if (state.read) return es ? 'Leída' : 'Read';
    if (state.review) return es ? 'En curso' : 'In progress';
    return es ? 'Sin empezar' : 'Not started';
  }
  function next(data) {
    const states = LESSONS.map((l) => status(data, l));
    for (const field of ['read', 'completed', 'mastered']) {
      const index = states.findIndex((s) => !s[field]);
      if (index >= 0) return LESSONS[index];
    }
    return LESSONS[0];
  }
  function markRead(id) {
    const data = load();
    data.done[id] = true;
    save(data);
  }
  function record(key, passed, clean) {
    const data = load();
    const id = key.split(':')[0];
    const lesson = Object.hasOwn(DL.LESSON_MAP, id) && DL.LESSON_MAP[id];
    if (lesson) {
      data.review[id] = !passed;
      if (passed && clean && data.challenges[key]) data.mastered[id] = true;
    }
    if (passed) data.challenges[key] = true;
    return save(data);
  }
  function favoriteButton(def, onChange, initial = load().favorites) {
    const btn = h('button', {
      type: 'button',
      class: 'favorite',
      'aria-label': 'Favorite ' + def.name,
      html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.5 3 6.1 6.7 1-4.9 4.7 1.2 6.6-6-3.1-6 3.1 1.2-6.6-4.9-4.7 6.7-1z"/></svg>',
      onclick() {
        const data = load();
        const active = !data.favorites[def.id];
        if (active) data.favorites[def.id] = true;
        else delete data.favorites[def.id];
        if (!save(data)) return;
        sync(active);
        onChange?.(data);
      },
    });
    function sync(active) {
      btn.setAttribute('aria-pressed', String(active));
      btn.title = active ? 'Remove from favorites' : 'Add to favorites';
    }
    sync(!!initial[def.id]);
    return btn;
  }
  function practiceLink(def) {
    return h(
      'a',
      { href: '#/practice/beat/' + def.id, class: 'practice-link', 'aria-label': 'Practice ' + def.name },
      'Practice',
      DL.icon('arrow'),
    );
  }
  function beatResult(data, def) {
    const key = 'beat:' + def.id + ':';
    if (data.challenges[key + 'all']) return 'Full beat solved';
    const tracks = Object.keys(def.tracks);
    const solved = tracks.filter((id) => data.challenges[key + id]);
    return solved.length
      ? solved.length + ' of ' + tracks.length + (tracks.length === 1 ? ' drum solved' : ' drums solved')
      : '';
  }

  function dashboard(view) {
    document.title = 'Your progress · Drum Lab';
    const data = load();
    const states = LESSONS.map((l) => status(data, l));
    const count = (field) => states.filter((s) => s[field]).length;
    const recommended = next(data);
    const allMastered = count('mastered') === LESSONS.length;
    const needs = LESSONS.filter((l) => states[l.index].review);
    const activities = DL.practice.modes;
    const activityData = store.get('practice', {});
    const activityCount = activities.filter((_, i) => activityData[i]).length;
    const rhythms = Object.keys(activityData).filter((k) => /^poly:[2-8]:[2-8]$/.test(k) && activityData[k]);
    const nextActivity = activities.findIndex((_, i) => !activityData[i]);
    const favorites = PATTERNS.filter((d) => data.favorites[d.id]);
    const practiced = PATTERNS.filter((d) => beatResult(data, d));
    const link = (l) => h('a', { href: '#/learn/' + l.id }, l.index + 1 + '. ' + l.title);
    const stat = (value, name) => h('div', null, h('strong', null, value), name);
    function partRow(part, i) {
      const lessons = LESSONS.filter((l) => l.part === part.id);
      const n = lessons.filter((l) => states[l.index].completed).length;
      const m = lessons.filter((l) => states[l.index].mastered).length;
      return h(
        'details',
        { class: 'part-row' },
        h(
          'summary',
          null,
          h('span', { class: 'part-title' }, h('span', null, '0' + (i + 1)), part.name),
          h('span', { class: 'part-count' }, n + '/' + lessons.length + ' completed · ' + m + ' mastered'),
          h(
            'span',
            { class: 'part-meter', 'aria-hidden': 'true' },
            lessons.map((l) => {
              const state = states[l.index];
              return h('i', { class: label(state).toLowerCase() });
            }),
          ),
        ),
        h(
          'ul',
          { class: 'progress-list' },
          lessons.map((l) => h('li', null, link(l), h('span', null, label(states[l.index])))),
        ),
      );
    }
    function continueBeat(def) {
      const prefix = 'beat:' + def.id + ':';
      const full = data.challenges[prefix + 'all'];
      const voice = Object.keys(def.tracks).find((v) => !data.challenges[prefix + v]);
      const part = full || !voice ? 'all' : voice;
      const action = full ? 'Try again' : voice ? 'Try ' + DL.INST[voice].name : 'Try full beat';
      return h(
        'li',
        null,
        h(
          'div',
          null,
          h('a', { href: '#/beat/' + def.id }, def.name),
          h('span', null, beatResult(data, def)),
        ),
        h(
          'a',
          {
            class: 'practice-link',
            href: '#/practice/beat/' + def.id + '/' + part,
            'aria-label': action + ' · ' + def.name,
          },
          action,
          DL.icon('arrow'),
        ),
      );
    }
    view.append(
      h(
        'article',
        { class: 'dashboard' },
        h('h1', null, 'Your progress'),
        h(
          'section',
          { class: 'progress-banner' },
          h(
            'div',
            { class: 'progress-stats' },
            stat(count('read'), 'Read'),
            stat(count('completed'), 'Completed'),
            stat(count('mastered'), 'Mastered'),
          ),
          h(
            'div',
            { class: 'recommendation' },
            h('p', { class: 'eyebrow' }, allMastered ? 'All lessons mastered' : 'Recommended next'),
            allMastered ? h('a', { href: '#/practice/daily' }, 'Try today’s challenge →') : link(recommended),
          ),
        ),
        h(
          'div',
          { class: 'dashboard-columns' },
          h(
            'section',
            { class: 'progress-panel' },
            h('h2', null, 'Course progress'),
            h('p', { class: 'hint' }, 'Expand a part to see each lesson and its status.'),
            DL.PARTS.map(partRow),
            h(
              'details',
              { class: 'milestones' },
              h('summary', null, 'How to earn each milestone'),
              h(
                'p',
                null,
                h('b', null, 'Read. '),
                'Choose Next at the end of a lesson or solve its exercise.',
              ),
              h(
                'p',
                null,
                h('b', null, 'Completed. '),
                'Solve the exercise without showing the answer. Hints are fine.',
              ),
              h(
                'p',
                null,
                h('b', null, 'Mastered. '),
                'Reset or revisit a completed exercise and solve it on the first check without hints or the answer.',
              ),
            ),
          ),
          h(
            'div',
            { class: 'dashboard-side' },
            h(
              'section',
              { class: 'progress-panel' },
              h('h2', null, 'Needs practice'),
              needs.length
                ? h(
                    'ul',
                    { class: 'progress-list' },
                    needs.map((l) =>
                      h(
                        'li',
                        null,
                        link(l),
                        h('span', null, data.review[l.id] ? 'Try again' : 'Finish exercise'),
                      ),
                    ),
                  )
                : DL.ui.note('Skipped exercises and missed checks will appear here until you solve them.'),
            ),
            h(
              'section',
              { class: 'progress-panel' },
              h('h2', null, 'Practice'),
              h('p', { class: 'hint' }, activityCount + ' of ' + activities.length + ' activities completed'),
              rhythms.length ? h('p', { class: 'hint' },
                h('a', { href: '#/practice/poly' }, 'Polyrhythms matched'),
                ' · ' + rhythms.map(k => k.slice(5)).join(', ')) : null,
              h('progress', {
                value: String(activityCount),
                max: activities.length,
                'aria-label': 'Activities completed',
              }),
              h(
                'a',
                { href: '#/practice/' + (nextActivity < 0 ? 'daily' : nextActivity) },
                'Continue practice →',
              ),
              h(
                'details',
                { class: 'milestones' },
                h('summary', null, 'All activities'),
                h(
                  'ul',
                  { class: 'progress-list' },
                  activities.map((name, i) =>
                    h(
                      'li',
                      null,
                      h('a', { href: '#/practice/' + i }, i + 1 + '. ' + name),
                      h('span', null, activityData[i] ? 'Completed' : 'To do'),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
        h(
          'div',
          { class: 'dashboard-columns' },
          h(
            'section',
            { class: 'progress-panel' },
            h('h2', null, 'Favorites'),
            favorites.length
              ? h(
                  'ul',
                  { class: 'progress-list' },
                  favorites.map((d) =>
                    h('li', null, h('a', { href: '#/beat/' + d.id }, d.name), practiceLink(d)),
                  ),
                )
              : DL.ui.note('Star a beat in the library to keep it here.'),
            h('a', { href: '#/library' }, 'Browse the library →'),
          ),
          h(
            'section',
            { class: 'progress-panel' },
            h('h2', null, 'Beat practice'),
            practiced.length
              ? h('ul', { class: 'progress-list' }, practiced.map(continueBeat))
              : DL.ui.note('Solve a drum part or a full beat to see your results.'),
          ),
        ),
        h(
          'p',
          { class: 'hint' },
          'Saved in this browser. Use the Sandbox backup to move progress and favorites to another device.',
        ),
      ),
    );
  }
  DL.learning = {
    load,
    status,
    label,
    next,
    markRead,
    record,
    favoriteButton,
    practiceLink,
    beatResult,
    dashboard,
  };
})(window.DL);
