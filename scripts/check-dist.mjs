import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import sharp from 'sharp';
import { releases, addresses, github } from './content.mjs';

const dist = path.join(import.meta.dirname, '../dist');
const site = 'https://x6x3.github.io';
const allowed = new Set([`${site}/`, github, ...releases.flatMap(addresses)].map(address => new URL(address).href));

const errors = [];
const expect = (ok, message) => { if (!ok) errors.push(message); };
const read = file => readFileSync(path.join(dist, file), 'utf8');
const files = readdirSync(dist, { recursive: true }).filter(f => statSync(path.join(dist, f)).isFile());
const pages = files.filter(f => f.endsWith('.html'));
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i'))?.slice(1).find(v => v !== undefined);

const sources = srcset => (srcset ?? '').split(',').map(s => s.trim().split(/\s+/)[0]).filter(Boolean);

function checkAsset(from, ref) {
  if (/^(data:|blob:)/.test(ref)) return;
  const url = new URL(ref, `${site}/${from}`);
  expect(url.origin === site, `${from}: loads ${ref} from another site`);
  if (url.origin !== site) return;
  const file = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
  if (files.includes(file)) return file;
  errors.push(`${from}: missing ${ref}`);
}

expect(existsSync(path.join(dist, '404.html')), '404.html is missing');
for (const f of files) expect(!f.endsWith('.map'), `${f}: source map in the build`);

const images = new Set(), critical = new Set(), styles = new Set();
let inline = '';
for (const page of pages) {
  const html = read(page).replace(/<!--[\s\S]*?-->/g, '');
  const tags = html.match(/<[a-z][^>]*>/gi) ?? [];
  const named = name => tags.filter(t => new RegExp(`^<${name}[\\s>/]`, 'i').test(t));

  const levels = named('h[1-6]').map(t => +t[2]);
  expect(levels.filter(l => l === 1).length === 1, `${page}: ${levels.filter(l => l === 1).length} h1 elements`);
  levels.forEach((l, i) => expect(l <= (levels[i - 1] ?? 0) + 1, `${page}: h${levels[i - 1] ?? 0} is followed by h${l}`));

  const ids = tags.map(t => attr(t, 'id')).filter(Boolean);
  expect(new Set(ids).size === ids.length, `${page}: repeated id ${ids.find((id, i) => ids.indexOf(id) !== i)}`);

  for (const tag of named('a')) {
    const href = attr(tag, 'href');
    if (!href) { errors.push(`${page}: link without href`); continue; }
    const url = new URL(href, `${site}/${page === 'index.html' ? '' : page}`);
    if (allowed.has(url.href) && url.pathname !== '/') continue;
    if (url.origin !== site) expect(allowed.has(url.href), `${page}: unexpected link ${href}`);
    else if (url.hash && url.pathname === (page === 'index.html' ? '/' : `/${page}`)) expect(ids.includes(url.hash.slice(1)), `${page}: nothing matches ${href}`);
    else checkAsset(page, href);
  }

  for (const tag of named('(?:img|source|script|video|audio|iframe)')) {
    for (const ref of [attr(tag, 'src'), ...sources(attr(tag, 'srcset'))].filter(Boolean)) {
      const file = checkAsset(page, ref);
      if (file && /^<script/i.test(tag)) critical.add(file);
      if (file && /^<(img|source)/i.test(tag)) images.add(file);
    }
  }
  if (page === 'index.html') inline = [...html.matchAll(/<style>([^]*?)<\/style>/g)].map(([, css]) => css).join('');
  for (const tag of named('link')) {
    const href = attr(tag, 'href'), rel = attr(tag, 'rel');
    if (rel === 'canonical') { expect(href === `${site}/`, `${page}: canonical is ${href}`); continue; }
    for (const ref of sources(attr(tag, 'imagesrcset'))) checkAsset(page, ref);
    if (!href) continue;
    const file = checkAsset(page, href);
    if (file && rel === 'modulepreload') critical.add(file);
    if (file && rel === 'stylesheet') styles.add(file);
  }
  for (const tag of named('meta')) {
    const content = attr(tag, 'content');
    if (/^(og|twitter):image$/.test(attr(tag, 'property') ?? attr(tag, 'name') ?? '')) checkAsset(page, content);
  }
}

for (const { title, views = [], video } of releases) {
  for (const { src, width, height } of [...views, ...(video ? [video.still] : [])]) {
    for (const type of ['avif', 'webp']) {
      const file = path.join(dist, `${src}.${type}`);
      if (!existsSync(file)) { errors.push(`${title}: ${src}.${type} is missing. scripts/new-project.mjs makes both kinds.`); continue; }
      const real = await sharp(file).metadata();
      expect(real.width === width && real.height === height, `${title}: ${src}.${type} is ${real.width} by ${real.height}, but the entry says ${width} by ${height}`);
      expect(!real.exif && !real.xmp, `${title}: ${src}.${type} still carries camera or location data`);
    }
  }
  if (!video) continue;
  const file = path.join(dist, video.src);
  if (!existsSync(file)) errors.push(`${title}: ${video.src} is missing`);
  else expect(statSync(file).size <= 4 << 20, `${title}: ${video.src} is over 4 MB`);
}

for (const css of files.filter(f => f.endsWith('.css'))) {
  for (const [, , ref] of read(css).matchAll(/url\((["']?)(.*?)\1\)/g)) if (!ref.startsWith('#')) checkAsset(css, ref);
}
for (const js of files.filter(f => f.endsWith('.js'))) {
  for (const [, ref] of read(js).matchAll(/["'`](\/?(?:art|assets|fonts)\/[\w./-]+\.\w+)["'`]/g)) checkAsset(js, ref.startsWith('/') ? ref : `/${ref}`);
}

const gzip = list => [...list].reduce((n, f) => n + gzipSync(readFileSync(path.join(dist, f))).length, 0) / 1024;
const later = files.filter(f => f.endsWith('.js') && !critical.has(f));
const poster = Math.max(0, ...[...images].map(f => statSync(path.join(dist, f)).size / 1024));
for (const [name, size, limit] of [
  ['Critical JS', gzip(critical), 100], ['CSS', gzip(styles) + gzipSync(inline).length / 1024, 30],
  ['Deferred JS', gzip(later), 400], ['Largest image', poster, 180],
]) {
  console.log(`${name.padEnd(14)} ${size.toFixed(1).padStart(6)} / ${limit} KiB`);
  expect(size <= limit, `${name} is over ${limit} KiB`);
}

if (errors.length) { console.error(errors.map(e => `- ${e}`).join('\n')); process.exit(1); }
console.log(`${pages.length} pages and ${files.length} files checked`);
