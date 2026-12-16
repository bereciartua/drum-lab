/* Extra browser checks use a separate, empty store so they can verify a full audio restore. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
module.exports = async function studio(browser, url) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 980 } });
  const errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.stack);
  });
  page.setDefaultTimeout(6000);
  const loc = (s) => page.locator(s);
  const button = (name) => page.getByRole('button', { name, exact: true });
  const field = (name) => page.getByLabel(name, { exact: true });
  const project = () => page.evaluate(() => DL.store.get('project', null));
  async function tool(name, part) {
    if (await loc('.tool-back').isVisible()) await loc('.tool-back').click();
    await loc('.tool-link').filter({ hasText: name }).click();
    if (part) await loc('.tool-stage .task-choice:visible').filter({ hasText: part }).click();
  }
  const checkLayout = async () => {
    for (const width of [390, 320, 1200]) {
      await page.setViewportSize({ width, height: 900 });
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'Overflow at ' + width,
      );
    }
  };
  await page.goto(url + '#/sandbox');
  await field('Start from a classic beat').selectOption('basic-rock');
  await tool('Edit beat', 'Velocity');
  const kick = field('Kick velocity, bar 1, step 1');
  assert.equal(await kick.inputValue(), '100');
  await kick.press('ArrowUp');
  assert.equal((await project()).sections.A.hits['kick:0'].velocity, 101);
  const box = await kick.boundingBox();
  const at = (f) => page.mouse.move(box.x + box.width / 2, box.y + box.height * f);
  await at(0.2);
  await page.mouse.down();
  await at(0.65);
  await page.mouse.up();
  assert(+(await kick.inputValue()) < 60);
  await kick.press('ArrowRight');
  await page.keyboard.press('End');
  assert.equal((await project()).sections.A.hits['kick:1'].velocity, 127);
  await button('Reset velocities').click();
  assert.equal(await kick.inputValue(), '100');
  await button('Undo').click();
  assert.equal((await project()).sections.A.hits['kick:1'].velocity, 127);
  await button('Redo').click();
  await checkLayout();
  await tool('Arrange a song');
  await button('B').click();
  await button('Song builder').click();
  await button('Start sequence').click();
  await field('Song section').selectOption('B');
  await field('Section label').selectOption('Fill');
  await button('Append').click();
  const first = loc('.block-handle').first(),
    last = loc('.block-handle').last();
  await first.dragTo(last);
  assert.equal((await project()).song, 'BA');
  await first.press('ArrowRight');
  assert.equal((await project()).song, 'AB');
  await button('Play song').click();
  await page.waitForSelector('.song-loop.playing');
  await page.waitForFunction(
    () => document.querySelector('.song-loop.playing').style.getPropertyValue('--cursor') !== '0%',
  );
  await button('Stop song').click();
  assert.equal(await loc('.song-loop.playing').count(), 0);
  await checkLayout();
  await page.reload();
  await tool('Arrange a song', 'Song builder');
  assert.match(await last.innerText(), /Fill/);
  console.log('Velocity drag, keyboard adjustments, undo, timeline labels, reordering and playhead passed');

  const wav = Buffer.from(
    await page.evaluate(async () => {
      const p = DL.model.fromDef({
        bpm: 120,
        tracks: { kick: 'x... .... x... ....', snare: '.... x... .... x...', chh: '..x. ..x. ..x. ..x.' },
      });
      const data = new Uint8Array(await DL.io.render([p]));
      let bytes = '';
      for (let i = 0; i < data.length; i += 16384)
        bytes += String.fromCharCode(...data.subarray(i, i + 16384));
      return btoa(bytes);
    }),
    'base64',
  );
  const clip = { name: 'Studio loop.wav', mimeType: 'audio/wav', buffer: wav };
  await tool('Mixer', 'Samples');
  await field('Import sample').setInputFiles(clip);
  await field('Sample end (ms)').fill('160');
  await field('Sample name').fill('My kick');
  await button('Save and assign').click();
  await button('Assign saved sample').waitFor();
  const key = (await project()).sections.B.mix.kick.sample;
  assert.equal(await page.evaluate((k) => DL.samples.bank.get(k).buffer.duration, key), 0.16);
  await checkLayout();
  await page.reload();
  await page.evaluate(() => DL.samples.ready);
  assert.equal(await page.evaluate((k) => DL.samples.bank.get(k).name, key), 'My kick');
  // A single trimmed sample ends before the corresponding built-in kick.
  const tail = await page.evaluate(async (key) => {
    const p = DL.model.fromDef({
      bpm: 120,
      tracks: { kick: 'x... .... .... ....' },
      mix: { kick: { sample: key } },
    });
    const bytes = new Uint8Array(await DL.io.render([p]));
    return [bytes.slice(44, 18000).some(Boolean), bytes.slice(44 + 44100).some(Boolean)];
  }, key);
  assert.deepEqual(tail, [true, false]);
  await tool('My beats', 'Backups');
  const download = page.waitForEvent('download');
  await button('Download backup').click();
  const backup = fs.readFileSync(await (await download).path());
  assert.equal(JSON.parse(backup).samples[0].key, key);
  await page.evaluate((k) => DL.samples.remove(k), key);
  await page.reload();
  await tool('My beats', 'Backups');
  page.once('dialog', (d) => d.accept());
  await field('Restore backup').setInputFiles({
    name: 'drum-lab.json',
    mimeType: 'application/json',
    buffer: backup,
  });
  await page.waitForFunction((k) => DL.samples.bank.has(k), key);
  await tool('Mixer', 'Samples');
  await button('Use kit sound').click();
  assert.equal((await project()).sections.B.mix.kick.sample, undefined);
  console.log('Sample trim, assignment, local persistence, WAV output, backup and restore passed');

  await tool('My beats', 'Transcribe audio');
  await button('Try demo loop').click();
  await button('Use in this section').waitFor();
  assert.equal(await field('Detected BPM').inputValue(), '120');
  await field('Detected bars').selectOption('2');
  assert.equal(await button('Use in this section').isDisabled(), true);
  await field('Import drum loop').setInputFiles(clip);
  await page.getByText('Studio loop', { exact: true }).waitFor();
  assert.equal(await field('Detected BPM').inputValue(), '120');
  assert.equal(await field('Detected bars').inputValue(), '1');
  assert((await loc('.clip-marks i').count()) >= 6);
  await checkLayout();
  await button('Play detected beat').click();
  await page.waitForSelector('.clip-row .now');
  await button('Stop detected beat').click();
  const hit = button('Kick, bar 1, step 3');
  await hit.click();
  assert.equal(await hit.getAttribute('aria-pressed'), 'true');
  await button('Use in this section').click();
  assert.equal((await project()).sections.B.name, 'Studio loop');
  assert.equal((await project()).sections.B.tracks.kick[2], 'x');
  await button('Undo').click();
  assert.equal((await project()).sections.B.name, 'Basic rock beat');
  console.log('Audio decoding, tempo estimate, editable hit preview and section import passed');

  await page.goto(url + '#/practice/poly');
  await button('5 against 4').click();
  assert.equal(await loc('.poly-rings g').count(), 9);
  await field('Outer sound').selectOption('clap');
  await button('Mute inner ring').click();
  await button('Play rhythm').click();
  await page.waitForSelector('.poly-rings .lit');
  assert(await page.evaluate(() => DL.transport.source.pattern.mutes.kick));
  await button('Stop').first().click();
  await button('Mute inner ring').click();
  await button('3 against 2').click();
  await button('Start exercise').click();
  await page.waitForFunction(() => DL.transport.source?.playTime != null);
  await page.evaluate(async () => {
    const src = DL.transport.source;
    const seconds = (src.pattern.beats * 60) / src.pattern.bpm;
    const start = src.playTime + seconds;
    for (let i = 0; i < 3; i++) {
      while (DL.audio.ctx.currentTime < start + (i * seconds) / 3) await new Promise((r) => setTimeout(r, 4));
      document.querySelector('.poly-pad').click();
    }
  });
  await page.waitForSelector('.poly-feedback .offset-row');
  assert.match(await loc('.poly-instructions').textContent(), /Matched!/);
  assert(await page.evaluate(() => DL.store.get('practice', {})['poly:3:2']));
  await checkLayout();
  await page.goto(url + '#/progress');
  await page.getByText('Polyrhythms matched').waitFor();
  assert.deepEqual(errors, []);
  console.log('Polyrhythm presets, independent drums, muted ring and timed exercise passed');
  await page.close();
};
