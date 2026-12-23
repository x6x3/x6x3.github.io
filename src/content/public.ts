export { rels } from './releases';
export { vali, type Rel } from './project';

export const name = 'Ali Al-Sharif';
export const hndl = 'x6x3';
export const lnks = { hub: 'https://github.com/x6x3' };
export const src = 'https://github.com/x6x3/x6x3.github.io';

export const prof = 'Independent developer working on iOS and reverse engineering.';
export const lead = 'I build tools for the things I want to understand.';

export const bio = [
  'I started programming because I wanted to use the things I imagined. I taught myself most of what I know. Early on, red teaming got me interested in a different question. What can I learn about a program just by watching it run?',
  'I work independently, mostly on iOS. I’ve written jailbreak tweaks and built utilities for my own research. I prefer publishing source code because anyone can check how a tool works and change it to suit them.',
  'I learned to program before I started using AI. Today, Claude Code, Codex and Cursor do a substantial share of the work. I’ve built my own workflows and an MCP server. I still decide how the pieces fit together and what to cut.',
];

export const lngs = 'Mostly C++, Swift, Objective-C and C, for iOS, iPadOS, macOS and Linux.';

export const prac = [
  {
    ttl: 'Static',
    text: 'Before I run an app, I look at how its parts fit together. That gives me a first explanation for what I expect to see.',
    usng: 'IDA Pro, Ghidra and Hopper',
    pose: 0,
  },
  {
    ttl: 'Runtime',
    text: 'I run it and compare that explanation with what happens in memory. The interesting part is usually where the two disagree.',
    usng: 'Frida, FLEX and a debugger',
    pose: 0.5,
  },
  {
    ttl: 'Tools',
    text: 'When I keep asking the same question, I build a small tool to answer it.',
    usng: 'Theos for tweaks, Swift and C++ for the rest',
    pose: 1,
  },
];

export const mach = {
  ttl: 'Four languages, the same twelve bytes.',
  text: 'One function, written four ways. Compiled for iPhone, all four become this.',
};

export const read = {
  stic: 'The sums in the source are gone. The number it was hiding is right there.',
  rtim: 'Two bytes go in. Only one comes back\u00a0as\u00a01.',
  tool: 'This one tries all 256 bytes. Only one gets through.',
  hit: '0x63 is the letter c.',
};
