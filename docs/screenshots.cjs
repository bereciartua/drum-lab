// Optional README tooling. Serve the project on port 4173 before running.
const { chromium } = require('playwright');
const path = require('node:path');

const views = [
  { name: 'home', route: '', end: '.home-demo' },
  { name: 'lesson', route: 'learn/syncopation', end: '.exhibit + .exhibit' },
  { name: 'feedback', route: 'learn/syncopation', end: '.player:has(.challenge)', crop: true },
  { name: 'library', route: 'library', end: '.beat-card', padding: 12 },
  { name: 'beat', route: 'beat/funky-drummer', end: '.beat-page > ul', padding: 14 },
  { name: 'loop', route: 'beat/amen', end: '.player', crop: true },
  { name: 'sandbox', route: 'sandbox', end: '.tool-menu' },
  { name: 'practice', route: 'practice/10', end: '.practice-card' },
  { name: 'timing', route: 'practice/9', end: '.tap-chart', crop: true },
  { name: 'fm1', route: 'beat/house', end: '.player', crop: true },
];

async function capture(browser, colorScheme, { name, route, end, crop, padding = 24 }) {
  // Fresh storage for every image, including lesson progress and FM1 mode.
  const page = await browser.newPage({
    viewport: { width: 1200, height: 2000 }, deviceScaleFactor: 2,
    colorScheme, reducedMotion: 'reduce',
  });
  await page.goto('http://127.0.0.1:4173/#/' + route);
  await page.locator('input[name="theme"][value="' + colorScheme + '"]').check();
  const button = (name) => page.getByRole('button', { name, exact: true });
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
        while (DL.audio.ctx.currentTime < zero + ms / 1000) await new Promise((resolve) => setTimeout(resolve, 4));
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
  await page.evaluate(() => document.fonts.ready);
  if (crop) await page.locator(end).first().evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const box = await page.locator(end).first().boundingBox();
  if (!box || box.y < (crop ? padding : 0) || box.y + box.height + padding > page.viewportSize().height)
    throw new Error('Missing or clipped screenshot target for ' + name);
  const top = crop ? Math.floor(box.y) - padding : 0;
  const left = name === 'feedback' ? Math.floor(box.x) - padding : 0;
  const file = name + '-' + colorScheme + '.png';
  await page.screenshot({
    path: path.join(__dirname, 'img', file),
    clip: {
      x: left, y: top, width: left ? Math.ceil(box.width) + 2 * padding : 1200,
      height: Math.ceil(box.y + box.height) + padding - top,
    },
  });
  console.log(file);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    for (const theme of ['light', 'dark']) {
      for (const view of views) await capture(browser, theme, view);
    }
  } finally {
    await browser.close();
  }
})();
