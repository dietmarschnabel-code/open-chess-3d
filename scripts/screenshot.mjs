// Builds the app, serves it locally and takes README screenshots with headless Chromium.
// Usage: npx playwright install chromium && npm run screenshot
import { build, preview } from 'vite';
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

mkdirSync('docs', { recursive: true });
await build({ logLevel: 'warn' });
const server = await preview({ preview: { port: 4173, strictPort: true } });
const url = 'http://localhost:4173/?demo';

// Software WebGL so this also works on machines and CI runners without a GPU.
// Set SCREENSHOT_GPU=1 to use the machine's real GPU instead.
const browser = await chromium.launch({
  args: process.env.SCREENSHOT_GPU
    ? []
    : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

async function shot(file, options) {
  const ctx = await browser.newContext({ locale: 'en-US', serviceWorkers: 'block', ...options });
  const page = await ctx.newPage();
  page.setDefaultTimeout(120000); // software rendering can be slow
  page.on('pageerror', (e) => console.error('page error:', e.message));
  await page.goto(url);
  await page.waitForFunction('window.__demoDone === true', null, { timeout: 120000 });
  await page.screenshot({ path: file, timeout: 120000 });
  await ctx.close();
  console.log('wrote', file);
}

await shot('docs/screenshot.png', { viewport: { width: 1600, height: 900 } });
await shot('docs/screenshot-mobile.png', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

await browser.close();
server.httpServer.close();
process.exit(0);
