// Optional README tooling. Serve the project on port 4173 before running.
const { chromium } = require('playwright');
const path = require('node:path');

const views = [
  { name: 'home', route: '', end: '.home-demo' },
  { name: 'lesson', route: 'learn/syncopation', end: '.exhibit + .exhibit' },
  { name: 'library', route: 'library', end: '.beat-card', padding: 12 },
  { name: 'beat', route: 'beat/funky-drummer', end: '.beat-page > ul', padding: 14 },
  { name: 'sandbox', route: 'sandbox', end: '.tool-menu' },
  { name: 'practice', route: 'practice/10', end: '.practice-card' },
  { name: 'fm1', route: 'beat/house', end: '.player' },
];

async function capture(browser, colorScheme, { name, route, end, padding = 24 }) {
  // Fresh storage for every image, including lesson progress and FM1 mode.
  const page = await browser.newPage({
    viewport: { width: 1200, height: 2000 }, deviceScaleFactor: 2,
    colorScheme, reducedMotion: 'reduce',
  });
  await page.goto('http://127.0.0.1:4173/#/' + route);
  await page.locator('input[name="theme"][value="' + colorScheme + '"]').check();
  if (name === 'sandbox') await page.getByLabel('Start from a classic beat').selectOption('techno');
  if (name === 'fm1') {
    await page.locator('.visual-toggle').click();
    await page.locator('#machine').selectOption('sloop');
    await page.locator('.dv-lane').first().waitFor();
    await page.locator('.toast.show').waitFor({ state: 'hidden' });
  }
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.fonts.ready);
  const box = await page.locator(end).first().boundingBox();
  if (!box || box.y + box.height + padding > page.viewportSize().height)
    throw new Error('Missing or clipped screenshot target for ' + name);
  const top = name === 'fm1' ? Math.floor(box.y) - 24 : 0;
  const file = name + '-' + colorScheme + '.png';
  await page.screenshot({
    path: path.join(__dirname, 'img', file),
    clip: { x: 0, y: top, width: 1200, height: Math.ceil(box.y + box.height) + padding - top },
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
