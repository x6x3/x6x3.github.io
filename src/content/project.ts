/** `src` starts with /work/ and has no extension: every picture is there as AVIF and WebP. */
export type Picture = { src: string; alt: string; width: number; height: number };

/** A picture of the project at work. In the full scene each one needs a line of its own. */
export type View = Picture & {
  text?: string;
  /** The part of a wide picture a phone comes closer to, in pixels of the picture; with `to` it moves there with the scroll. */
  near?: { x: number; y: number; width: number; to?: { x: number; y: number } };
};

/** An MP4 without sound. The picture stands in until it plays and gives it its size. */
export type Video = { src: string; still: Picture; text?: string };

export type Release = {
  /** The end of its address on the page: #work-slug. */
  slug: string;
  title: string;
  /** What it is, in a few words: Mac app. */
  kind: string;
  /** What it does for the person using it. One or two short, true sentences. */
  sentence: string;
  /** Your part in it. */
  role: string;
  /** Where it runs: macOS 14 and later. */
  platform: string;
  /** Languages and tools, the main one first. */
  made: string[];
  /** `released` can be downloaded and used. `source` can only be read or built. */
  status: 'released' | 'source';
  /** The day you checked that everything in this entry is public, as 2026-12-22. */
  cleared: string;
  /** What backs the sentence up: a version, a limit, a number someone can check. */
  evidence: string;
  /** Source. */
  url?: string;
  /** The project's own page. */
  site?: string;
  /** App Store. */
  store?: string;
  /** Its mark as one path on a 256 grid. */
  mark?: string;
  /** Pictures or a video, not both. */
  views?: View[];
  video?: Video;
  /** The first project always gets the full scene. The next three are entries and the rest are lines, unless you say otherwise. */
  form?: 'entry' | 'line';
};

export const addresses = ({ site, store, url }: Release) => [site, store, url].filter((address) => address !== undefined);
export const tall = ({ width, height }: Picture) => height > width;
export const formOf = ({ form }: Release, place: number) => (place === 0 ? 'scene' : (form ?? (place < 4 ? 'entry' : 'line')));

const HELP = {
  title: 'Write the name as the project itself writes it.',
  kind: 'Say what it is in a few words, like "Mac app" or "Jailbreak tweak".',
  sentence: 'Say in one true sentence what it does for the person using it.',
  role: 'Say what your part was.',
  platform: 'Say where it runs, like "iOS 16 and later".',
  evidence: 'Say what backs it up: a version, a limit, a number someone can check.',
} as const;
/** It can already be tomorrow where the entry is written. */
const HALF_A_DAY = 432e5;
const DRAFT = /\b(todo|tbd|lorem|placeholder|coming soon|unreleased|work in progress)\b/i;

function pictureProblems({ src, alt, width, height, near }: View) {
  const found: string[] = [];
  if (!/^\/work\/[a-z0-9-]+$/.test(src ?? '')) found.push(`the picture "${src}" should look like /work/name, without .avif or .webp`);
  if (!alt?.trim()) found.push(`${src} needs an alt text: what would you tell someone who cannot see it?`);
  if (!(width > 0 && height > 0)) found.push(`${src} needs its width and height in pixels`);
  if (near) {
    const inside = [near, near.to ?? near].every(({ x, y }) => x >= 0 && y >= 0 && x + near.width <= width && y + (near.width * height) / width <= height + 1);
    if (!inside) found.push(`the near part of ${src} reaches outside the picture`);
    if (near.width < width / 2) found.push(`the near part of ${src} is under half its width, which would look soft`);
  }
  return found;
}

function problems(release: Release, place: number) {
  const { slug, status, cleared, views, video, made, form } = release;
  const found: string[] = [];
  const say = (message: string) => found.push(message);

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug ?? '')) say(`the slug "${slug}" can only have small letters, digits and single hyphens between them`);
  for (const [field, help] of Object.entries(HELP)) {
    const text = release[field as keyof typeof HELP];
    if (!text?.trim()) say(`${field} is empty. ${help}`);
    else if (DRAFT.test(text)) say(`${field} still reads like a draft: "${text}". Only finished, public work goes on the page.`);
  }
  if (!made?.length || made.some((tool) => !tool.trim())) say('made is empty. List the languages and tools, the main one first.');

  if (status !== 'released' && status !== 'source') {
    say(`status is "${status}". It is either "released" or "source". If it is neither yet, leave the project out until it is public.`);
  }
  if (status === 'source' && !release.url) say('url is missing. A project that is only source needs the https address of that source.');
  if (!addresses(release).length) say('there is no link. Add url (source), site (its page) or store (App Store).');
  for (const field of ['url', 'site', 'store'] as const) {
    const address = release[field];
    if (address === undefined) continue;
    if (!URL.canParse(address) || new URL(address).protocol !== 'https:') say(`${field} must be a full https address, not "${address}"`);
  }

  const day = /^\d{4}-\d\d-\d\d$/.test(cleared ?? '') ? Date.parse(cleared) : NaN;
  if (Number.isNaN(day)) say('cleared is missing. Once you have checked that everything in this entry is already public, write the date, like 2026-12-22.');
  else if (day > Date.now() + HALF_A_DAY) say(`cleared is ${cleared}, which has not come yet`);

  if (views && video) say('it has pictures and a video. Keep one of them.');
  if (views) {
    views.forEach((view) => found.push(...pictureProblems(view)));
    if (!views.length) say('views is an empty list. Leave it out if there is no picture.');
    if (place === 0) {
      if (views.length > 4) say(`the full scene holds up to 4 pictures, and it has ${views.length}`);
      if (views.length > 1 && views.some(({ text }) => !text?.trim())) say('in the full scene every picture needs its line of text');
      if (new Set(views.map(tall)).size > 1) say('the full scene cannot mix wide pictures with phone screenshots');
    } else if (views.length > (views.every(tall) ? 2 : 1)) say('an entry shows one wide picture or up to two phone screenshots. Keep the best, or put the project first.');
  }
  if (video) {
    found.push(...pictureProblems(video.still));
    if (!/^\/work\/[a-z0-9-]+\.mp4$/.test(video.src ?? '')) say(`the video "${video.src}" should look like /work/name.mp4`);
  }
  if (form !== undefined && place > 0 && form !== 'entry' && form !== 'line') say(`form is "${form}". It is either "entry" or "line".`);
  return found;
}

/** Everything that keeps the list from being published, in one go. */
export function validateReleases(list: Release[]) {
  const seen = new Set<string>();
  const all = list.flatMap((release, place) => {
    const found = problems(release, place);
    if (seen.has(release.slug)) found.push(`duplicate slug "${release.slug}". Each project needs its own.`);
    seen.add(release.slug);
    return found.map((problem) => `${release.title?.trim() || `Project ${place + 1}`}: ${problem}`);
  });
  if (all.length) throw new Error(`src/content/releases.ts is not ready to publish.\n${all.map((line) => `- ${line}`).join('\n')}`);
}
