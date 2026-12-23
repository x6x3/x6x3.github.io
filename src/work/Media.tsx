import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { tall, type Picture, type Video, type View } from '../content/project';
import { GlassButton } from '../glass';
import { Icon } from '../ui/Icon';

const share = (part: number, whole: number) => `${((-100 * part) / whole).toFixed(2)}%`;

export function Shot({ near, ...picture }: View) {
  const { src, alt, width, height } = picture;
  const close = near && { '--k': (width / near.width).toFixed(3), '--x': share(near.x, width), '--y': share(near.y, height) };
  const spot = near && [near.x, near.y, near.width, near.to?.x, near.to?.y].filter((n) => n !== undefined).join(' ');
  return (
    <picture data-tall={tall(picture) || undefined} data-near={near?.to ? undefined : spot} data-pan={near?.to && spot}>
      <source srcSet={`${src}.avif`} type="image/avif" />
      <img src={`${src}.webp`} alt={alt} width={width} height={height} loading="lazy" decoding="async" style={close as CSSProperties} />
    </picture>
  );
}

export const size = ({ width, height }: Picture) => ({ '--w': `${width}px`, '--r': (width / height).toFixed(4) }) as CSSProperties;

export function Clip({ src, still }: Video) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState<boolean | null>(null);

  useEffect(() => {
    const video = ref.current!;
    const saving = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || saving;
    let shown = calm;
    video.muted = true;
    setPlaying(false);
    const sync = () => setPlaying(!video.paused && !video.ended);
    for (const event of ['play', 'pause', 'ended']) video.addEventListener(event, sync);
    const views = new IntersectionObserver(([{ isIntersecting }]) => {
      if (!isIntersecting) return video.pause();
      if (shown) return;
      shown = true;
      video.play().catch(() => {});
    }, { threshold: 0.6 });
    views.observe(video);
    return () => {
      views.disconnect();
      for (const event of ['play', 'pause', 'ended']) video.removeEventListener(event, sync);
    };
  }, []);

  const toggle = () => {
    const video = ref.current!;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  };

  return (
    <div className="clip" data-tall={tall(still) || undefined}>
      <div className="uncover" style={size(still)}>
        <div>
          <video
            ref={ref}
            src={src}
            poster={`${still.src}.webp`}
            width={still.width}
            height={still.height}
            aria-label={still.alt}
            controls={playing === null}
            playsInline
            muted
            preload="none"
          />
        </div>
      </div>
      {playing !== null && (
        <GlassButton onClick={toggle}>
          <Icon name={playing ? 'pause' : 'play'} />
          {playing ? 'Pause' : 'Play'}
        </GlassButton>
      )}
    </div>
  );
}
