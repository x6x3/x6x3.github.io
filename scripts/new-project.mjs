import { access, copyFile, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createInterface } from 'node:readline/promises';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { reach } from './check-links.mjs';
import { addresses, releases, tall, validateReleases } from './content.mjs';

const root = path.join(import.meta.dirname, '..');
const data = path.join(root, 'src/content/releases.ts');
const pictures = path.join(root, 'public/work');

const USAGE = `Adds a finished, public project to the Work section.

node scripts/new-project.mjs            asks for everything
node scripts/new-project.mjs --title "..." --kind "..." ...

  --title --kind --sentence --role --platform --evidence
  --made "Swift, C++"        languages and tools, the main one first
  --status released|source
  --url --site --store       source, own page, App Store
  --picture file --alt "..." --text "..."     repeat all three for more pictures
  --video file.mp4 --still file --alt "..." --text "..."
  --mark "M0 0..."           one SVG path on a 256 grid
  --form entry|line
  --cleared                  you have checked that all of it is already public
  --dry                      show the entry and write nothing`;

const text = { type: 'string' }, many = { type: 'string', multiple: true }, flag = { type: 'boolean' };
const { values: given } = parseArgs({ options: {
  title: text, kind: text, sentence: text, role: text, platform: text, evidence: text, made: text, status: text, url: text, site: text, store: text,
  picture: many, alt: many, text: many, video: text, still: text, mark: text, form: text, cleared: flag, dry: flag, help: flag,
} });
if (given.help) { console.log(USAGE); process.exit(); }

const stop = message => { console.error(message); process.exit(1); };
const talk = process.stdin.isTTY ? createInterface({ input: process.stdin, output: process.stdout }) : null;
const hear = async question => (talk ? (await talk.question(`${question}\n> `)).trim() : '');
const ask = async (field, question) => given[field] ?? hear(question);
const maybe = async (field, question) => (await ask(field, `${question} Leave empty if there is none.`)) || undefined;

if (!given.cleared) {
  const answer = await hear('Is everything you are about to enter already public, and do you want it on your page? Type yes.');
  if (answer.toLowerCase() !== 'yes') stop('Nothing was added. Come back when the project is public. If it already is, pass --cleared.');
}

const title = await ask('title', 'What is it called?');
const slug = title.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const now = new Date();
const release = {
  slug, title,
  kind: await ask('kind', 'What is it, in a few words? Like "Mac app".'),
  sentence: await ask('sentence', 'What does it do for the person using it? One true sentence.'),
  role: await ask('role', 'What was your part?'),
  platform: await ask('platform', 'Where does it run? Like "iOS 16 and later".'),
  made: (await ask('made', 'Languages and tools, with commas, the main one first.')).split(',').map(part => part.trim()).filter(Boolean),
  status: await ask('status', 'Can people download and use it (released), or only read and build it (source)?'),
  cleared: [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => `${n}`.padStart(2, '0')).join('-'),
  url: await maybe('url', 'Address of the source?'),
  site: await maybe('site', 'Address of its own page?'),
  store: await maybe('store', 'Address on the App Store?'),
  evidence: await ask('evidence', 'What backs the sentence up? A version, a limit, a number someone can check.'),
  mark: given.mark, form: given.form,
};

const alts = given.alt ?? [], lines = given.text ?? [];
const describe = async (i, file) => ({
  alt: alts[i] ?? await hear(`What would you tell someone who cannot see ${path.basename(file)}?`),
  text: (lines[i] ?? await hear('One line to stand beside it. Leave empty if there is none.')) || undefined,
});

