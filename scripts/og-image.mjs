// Renders public/og.png, the 1200 × 630 image that link previews show
// (LinkedIn, Discord, Slack, WhatsApp, X): the home page at dawn, with only
// the name and the first sentence.
//
// Usage: node scripts/og-image.mjs [base-url]   (default http://127.0.0.1:8787)
// Serve the built site first, for example with `pnpm exec wrangler dev`.
import { chromium } from 'playwright';

const BASE = process.argv[2] ?? 'http://127.0.0.1:8787';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
await page.goto(BASE);
await page.addStyleTag({
  content: `
    .bar, #rail, #board, #top .panel > :not(h1, .lead) { display: none !important; }
    :root { --bar: 0px; }
    #top { padding-block-start: 64px; }
    #top h1 { font-size: 60px; }
    #top .lead { font-size: 25px; }
  `,
});
await page.waitForSelector('html[data-ready]');
await page.evaluate(() => dispatchEvent(new Event('resize')));
await page.waitForTimeout(600);
await page.screenshot({ path: 'public/og.png' });
await browser.close();
