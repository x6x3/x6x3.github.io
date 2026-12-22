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

  const { output } = await build({ root });
  const figure = output.find(({ facadeModuleId }) => facadeModuleId?.endsWith('src/hero/live.ts'));
  if (!figure) throw new Error('The figure has no file of its own in the build');

  const html = await readFile(page, 'utf8');
  if (!html.includes(slot)) throw new Error('dist/index.html has no empty #root');
  await writeFile(page, html
    .replace(slot, () => `<div id="root">${server.render()}</div>`)
    .replace('</head>', `  <link rel="modulepreload" crossorigin href="/${figure.fileName}">\n  </head>`));
} finally {
  await rm(temp, { recursive: true, force: true });
}
