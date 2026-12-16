/* Optional integration suite. Run with Playwright and Chromium available. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs');
const server = http.createServer((req, res) => {
  const file = req.url.split('?')[0].slice(1) || 'index.html';
  const types = {
    '.js': 'text/javascript',
    '.html': 'text/html',
    '.png': 'image/png',
    '.css': 'text/css',
    '.woff2': 'font/woff2',
    '.webmanifest': 'application/manifest+json',
  };
  const type = types[path.extname(file)];
  if (!type || !/^(js\/|css\/|fonts\/)?[\w.-]+$/.test(file)) {
    res.writeHead(404);
    res.end();
    return;
  }
  fs.readFile(path.join(__dirname, '..', file), (err, body) => {
    res.writeHead(err ? 404 : 200, { 'Content-Type': type });
    res.end(body);
  });
});
async function test(browser) {
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.stack);
  });
  if (process.env.DRUM_TEST_FILE === '1') {
    await page.goto(
      require('node:url').pathToFileURL(path.join(__dirname, '..', 'index.html')).href + '#/beat/house',
    );
    await page.waitForSelector('.beat-page .player');
    assert.equal(await page.evaluate(() => DL.PATTERNS.length), 58);
    console.log('Local file startup passed');
  }
  const go = async (path) => {
    await page.goto(url + '#/' + path);
    await page.waitForSelector('main h1');
    await page.waitForTimeout(50);
  };
  const loc = (s) => page.locator(s).first();
  const btn = (name) => page.getByRole('button', { name, exact: true }).first();
  const tool = async (name, part) => {
    if (await loc('.tool-back').isVisible()) await loc('.tool-back').click();
    await page.locator('.tool-link').filter({ hasText: name }).click();
    if (part) await page.locator('.tool-stage .task-choice:visible').filter({ hasText: part }).first().click();
  };
  const open = async (name) => {
    const el = page.locator('summary').filter({ hasText: name }).first();
    if (!(await el.evaluate((s) => s.parentElement.open))) await el.click();
  };
  const cell = (id, s) => loc('[data-t="' + id + '"][data-s="' + s + '"]');
  const storage = (key) => page.evaluate((k) => DL.store.get(k, null), key);
  const theme = (name) => page.getByRole('radio', { name, exact: true });
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.emulateMedia({ colorScheme: 'light' });
  await go('');
  assert(await theme('System').isChecked());
  const light = await background();
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForFunction(() => getComputedStyle(document.documentElement).colorScheme === 'dark');
  const dark = await background();
  assert.notEqual(light, dark);
  await theme('Light').check();
  assert.equal(await background(), light);
  await page.reload();
  assert(await theme('Light').isChecked());
  assert.equal(await background(), light);
  await page.emulateMedia({ colorScheme: 'light' });
  await theme('Dark').check();
  assert.equal(await background(), dark);
  await theme('Dark').press('ArrowLeft');
  assert(await theme('System').isChecked());
  assert.equal(await background(), light);
  console.log('System theme, manual overrides, persistence and keyboard selection passed');
  assert.equal(await loc('.github').getAttribute('href'), 'https://github.com/bereciartua/drum-lab');
  await btn('Visuals').click();
  const choices = page.getByLabel('Choose a beat');
  assert.equal(await choices.locator('option').count(), 58);
  // Compare every ring and stack with its source, including odd meters and multi-bar studies.
  const mismatches = await choices.evaluate((select) => {
    const failures = [];
    for (const def of DL.PATTERNS) {
      select.value = def.id;
      select.dispatchEvent(new Event('change'));
      const p = DL.model.fromDef(def);
      const n = p.spb * p.beats;
      const bars = document.querySelector('.hit-heading select');
      for (let bar = 0; bar < p.bars; bar++) {
        bars.value = bar;
        bars.dispatchEvent(new Event('change'));
        const columns = document.querySelectorAll('.hit-step');
        const tracks = Object.entries(p.tracks);
        const wrongRing = tracks.some(([id, hits]) => {
          const cells = document.querySelectorAll('[data-ring="' + id + '"] .slice');
          return cells.length !== n || [...cells].some((cell, i) => !cell.classList.contains('l' + hits[bar * n + i]));
        });
        const wrongStack = columns.length !== n || [...columns].some((column, i) =>
          column.querySelectorAll('i').length !== tracks.filter(([, hits]) => hits[bar * n + i]).length);
        if (wrongRing || wrongStack) failures.push([def.id, bar]);
      }
    }
    return failures;
  });
  assert.deepEqual(mismatches, []);
  await btn('Play rhythm wheel').click();
  await choices.selectOption('amen');
  await page.waitForSelector('.playhead[visibility=visible]');
  await theme('Dark').check();
  assert.equal(await choices.inputValue(), 'amen');
  assert(await btn('Stop rhythm wheel').isVisible());
  await theme('System').check();
  assert(await page.getByLabel('Bar to visualize').isDisabled());
  await btn('Stop rhythm wheel').click();
  await page.getByLabel('Bar to visualize').selectOption('3');
  await loc('.hit-step').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  assert.match(await loc('.hit-detail .selected').textContent(), /^Step 2/);
  await go('about');
  await loc('[data-mute=chh]').click();
  assert.equal(await page.locator('[data-ring=chh].muted').count(), 1);
  assert.equal(await loc('.hit-step').getAttribute('aria-label'), 'Step 1, Kick');
  await cell('kick', 0).click();
  assert.equal(await loc('.hit-step').getAttribute('aria-label'), 'Step 1, Rest');
  await btn('Listen & explore').click();
  await page.getByLabel('Solo drum').selectOption('snare');
  assert.equal(await page.locator('.wheel-ring:not(.muted)').count(), 1);
  console.log('Library wheels and hit charts, playback, keyboard, editing, mute and solo passed');
  await go('beat/amen');
  await page.getByLabel('Bar to visualize').selectOption('3');
  await btn('Loop this bar').click();
  await btn('Loop & speed').click();
  await btn('75%').click();
  assert.equal(await loc('.rate-options output').innerText(), '102 BPM');
  assert.equal(await page.getByLabel('Tempo in beats per minute').inputValue(), '136');
  assert.equal(await page.locator('[data-t=kick]:not([data-outside])').count(), 16);
  await btn('Play rhythm wheel').click();
  await page.waitForFunction(() => DL.transport.source?.nowStep >= 48);
  assert.equal(await page.getByLabel('Bar to visualize').inputValue(), '3');
  await page.getByLabel('Loop', { exact: true }).selectOption('custom');
  await page.getByLabel('Through step').fill('50');
  await page.getByLabel('Through step').press('Tab');
  await page.waitForFunction(() => DL.transport.source?.loopRange?.end === 50);
  await page.waitForFunction(() => DL.transport.source?.nowStep === 49);
  await page.waitForFunction(() => DL.transport.source?.nowStep === 48);
  await btn('Stop rhythm wheel').click();
  await page.getByLabel('Loop', { exact: true }).selectOption('full');
  assert.equal(await page.locator('.cell[data-outside]').count(), 0);
  await go('beat/son-clave-23');
  assert.deepEqual(await page.locator('.group-guide b').allTextContents(), ['2', '3']);
  await go('beat/seven-eight');
  assert.deepEqual(await page.locator('.group-guide b').allTextContents(), ['2', '2', '3']);
  await go('beat/bell-12-8');
  await btn('Groups').click();
  await page.getByLabel('Grouping').selectOption('3v2');
  assert.equal(await page.locator('.group-guide').count(), 2);
  assert.deepEqual(await page.locator('.group-guide b').allTextContents(), ['1', '2', '3', '1', '2']);
  await page.getByLabel('Grouping').selectOption('track-kick');
  assert.deepEqual(await page.locator('.group-guide b').allTextContents(), ['6', '6']);
  await cell('kick', 3).click();
  assert.deepEqual(await page.locator('.group-guide b').allTextContents(), ['3', '3', '6']);
  console.log('Bar and step loops, playback speed, clave, odd meters, polyrhythms and live spacing passed');
  await page.setViewportSize({ width: 375, height: 812 });
  await go('learn/syncopation');
  const exercise = page.locator('.player:has(.challenge)');
  const rim = (s) => exercise.locator('.cell[data-t=rim][data-s="' + s + '"]');
  assert.deepEqual(await exercise.locator('.group-guide b:visible').allTextContents(), ['3', '3', '2']);
  for (const s of [0, 4, 6]) await rim(s).click();
  await exercise.getByRole('button', { name: 'Next steps' }).click();
  for (const s of [8, 11]) await rim(s).click();
  await exercise.getByRole('button', { name: 'Ghost', exact: true }).click();
  await rim(14).click();
  await btn('Check my beat').click();
  assert.equal(await rim(3).getAttribute('data-error'), 'missing');
  assert.equal(await rim(4).getAttribute('data-error'), 'extra');
  assert.equal(await rim(14).getAttribute('data-error'), 'level');
  assert(await rim(3).isVisible());
  await btn('Previous mistake').click();
  assert(await rim(14).isVisible());
  await exercise.locator('.error-detail').click();
  assert(await rim(14).evaluate((c) => document.activeElement === c));
  await exercise.getByRole('button', { name: 'Normal', exact: true }).click();
  await rim(14).click();
  await rim(14).click();
  assert.equal(await exercise.locator('.cell[data-error]').count(), 2);
  await btn('Next mistake').click();
  await rim(3).click();
  await rim(4).click();
  assert.equal(await exercise.locator('.cell[data-error]').count(), 0);
  await btn('Check my beat').click();
  assert(await exercise.locator('.challenge.solved').isVisible());
  console.log('Paged exercise review and corrections passed');
  await go('sandbox');
  assert.equal(await page.locator('.tool-link:visible').count(), 6);
  assert.equal(await page.locator('.task-page:visible').count(), 0);
  await btn('Guide me').click();
  for (const [id, n] of [
    ['kick', 2],
    ['snare', 2],
    ['chh', 8],
  ]) {
    for (let i = 0; i < n; i++) await loc('.suggest-hit[data-t=' + id + ']:visible').click();
  }
  assert.match(await loc('.coach').textContent(), /Your beat is ready/);
  await btn('Play beat').click();
  assert.equal(await loc('.coach').isVisible(), false);
  await loc('.play').click();
  await btn('How to play').click();
  assert.equal(await loc('.player-guide').isVisible(), true);
  await page.keyboard.press('Escape');
  assert.equal(await loc('.player-guide').isVisible(), false);
  await tool('Edit beat', 'One hit');
  await cell('snare', 4).click();
  assert.match(await cell('snare', 4).getAttribute('class'), /l2/);
  assert.equal(await loc('.inspect-hit').getAttribute('data-t'), 'snare');
  await page.getByLabel('Nudge (ms)').fill('15');
  assert.equal((await storage('project')).sections.A.hits['snare:4'].offset, 15);
  await cell('snare', 4).press('Escape');
  assert.equal(await loc('.tool-menu').isVisible(), true);
  await cell('snare', 4).click();
  assert.match(await cell('snare', 4).getAttribute('class'), /l0/);
  await page.setViewportSize({ width: 320, height: 844 });
  const problems = await page.evaluate(() => {
    const bad = [];
    for (const link of document.querySelectorAll('.tool-link')) {
      link.click();
      for (const tab of document.querySelectorAll('.tool-stage .tasks:not([hidden]) .task-choice')) {
        tab.click();
        const pages = document.querySelectorAll('.tool-stage .task-page:not([hidden])');
        if (
          pages.length !== 1 ||
          !pages[0].getClientRects().length ||
          document.documentElement.scrollWidth > innerWidth
        )
          bad.push([tab.textContent, document.documentElement.scrollWidth, pages.length]);
      }
      document.querySelector('.tool-back').click();
    }
    return bad;
  });
  assert.deepEqual(problems, []);
  await page.evaluate(() => localStorage.clear());
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.reload();
  await page.waitForSelector('.tool-menu');
  console.log('Guided first beat, help, single-hit selection and all tool panels passed');

  await page.locator('[aria-label="Beat name"]').fill('My original');
  await cell('kick', 2).click();
  await btn('Save beat').click();
  assert.equal((await storage('saved')).length, 1);
  await go('beat/house');
  await loc('#machine').selectOption('sloop');
  await open('Guided entry');
  await page.getByLabel('Memory test').check();
  await btn('Check white keys').click();
  assert.match(await loc('.recalling [role=status]').textContent(), /differ/);
  await page.getByLabel('Memory test').uncheck();
  await btn('Play / stop drum').click();
  await btn('Next drum / page').click();
  await btn('Open in sandbox').click();
  await page.waitForSelector('.tool-menu');
  assert.equal((await storage('recovery'))[0].sections.A.name, 'My original');
  assert.match(await loc('.dv-sum').textContent(), /HOUSE/);
  await cell('kick', 2).click();
  await page.reload();
  assert.match(await cell('kick', 2).getAttribute('class'), /l2/);
  page.once('dialog', (d) => d.accept());
  await tool('Edit beat', 'Beat settings');
  await loc('select[aria-label="Grid"]').selectOption('3');
  assert.equal((await storage('project')).sections.A.spb, 3);
  await btn('Undo').click();
  assert.equal((await storage('project')).sections.A.spb, 4);
  await btn('Redo').click();
  await btn('Undo').click();
  await tool('Arrange a song');
  await btn('B').click();
  await cell('kick', 3).click();
  await btn('A').click();
  assert.match(await cell('kick', 3).getAttribute('class'), /l0/);
  await tool('Edit beat', 'Beat settings');
  await btn('Duplicate bar').click();
  assert.equal((await storage('project')).sections.A.bars, 2);
  await btn('Drum rows').click();
  await btn('Shift right').click();
  await btn('Undo').click();
  await btn('Make a rhythm').click();
  await btn('Euclidean rhythm').click();
  assert.equal(await page.locator('[data-t=kick].l2').count(), 5);
  await tool('Mixer');
  await loc('[aria-label="Pan"]').press('ArrowRight');
  await tool('Play live');
  await btn('Record').click();
  await page.waitForTimeout(190);
  await btn('2 · Snare').click();
  await loc('.play').click();
  await tool('Export & share');
  const file = page.waitForEvent('download');
  await btn('Render WAV').click();
  const wav = fs.readFileSync(await (await file).path());
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
  assert(wav.slice(44).some(Boolean));
  console.log('Draft recovery, history, mixer, hardware guide and WAV passed');
  await go('learn/grid');
  await btn('Hint').click();
  await btn('Show answer').click();
  await btn('Check my beat').click();
  assert.equal((await storage('progress'))?.challenges?.['grid:9'], undefined);
  assert.match(await loc('.lesson-status').textContent(), /In progress/);
  await loc('.challenge').evaluate((c) => c.closest('.player').querySelector('.tools-right button').click());
  await loc('.challenge').evaluate((c) =>
    [2, 6, 10, 14].forEach((s) =>
      c
        .closest('.player')
        .querySelector('[data-t=chh][data-s="' + s + '"]')
        .click(),
    ),
  );
  await btn('Check my beat').click();
  assert.equal((await storage('progress')).challenges['grid:9'], true);
  await loc('.challenge').evaluate((c) => c.closest('.player').querySelector('.cell').click());
  assert.equal(await loc('.challenge-result').textContent(), '');
  await loc('.skip').focus();
  await page.keyboard.press('Enter');
  assert(page.url().endsWith('#/learn/grid'));
  // A fresh, unassisted pass is required for mastery.
  const resetGrid = () => exercise.getByRole('button', { name: 'Reset', exact: true }).click();
  const solveGrid = async () => {
    await exercise.evaluate((el) => {
      for (const i of [2, 6, 10, 14]) el.querySelector('[data-t=chh][data-s="' + i + '"]').click();
    });
    await btn('Check my beat').click();
  };
  await resetGrid();
  await btn('Hint').click();
  await solveGrid();
  await btn('Check my beat').click();
  assert.equal((await storage('progress')).mastered.grid, undefined);
  await resetGrid();
  await btn('Check my beat').click();
  await go('progress');
  assert(await loc('.dashboard-side a[href="#/learn/grid"]').isVisible());
  await go('learn/grid');
  await btn('Check my beat').click();
  await solveGrid();
  assert.equal((await storage('progress')).mastered.grid, undefined);
  await resetGrid();
  await solveGrid();
  assert.match(await loc('.lesson-status').textContent(), /Mastered/);
  await go('learn/pulse');
  await page.locator('.lesson-nav .primary').click();
  await go('progress');
  await page.reload();
  assert.equal((await storage('progress')).mastered.grid, true);
  assert.equal(await page.locator('.dashboard-side a[href="#/learn/grid"]').count(), 0);
  assert.equal(await loc('.recommendation a').getAttribute('href'), '#/learn/three-voices');
  await loc('.part-row summary').click();
  assert.match(await loc('.part-row li').textContent(), /Read/);
  assert.match(await page.locator('.part-row li').nth(1).textContent(), /Mastered/);
  console.log('Read, completed, review, assisted retries and independent mastery passed');
  await go('beat/basic-rock');
  await btn('Build this beat').click();
  await btn('Start').click();
  assert.equal(await page.locator('.cell.l2').count(), 2);
  await btn('Full beat').click();
  await loc('.play').click();
  await btn('Compare').click();
  await btn('B').click();
  await page.waitForFunction(() => document.querySelector('.player-name').textContent.includes('double kick'));
  await loc('[aria-label="Morph A → B (%)"]').press('End');
  await page.waitForFunction(() => document.querySelector('.player-name').textContent.includes('Blend'));
  await loc('[aria-label="Compare with"]').selectOption('house');
  await loc('[aria-label="Morph A → B (%)"]').press('ArrowRight');
  await btn('Blind test').click();
  assert.equal(await loc('.visuals').isVisible(), false);
  await btn('A').click();
  await loc('.play').click();
  await go('library');
  await loc('input[type=search]').fill('Waltz');
  assert.equal(await page.locator('.beat-card').count(), 1);
  await btn('Filters').click();
  await page.getByLabel('Tempo').selectOption('130+');
  assert.equal(await btn('Filters (1)').isVisible(), true);
  await btn('Clear all').click();
  assert.equal(await page.locator('.beat-card').count(), 58);
  await loc('.card-play').click();
  await page.waitForSelector('.mini-cursor.now');
  await loc('.card-play').click();
  assert.equal(await page.locator('.mini-cursor.now').count(), 0);
  console.log('Challenge, skip link, assembly, comparison and search passed');
  const star = page.getByRole('button', { name: 'Favorite Basic rock beat', exact: true });
  await star.click();
  await page.reload();
  await btn('Favorites (1)').click();
  assert.equal(await page.locator('.beat-card').count(), 1);
  await loc('input[type=search]').fill('Waltz');
  assert.equal(await page.locator('.beat-card').count(), 0);
  await loc('input[type=search]').fill('');
  await star.click();
  assert(await btn('Favorites (0)').evaluate((el) => document.activeElement === el));
  await btn('Clear all').click();
  await go('beat/basic-rock');
  await star.click();
  await loc('.practice-link').click();
  await page.waitForSelector('.practice-card .challenge');
  assert.equal(await page.getByLabel('Rebuild', { exact: true }).inputValue(), 'kick');
  const practiceBefore = await storage('practice');
  await btn('Loop & speed').click();
  await btn('50%').click();
  await btn('Hear the target').click();
  assert.equal(await page.evaluate(() => DL.transport.source.speed), 0.5);
  await btn('Stop').click();
  await btn('Show answer').click();
  await btn('Check my beat').click();
  assert.equal((await storage('progress')).challenges['beat:basic-rock:kick'], undefined);
  await btn('Reset').click();
  for (const s of [0, 8]) await cell('kick', s).click();
  await btn('Check my beat').click();
  assert.equal((await storage('progress')).challenges['beat:basic-rock:kick'], true);
  await page.getByLabel('Rebuild', { exact: true }).selectOption('all');
  await page.waitForURL('**/#/practice/beat/basic-rock/all');
  assert.equal(await page.locator('.cell:not(.l0)').count(), 0);
  await exercise.evaluate((el) => {
    for (const [drum, steps] of Object.entries(DL.model.fromDef(DL.PATTERN_MAP['basic-rock']).tracks))
      steps.forEach((v, i) => { if (v) el.querySelector('[data-t=' + drum + '][data-s="' + i + '"]').click(); });
  });
  await btn('Check my beat').click();
  assert.equal((await storage('progress')).challenges['beat:basic-rock:all'], true);
  assert.deepEqual(await storage('practice'), practiceBefore);
  await go('progress');
  assert.match(await loc('.dashboard').innerText(), /Full beat solved/);
  assert(await loc('.dashboard a[href="#/practice/beat/basic-rock/all"]').isVisible());
  await go('practice');
  await page.getByLabel('Practice a library beat').selectOption('amen');
  await page.waitForURL('**/#/practice/beat/amen');
  assert.equal(await page.locator('.cell[data-t=kick].l0').count(), 64);
  await page.getByLabel('Rebuild', { exact: true }).selectOption('snare');
  await page.waitForURL('**/#/practice/beat/amen/snare');
  assert.equal(await page.locator('.cell[data-t=snare].l0').count(), 64);
  assert(await page.locator('.cell[data-t=kick].l2').count());
  console.log('Favorites, filters, target speed and single-drum and full-beat practice passed');
  await go('sandbox');
  await page.evaluate(() => {
    window.sent = [];
    window.input = { id: '1', name: 'Test input' };
    const output = { id: '2', name: 'Test output', state: 'connected', send: (bytes) => window.sent.push(bytes) };
    navigator.requestMIDIAccess = async () => ({
      inputs: new Map([['1', window.input]]),
      outputs: new Map([['2', output]]),
    });
  });
  await tool('Play live', 'MIDI devices');
  await btn('Find MIDI devices').click();
  await loc('[aria-label="MIDI input"]').selectOption('1');
  await loc('[aria-label="MIDI output"]').selectOption('2');
  await page.getByLabel('Send clock and transport').check();
  await btn('Record MIDI').click();
  await page.waitForTimeout(250);
  await page.evaluate(() => window.input.onmidimessage({ data: [153, 56, 120] }));
  await loc('.play').click();
  const events = await page.evaluate(() => window.sent.map((e) => e[0]));
  for (const event of [250, 248, 153, 252]) assert(events.includes(event));
  assert((await storage('project')).sections.A.tracks.cowbell.includes('X'));
  await page.getByLabel('Follow MIDI tempo and transport').check();
  assert(!(await page.getByLabel('Send clock and transport').isChecked()));
  const incoming = await page.evaluate(() => {
    const send = (b, t) => window.input.onmidimessage({ data: [b], timeStamp: t });
    send(250, 0);
    for (let i = 0; i <= 24; i++) send(248, (500 * i) / 24);
    const tempo = DL.transport.source.externalTempo;
    send(252, 520);
    return [tempo, DL.transport.isPlaying()];
  });
  assert.deepEqual(incoming, [120, false]);
  assert.equal(await page.locator('.rate-options button:disabled').count(), 3);
  await page.getByLabel('Follow MIDI tempo and transport').uncheck();
  assert.equal(await page.locator('.rate-options button:disabled').count(), 0);
  await tool('Play live', 'Step sheets');
  await loc('[aria-label="Machine"]').selectOption('2');
  assert(await page.locator('.step-sheet').count());
  await tool('My beats', 'Backups');
  const down = page.waitForEvent('download');
  await btn('Download backup').click();
  const backup = fs.readFileSync(await (await down).path());
  await page.evaluate(() => DL.store.set('progress', { favorites: { house: true } }));
  const oldCount = (await storage('saved')).length;
  page.once('dialog', (d) => d.accept());
  await loc('[aria-label="Restore backup"]').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: backup,
  });
  await page.waitForFunction((n) => DL.store.get('saved', []).length > n, oldCount);
  const restored = await storage('progress');
  assert(restored.mastered.grid && restored.favorites.house && restored.favorites['basic-rock']);
  assert(restored.challenges['beat:basic-rock:all']);
  await tool('Export & share', 'Teacher tools');
  await page.evaluate(() => (navigator.clipboard.writeText = async (t) => (window.copied = t)));
  await page.evaluate(
    () => (window.print = () => (window.printed = document.querySelector('.worksheet').innerText)),
  );
  await loc('[aria-label="Hide track"]').selectOption('none');
  await btn('Print worksheet').click();
  assert.match(await page.evaluate(() => window.printed), /X/);
  await loc('[aria-label="Hide track"]').selectOption('all');
  await btn('Print worksheet').click();
  assert(!/X/.test(await page.evaluate(() => window.printed)));
  await btn('Copy exercise link').click();
  await page.waitForFunction(() => window.copied);
  await page.goto(await page.evaluate(() => window.copied));
  await page.waitForSelector('.practice-card .challenge');
  await btn('Show answer').click();
  await btn('Check my beat').click();
  assert.match(await loc('.challenge-result').innerText(), /Reset/);
  console.log('Simulated MIDI input, output, clock, backup restore and assignment passed');
  await go('sandbox');
  await page.locator('[aria-label="Beat name"]').fill('Storage error test');
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw Error('full');
    };
  });
  await btn('Save beat').click();
  assert.match(await loc('#toast').textContent(), /Could not save/);
  await theme('Dark').check();
  assert.equal(await background(), dark);
  assert.match(await loc('#toast').textContent(), /storage is unavailable/);
  await page.reload();
  assert(await theme('System').isChecked());
  await theme('Dark').check();
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.context().setOffline(true);
  await page.reload();
  await page.waitForSelector('.player');
  assert(await theme('Dark').isChecked());
  assert.equal(await background(), dark);
  await theme('System').check();
  await btn('Visuals').click();
  await page.waitForSelector('.rhythm-wheel svg');
  await btn('Loop & speed').click();
  await btn('50%').click();
  assert.equal(await loc('.rate-options [aria-pressed=true]').textContent(), '50%');
  assert(await page.evaluate(async () => (await document.fonts.load('16px Inter')).length > 0));
  await page.context().setOffline(false);
  console.log('Storage failure and offline reload passed');
  await page.setViewportSize({ width: 390, height: 844 });
  await go('beat/trap');
  assert.equal(await page.locator('[data-t=kick]:visible').count(), 8);
  assert.equal(await loc('.visuals').isVisible(), false);
  assert((await loc('.cell').boundingBox()).y < 844);
  assert((await loc('.cell').boundingBox()).height >= 44);
  await btn('Next steps').click();
  await cell('kick', 8).focus();
  await page.keyboard.press('ArrowLeft');
  assert(await cell('kick', 7).evaluate((el) => el === document.activeElement));
  await page.keyboard.press('End');
  assert(await cell('kick', 31).evaluate((el) => el === document.activeElement && el.tabIndex === 0));
  await page.keyboard.press('Home');
  assert(await cell('kick', 0).evaluate((el) => el === document.activeElement));
  await btn('Expand').click();
  assert(await loc('.site-head').evaluate((el) => el.inert));
  await page.keyboard.press('Escape');
  assert(await btn('Expand').evaluate((el) => el === document.activeElement));
  assert.equal(await loc('.site-head').evaluate((el) => el.inert), false);
  await go('beat/basic-rock');
  await page.keyboard.press('?');
  await page.getByLabel('Show one beat per page when zoomed').check();
  await page.getByLabel('Use alternate beat colors').check();
  await page.keyboard.press('Escape');
  await page.reload();
  assert.equal(await page.locator('[data-t=kick]:visible').count(), 4);
  assert(await loc('html').evaluate((el) => el.classList.contains('alternate-beats')));
  await page.keyboard.press('?');
  await page.getByLabel('Show one beat per page when zoomed').uncheck();
  await page.getByLabel('Use alternate beat colors').uncheck();
  await page.keyboard.press('Escape');
  await go('beat/trap');
  await btn('Listen & explore').click();
  await loc('select[aria-label="Visual aid"]').selectOption('Circle');
  assert.equal(await page.locator('.wheel svg').count(), 1);
  await loc('select[aria-label="Visual aid"]').selectOption('Notation');
  assert.equal(await page.locator('.score .staff svg').count(), 1);
  await loc('select[aria-label="Count subdivision"]').selectOption('3');
  await loc('select[aria-label="Metronome"]').selectOption('steps');
  await loc('.play').click();
  await page.waitForFunction(() => /trip|let/.test(document.querySelector('.count-live').textContent));
  await loc('.play').click();
  await go('sandbox');
  await tool('Edit beat', 'Beat settings');
  await loc('select[aria-label="Start from a classic beat"]').selectOption('trap');
  await loc('select[aria-label="Bars"]').selectOption('4');
  await tool('Export & share');
  assert(await btn('Download MIDI').isDisabled());
  await loc('#machine').selectOption('generic');
  assert(await btn('Download MIDI').isEnabled());
  await loc('#machine').selectOption('sloop');
  console.log('Phone paging, notation, circle and FM1 length limits passed');
  await page.setViewportSize({ width: 1280, height: 880 });
  await go('learn/kick-sweep');
  await loc('[aria-label="Language / Idioma"]').selectOption('es');
  await btn('Gráficos').click();
  assert.match(await loc('.hit-heading').textContent(), /Golpes por paso/);
  assert.match(await loc('.wheel-label').textContent(), /Bombo/);
  await loc('[aria-label="Barrido (ms)"]').press('ArrowRight');
  await btn('Pista').click();
  assert.match(await loc('.challenge-result').textContent(), /compás/);
  await btn('Comprobar').click();
  assert.match(await loc('.lesson-status').textContent(), /En curso/);
  assert(await loc('.error-review').isVisible());
  assert.match(await loc('.error-detail').textContent(), /Paso/);
  const failures = await page.evaluate(() => {
    const bad = [];
    for (const l of DL.LESSONS) {
      history.replaceState(null, '', '#/learn/' + l.id);
      DL.route();
      if (document.querySelector('main h1').textContent !== DL.course.spanish[l.index][0]) bad.push(l.id);
      const challenge = document.querySelector('.challenge');
      const buttons = challenge.querySelectorAll('button');
      buttons[2].click();
      buttons[1].click();
      if (!challenge.textContent.includes('Reinicia')) bad.push(l.id + ' grading');
    }
    return bad;
  });
  assert.deepEqual(failures, []);
  await loc('[aria-label="Language / Idioma"]').selectOption('en');
  await go('learn/snare-noise');
  const audio = await page.evaluate(async () => {
    const values = [];
    for (const d of DL.LESSONS.filter((l) => l.part === 'sound')) {
      const p = DL.model.fromDef(d.blocks[0].def);
      const { voice, param, min, max } = d.blocks[0].sound;
      for (const n of [min, max]) {
        p.mix[voice][param] = n;
        const data = new Uint8Array(await DL.io.render([p]));
        values.push(data.length > 44 && data.slice(44).some(Boolean));
      }
    }
    return values;
  });
  assert.equal(audio.filter(Boolean).length, 10);
  console.log('All Spanish lessons, answer grading and sound lab WAV renders passed');
  await go('beat/basic-rock');
  for (const layout of ['tr8s', 'volca', 'cycles']) {
    await loc('#machine').selectOption(layout);
    await page.waitForSelector('.machine-pads button');
    await btn('Memory test').click();
    await page.locator('.machine-pads button').first().click();
    await btn('Check keys').click();
    await btn('Next part / page').click();
    const download = page.waitForEvent('download');
    await btn('Download mapped MIDI').click();
    assert.match((await download).suggestedFilename(), /mid$/);
  }
  await loc('#machine').selectOption('generic');
  await go('sandbox');
  await tool('Edit beat', 'Beat settings');
  await loc('select[aria-label="Start from a classic beat"]').selectOption('basic-rock');
  await tool('Arrange a song');
  await btn('B').click();
  await btn('Song builder').click();
  await btn('Start sequence').click();
  await loc('[aria-label="Song section"]').selectOption('B');
  await btn('Append').click();
  assert.equal((await storage('project')).song, 'AB');
  await btn('Move left · loop 2').click();
  assert.equal((await storage('project')).song, 'BA');
  await tool('Play live');
  await btn('Performance mode').click();
  const stage = page.locator('dialog');
  await stage.getByRole('button', { name: 'Play', exact: true }).click();
  await page.waitForFunction(() => DL.transport.source?.playingSection === 'B');
  await stage.getByRole('button', { name: 'A', exact: true }).click();
  await stage.getByRole('button', { name: 'Mute Kick' }).click();
  await stage.getByRole('button', { name: 'Fill', exact: true }).click();
  await page.waitForFunction(() => DL.transport.source?.playingSection === 'A');
  assert(await page.evaluate(() => DL.transport.source.fill && DL.transport.source.pattern.mutes.kick));
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog', { state: 'detached' });
  assert.equal(await page.evaluate(() => DL.transport.isPlaying()), false);
  console.log('Device layouts, mapped downloads, song builder and queued performance passed');
  await go('practice/12');
  await btn('Call fill').click();
  await btn('Double and vary').click();
  assert.equal(await page.locator('[data-t=kick]').count(), 32);
  await go('practice/9');
  await open('MIDI practice');
  await page.evaluate(() => {
    window.practicePad = { id: '3', name: 'Practice pad' };
    navigator.requestMIDIAccess = async () => ({ inputs: new Map([['3', window.practicePad]]) });
  });
  await btn('Find practice pads').click();
  await loc('[aria-label="Practice MIDI input"]').selectOption('3');
  await loc('[aria-label="Tap rhythm"]').selectOption('0');
  await btn('Listen then repeat').click();
  await page.waitForFunction(() => DL.transport.source?.playTime != null);
  await page.evaluate(async () => {
    const first = DL.transport.source.playTime;
    const pad = document.querySelector('.tap-pad');
    for (const step of [0, 6, 8, 14]) {
      const t = first + ((4 + step / 4) * 60) / 90;
      while (DL.audio.ctx.currentTime < t) await new Promise((done) => setTimeout(done, 4));
      if (step === 8) window.practicePad.onmidimessage({ data: [153, 38, 100] });
      else pad.click();
    }
  });
  await page.waitForFunction(() => document.querySelector('.practice-card').textContent.includes('Matched!'));
  assert.equal(await page.locator('.tap-chart .target-dot').count(), 4);
  assert.equal(await page.locator('.tap-chart .tap-dot').count(), 4);
  assert.equal(await page.locator('.tap-chart .offset-track i').count(), 4);
  await loc('[aria-label="Tap rhythm"]').selectOption('1');
  assert.equal(await page.locator('.tap-chart').count(), 0);
  await btn('Listen then repeat').click();
  await page.waitForSelector('.tap-chart', { timeout: 8000 });
  assert.equal(await page.locator('.tap-chart .missed').count(), 5);
  assert.equal(await page.locator('.tap-chart .tap-dot').count(), 0);
  assert((await storage('practice'))[9]);
  console.log('Sloop fill exercise and real-time rhythm reproduction passed');
  await go('practice/13');
  await btn('Start from style').click();
  await page.waitForSelector('.tool-menu');
  assert.equal(await page.evaluate(() => window.practicePad.onmidimessage), null);
  await tool('Edit beat', 'Beat settings');
  await btn('Duplicate bar').click();
  await btn('Accent').click();
  await cell('snare', 30).click();
  await cell('snare', 31).click();
  await go('practice/13');
  const finished = page.waitForEvent('download');
  await btn('Export MIDI').click();
  assert.match((await finished).suggestedFilename(), /mid$/);
  assert((await storage('practice'))[13]);
  console.log('Final project from style selection through export passed');
  const renders = await page.evaluate(async () => {
    const p = DL.model.fromDef({
      bpm: 120,
      tracks: { kick: 'x...', chh: 'x.x.' },
      mix: { kick: { send: 0.8 } },
      bass: true,
    });
    p.mutes.kick = true;
    const muted = new Uint8Array(await DL.io.render([p], { stem: 'kick' }));
    const dry = new Uint8Array(await DL.io.render([p], { stem: 'kick', dry: true, audible: false }));
    const bass = new Uint8Array(await DL.io.render([p], { stem: 'bass' }));
    const wet = new Uint8Array(await DL.io.render([p], { stem: 'kick', audible: false }));
    const song = await DL.io.render([p, { ...p, bpm: 60 }], { repeats: 2 });
    return [
      muted.slice(44).some(Boolean),
      dry.slice(44).some(Boolean),
      bass.slice(44).some(Boolean),
      wet.some((v, i) => v !== dry[i]),
      song.byteLength,
    ];
  });
  assert.deepEqual(renders, [false, true, true, true, 44 + 44100 * 4 * 12]);
  console.log('Stem isolation, dry and wet audio and exact repeated song duration passed');
  const paths = await page.evaluate(() => [
    '',
    'library',
    'progress',
    'practice/poly',
    'sandbox',
    'about',
    ...DL.LESSONS.map((l) => 'learn/' + l.id),
    ...DL.PATTERNS.map((d) => 'beat/' + d.id),
    ...DL.PATTERNS.map((d) => 'practice/beat/' + d.id),
    ...Array.from({ length: 14 }, (_, i) => 'practice/' + i),
  ]);
  const overflow = [];
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    const bad = await page.evaluate(async (paths) => {
      const failures = [];
      for (const path of paths) {
        if (location.hash !== '#/' + path)
          await new Promise((done) => {
            window.addEventListener('hashchange', done, { once: true });
            location.hash = '#/' + path;
          });
        if (!document.querySelector('main h1') || document.documentElement.scrollWidth > innerWidth)
          failures.push([path, document.documentElement.scrollWidth]);
        for (const label of document.querySelectorAll('.ctl-name, .ctl output')) {
          if (label.clientHeight > parseFloat(getComputedStyle(label).lineHeight) + 1)
            failures.push([path, 'wrapped control', label.textContent]);
        }
        if (
          path.startsWith('beat/') &&
          !['How to play', 'Build this beat', 'Compare'].every((text) =>
            [...document.querySelectorAll('.player-extras .task-choice')].some((e) =>
              e.textContent.includes(text),
            ),
          )
        )
          failures.push([path, 'missing player tools']);
        if (path.startsWith('learn/') && !document.querySelector('.challenge'))
          failures.push([path, 'challenge missing']);
        if (path.startsWith('practice/beat/')) {
          const def = DL.PATTERN_MAP[path.split('/')[2]];
          const voice = document.querySelector('[aria-label="Rebuild"]').value;
          const original = DL.model.fromDef(def);
          for (const [drum, steps] of Object.entries(original.tracks)) {
            const cells = document.querySelectorAll('.cell[data-t=' + drum + ']');
            if (cells.length !== steps.length ||
                steps.some((v, i) => !cells[i].classList.contains('l' + (drum === voice ? 0 : v))))
              failures.push([path, drum, 'wrong exercise grid']);
          }
        }
      }
      return failures;
    }, paths);
    if (bad.length) overflow.push({ width, bad });
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(overflow, []);
  console.log(paths.length + ' pages passed at each of three viewport sizes');
  await require('./studio.cjs')(browser, url);
}
server.listen(0, '127.0.0.1', async () => {
  let browser;
  try {
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
      headless: true,
    });
    await test(browser);
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    await browser?.close();
    server.close();
  }
});
