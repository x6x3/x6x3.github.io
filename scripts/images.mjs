import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { runnerImport } from 'vite';

const root = path.join(import.meta.dirname, '..');
const pub = path.join(root, 'public');
const load = async (file) => (await runnerImport(path.join(root, 'src', file))).module;
const { BOX, WAVE } = await load('mark/geometry.ts');
const { outline } = await load('mark/rig.ts');
const { biography, languages, lead, name, profession } = await load('content/public.ts');

const PAGE = '#090a0b';
const INK = '#f3f4f5';
const { at, rx, ry } = WAVE.head;
const shapes = `<ellipse cx="${at[0]}" cy="${at[1]}" rx="${rx}" ry="${ry}"/><path d="${outline(WAVE)}"/>`;

/** The mark on a tile, filling `size` of it. */
const tile = (size, weight, corner) => {
  const [x, y] = [128, 129.5];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BOX} ${BOX}"><title>x6x3</title><rect width="${BOX}" height="${BOX}" rx="${corner}" fill="${PAGE}"/><g transform="translate(${[x, y].map((v) => (BOX / 2 - v * size).toFixed(1)).join(' ')}) scale(${size})" fill="none" stroke="${INK}" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round">${shapes}</g></svg>`;
};
await writeFile(path.join(pub, 'favicon.svg'), `${tile(0.88, 31, 54)}\n`);
await sharp(Buffer.from(tile(0.66, 26, 0)), { density: 300 }).resize(180).png({ compressionLevel: 9 }).toFile(path.join(pub, 'apple-touch-icon.png'));

const [W, H] = [1200, 630];
const [cell, row] = [30, 30];
const bytes = [...new TextEncoder().encode([name, profession, lead, ...biography.slice(0, 2), languages].join(' '))];
const wall = (text) =>
  Array.from({ length: Math.ceil(H / row) * (W / cell) }, (_, i) => {
    const byte = bytes[i % bytes.length];
    const char = byte > 32 && byte < 127 ? String.fromCharCode(byte) : '';
    const shown = text ? char.replace('&', '&amp;').replace('<', '&lt;') : byte.toString(16).padStart(2, '0');
    return `<text x="${(i % (W / cell)) * cell + cell / 2}" y="${Math.floor(i / (W / cell)) * row + 20}">${shown}</text>`;
  }).join('');
const size = 520 / BOX;
const place = `translate(${W - 575} 58) scale(${size})`;

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.setContent(`<!doctype html><style>
body { margin: 0; background: ${PAGE}; color: #c3c5c9; font-family: system-ui, sans-serif }
svg { position: absolute; inset: 0 }
text { font: 14px ui-monospace, Menlo, monospace; text-anchor: middle }
div { position: absolute; left: 72px; top: 50%; transform: translateY(-50%) }
h1 { margin: 0; color: ${INK}; font-size: 112px; font-weight: 540; line-height: 1.02; letter-spacing: -.045em }
p { margin: 30px 0 0; width: 440px; font-size: 30px; line-height: 1.4 }
</style>
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
<mask id="figure"><g transform="${place}" fill="none" stroke="#fff" stroke-width="27" stroke-linecap="round" stroke-linejoin="round">${shapes}</g></mask>
<linearGradient id="quiet" x2="1"><stop offset=".42" stop-color="${PAGE}"/><stop offset=".64" stop-color="${PAGE}" stop-opacity="0"/></linearGradient>
</defs>
<g fill="#5d6169">${wall(false)}</g>
<rect width="${W}" height="${H}" fill="url(#quiet)"/>
<g mask="url(#figure)"><rect width="${W}" height="${H}" fill="${INK}"/><g fill="#62666e" style="font-weight:600">${wall(true)}</g></g>
</svg>
<div><h1>${name.replace(' ', '<br>')}</h1><p>${profession}</p></div>`);
const shot = await page.screenshot();
await browser.close();
await sharp(shot).png({ palette: true, colours: 64, dither: 0.4 }).toFile(path.join(pub, 'og.png'));
