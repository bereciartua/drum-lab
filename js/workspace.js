/* A project stores the four sections together. Undo also covers imports and loading. */
(function (DL) {
  const {
    model: M,
    h,
    store,
    ui: { row, button, details, select, label, note },
  } = DL;
  const letters = ['A', 'B', 'C', 'D'];
  const blank = () => ({ name: 'My beat', bpm: 110, tracks: {} });
  const fresh = (d) => ({ v: 1, active: 'A', sections: { A: d }, song: 'AAAB', arrange: false });
  function readProject(data) {
    if (!data?.sections) {
      const d = M.read(data);
      return d && fresh(d);
    }
    if (data.v !== 1 || !letters.includes(data.active) || !/^[A-D]{1,32}$/.test(data.song)) return null;
    const sections = {};
    for (const key of letters) {
      if (!data.sections[key]) continue;
      sections[key] = M.read(data.sections[key]);
      if (!sections[key]) return null;
    }
    const labels = {};
    for (const key of letters)
      if (DL.composer.roles.includes(data.labels?.[key])) labels[key] = data.labels[key];
    return sections[data.active]
      ? { v: 1, active: data.active, song: data.song, sections, labels, arrange: !!data.arrange }
      : null;
  }
  function loadList(key) {
    const data = store.get(key, []);
    return Array.isArray(data) ? data.map(readProject).filter(Boolean) : [];
  }
  const nameOf = (project) => project.sections[project.active].name;
  function workspace({ view, mount, arg, copyText, cleanups, miniGrid }) {
    document.title = 'Sandbox · Drum Lab';
    const incoming = arg && M.decode(arg);
    if (arg) {
      history.replaceState(null, '', '#/sandbox');
      if (!incoming) DL.toast('This link could not be read. Your draft is unchanged.');
    }
    let project =
      readProject(DL.unsaved) ||
      readProject(store.get('project', null)) ||
      readProject(store.get('sandbox', null)) ||
      fresh(blank());
    let recovery = loadList('recovery');
    const past = [],
      future = [];
    let last = JSON.stringify(project),
      lastEdit = '',
      lastTime = 0;
    const status = h('span', { class: 'meta', role: 'status' });
    const undo = button('Undo', () => travel(past, future), 'btn small');
    const redo = button('Redo', () => travel(future, past), 'btn small');
    const pl = mount(project.sections[project.active], {
      allTracks: true,
      kitSelect: true,
      stepNumbers: true,
      reset: false,
      deviceOpen: false,
      onChange: changed,
    });
    const grid = select(
      'Grid',
      [
        ['2', 'Eighths'],
        ['3', 'Triplets'],
        ['4', 'Sixteenths'],
        ['6', 'Sextuplets'],
        ['8', '32nds'],
      ],
      null,
      resize,
    );
    const unit = select(
      'Pulse',
      [
        [4, 'Quarter note'],
        [8, 'Eighth note'],
      ],
      null,
      resize,
    );
    const beats = select('Beats per bar', [2, 3, 4, 5, 6, 7], null, resize);
    const bars = select('Bars', [1, 2, 3, 4], null, resize);
    const name = h('input', {
      type: 'text',
      maxlength: 60,
      'aria-label': 'Beat name',
      oninput: () => {
        pl.pattern.name = name.value.trim() || 'Untitled beat';
        changed();
      },
    });
    const start = select(
      'Start from a classic beat',
      [['', 'Choose a beat…'], ['blank', 'Empty grid'], ...DL.PATTERNS.map((p) => [p.id, p.name])],
      '',
      (v) => {
        if (v) replaceSection(v === 'blank' ? blank() : DL.PATTERN_MAP[v]);
        start.value = '';
      },
    );
    const savedList = h('div', { class: 'saved-list' });
    const recent = h('div');
    const sectionButtons = letters.map((key) => button(key, () => switchTo(key)));
    const chain = h('input', {
      maxlength: 32,
      'aria-label': 'Sequence',
      oninput: () => {
        chain.value = chain.value.toUpperCase().replace(/[^ABCD]/g, '');
        if (chain.value) {
          project.song = chain.value;
          project.arrange = arrange.checked;
          changed();
        }
      },
      onblur: () => (chain.value = project.song),
    });
    const arrange = h('input', {
      type: 'checkbox',
      onchange: () => {
        project.arrange = arrange.checked;
        changed();
      },
    });
    const playing = h('output');
    function section(key) {
      return project.sections[key] || project.sections.A || project.sections[project.active];
    }
    function sequence() {
      return project.arrange
        ? [...project.song].map((key) => (key === project.active ? pl.pattern : M.fromDef(section(key))))
        : [pl.pattern];
    }
    pl.patternFor = (r) => {
      if (pl.live) {
        if (pl.live.queued) {
          pl.live.current = pl.live.queued;
          pl.live.queued = null;
        }
        const key = pl.live.current;
        const p = key === project.active ? pl.pattern : M.fromDef(section(key));
        return {
          ...p,
          get bpm() {
            return pl.live?.bpm || p.bpm;
          },
          mutes: pl.pattern.mutes,
          solo: pl.pattern.solo,
        };
      }
      const key = project.arrange && !pl.loopRange ? project.song[r % project.song.length] : project.active;
      return key === project.active ? pl.pattern : M.fromDef(section(key));
    };
    pl.boundary = (r) => {
      const key = pl.live
        ? pl.live.current
        : project.arrange && !pl.loopRange
          ? project.song[r % project.song.length]
          : project.active;
      return () => {
        playing.textContent = 'Playing ' + key;
        pl.playingSection = key;
        pl.el.classList.toggle('other-section', key !== project.active);
      };
    };
    const stop = pl.onStop.bind(pl);
    pl.onStop = () => {
      stop();
      playing.textContent = '';
      pl.playingSection = null;
      pl.el.classList.remove('other-section');
    };
    function switchTo(key) {
      if (key === project.active) return;
      if (!project.sections[key]) project.sections[key] = M.toDef(pl.pattern);
      project.active = key;
      loadSection(section(key));
    }
    function persist() {
      const ok = store.set('project', project);
      DL.unsaved = ok ? null : JSON.parse(last);
      status.textContent = ok ? 'Draft saved locally' : 'Storage unavailable. Download a backup before leaving.';
      undo.disabled = !past.length;
      redo.disabled = !future.length;
      return ok;
    }
    let restoring = false;
    function changed() {
      if (restoring) return;
      pl.updateFlags?.();
      project.sections[project.active] = M.toDef(pl.pattern);
      const snapshot = JSON.stringify(project);
      if (last === snapshot) return;
      const control = document.activeElement;
      const group = pl.drag || (control?.tagName === 'INPUT' && control.type !== 'checkbox' ? control : null);
      const now = performance.now();
      if (!group || group !== lastEdit || now - lastTime > 650) {
        past.push(last);
        if (past.length > 100) past.shift();
      }
      lastEdit = group;
      lastTime = now;
      last = snapshot;
      future.length = 0;
      persist();
    }
    function sync() {
      pl.activeSection = project.active;
      const p = pl.pattern;
      name.value = p.name;
      unit.value = p.unit;
      const labels =
        p.unit === 8
          ? ['Sixteenths', 'Triplets', '32nds', 'Sextuplets', '64ths']
          : ['Eighths', 'Triplets', 'Sixteenths', 'Sextuplets', '32nds'];
      [...grid.options].forEach((o, i) => (o.textContent = labels[i]));
      grid.value = p.spb;
      beats.value = p.beats;
      bars.value = p.bars;
      chain.value = project.song;
      arrange.checked = project.arrange;
      builder.refresh();
      sectionButtons.forEach((el, i) => {
        el.setAttribute('aria-pressed', String(letters[i] === project.active));
        el.title = project.sections[letters[i]]?.name || 'Copy current beat into ' + letters[i];
      });
      pl.syncStudio?.();
    }
    function replaceSection(d) {
      if (!recoverable() && !confirm('Cannot keep a recovery copy. Replace this section?')) return;
      loadSection(d);
    }
    function loadSection(d) {
      if (DL.transport.isPlaying(pl)) DL.transport.stop();
      pl.setPattern(M.fromDef(d));
      sync();
    }
    function travel(from, to) {
      if (!from.length) return;
      to.push(last);
      last = from.pop();
      lastEdit = '';
      project = JSON.parse(last);
      restoring = true;
      loadSection(section(project.active));
      restoring = false;
      persist();
    }
    function recoverable() {
      if (recovery[0] && JSON.stringify(recovery[0]) === last) return true;
      const list = [JSON.parse(last), ...recovery].slice(0, 8);
      if (!store.set('recovery', list)) return false;
      recovery = list;
      drawSaved();
      return true;
    }
    function open(data) {
      if (!recoverable() && !confirm('Cannot keep a recovery copy. Replace this draft?')) return;
      project = readProject(data);
      loadSection(section(project.active));
    }
    function resize() {
      const p = pl.pattern,
        next = M.fromDef(M.toDef(p));
      const count = (x) => Object.values(x.tracks).flat().filter(Boolean).length;
      const kept = M.fromDef(M.toDef(p));
      M.resize(kept, +grid.value, +beats.value, Math.min(p.bars, +bars.value));
      const losses = count(p) - count(kept);
      if (losses && !confirm('This change would remove ' + losses + ' hits. Continue? You can undo it.'))
        return sync();
      M.resize(next, +grid.value, +beats.value, +bars.value);
      next.unit = +unit.value;
      next.mutes = p.mutes;
      next.solo = p.solo;
      pl.setPattern(next);
      sync();
    }
    function saveAs(copy) {
      const list = loadList('saved');
      let value = copy ? prompt('Save a copy as', pl.pattern.name.slice(0, 54) + ' copy') : pl.pattern.name;
      if (!value?.trim()) return;
      value = value.trim().slice(0, 60);
      const at = list.findIndex((x) => nameOf(x) === value);
      if (at >= 0 && !confirm('Replace saved beat “' + value + '”?')) return;
      const data = JSON.parse(last);
      data.sections[data.active].name = value;
      if (at >= 0) list[at] = data;
      else list.unshift(data);
      if (!store.set('saved', list)) return DL.toast('Could not save. Download a backup.');
      if (copy) loadSection(data.sections[data.active]);
      drawSaved();
      DL.toast('Saved “' + value + '”');
    }
    function drawSaved() {
      const list = loadList('saved');
      savedList.replaceChildren();
      if (!list.length) savedList.append(note('Save your favourite beats here. They stay in this browser.'));
      list.forEach((item, i) => {
        const d = sectionOf(item);
        savedList.append(
          h(
            'div',
            { class: 'saved-item' },
            Object.keys(d.tracks).length ? h('div', { class: 'saved-art', html: miniGrid(d) }) : null,
            h(
              'div',
              { class: 'saved-name' },
              h('b', null, d.name),
              note(d.bpm + ' BPM · ' + Object.keys(item.sections).join(' ')),
            ),
            button('Load', () => open(item), 'btn small'),
            button(
              'Delete',
              () => {
                if (!confirm('Delete “' + d.name + '” from saved beats?')) return;
                const next = list.filter((_, j) => i !== j);
                if (store.set('saved', next)) drawSaved();
                else DL.toast('Could not delete');
              },
              'btn small',
            ),
          ),
        );
      });
      recent.replaceChildren(
        ...recovery.map((d, i) => button(i + 1 + ' · ' + nameOf(d), () => open(d), 'btn small')),
      );
    }
    function sectionOf(data) {
      return data.sections[data.active];
    }
    const backup = button(
      'Download backup',
      async () =>
        DL.io.download(
          JSON.stringify({
            v: 1,
            draft: project,
            saved: loadList('saved'),
            recovery,
            progress: store.get('progress', {}),
            practice: store.get('practice', {}),
            samples: await DL.samples.backup(),
          }),
          'drum-lab.json',
          'application/json',
        ),
      'btn small',
    );
    const restore = h('input', {
      type: 'file',
      accept: '.json',
      'aria-label': 'Restore backup',
      onchange: async () => {
        try {
          const file = restore.files[0];
          if (file.size > 36000000) throw Error();
          const data = JSON.parse(await file.text());
          const all = [data.draft, ...data.saved, ...(data.recovery || [])].map(readProject);
          if (data.v !== 1 || all.some((d) => !d)) throw Error();
          const list = loadList('saved');
          if (
            !confirm(
              'Add ' + all.length + ' beats, including the backup draft and recovery copies, to Saved beats?',
            )
          )
            return;
          const names = new Set(list.map(nameOf));
          for (const item of all) {
            let value = nameOf(item),
              n = 2;
            while (names.has(value)) value = nameOf(item).slice(0, 52) + ' (' + n++ + ')';
            sectionOf(item).name = value;
            names.add(value);
          }
          await DL.samples.restore(data.samples);
          if (!store.set('saved', [...all, ...list])) return DL.toast('Not enough storage');
          const pr = DL.learning.load(data.progress);
          if (
            !store.set('practice', { ...data.practice, ...store.get('practice', {}) }) ||
            !store.set('progress', pr)
          )
            DL.toast('Could not merge progress');
          drawSaved();
        } catch {
          DL.toast('Could not read backup');
        } finally {
          restore.value = '';
        }
      },
    });
    function key(e) {
      if (!(e.ctrlKey || e.metaKey) || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (['z', 'y'].includes(e.key.toLowerCase())) {
        e.preventDefault();
        if (e.shiftKey || e.key.toLowerCase() === 'y') redo.click();
        else undo.click();
      }
    }
    document.addEventListener('keydown', key);
    cleanups.push(() => document.removeEventListener('keydown', key));
    const builder = DL.composer.song({ pl, getProject: () => project, chain, arrange, section, changed });
    const arrangeBox = h(
      'div',
      null,
      note(
        'Start with A. Choose an unused letter to copy your beat, then edit that copy. Switch back to A to hear your original.',
      ),
      row(sectionButtons, playing),
      note('Type the order to play. AAAB repeats A three times and ends with B. An empty section plays A.'),
      row(label('Sequence', chain), h('label', { class: 'check' }, arrange, ' Play sequence')),
      note(
        'Save beat keeps all four sections and up to 32 letters. WAV follows the sequence when enabled. MIDI and links use the selected section.',
      ),
    );
    const studio = DL.studio({
      getProject: () => project,
      pl,
      loadSection: replaceSection,
      sequence,
      sync,
      copyText,
    });
    const drawStep = pl.onStep.bind(pl);
    pl.onStep = (s, p, round) => {
      drawStep(s, p, round);
      builder.step(s, round);
      studio.velocity.step(pl.playingSection === project.active ? s : -1);
    };
    const clear = button(
      'Clear this section',
      () => {
        const p = pl.pattern;
        Object.values(p.tracks).forEach((a) => a.fill(0));
        p.hits = {};
        p.bass = false;
        pl.setPattern(p);
        sync();
      },
      'btn small',
    );
    const settings = h(
      'div',
      null,
      note(
        'Bars set the loop length. Beats per bar sets the number of pulses. Grid divides each pulse into smaller steps. Keep the quarter-note pulse for most beats.',
      ),
      row(label('Bars', bars), label('Beats per bar', beats), label('Grid', grid), label('Pulse at BPM', unit)),
      studio.barControls,
      clear,
    );
    const links = h(
      'div',
      null,
      note(
        'A link includes the kit, mix and hit settings. Links and MIDI omit custom audio. Use WAV for sound or a backup for editable samples. Text copies the grid and hit levels.',
      ),
      row(
        button(
          'Copy link',
          () => copyText(location.href.split('#')[0] + '#/sandbox/' + M.encode(pl.pattern), 'Link copied'),
          'btn small',
        ),
        button('Copy as text', () => copyText(M.toText(pl.pattern), 'Copied as text'), 'btn small'),
      ),
    );
    const saved = h(
      'div',
      null,
      note(
        'The draft follows your edits. Save beat keeps a named version in this browser. Save as creates another copy.',
      ),
      button('Save as', () => saveAs(true), 'btn small'),
      savedList,
    );
    const backups = h(
      'div',
      null,
      note(
        'Download your beats, draft, progress and sample library. Restoring adds copies to Saved beats and keeps your current draft.',
      ),
      row(backup, label('Restore backup', restore)),
      h('h3', null, 'Recent drafts'),
      note('Before you load another beat, the previous draft is kept here. The newest copy comes first.'),
      recent,
    );
    const tools = DL.guide.toolbox(
      [
        ['edit', 'Edit beat', 'Drums, velocity, hits and bars', [...studio.edit, ['Beat settings', settings]]],
        ['sound', 'Mixer', 'Shape drums, load samples or add bass', studio.sound],
        ['play', 'Play live', 'Record pads or connect MIDI', studio.live],
        [
          'song',
          'Arrange a song',
          'Place sections on a timeline',
          [
            ['Sections', arrangeBox],
            ['Song builder', builder, builder.refresh],
          ],
        ],
        [
          'share',
          'Export & share',
          'Audio, MIDI, links and worksheets',
          [
            ['Download', studio.files],
            ['Link or text', links],
            ['Teacher tools', studio.teacher],
          ],
        ],
        [
          'saved',
          'My beats',
          'Open, transcribe or back up beats',
          [
            ['Saved beats', saved],
            ['Import', studio.importer],
            ['Transcribe audio', studio.loop],
            ['Backups', backups],
          ],
        ],
      ],
      studio.toolChanged,
    );
    tools.addEventListener('toolchange', studio.toolChanged);
    pl.leaveTool = tools.close;
    pl.grid.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && pl.inspectStep) tools.close();
    });
    const flags = h('div', { class: 'active-effects' });
    pl.updateFlags = () => {
      const p = pl.pattern;
      const flag = (title, fn) => button(title + ' ×', fn, 'effect');
      flags.replaceChildren(
        ...[
          pl.inspectStep &&
            flag(
              'One hit · ' + DL.INST[pl.inspectStep.id].name + ' · step ' + (pl.inspectStep.pos + 1),
              tools.close,
            ),
          pl.record && flag('Recording', pl.endRecord),
          pl.fill && flag('Fill', () => studio.fill.click()),
          p.solo &&
            flag('Solo · ' + DL.INST[p.solo].name, () => {
              p.solo = null;
              pl.syncStudio();
            }),
          studio.isFiltered() && flag('Filtered rows', studio.resetView),
          project.arrange && flag(pl.loopRange ? 'Sequence paused for loop' : 'Sequence · ' + project.song, () => arrange.click()),
          project.active !== 'A' && h('span', null, 'Editing ' + project.active),
        ].filter(Boolean),
      );
      flags.hidden = !flags.childNodes.length;
    };
    const coach = DL.guide.walkthrough(pl);
    pl.el.insertBefore(coach, pl.grid.parentNode);
    pl.el.insertBefore(flags, pl.grid.parentNode);
    pl.nameEl.replaceWith(name);
    pl.nameEl = name;
    name.classList.add('beat-name');
    name.title = 'Rename this beat';
    const actions = row(
      undo,
      redo,
      button('Save beat', () => saveAs(false), 'btn primary small'),
    );
    actions.classList.add('draft-actions');
    view.append(
      h('header', { class: 'sandbox-head' }, h('h1', null, 'Sandbox'), status, actions),
      pl.el,
      h(
        'div',
        { class: 'starter' },
        label('Start from', start),
        note('Load a beat to remix it. You can undo this.'),
      ),
      tools,
    );
    sync();
    drawSaved();
    pl.updateFlags();
    undo.disabled = redo.disabled = true;
    if (DL.unsaved) status.textContent = 'Storage unavailable. Download a backup before leaving.';
    if (incoming) open(fresh(incoming));
  }
  window.addEventListener('beforeunload', (e) => {
    if (DL.unsaved) {
      e.preventDefault();
      e.returnValue = true;
    }
  });
  DL.workspace = workspace;
})(window.DL);
