import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import sharp from 'sharp';
import { rels, urls, hub } from './content.mjs';

const dist = path.join(import.meta.dirname, '../dist');
const site = 'https://x6x3.github.io';
const okay = new Set([`${site}/`, hub, ...rels.flatMap(urls)].map(addr => new URL(addr).href));

const errs = [];
const want = (ok, msg) => { if (!ok) errs.push(msg); };
const read = file => readFileSync(path.join(dist, file), 'utf8');
const fils = readdirSync(dist, { recursive: true }).filter(f => statSync(path.join(dist, f)).isFile());
const pgs = fils.filter(f => f.endsWith('.html'));
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i'))?.slice(1).find(v => v !== undefined);

const srcs = srcs => (srcs ?? '').split(',').map(s => s.trim().split(/\s+/)[0]).filter(Boolean);

function chk(from, ref) {
  if (/^(data:|blob:)/.test(ref)) return;
  const url = new URL(ref, `${site}/${from}`);
  want(url.origin === site, `${from}: loads ${ref} from another site`);
  if (url.origin !== site) return;
  const file = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
  if (fils.includes(file)) return file;
  errs.push(`${from}: missing ${ref}`);
}

want(existsSync(path.join(dist, '404.html')), '404.html is missing');
for (const f of fils) want(!f.endsWith('.map'), `${f}: source map in the build`);

const imgs = new Set(), crit = new Set(), stys = new Set();
let inl = '';
for (const page of pgs) {
  const html = read(page).replace(/<!--[\s\S]*?-->/g, '');
  const tags = html.match(/<[a-z][^>]*>/gi) ?? [];
  const nmd = name => tags.filter(t => new RegExp(`^<${name}[\\s>/]`, 'i').test(t));

  const lvls = nmd('h[1-6]').map(t => +t[2]);
  want(lvls.filter(l => l === 1).length === 1, `${page}: ${lvls.filter(l => l === 1).length} h1 elements`);
  lvls.forEach((l, i) => want(l <= (lvls[i - 1] ?? 0) + 1, `${page}: h${lvls[i - 1] ?? 0} is followed by h${l}`));

  const ids = tags.map(t => attr(t, 'id')).filter(Boolean);
  want(new Set(ids).size === ids.length, `${page}: repeated id ${ids.find((id, i) => ids.indexOf(id) !== i)}`);

  for (const tag of nmd('a')) {
    const href = attr(tag, 'href');
    if (!href) { errs.push(`${page}: link without href`); continue; }
    const url = new URL(href, `${site}/${page === 'index.html' ? '' : page}`);
    if (okay.has(url.href) && url.pathname !== '/') continue;
    if (url.origin !== site) want(okay.has(url.href), `${page}: unexpected link ${href}`);
    else if (url.hash && url.pathname === (page === 'index.html' ? '/' : `/${page}`)) want(ids.includes(url.hash.slice(1)), `${page}: nothing matches ${href}`);
    else chk(page, href);
  }

  for (const tag of nmd('(?:img|source|script|video|audio|iframe)')) {
    for (const ref of [attr(tag, 'src'), ...srcs(attr(tag, 'srcset'))].filter(Boolean)) {
      const file = chk(page, ref);
      if (file && /^<script/i.test(tag)) crit.add(file);
      if (file && /^<(img|source)/i.test(tag)) imgs.add(file);
    }
  }
  if (page === 'index.html') inl = [...html.matchAll(/<style>([^]*?)<\/style>/g)].map(([, css]) => css).join('');
  for (const tag of nmd('link')) {
    const href = attr(tag, 'href'), rel = attr(tag, 'rel');
    if (rel === 'canonical') { want(href === `${site}/`, `${page}: canonical is ${href}`); continue; }
    for (const ref of srcs(attr(tag, 'imagesrcset'))) chk(page, ref);
    if (!href) continue;
    const file = chk(page, href);
    if (file && rel === 'modulepreload') crit.add(file);
    if (file && rel === 'stylesheet') stys.add(file);
  }
  for (const tag of nmd('meta')) {
    const txt = attr(tag, 'content');
    if (/^(og|twitter):image$/.test(attr(tag, 'property') ?? attr(tag, 'name') ?? '')) chk(page, txt);
  }
}

for (const { ttl, vws = [], vid } of rels) {
  for (const { src, w, h } of [...vws, ...(vid ? [vid.rest] : [])]) {
    for (const type of ['avif', 'webp']) {
      const file = path.join(dist, `${src}.${type}`);
      if (!existsSync(file)) { errs.push(`${ttl}: ${src}.${type} is missing. scripts/new-project.mjs makes both kinds.`); continue; }
      const real = await sharp(file).metadata();
      want(real.width === w && real.height === h, `${ttl}: ${src}.${type} is ${real.width} by ${real.height}, but the entry says ${w} by ${h}`);
      want(!real.exif && !real.xmp, `${ttl}: ${src}.${type} still carries camera or location data`);
    }
  }
  if (!vid) continue;
  const file = path.join(dist, vid.src);
  if (!existsSync(file)) errs.push(`${ttl}: ${vid.src} is missing`);
  else want(statSync(file).size <= 4 << 20, `${ttl}: ${vid.src} is over 4 MB`);
}

for (const css of fils.filter(f => f.endsWith('.css'))) {
  for (const [, , ref] of read(css).matchAll(/url\((["']?)(.*?)\1\)/g)) if (!ref.startsWith('#')) chk(css, ref);
}
for (const js of fils.filter(f => f.endsWith('.js'))) {
  for (const [, ref] of read(js).matchAll(/["'`](\/?(?:art|assets|fonts)\/[\w./-]+\.\w+)["'`]/g)) chk(js, ref.startsWith('/') ? ref : `/${ref}`);
}

const gzip = list => [...list].reduce((n, f) => n + gzipSync(readFileSync(path.join(dist, f))).length, 0) / 1024;
const late = fils.filter(f => f.endsWith('.js') && !crit.has(f));
const post = Math.max(0, ...[...imgs].map(f => statSync(path.join(dist, f)).size / 1024));
for (const [name, size, lim] of [
  ['Critical JS', gzip(crit), 100], ['CSS', gzip(stys) + gzipSync(inl).length / 1024, 30],
  ['Deferred JS', gzip(late), 400], ['Largest image', post, 180],
]) {
  console.log(`${name.padEnd(14)} ${size.toFixed(1).padStart(6)} / ${lim} KiB`);
  want(size <= lim, `${name} is over ${lim} KiB`);
}

if (errs.length) { console.error(errs.map(e => `- ${e}`).join('\n')); process.exit(1); }
console.log(`${pgs.length} pages and ${fils.length} files checked`);
