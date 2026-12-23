import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const page = path.join(root, 'dist/index.html');
const slot = '<div id="root"></div>';

await mkdir(path.join(root, '.vite'), { recursive: true });
const temp = await mkdtemp(path.join(root, '.vite/server-'));

try {
  await build({
    root,
    logLevel: 'warn',
    build: { ssr: 'src/entry-server.tsx', outDir: temp, emptyOutDir: true, copyPublicDir: false },
  });
  const srv = await import(pathToFileURL(path.join(temp, 'entry-server.js')).href);
  srv.vali(srv.rels);

  const { output: out } = await build({ root });
  const fig = out.find(({ facadeModuleId: fid }) => fid?.endsWith('src/hero/live.ts'));
  if (!fig) throw new Error('The figure has no file of its own in the build');

  const html = await readFile(page, 'utf8');
  if (!html.includes(slot)) throw new Error('dist/index.html has no empty #root');
  const [link, file] = html.match(/<link rel="stylesheet"[^>]*href="\/([^"]+)"[^>]*>/) ?? [];
  if (!file) throw new Error('dist/index.html has no stylesheet');
  const css = await readFile(path.join(root, 'dist', file), 'utf8');
  await rm(path.join(root, 'dist', file));
  await writeFile(page, html
    .replace(link, () => `<style>${css.trim()}</style>`)
    .replace(slot, () => `<div id="root">${srv.rndr()}</div>`)
    .replace('</head>', `  <link rel="modulepreload" crossorigin href="/${fig.fileName}">\n  </head>`));
} finally {
  await rm(temp, { recursive: true, force: true });
}
