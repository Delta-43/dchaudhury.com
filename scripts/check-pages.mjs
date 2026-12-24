// Checks every built page in a real browser, in each page colour:
// - axe-core accessibility rules for WCAG 2.0, 2.1 and 2.2 A and AA, at the top and at the end of the page
// - the drawing loads, without script errors, and nothing is wider than the window
// - no requests to any host other than the site itself (no third parties)
//
// Usage: node scripts/check-pages.mjs [base-url]   (default http://127.0.0.1:8787)
// Serve the built site first, for example with `pnpm exec wrangler dev`.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { chromium } from 'playwright';

const BASE = process.argv[2] ?? 'http://127.0.0.1:8787';
const DIST = new URL('../dist/', import.meta.url).pathname;
const AXE = readFileSync(new URL('../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

function pages(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return pages(path);
    if (!name.endsWith('.html')) return [];
    const route = `/${relative(DIST, path)}`.replace(/\.html$/, '').replace(/\/index$/, '/');
    return [route === '/404' ? '/this-page-does-not-exist' : route];
  });
}

const routes = pages(DIST).sort();
const site = new URL(BASE).host;
const browser = await chromium.launch();
let failures = 0;

for (const colour of ['day', 'white', 'black']) {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  await context.addInitScript((theme) => {
    if (theme) localStorage.setItem('theme', theme);
  }, { white: 'light', black: 'dark' }[colour]);
  await Promise.all(
    routes.map(async (route) => {
      const fail = (text) => {
        failures++;
        console.log(`✗ ${colour} ${route}: ${text}`);
      };
      const page = await context.newPage();
      const external = new Set();
      page.on('request', (request) => {
        const url = new URL(request.url());
        if (url.protocol.startsWith('http') && url.host !== site) external.add(url.origin);
      });
      page.on('pageerror', (error) => fail(`script error: ${error.message}`));
      await page.goto(BASE + route, { waitUntil: 'networkidle' });
      await page
        .waitForFunction(() => document.documentElement.dataset.ready === '', null, { timeout: 20000 })
        .catch(() => fail('the drawing did not load'));
      await page.addScriptTag({ content: AXE });
      for (const where of ['top', 'end']) {
        await page.evaluate((y) => new Promise((done) => {
          scrollTo(0, y);
          requestAnimationFrame(() => requestAnimationFrame(done));
        }), where === 'top' ? 0 : 1e6);
        const result = await page.evaluate((tags) => window.axe.run(document, { runOnly: tags }), TAGS);
        for (const violation of result.violations) {
          const nodes = violation.nodes.map((node) => node.target.join(' ')).slice(0, 3).join(' | ');
          fail(`${violation.id} (${violation.impact}, ${where}) ${violation.help} → ${nodes}`);
        }
      }
      for (const origin of external) fail(`request to a third party: ${origin}`);
      for (const width of [1440, 820, 390, 320]) {
        await page.setViewportSize({ width, height: 800 });
        const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        if (over > 0) fail(`${over}px too wide in a ${width}px window`);
      }
      await page.close();
    }),
  );
  await context.close();
}

await browser.close();
console.log(`${routes.length} pages × 3 page colours checked, ${failures} problem(s).`);
process.exit(failures ? 1 : 0);
