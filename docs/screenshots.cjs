// Optional README tooling. Serve the project on port 4173 before running.
const { chromium } = require('playwright');
const path = require('node:path');

const views = [
  { name: 'home', route: '', end: '.home-demo' },
  { name: 'lesson', route: 'learn/syncopation', end: '.exhibit + .exhibit' },
  { name: 'feedback', route: 'learn/syncopation', end: '.player:has(.challenge)', crop: true },
  { name: 'progress', route: 'progress', end: '.dashboard' },
  { name: 'library', route: 'library', end: '.beat-card', padding: 12 },
  { name: 'rebuild', route: 'practice/beat/funky-drummer/snare', end: '.practice-card' },
  { name: 'mobile', route: 'beat/amen', width: 390, end: '.player-tools', padding: 10 },
  { name: 'display', route: 'beat/amen', width: 390, end: '.key-guide', padding: 0 },
  { name: 'beat', route: 'beat/funky-drummer', end: '.beat-page > ul', padding: 14 },
  { name: 'loop', route: 'beat/amen', end: '.player', crop: true },
  { name: 'sandbox', route: 'sandbox', end: '.tool-menu' },
  ...['velocity', 'timeline', 'samples', 'transcription'].map((name) => ({
    name,
    route: 'sandbox',
    end: '.tool-stage',
    crop: true,
    padding: 16,
  })),
  { name: 'polyrhythm', route: 'practice/poly', end: '.poly-stage' },
  { name: 'practice', route: 'practice/10', end: '.practice-card' },
  { name: 'timing', route: 'practice/9', end: '.tap-chart', crop: true },
  { name: 'fm1', route: 'beat/house', end: '.player', crop: true },
];

