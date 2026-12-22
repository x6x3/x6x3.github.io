import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const pub = path.join(import.meta.dirname, '../public');

const icon = (await readFile(path.join(pub, 'favicon.svg'), 'utf8'))
  .replace('0 0 64 64', '-6 -6 76 76')
  .replace('<rect width="64" height="64" rx="13"', '<rect x="-6" y="-6" width="76" height="76"');
await sharp(Buffer.from(icon), { density: 300 }).resize(180).png({ compressionLevel: 9 }).toFile(path.join(pub, 'apple-touch-icon.png'));

const poster = await sharp(path.join(pub, 'art/practice-1280.webp')).png().toBuffer();
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<!doctype html><style>
body { margin: 0; height: 630px; position: relative; overflow: hidden; background: #090a0b; color: #c3c5c9; font-family: system-ui, sans-serif }
img { position: absolute; left: 440px; top: -115px; width: 860px }
div { position: absolute; left: 80px; top: 50%; transform: translateY(-50%) }
h1 { margin: 0; color: #f3f4f5; font-size: 108px; font-weight: 540; line-height: 1.02; letter-spacing: -.05em }
p { margin: 32px 0 0; width: 440px; font-size: 30px; line-height: 1.4 }
</style><img src="data:image/png;base64,${poster.toString('base64')}"><div><h1>Ali<br>Al-Sharif</h1><p>Independent developer working on iOS and reverse engineering.</p></div>`);
await page.locator('img').evaluate(el => el.decode());
const shot = await page.screenshot();
await browser.close();
await sharp(shot).png({ palette: true, colours: 256, dither: 0.6 }).toFile(path.join(pub, 'og.png'));
