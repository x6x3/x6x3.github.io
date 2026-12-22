# x6x3.github.io

The source of [x6x3.github.io](https://x6x3.github.io/): React, TypeScript and Vite. The glass figure is a WebGL shader, the background lines are drawn with Three.js and the scroll scenes use GSAP. All of it loads after the text.

## Run it

Needs the Node version in `.nvmrc`.

```sh
npm ci
npm run dev
```

## Build and test

```sh
npm test
npm run build
node scripts/check-dist.mjs
npm run preview
```

The build goes to `dist`, with the page already rendered to HTML. `check-dist` looks at headings, links, missing files and download sizes.

The browser tests run against the last build and use an installed copy of Google Chrome:

```sh
npm run test:e2e
```

## Release

Commit, push `main`, then:

```sh
./scripts/release.sh
```

It tests, builds and checks the site, makes sure every project link opens for someone who is not signed in, then pushes the result to the `gh-pages` branch, which GitHub Pages serves.

To undo a release, revert the commit on `main` and release again.

## Add a project

Only finished work that is already public.

```sh
node scripts/new-project.mjs
```

It asks for a name, what it is, one true sentence, your part, where it runs, languages, links, what backs the sentence up, and pictures. It turns the pictures into AVIF and WebP, checks that the links are public, and adds the entry to the end of `src/content/releases.ts`. If something is missing or not public yet, it says what and adds nothing. `--help` lists the same questions as options.

Then:

1. Read the entry again, and look for anything private in the pictures.
2. Run the tests, build, and look at the page in `npm run preview`: wide, in a short window and on a phone.
3. Move the entry if it should come earlier. The first project gets the full scene, the next three an entry, the rest a line; `form` changes that for one project. From three projects on, their names stand beside the heading.

The fields are described in `src/content/project.ts`. The build stops on an entry that is not ready, and `check-dist` takes the allowed links from the same file.

## The twelve bytes

`src/content/machine.ts` holds one small function in C++, Swift, Objective-C and C, and the machine code all four compile to. To check it, compile any of them for `arm64-apple-ios16.0` (`clang -O2` or `swiftc -O`) and disassemble `opens`.

## Images

`node scripts/images.mjs` redraws the favicon, the touch icon and the sharing card. It needs Google Chrome.
