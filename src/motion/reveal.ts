import { SplitText } from 'gsap/SplitText';
import { gsap } from './gsap';

gsap.registerPlugin(SplitText);

const rise = (el: HTMLElement) => {
  gsap.set(el, { clearProps: 'opacity' });
  const split = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'line' });
  gsap.from(split.lines, {
    yPercent: 115,
    duration: 0.95,
    stagger: 0.085,
    ease: 'expo.out',
    onComplete: () => split.revert(),
  });
};

const settle = (el: HTMLElement) =>
  gsap.to(el, { y: 0, opacity: 1, duration: 1, delay: el.dataset.settle === 'last' ? 0.25 : 0.08, clearProps: 'all' });

const slide = (el: HTMLElement) => gsap.to(el, { y: 0, duration: 1, clearProps: 'all' });

const arrivals = [
  { select: '[data-rise]', from: { opacity: 0 }, inset: 8, enter: rise },
  { select: '[data-settle]:not([data-settle=slide])', from: { y: 16, opacity: 0 }, inset: 2, enter: settle },
  { select: '[data-settle=slide]', from: { y: 16 }, inset: 0, enter: slide },
];

/**
 * Brings in what is still below the window; anything already on screen is left alone.
 * Observers rather than ScrollTrigger, which keeps a frame loop alive for as long as it is enabled.
 */
export function reveal(root: HTMLElement) {
  const media = gsap.matchMedia(root);

  media.add('(prefers-reduced-motion: no-preference)', (_, contextSafe) => {
    const observers = arrivals.map(({ select, from, inset, enter }) => {
      const arrive = contextSafe!(enter);
      // The tall top margin counts blocks that a jump has already passed.
      const observer = new IntersectionObserver((entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          observer.unobserve(target);
          arrive(target);
        }
      }, { rootMargin: `99999px 0px -${inset}% 0px` });
      for (const el of gsap.utils.toArray<HTMLElement>(select)) {
        if (el.getBoundingClientRect().top <= innerHeight) continue;
        gsap.set(el, from);
        observer.observe(el);
      }
      return observer;
    });
    return () => observers.forEach((observer) => observer.disconnect());
  });

  return () => media.revert();
}
