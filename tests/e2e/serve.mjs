import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';

const dist = path.join(import.meta.dirname, '../../dist');
const typs = {
  html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', json: 'application/json', txt: 'text/plain',
  svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif', woff2: 'font/woff2',
};

const fils = new Map(readdirSync(dist, { recursive: true })
  .filter(f => statSync(path.join(dist, f)).isFile())
  .map(f => [`/${f}`, readFileSync(path.join(dist, f))]));

createServer((req, res) => {
  const { pathname: pthn } = new URL(req.url, 'http://localhost');
  const name = decodeURIComponent(pthn === '/' ? '/index.html' : pthn);
  const hit = fils.has(name) ? name : '/404.html';
  res.writeHead(hit === name ? 200 : 404, { 'content-type': typs[path.extname(hit).slice(1)] ?? 'application/octet-stream' });
  res.end(fils.get(hit));
}).listen(+process.argv[2]);
