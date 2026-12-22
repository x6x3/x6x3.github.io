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
  const server = await import(pathToFileURL(path.join(temp, 'entry-server.js')).href);
  server.validateReleases(server.releases);

  await build({ root });

  const html = await readFile(page, 'utf8');
  if (!html.includes(slot)) throw new Error('dist/index.html has no empty #root');
  await writeFile(page, html.replace(slot, () => `<div id="root">${server.render()}</div>`));
} finally {
  await rm(temp, { recursive: true, force: true });
}