async function capture(browser, colorScheme, { name, route, end, crop, padding = 24, width = 1200 }) {
  // Fresh storage for every image, including lesson progress and FM1 mode.
  const page = await browser.newPage({
    viewport: { width, height: name === 'display' ? 920 : 2000 },
    deviceScaleFactor: 2,
    colorScheme,
    reducedMotion: 'reduce',
  });
  await page.goto('http://127.0.0.1:4173/#/' + route);
  await page.locator('input[name="theme"][value="' + colorScheme + '"]').check();
  const button = (name) => page.getByRole('button', { name, exact: true });
  const tool = async (group, tab) => {
    await page.locator('.tool-link').filter({ hasText: group }).click();
    await page.locator('.tool-stage .task-choice:visible').filter({ hasText: tab }).click();
  };
  if (name === 'velocity') {
    await page.getByLabel('Start from a classic beat').selectOption('funk-16');
    await tool('Edit beat', 'Velocity');
    await page.getByLabel('Edit drum').selectOption('chh');
    await page.locator('.velocity-strip input').evaluateAll((inputs) => {
      const levels = [118, 52, 80, 38, 104, 55, 88, 45, 124, 64, 82, 36, 102, 68, 94, 56];
      inputs.forEach((input, i) => {
        input.value = levels[i];
        input.dispatchEvent(new Event('input'));
      });
    });
  }
  if (name === 'timeline') {
    await page.evaluate(() => {
      const sections = {};
      for (const [i, key] of [...'ABCD'].entries()) {
        const beat = DL.PATTERN_MAP[['basic-rock', 'rock-push', 'pop-rock', 'funk-16'][i]];
        sections[key] = {
          ...beat,
          name: ['Kick & hats', 'Backbeat', 'Open groove', 'Snare pickup'][i],
          bpm: 110,
        };
      }
      DL.store.set('project', { v: 1, sections, active: 'A', song: 'ABBCCD', arrange: true });
      DL.route();
    });
    await tool('Arrange a song', 'Song builder');
  }
  if (name === 'samples' || name === 'transcription') {
    // Render the demonstration audio from the built-in synth, then import the WAV.
    const sample = name === 'samples';
    const bytes = await page.evaluate(async (sample) => {
      const tracks = sample
        ? { snare: '.... x... .... ....' }
        : { kick: 'x... .... x..x ....', snare: '.... x... .... x...', chh: '..x. ..x. ..x. ..x.' };
      const wave = new Uint8Array(await DL.io.render([DL.model.fromDef({ bpm: 120, tracks })]));
      let data = '';
      for (let i = 0; i < wave.length; i += 16384)
        data += String.fromCharCode(...wave.subarray(i, i + 16384));
      return btoa(data);
    }, sample);
    if (sample) {
      await tool('Mixer', 'Samples');
      await page.getByLabel('Sample drum').selectOption('snare');
    } else await tool('My beats', 'Transcribe audio');
    await page.getByLabel(sample ? 'Import sample' : 'Import drum loop', { exact: true }).setInputFiles({
      name: sample ? 'Studio snare.wav' : 'Backbeat loop.wav',
      mimeType: 'audio/wav',
      buffer: Buffer.from(bytes, 'base64'),
    });
    if (sample) {
      await page.getByLabel('Sample start (ms)').fill('495');
      await page.getByLabel('Sample end (ms)').fill('865');
    } else await button('Use in this section').waitFor();
  }
  if (name === 'progress') {
    // Example progress in this isolated screenshot context only.
    await page.evaluate(() => {
      DL.store.set('progress', {
        done: { hats: true },
        challenges: {
          'pulse:extra': true,
          'grid:9': true,
          'three-voices:5': true,
          'kick:7': true,
          'rock:extra': true,
          'funk-breaks:extra': true,
          'kick-sweep:1': true,
          'beat:basic-rock:all': true,
          'beat:funky-drummer:kick': true,
        },
        mastered: { pulse: true, grid: true, rock: true },
        review: { dynamics: true },
        favorites: { 'basic-rock': true, 'funky-drummer': true, house: true },
      });
      DL.store.set('practice', { 0: true, 1: true, 3: true, 4: true });
      DL.route();
    });
  }
  if (name === 'library' || name === 'rebuild') await page.locator('.favorite').first().click();
  if (name === 'display') {
    await page.locator('#view').evaluate((el) => el.focus({ preventScroll: true }));
    await page.keyboard.press('?');
    await page.getByLabel('Show one beat per page when zoomed').check();
    await page.getByLabel('Use alternate beat colors').check();
  }
  if (name === 'feedback') {
    const exercise = page.locator(end);
    const rim = (s) => exercise.locator('.cell[data-t=rim][data-s="' + s + '"]');
    for (const s of [0, 4, 6, 8, 11]) await rim(s).click();
    await exercise.getByRole('button', { name: 'Ghost', exact: true }).click();
    await rim(14).click();
    await button('Check my beat').click();
  }
  if (name === 'loop') {
    await page.getByLabel('Bar to visualize').selectOption('3');
    await button('Loop this bar').click();
    await button('Loop & speed').click();
    await button('75%').click();
  }
  if (name === 'timing') {
    // Play a round with an early, a missed and an extra tap through the real pad.
    await page.getByLabel('Tap rhythm', { exact: true }).selectOption('0');
    await button('Listen then repeat').click();
    await page.waitForFunction(() => DL.transport.source?.playTime != null);
    await page.evaluate(async () => {
      const zero = DL.transport.source.playTime + 240 / 90;
      const pad = document.querySelector('.tap-pad');
      for (const ms of [36, 930, 1800, 2350]) {
        while (DL.audio.ctx.currentTime < zero + ms / 1000)
          await new Promise((resolve) => setTimeout(resolve, 4));
        pad.click();
      }
    });
    await page.waitForSelector('.tap-chart');
  }
  if (name === 'sandbox') await page.getByLabel('Start from a classic beat').selectOption('techno');
  if (name === 'fm1') {
    await page.locator('.visual-toggle').click();
    await page.locator('#machine').selectOption('sloop');
    await page.locator('.dv-lane').first().waitFor();
    await page.locator('.toast.show').waitFor({ state: 'hidden' });
  }
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.activeElement.blur());
  await page.evaluate(() => document.fonts.ready);
  if (crop)
    await page
      .locator(end)
      .first()
      .evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const box = await page.locator(end).first().boundingBox();
  if (!box || box.y < (crop ? padding : 0) || box.y + box.height + padding > page.viewportSize().height)
    throw new Error('Missing or clipped screenshot target for ' + name);
  const top = crop ? Math.floor(box.y) - padding : 0;
  const left = name === 'feedback' || end === '.tool-stage' ? Math.floor(box.x) - padding : 0;
  const file = name + '-' + colorScheme + '.png';
  await page.screenshot({
    path: path.join(__dirname, 'img', file),
    clip: {
      x: left,
      y: top,
      width: left ? Math.ceil(box.width) + 2 * padding : width,
      height: name === 'display' ? page.viewportSize().height : Math.ceil(box.y + box.height) + padding - top,
    },
  });
  console.log(file);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    for (const theme of ['light', 'dark']) {
      for (const view of views)
        if (process.argv.length === 2 || process.argv.slice(2).includes(view.name))
          await capture(browser, theme, view);
    }
  } finally {
    await browser.close();
  }
})();
