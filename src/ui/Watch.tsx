import { useEffect, useRef, type RefObject } from 'react';

const HUSH = '(prefers-reduced-motion: reduce), (forced-colors: active), (prefers-contrast: more)';
const html = import.meta.env.SSR ? (await import('../about/still')).stil() : '';

export function Wtch({ root, body }: { root: RefObject<HTMLDivElement | null>; body: RefObject<HTMLDivElement | null> }) {
  const self = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const hush = matchMedia(HUSH);
    let stop: (() => void) | undefined;
    let view: IntersectionObserver | undefined;
    let left = false;
    const quit = () => {
      view?.disconnect();
      stop?.();
      stop = undefined;
    };
    const init = async () => {
      quit();
      if (hush.matches) return;
      const { desk } = await import('../about/desk');
      if (left || hush.matches || stop) return;
      view?.disconnect();
      view = new IntersectionObserver(([one]) => {
        if (one.isIntersecting) return;
        view?.disconnect();
        stop ??= desk(root.current!, body.current!, self.current!);
      });
      view.observe(body.current!);
    };
    const go = () => void init().catch(() => {});
    go();
    hush.addEventListener('change', go);
    return () => {
      left = true;
      quit();
      hush.removeEventListener('change', go);
    };
  }, [root, body]);

  return (
    <div className="desk" aria-hidden="true">
      <div ref={self} className="watch" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
