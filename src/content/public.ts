export type Release = {
  slug: string;
  title: string;
  sentence: string;
  role: string;
  /** Source. */
  url: string;
  /** The project's own page. */
  site?: string;
  evidence: string;
  image?: Picture;
  /** A square mark on a 256 grid. */
  mark?: string;
  /** The app at work, in order, each with one line from its README. */
  views?: (Picture & { text: string })[];
};

/** `src` has no extension: every picture is there as AVIF and WebP. */
export type Picture = { src: string; alt: string; width: number; height: number };

export const name = 'Ali Al-Sharif';
export const handle = 'x6x3';
export const links = { github: 'https://github.com/x6x3' };

export const profession = 'Independent developer working on iOS and reverse engineering.';
export const lead = 'I build tools for the things I want to understand.';

export const biography = [
  'I started programming because I wanted to use the things I imagined. I taught myself most of what I know. Early on, red teaming got me interested in a different question. What can I learn about a program just by watching it run?',
  'I work independently, mostly on iOS. I’ve written jailbreak tweaks and built utilities for my own research. I prefer publishing source code because anyone can check how a tool works and change it to suit them.',
  'I learned to program before I started using AI. Today, Claude Code, Codex and Cursor do a substantial share of the work. I’ve built my own workflows and an MCP server. I still decide how the pieces fit together and what to cut.',
];

export const languages = 'Mostly C++, Swift, Objective-C and C, for iOS, iPadOS, macOS and Linux.';

export const practice = [
  {
    title: 'Static',
    text: 'Before I run an app, I look at how its parts fit together. That gives me a first explanation for what I expect to see.',
    using: 'IDA Pro, Ghidra and Hopper',
    pose: 0,
  },
  {
    title: 'Runtime',
    text: 'I run it and compare that explanation with what happens in memory. The interesting part is usually where the two disagree.',
    using: 'Frida, FLEX and a debugger',
    pose: 0.5,
  },
  {
    title: 'Tools',
    text: 'When I keep asking the same question, I build a small tool to answer it.',
    using: 'Theos for tweaks, Swift and C++ for the rest',
    pose: 1,
  },
];

export const machine = {
  title: 'Four languages, the same twelve bytes.',
  text: 'I write mostly in C++, Swift, Objective-C and C. This function looks different in each of them. Compiled for iPhone, all four become this.',
};

export const reading = {
  static: 'The sums in the source are gone. The number it was hiding is right there.',
  runtime: 'Send a byte through and watch what it does.',
  tools: 'This one tries all 256 bytes. Only one gets through.',
  found: '0x63 is the letter c.',
};

export const releases: Release[] = [
  {
    slug: 'wipey',
    title: 'Wipey',
    sentence: 'Find the files taking up space on your Mac. See where they live before you move them.',
    role: 'Designed and built by me, in Swift and Rust.',
    url: 'https://github.com/x6x3/Wipey',
    site: 'https://x6x3.github.io/Wipey/',
    evidence: 'Version 1.0.0 is out for macOS 14 and later on Apple silicon. It never uploads your file list or empties the Trash.',
    mark: 'M0 46H54L81 147L108 46H160L112 210H48ZM134 169L161 78L180 148L207 46H256L208 210H146Z',
    views: [
      {
        src: '/work/wipey-launch',
        alt: 'Wipey’s first window: a chip with its W mark, wired to six blocks of storage cells, above Deep scan and Choose folder.',
        width: 1050,
        height: 664,
        text: 'Drag a folder into Wipey or choose Deep scan for the startup disk.',
      },
      {
        src: '/work/wipey-scan',
        alt: 'A scan in progress: 14.04 GB in 14 files, sorted into video, archives, images, audio, documents and other.',
        width: 1050,
        height: 664,
        text: 'Each group shows the bytes found so far relative to the largest category.',
      },
      {
        src: '/work/wipey-files',
        alt: 'The files found, sorted by size, with their folders and dates. A 7.24 GB video is first.',
        width: 1050,
        height: 664,
        text: 'The largest files appear first. Double-click a row to reveal it in Finder.',
      },
    ],
  },
];

export function validateReleases(list: Release[]): void {
  const seen = new Set<string>();
  for (const { slug, title, sentence, role, url, site, evidence } of list) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug ?? '')) throw new Error(`Invalid slug: "${slug}"`);
    if (seen.has(slug)) throw new Error(`Duplicate slug: ${slug}`);
    seen.add(slug);
    for (const [field, value] of Object.entries({ title, sentence, role, evidence })) {
      if (!value?.trim()) throw new Error(`${slug}: ${field} is empty`);
    }
    for (const [field, address] of Object.entries({ url, ...(site !== undefined && { site }) })) {
      if (!URL.canParse(address) || new URL(address).protocol !== 'https:') throw new Error(`${slug}: ${field} must be https`);
    }
  }
}
