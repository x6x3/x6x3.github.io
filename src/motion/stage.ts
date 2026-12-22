import { gsap } from './gsap';
import { follow } from './scroll';

/** How much larger the first window has to be for its chip to fill the frame. */
const CLOSE = 10.2;
/** Below this the chip no longer reaches the frame's sides. */
const EDGE = 9.9;
/** Centre of the chip and of the window, in units of the window's width. */
const LIFT = (332 - 219.5) / 1050;

export function stage(el: HTMLElement) {
  const find = gsap.utils.selector(el);
  const [chip] = find('.chip') as Element[];
  const wiper = find('.wiper');
  const glass = find('.wiper > span');
  const pictures = find('.frame picture') as HTMLElement[];
  const lines = find('.views li') as HTMLElement[];
  const camera = { near: 1 };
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
        const scale = CLOSE ** camera.near;
        const shift = ((scale - 1) / (CLOSE - 1)) * LIFT * 100 * (1050 / 664);
        gsap.set(chip, { scale, yPercent: shift, force3D: false });
        // Nothing white waits under the chip, or the frame's rounded corners show a trace of it.
        gsap.set(find('.chip-ground'), { opacity: scale > EDGE ? 0 : 1 });
      };
      gsap.set(chip, { transformOrigin: `50% ${(219.5 / 664) * 100}%` });
      gsap.set(pictures[0], { opacity: 0 });
      pull();
      timeline.to(camera, { near: 0, duration: 0.36, ease: 'power1.inOut', onUpdate: pull }, 0);
      timeline.set(pictures[0], { opacity: 1 }, 0.3);
      timeline.to(chip, { opacity: 0, duration: 0.05, ease: 'none' }, 0.33);
      // The board without its words comes back for a moment, so the two windows' text never overlaps.
      if (starts.length > 1) timeline.to(chip, { opacity: 1, duration: 0.035, ease: 'none' }, starts[1] - 0.035);
    }
    pictures.slice(1).forEach((picture, i) => {
      const at = starts[i + 1];
      const image = picture.querySelector('img')!;
      if (i % 2 === 0) timeline.fromTo(picture, { opacity: 0 }, { opacity: 1, duration: 0.045, ease: 'none' }, at);
      else {
        // A bar of glass wipes the next window over the last one, with the seam under its middle.
        const half = 6.5;
        const wipe = { at: -half };
        const move = () => {
          const seam = Math.min(100, Math.max(0, wipe.at));
          gsap.set(picture, { xPercent: seam - 100 });
          gsap.set(image, { xPercent: 100 - seam });
          gsap.set(wiper, { xPercent: ((wipe.at - half) / (2 * half)) * 100 });
          // Glass at the frame's edge would bend the page beside it into the picture.
          gsap.set(glass, { opacity: Math.min(1, Math.max(0, (50 - half - Math.abs(wipe.at - 50)) / 5)) });
        };
        move();
        timeline.to(wipe, { at: 100 + half, duration: 0.17, ease: 'power1.inOut', onUpdate: move }, at);
      }
    });
  });

  const unfollow = follow(
    el,
    (p) => {
      timeline.progress(p);
      mark(starts.findLastIndex((at) => p >= at + (at && 0.04)));
    },
    { from: 0, to: 1, lag: 0.16 },
  );

  return () => {
    unfollow();
    timeline.kill();
    context.revert();
    lines.forEach((line) => line.removeAttribute('data-ahead'));
  };
}
