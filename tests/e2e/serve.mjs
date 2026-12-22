import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';

const dist = path.join(import.meta.dirname, '../../dist');
const types = {
  html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', json: 'application/json', txt: 'text/plain',
  svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif', woff2: 'font/woff2',
};

// Read once, so a rebuild during a run cannot mix two versions.
const files = new Map(readdirSync(dist, { recursive: true })
  .filter(f => statSync(path.join(dist, f)).isFile())
  .map(f => [`/${f}`, readFileSync(path.join(dist, f))]));

createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  const name = decodeURIComponent(pathname === '/' ? '/index.html' : pathname);
  const found = files.has(name) ? name : '/404.html';
  res.writeHead(found === name ? 200 : 404, { 'content-type': types[path.extname(found).slice(1)] ?? 'application/octet-stream' });
  res.end(files.get(found));
}).listen(+process.argv[2]);
