import { access, copyFile, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createInterface } from 'node:readline/promises';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { rch } from './check-links.mjs';
import { urls, rels, tall, vali } from './content.mjs';

const root = path.join(import.meta.dirname, '..');
const data = path.join(root, 'src/content/releases.ts');
const pics = path.join(root, 'public/work');

const USE = `Adds a finished, public project to the Work section.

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

const text = { type: 'string' }, many = { type: 'string', many: true }, flag = { type: 'boolean' };
const { values: args } = parseArgs({ options: {
  title: text, kind: text, sentence: text, role: text, platform: text, evidence: text, made: text, status: text, url: text, site: text, store: text,
  picture: many, alt: many, text: many, video: text, still: text, mark: text, form: text, cleared: flag, dry: flag, help: flag,
} });
if (args.help) { console.log(USE); process.exit(); }

const stop = msg => { console.error(msg); process.exit(1); };
const talk = process.stdin.isTTY ? createInterface({ input: process.stdin, output: process.stdout }) : null;
const hear = async ask => (talk ? (await talk.question(`${ask}\n> `)).trim() : '');
const ask = async (fld, ask) => args[fld] ?? hear(ask);
const may = async (fld, qstn) => (await ask(fld, `${qstn} Leave empty if there is none.`)) || undefined;

if (!args.cleared) {
  const ans = await hear('Is everything you are about to enter already public, and do you want it on your page? Type yes.');
  if (ans.toLowerCase() !== 'yes') stop('Nothing was added. Come back when the project is public. If it already is, pass --cleared.');
}

const ttl = await ask('title', 'What is it called?');
const slug = ttl.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const now = new Date();
const rel = {
  slug, ttl,
  kind: await ask('kind', 'What is it, in a few words? Like "Mac app".'),
  sent: await ask('sentence', 'What does it do for the person using it? One true sentence.'),
  role: await ask('role', 'What was your part?'),
  plat: await ask('platform', 'Where does it run? Like "iOS 16 and later".'),
  made: (await ask('made', 'Languages and tools, with commas, the main one first.')).split(',').map(part => part.trim()).filter(Boolean),
  stat: await ask('status', 'Can people download and use it (released), or only read and build it (source)?'),
  clrd: [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => `${n}`.padStart(2, '0')).join('-'),
  url: await may('url', 'Address of the source?'),
  site: await may('site', 'Address of its own page?'),
  app: await may('store', 'Address on the App Store?'),
  evid: await ask('evidence', 'What backs the sentence up? A version, a limit, a number someone can check.'),
  mark: args.mark, form: args.form,
};

const alts = args.alt ?? [], rows = args.text ?? [];
const desc = async (i, file) => ({
  alt: alts[i] ?? await hear(`What would you tell someone who cannot see ${path.basename(file)}?`),
  text: (rows[i] ?? await hear('One line to stand beside it. Leave empty if there is none.')) || undefined,
});

const work = [], nts = [];
async function prep(file, name) {
  await access(file).catch(() => stop(`There is no file at ${file}`));
  const uprt = await sharp(file).rotate().toBuffer({ resolveWithObject: true }).catch(() => stop(`${file} is not a picture this script can read`));
  const w = Math.min(uprt.info.width, tall(uprt.info) ? 780 : 1600);
  const make = (type, qual) => sharp(uprt.data).resize({ width: w }).toFormat(type, { quality: qual, effort: 6 }).toBuffer({ resolveWithObject: true });
  let h = 0;
  for (const [type, strt] of [['avif', 60], ['webp', 84]]) {
    let qual = strt, made = await make(type, qual);
    while (made.data.length > 170 * 1024 && qual > 40) made = await make(type, qual -= 8);
    ({ height: h } = made.info);
    work.push([`${name}.${type}`, made.data]);
  }
  const sm = tall({ width: w, height: h }) ? 500 : 1000;
  if (w < sm) nts.push(`${path.basename(file)} is only ${w} px wide. It will look soft; ${sm} or more is better.`);
  if (!tall({ width: w, height: h }) && w > 700) nts.push(`${path.basename(file)} is a wide picture. If its text cannot be read on a phone, add a near part to it, as Wipey has.`);
  return { src: `/work/${name}`, width: w, height: h };
}

let fils = args.picture;
if (!fils && !args.video && talk) fils = (await hear('Paths of its pictures, with commas. Leave empty if there is none.')).split(',').map(f => f.trim()).filter(Boolean);
if (fils?.length) {
  rel.vws = [];
  for (const [i, file] of fils.entries()) {
    const { alt, text: line } = await desc(i, file);
    const { src, width: w, height: h } = await prep(file, `${slug}-${i + 1}`);
    rel.vws.push({ src, alt, width: w, height: h, text: line });
  }
}
if (args.video) {
  if (!args.still) stop('A video needs a --still: the picture people see before it plays.');
  const { size } = await stat(args.video).catch(() => stop(`There is no file at ${args.video}`));
  if (size > 4 << 20) stop(`The video is ${(size / 2 ** 20).toFixed(1)} MB. Bring it under 4 MB: shorter, without sound, at most 1600 px wide.`);
  const { alt, text: line } = await desc(0, args.still);
  const { src, width: w, height: h } = await prep(args.still, `${slug}-still`);
  rel.vid = { src: `/work/${slug}.mp4`, rest: { src, alt, width: w, height: h }, text: line };
}
talk?.close();

try {
  vali([...rels, rel]);
} catch ({ message: msg }) {
  stop(`Nothing was added.\n${msg.split('\n').slice(1).join('\n')}`);
}
const shut = (await Promise.all(urls(rel).map(rch))).filter(Boolean);
if (shut.length) stop(`Nothing was added, because the project is not public yet.\n${shut.map(line => `- ${line}`).join('\n')}`);

const quot = val => `'${val.replace(/\\/g, '\\\\').replace(/'/g, '’').replace(/\n/g, ' ')}'`;
function wrt(val, pad) {
  if (typeof val === 'string') return quot(val);
  if (typeof val !== 'object') return `${val}`;
  if (Array.isArray(val) && val.every(item => typeof item === 'string')) return `[${val.map(quot).join(', ')}]`;
  const [open, shut] = Array.isArray(val) ? '[]' : '{}';
  const inn = Object.entries(val).filter(([, item]) => item !== undefined).map(([key, item]) => `${pad}  ${Array.isArray(val) ? '' : `${key}: `}${wrt(item, `${pad}  `)},`);
  return `${open}\n${inn.join('\n')}\n${pad}${shut}`;
}
const ent = `  ${wrt(rel, '  ')},\n`;
if (args.dry) { console.log(ent); process.exit(); }

const prev = await readFile(data, 'utf8');
if (!prev.endsWith('\n];\n')) stop('src/content/releases.ts no longer ends with the list, so the entry has to be added by hand:\n' + ent);
await mkdir(pics, { recursive: true });
for (const [name, byts] of work) await writeFile(path.join(pics, name), byts);
if (args.video) await copyFile(args.video, path.join(root, 'public', rel.vid.src));
await writeFile(data, prev.replace(/\];\n$/, () => `${ent}];\n`));

const plc = rels.length;
console.log(`${ttl} is in src/content/releases.ts, in place ${plc + 1}.${work.length ? ` Its pictures are in public/work.` : ''}
${nts.map(note => `Note: ${note}\n`).join('')}
Now:
1. Read the entry once more. Is every sentence true, and is anything private in the pictures?
2. npm test && npm run build && node scripts/check-dist.mjs
3. npm run preview, and look at it at full width, in a short window and on a phone.
4. Move it in the list if a stranger should see it earlier. The first one gets the full scene.`);
