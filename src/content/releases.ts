import type { Rel } from './project';

export const rels: Rel[] = [
  {
    slug: 'wipey',
    ttl: 'Wipey',
    kind: 'Mac app',
    sent: 'Find the files taking up space on your Mac. See where they live before you move them.',
    role: 'Designed and built by me, in Swift and Rust.',
    plat: 'macOS 14 and later on Apple silicon',
    made: ['Swift', 'Rust'],
    stat: 'released',
    clrd: '2026-12-22',
    url: 'https://github.com/x6x3/Wipey',
    site: 'https://x6x3.github.io/Wipey/',
    evid: 'Version 1.0.0 is out for macOS 14 and later on Apple silicon. It never uploads your file list or empties the Trash.',
    mark: 'M0 46H54L81 147L108 46H160L112 210H48ZM134 169L161 78L180 148L207 46H256L208 210H146Z',
    vws: [
      {
        src: '/work/wipey-launch',
        alt: 'Wipey’s first window: a chip with its W mark, wired to six blocks of storage cells, above Deep scan and Choose folder.',
        w: 1050,
        h: 664,
        text: 'Drag a folder into Wipey or choose Deep scan for the startup disk.',
      },
      {
        src: '/work/wipey-scan',
        alt: 'A scan in progress: 14.04 GB in 14 files, sorted into video, archives, images, audio, documents and other.',
        w: 1050,
        h: 664,
        near: { x: 88, y: 70, w: 620 },
        text: 'Each group shows the bytes found so far relative to the largest category.',
      },
      {
        src: '/work/wipey-files',
        alt: 'The files found, sorted by size, with their folders and dates. A 7.24 GB video is first.',
        w: 1050,
        h: 664,
        near: { x: 430, y: 189, w: 620, to: { x: 0, y: 189 } },
        text: 'The largest files appear first. Double-click a row to reveal it in Finder.',
      },
    ],
  },
];
