export type Release = {
  slug: string;
  title: string;
  sentence: string;
  role: string;
  url: string;
  evidence: string;
  image?: { src: string; alt: string; width: number; height: number };
};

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

export const releases: Release[] = [];

export function validateReleases(list: Release[]): void {
  const seen = new Set<string>();
  for (const { slug, title, sentence, role, url, evidence } of list) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug ?? '')) throw new Error(`Invalid slug: "${slug}"`);
    if (seen.has(slug)) throw new Error(`Duplicate slug: ${slug}`);
    seen.add(slug);
    for (const [field, value] of Object.entries({ title, sentence, role, evidence })) {
      if (!value?.trim()) throw new Error(`${slug}: ${field} is empty`);
    }
    if (!url || !URL.canParse(url) || new URL(url).protocol !== 'https:') {
      throw new Error(`${slug}: url must be https`);
    }
  }
}
