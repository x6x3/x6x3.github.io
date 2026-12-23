import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { tall, type Pic, type Vid, type View } from '../content/project';
import { GBtn } from '../glass';
import { Icon } from '../ui/Icon';

const shr = (part: number, all: number) => `${((-100 * part) / all).toFixed(2)}%`;

export function Shot({ near, ...pic }: View) {
  const { src, alt, w: wdth, h: hght } = pic;
  const shut = near && { '--k': (wdth / near.w).toFixed(3), '--x': shr(near.x, wdth), '--y': shr(near.y, hght) };
  const spot = near && [near.x, near.y, near.w, near.to?.x, near.to?.y].filter((n) => n !== undefined).join(' ');
  return (
    <picture data-tall={tall(pic) || undefined} data-near={near?.to ? undefined : spot} data-pan={near?.to && spot}>
      <source srcSet={`${src}.avif`} type="image/avif" />
      <img src={`${src}.webp`} alt={alt} width={wdth} height={hght} loading="lazy" decoding="async" style={shut as CSSProperties} />
    </picture>
  );
}

export const size = ({ w, h }: Pic) => ({ '--w': `${w}px`, '--r': (w / h).toFixed(4) }) as CSSProperties;

export function Clip({ src, rest: stl }: Vid) {
  const ref = useRef<HTMLVideoElement>(null);
  const [plyg, setP] = useState<boolean | null>(null);

  useEffect(() => {
    const vid = ref.current!;
    const save = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || save;
    let shwn = calm;
    vid.muted = true;
    setP(false);
    const sync = () => setP(!vid.paused && !vid.ended);
    for (const ev of ['play', 'pause', 'ended']) vid.addEventListener(ev, sync);
    const vws = new IntersectionObserver(([{ isIntersecting: seen }]) => {
      if (!seen) return vid.pause();
      if (shwn) return;
      shwn = true;
      vid.play().catch(() => {});
    }, { threshold: 0.6 });
    vws.observe(vid);
    return () => {
      vws.disconnect();
      for (const ev of ['play', 'pause', 'ended']) vid.removeEventListener(ev, sync);
    };
  }, []);

  const togl = () => {
    const vid = ref.current!;
    if (vid.paused) vid.play().catch(() => {});
    else vid.pause();
  };

  return (
    <div className="clip" data-tall={tall(stl) || undefined}>
      <div className="uncover" style={size(stl)}>
        <div>
          <video
            ref={ref}
            src={src}
            poster={`${stl.src}.webp`}
            width={stl.w}
            height={stl.h}
            aria-label={stl.alt}
            controls={plyg === null}
            playsInline
            muted
            preload="none"
          />
        </div>
      </div>
      {plyg !== null && (
        <GBtn onClick={togl}>
          <Icon name={plyg ? 'ps' : 'play'} />
          {plyg ? 'Pause' : 'Play'}
        </GBtn>
      )}
    </div>
  );
}
