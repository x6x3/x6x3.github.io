export type Pic = { src: string; alt: string; w: number; h: number };

export type View = Pic & {
  text?: string;
  near?: { x: number; y: number; w: number; to?: { x: number; y: number } };
};

export type Vid = { src: string; rest: Pic; text?: string };

export type Rel = {
  slug: string;
  ttl: string;
  kind: string;
  sent: string;
  role: string;
  plat: string;
  made: string[];
  stat: 'released' | 'source';
  clrd: string;
  evid: string;
  url?: string;
  site?: string;
  app?: string;
  mark?: string;
  vws?: View[];
  vid?: Vid;
  form?: 'entry' | 'line';
};

export const urls = ({ site, app, url }: Rel) => [site, app, url].filter((addr) => addr !== undefined);
export const tall = ({ w, h }: Pic) => h > w;
export const frof = ({ form }: Rel, plc: number) => (plc === 0 ? 'scene' : (form ?? (plc < 4 ? 'entry' : 'line')));

const HELP = {
  ttl: 'Write the name as the project itself writes it.',
  kind: 'Say what it is in a few words, like "Mac app" or "Jailbreak tweak".',
  sent: 'Say in one true sentence what it does for the person using it.',
  role: 'Say what your part was.',
  plat: 'Say where it runs, like "iOS 16 and later".',
  evid: 'Say what backs it up: a version, a limit, a number someone can check.',
} as const;
const HALF = 432e5;
const DRFT = /\b(todo|tbd|lorem|placeholder|coming soon|unreleased|work in progress)\b/i;

function bads({ src, alt, w: wdth, h: hght, near }: View) {
  const hit: string[] = [];
  if (!/^\/work\/[a-z0-9-]+$/.test(src ?? '')) hit.push(`the picture "${src}" should look like /work/name, without .avif or .webp`);
  if (!alt?.trim()) hit.push(`${src} needs an alt text: what would you tell someone who cannot see it?`);
  if (!(wdth > 0 && hght > 0)) hit.push(`${src} needs its width and height in pixels`);
  if (near) {
    const insd = [near, near.to ?? near].every(({ x, y }) => x >= 0 && y >= 0 && x + near.w <= wdth && y + (near.w * hght) / wdth <= hght + 1);
    if (!insd) hit.push(`the near part of ${src} reaches outside the picture`);
    if (near.w < wdth / 2) hit.push(`the near part of ${src} is under half its width, which would look soft`);
  }
  return hit;
}

function prbl(rel: Rel, plc: number) {
  const { slug, stat: sts, clrd: clr, vws: vie, vid: vd, made, form } = rel;
  const hit: string[] = [];
  const say = (msg: string) => hit.push(msg);

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug ?? '')) say(`the slug "${slug}" can only have small letters, digits and single hyphens between them`);
  for (const [fld, help] of Object.entries(HELP)) {
    const text = rel[fld as keyof typeof HELP];
    if (!text?.trim()) say(`${fld} is empty. ${help}`);
    else if (DRFT.test(text)) say(`${fld} still reads like a draft: "${text}". Only finished, public work goes on the page.`);
  }
  if (!made?.length || made.some((tool) => !tool.trim())) say('made is empty. List the languages and tools, the main one first.');

  if (sts !== 'released' && sts !== 'source') {
    say(`status is "${sts}". It is either "released" or "source". If it is neither yet, leave the project out until it is public.`);
  }
  if (sts === 'source' && !rel.url) say('url is missing. A project that is only source needs the https address of that source.');
  if (!urls(rel).length) say('there is no link. Add url (source), site (its page) or store (App Store).');
  for (const fld of ['url', 'site', 'app'] as const) {
    const addr = rel[fld];
    if (addr === undefined) continue;
    if (!URL.canParse(addr) || new URL(addr).protocol !== 'https:') say(`${fld} must be a full https address, not "${addr}"`);
  }

  const day = /^\d{4}-\d\d-\d\d$/.test(clr ?? '') ? Date.parse(clr) : NaN;
  if (Number.isNaN(day)) say('cleared is missing. Once you have checked that everything in this entry is already public, write the date, like 2026-12-22.');
  else if (day > Date.now() + HALF) say(`cleared is ${clr}, which has not come yet`);

  if (vie && vd) say('it has pictures and a video. Keep one of them.');
  if (vie) {
    vie.forEach((view) => hit.push(...bads(view)));
    if (!vie.length) say('views is an empty list. Leave it out if there is no picture.');
    if (plc === 0) {
      if (vie.length > 4) say(`the full scene holds up to 4 pictures, and it has ${vie.length}`);
      if (vie.length > 1 && vie.some(({ text }) => !text?.trim())) say('in the full scene every picture needs its line of text');
      if (new Set(vie.map(tall)).size > 1) say('the full scene cannot mix wide pictures with phone screenshots');
    } else if (vie.length > (vie.every(tall) ? 2 : 1)) say('an entry shows one wide picture or up to two phone screenshots. Keep the best, or put the project first.');
  }
  if (vd) {
    hit.push(...bads(vd.rest));
    if (!/^\/work\/[a-z0-9-]+\.mp4$/.test(vd.src ?? '')) say(`the video "${vd.src}" should look like /work/name.mp4`);
  }
  if (form !== undefined && plc > 0 && form !== 'entry' && form !== 'line') say(`form is "${form}". It is either "entry" or "line".`);
  return hit;
}

export function vali(list: Rel[]) {
  const seen = new Set<string>();
  const all = list.flatMap((rel, plc) => {
    const hit = prbl(rel, plc);
    if (seen.has(rel.slug)) hit.push(`duplicate slug "${rel.slug}". Each project needs its own.`);
    seen.add(rel.slug);
    return hit.map((bad) => `${rel.ttl?.trim() || `Project ${plc + 1}`}: ${bad}`);
  });
  if (all.length) throw new Error(`src/content/releases.ts is not ready to publish.\n${all.map((line) => `- ${line}`).join('\n')}`);
}