const work = [], notes = [];
/** Both formats at the size the page needs, never enlarged, without camera or location data. */
async function prepare(file, name) {
  await access(file).catch(() => stop(`There is no file at ${file}`));
  const upright = await sharp(file).rotate().toBuffer({ resolveWithObject: true }).catch(() => stop(`${file} is not a picture this script can read`));
  const width = Math.min(upright.info.width, tall(upright.info) ? 780 : 1600);
  const make = (type, quality) => sharp(upright.data).resize({ width }).toFormat(type, { quality, effort: 6 }).toBuffer({ resolveWithObject: true });
  let height = 0;
  for (const [type, start] of [['avif', 60], ['webp', 84]]) {
    let quality = start, made = await make(type, quality);
    while (made.data.length > 170 * 1024 && quality > 40) made = await make(type, quality -= 8);
    ({ height } = made.info);
    work.push([`${name}.${type}`, made.data]);
  }
  const small = tall({ width, height }) ? 500 : 1000;
  if (width < small) notes.push(`${path.basename(file)} is only ${width} px wide. It will look soft; ${small} or more is better.`);
  if (!tall({ width, height }) && width > 700) notes.push(`${path.basename(file)} is a wide picture. If its text cannot be read on a phone, add a near part to it, as Wipey has.`);
  return { src: `/work/${name}`, width, height };
}

let files = given.picture;
if (!files && !given.video && talk) files = (await hear('Paths of its pictures, with commas. Leave empty if there is none.')).split(',').map(f => f.trim()).filter(Boolean);
if (files?.length) {
  release.views = [];
  for (const [i, file] of files.entries()) {
    const { alt, text: line } = await describe(i, file);
    const { src, width, height } = await prepare(file, `${slug}-${i + 1}`);
    release.views.push({ src, alt, width, height, text: line });
  }
}
if (given.video) {
  if (!given.still) stop('A video needs a --still: the picture people see before it plays.');
  const { size } = await stat(given.video).catch(() => stop(`There is no file at ${given.video}`));
  if (size > 4 << 20) stop(`The video is ${(size / 2 ** 20).toFixed(1)} MB. Bring it under 4 MB: shorter, without sound, at most 1600 px wide.`);
  const { alt, text: line } = await describe(0, given.still);
  const { src, width, height } = await prepare(given.still, `${slug}-still`);
  release.video = { src: `/work/${slug}.mp4`, still: { src, alt, width, height }, text: line };
}
talk?.close();

try {
  validateReleases([...releases, release]);
} catch ({ message }) {
  stop(`Nothing was added.\n${message.split('\n').slice(1).join('\n')}`);
}
const closed = (await Promise.all(addresses(release).map(reach))).filter(Boolean);
if (closed.length) stop(`Nothing was added, because the project is not public yet.\n${closed.map(line => `- ${line}`).join('\n')}`);

/** The entry as someone would type it. */
const quote = value => `'${value.replace(/\\/g, '\\\\').replace(/'/g, '’').replace(/\n/g, ' ')}'`;
function write(value, pad) {
  if (typeof value === 'string') return quote(value);
  if (typeof value !== 'object') return `${value}`;
  if (Array.isArray(value) && value.every(item => typeof item === 'string')) return `[${value.map(quote).join(', ')}]`;
  const [open, close] = Array.isArray(value) ? '[]' : '{}';
  const inner = Object.entries(value).filter(([, item]) => item !== undefined).map(([key, item]) => `${pad}  ${Array.isArray(value) ? '' : `${key}: `}${write(item, `${pad}  `)},`);
  return `${open}\n${inner.join('\n')}\n${pad}${close}`;
}
const entry = `  ${write(release, '  ')},\n`;
if (given.dry) { console.log(entry); process.exit(); }

const before = await readFile(data, 'utf8');
if (!before.endsWith('\n];\n')) stop('src/content/releases.ts no longer ends with the list, so the entry has to be added by hand:\n' + entry);
await mkdir(pictures, { recursive: true });
for (const [name, bytes] of work) await writeFile(path.join(pictures, name), bytes);
if (given.video) await copyFile(given.video, path.join(root, 'public', release.video.src));
await writeFile(data, before.replace(/\];\n$/, () => `${entry}];\n`));

const place = releases.length;
console.log(`${title} is in src/content/releases.ts, in place ${place + 1}.${work.length ? ` Its pictures are in public/work.` : ''}
${notes.map(note => `Note: ${note}\n`).join('')}
Now:
1. Read the entry once more. Is every sentence true, and is anything private in the pictures?
2. npm test && npm run build && node scripts/check-dist.mjs
3. npm run preview, and look at it at full width, in a short window and on a phone.
4. Move it in the list if a stranger should see it earlier. The first one gets the full scene.`);
