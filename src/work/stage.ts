import { gsap } from '../motion/gsap';
import { follow } from '../motion/scroll';

/** How much larger the first window has to be for its chip to fill the frame. */
const CLOSE = 10.2;
/** Below this the chip leaves a real strip at the frame's sides, not a hairline. */
const EDGE = 9.8;
/** Centre of the chip and of the window, in units of the window's width. */
const LIFT = (332 - 219.5) / 1050;
/** The same centre as a share of the picture. */
const HEART = [0.5, 219.5 / 664] as const;

/** On a phone a picture can come closer: how much, and which corner of the frame it starts and ends in, as shares of its size. */
function closeUp(picture: HTMLElement) {
  const spot = picture.dataset.near ?? picture.dataset.pan;
  if (!spot || !matchMedia('(max-width: 599.98px)').matches) return null;
  const [w, h] = ['width', 'height'].map((side) => Number(picture.querySelector('img')!.getAttribute(side)));
  const [x, y, width, toX = x, toY = y] = spot.split(' ').map(Number);
  return { by: w / width, from: [x / w, y / h], to: [toX / w, toY / h] };
}

export function stage(el: HTMLElement) {
  const find = gsap.utils.selector(el);
  const [chip] = find('.chip') as Element[];
  const [cover] = find('.cover') as Element[];
  const wiper = find('.wiper');
  const glass = find('.wiper > span');
  const pictures = find('.frame picture') as HTMLElement[];
  const lines = find('.views li') as HTMLElement[];
  const camera = { near: 1, close: 0 };
  const views = pictures.map(closeUp);
  let shown = -1;

  const mark = (index: number) => {
    if (index === shown) return;
    shown = index;
    lines.forEach((line, i) => line.toggleAttribute('data-ahead', i !== index));
  };

  const context = gsap.context(() => {});
  const starts = pictures.map((_, i) => (i === 0 ? 0 : 0.5 + (i - 1) * (0.42 / Math.max(1, pictures.length - 1))));
  const timeline = gsap.timeline({ paused: true });
  context.add(() => {
    timeline.set({}, {}, 1);
    if (chip) {
      const pull = () => {
        const next = views[1];
        if (camera.close && next) {
          const scale = next.by ** camera.close;
          const [xPercent, yPercent] = HEART.map((at, i) => (((at - next.from[i]) * next.by - at) * 100 * (scale - 1)) / (next.by - 1));
          gsap.set(chip, { scale, xPercent, yPercent, force3D: false });
          return;
        }
        const scale = CLOSE ** camera.near;
        const shift = ((scale - 1) / (CLOSE - 1)) * LIFT * 100 * (1050 / 664);
        gsap.set(chip, { scale, xPercent: 0, yPercent: shift, force3D: false });
        // Nothing white waits under the chip, or the frame's rounded corners show a trace of it.
        gsap.set(find('.chip-ground'), { opacity: scale > EDGE ? 0 : 1 });
      };
      gsap.set(chip, { transformOrigin: `50% ${(219.5 / 664) * 100}%` });
      gsap.set(pictures[0], { opacity: 0 });
      pull();
      timeline.to(camera, { near: 0, duration: 0.37, ease: 'sine.inOut', onUpdate: pull }, 0);
      timeline.set(pictures[0], { opacity: 1 }, 0.3);
      timeline.to(chip, { opacity: 0, duration: 0.05, ease: 'none' }, 0.33);
      // The board without its words comes back for a moment, so the two windows' text never overlaps.
      if (starts.length > 1) timeline.to(chip, { opacity: 1, duration: 0.035, ease: 'none' }, starts[1] - 0.035);
      if (views[1]) timeline.to(camera, { close: 1, duration: 0.085, ease: 'power2.inOut', onUpdate: pull }, starts[1]);
    }
    if (cover) {
      timeline.fromTo(cover.firstElementChild, { scale: 1.25, svgOrigin: '128 128' }, { scale: 0.4, svgOrigin: '128 128', duration: 0.3, ease: 'power1.inOut' }, 0);
      timeline.fromTo(cover, { opacity: 1 }, { opacity: 0, duration: 0.09, ease: 'none' }, 0.22);
    }
    pictures.slice(1).forEach((picture, i) => {
      const at = starts[i + 1];
      const image = picture.querySelector('img')!;
      const view = views[i + 1];
      const by = view?.by ?? 1;
      const pan = { at: 0 };
      const place = (aside = 0) => {
        const [x, y] = view ? view.from.map((from, axis) => (from + (view.to[axis] - from) * pan.at) * 100 * by) : [0, 0];
        gsap.set(image, { transformOrigin: '0 0', scale: by, xPercent: aside - x, yPercent: -y });
      };
      if (view) {
        place();
        timeline.to(pan, { at: 1, duration: 0.13, ease: 'sine.inOut', onUpdate: () => place() }, Math.min(0.86, at + 0.15));
      }
      if (i % 2 === 0) timeline.fromTo(picture, { opacity: 0 }, { opacity: 1, duration: 0.045, ease: 'none' }, at + (chip && view ? 0.08 : 0));
      else {
        // A bar of glass wipes the next window over the last one, with the seam under its middle.
        const half = 6.5;
        const wipe = { at: -half };
        const move = () => {
          const seam = Math.min(100, Math.max(0, wipe.at));
          gsap.set(picture, { xPercent: seam - 100 });
          place(100 - seam);
          gsap.set(wiper, { xPercent: ((wipe.at - half) / (2 * half)) * 100 });
          // Glass at the frame's edge would bend the page beside it into the picture.
          gsap.set(glass, { opacity: Math.min(1, Math.max(0, (50 - half - Math.abs(wipe.at - 50)) / 5)) });
        };
        move();
        timeline.to(wipe, { at: 100 + half, duration: 0.17, ease: 'sine.inOut', onUpdate: move }, at);
      }
    });
  });

  const unfollow = follow(
    el,
    (p) => {
      timeline.progress(p);
      mark(starts.findLastIndex((at) => p >= at + (at && 0.04)));
    },
    { from: 0, to: 1, lag: 0.09 },
  );

  return () => {
    unfollow();
    timeline.kill();
    context.revert();
    lines.forEach((line) => line.removeAttribute('data-ahead'));
  };
}
