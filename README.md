# x6x3.github.io

The source of [x6x3.github.io](https://x6x3.github.io/): React, TypeScript and Vite. The glass figure and the background lines are drawn with Three.js and the scroll scenes use GSAP; both load after the page.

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

It tests, builds and checks the site, then pushes the result to the `gh-pages` branch, which GitHub Pages serves.

To undo a release, revert the commit on `main` and release again.

## Add a project

Only add work that is already public and cleared for release.

1. Collect its public address, a sentence about what it does, your part in it, and what backs that up. A screenshot is optional and must show nothing private.
2. Add an entry to `releases` in `src/content/public.ts`. Each one needs its own slug. Put screenshots in `public/work`.
3. Add the project's address to `allowed` in `scripts/check-dist.mjs`.
4. Run the tests, build, and read the page in `npm run preview` before pushing.

The Work section and its link appear with the first entry.

## The twelve bytes

`src/content/machine.ts` holds one small function in C++, Swift, Objective-C and C, and the machine code all four compile to. To check it, compile any of them for `arm64-apple-ios16.0` (`clang -O2` or `swiftc -O`) and disassemble `opens`.

## Images

`node scripts/images.mjs` redraws the favicon, the touch icon and the sharing card. It needs Google Chrome.
