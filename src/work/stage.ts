import { gsap } from '../motion/gsap';
import { foll } from '../motion/scroll';
import { cast } from '../field/cast';
import { bulk, look, pane, room, type Veil } from './deep';
import { wait, rows } from './rows';

const HRT = [0.5, 219.5 / 664];
const HALF = 6.5;
const OPEN = 0.37;
const MOST = 3.6e6;
const SLNT = [0.96, -0.28];

const clip = (n: number) => Math.min(1, Math.max(0, n));

function spot(pic: HTMLElement) {
  const near = pic.dataset.near ?? pic.dataset.pan;
  if (!near || !matchMedia('(max-width: 599.98px)').matches) return null;
  const [w, h] = ['width', 'height'].map((side) => Number(pic.querySelector('img')!.getAttribute(side)));
  const [x, y, wide, u = x, v = y] = near.split(' ').map(Number);
  return { by: w / wide, from: [x / w, y / h], to: [u / w, v / h] };
}

export function stg(el: HTMLElement) {
  const find = gsap.utils.selector(el);
  const [box] = find('.frame') as HTMLElement[];
  const [chip] = find('.chip');
  const [flat] = find('.cover');
  const bar = find('.wiper');
  const lens = find('.wiper > span');
  const pics = find('.frame picture') as HTMLElement[];
  const text = find('.views li') as HTMLElement[];
  const cuts: number[][] = JSON.parse(el.dataset.rows ?? '[]');
  const zoom = pics.map(spot);
  const mark = chip && el.dataset.mark ? bulk(el.dataset.mark, pics[0].querySelector('img')!) : null;
  const cam = { side: 0, go: 0 };
  const view = { x: 0, y: 0, w: 0 };
  let veil: Veil | null = null;
  const undo: (() => void)[] = [];
  let line = -1;
  let wide = 0;

  const draw = () => {
    if (!mark || !wide) return;
    const at = look(cam.go, cam.side);
    const [pic] = pics;
    const seen = clip((cam.go - 0.14) / 0.4) ** 1.1;
    const high = box.clientHeight / wide;
    mark.draw(at, view, veil, high, seen);
    cast.segs = [...mark.segs(at), ...pane(at, high, seen ** 2)];
    pic.style.transform = cam.go === 1 ? '' : room(at, wide);
    pic.style.opacity = `${seen}`;
  };
  const tell = (now: number) => {
    if (now === line) return;
    line = now;
    text.forEach((li, i) => li.toggleAttribute('data-ahead', i !== now));
  };

  const at = pics.map((_, i) => (i === 0 ? 0 : 0.5 + (i - 1) * (0.42 / Math.max(1, pics.length - 1))));
  const time = gsap.timeline({ paused: true });
  const all = gsap.context(() => {
    time.set({}, {}, 1);
    if (mark) {
      const scn = box.parentElement!;
      scn.append(mark.el);
      const size = new ResizeObserver(() => {
        const [r, s] = [box, scn].map((one) => one.getBoundingClientRect());
        const full = document.documentElement.clientWidth;
        mark.el.style.left = `${-s.left}px`;
        mark.el.style.width = `${full}px`;
        const high = mark.el.clientHeight;
        const dpr = Math.min(2, devicePixelRatio, Math.sqrt(MOST / (full * high)));
        wide = r.width;
        mark.size(Math.round(full * dpr), Math.round(high * dpr));
        const note = find('.views')[0].getBoundingClientRect();
        const side = note.right <= r.left;
        veil = {
          box: [note.left, note.top - s.top, note.right, note.bottom - s.top].map((n) => n * dpr),
          rch: (side ? 0.3 * r.width + 60 : 0.9 * r.height) * dpr,
          way: side ? SLNT : [0, -1],
        };
        Object.assign(view, { x: (r.left + r.width / 2) * dpr, y: (r.top - s.top + r.height / 2) * dpr, w: wide * dpr });
        draw();
      });
      size.observe(box);
      size.observe(scn);
      undo.push(() => {
        size.disconnect();
        mark.free();
        pics[0].removeAttribute('style');
      });
    }
    if (chip) {
      const next = zoom[1];
      const pull = { at: 0 };
      gsap.set(chip, { opacity: 0, transformOrigin: `50% ${HRT[1] * 100}%` });
      if (at.length > 1) time.to(chip, { opacity: 1, duration: 0.035, ease: 'none' }, at[1] - 0.035);
      if (next) {
        const move = () => {
          const scl = next.by ** pull.at;
          const [xpr, ypr] = HRT.map((mid, i) => (((mid - next.from[i]) * next.by - mid) * 100 * (scl - 1)) / (next.by - 1));
          gsap.set(chip, { scale: scl, xPercent: xpr, yPercent: ypr, force3D: false });
        };
        time.to(pull, { at: 1, duration: 0.085, ease: 'power2.inOut', onUpdate: move }, at[1]);
      }
    }
    if (flat) {
      time.fromTo(flat.firstElementChild, { scale: 1.25, svgOrigin: '128 128' }, { scale: 0.4, svgOrigin: '128 128', duration: 0.3, ease: 'power1.inOut' }, 0);
      time.fromTo(flat, { opacity: 1 }, { opacity: 0, duration: 0.09, ease: 'none' }, 0.22);
    }
    pics.slice(1).forEach((pic, n) => {
      const from = at[n + 1];
      const img = pic.querySelector('img')!;
      const view = zoom[n + 1];
      const by = view?.by ?? 1;
      const pan = { at: 0 };
      const come = { at: 0 };
      let list: ReturnType<typeof rows> | undefined;
      let last = 0;
      const put = (side = last) => {
        last = side;
        const [x, y] = view ? view.from.map((a, i) => (a + (view.to[i] - a) * pan.at) * 100 * by) : [0, 0];
        gsap.set(list ? [img, list.lay] : img, { transformOrigin: '0 0', scale: by, xPercent: side - x, yPercent: -y });
      };
      if (cuts[n + 1]?.length) undo.push(wait(img, () => {
        const high = Number(img.getAttribute('height'));
        list = rows(pic, img, cuts[n + 1].map((y) => y / high), '#fafaf8', view?.from.map((a) => a + 0.5 / by));
        list.move(come.at);
        put();
      }), () => list?.lay.remove());
      const rise = () => list?.move(come.at);
      if (view) {
        put();
        time.to(pan, { at: 1, duration: 0.13, ease: 'sine.inOut', onUpdate: () => put() }, Math.min(0.86, from + 0.17));
      }
      if (n % 2 === 0) {
        const now = from + (chip && view ? 0.08 : 0);
        time.fromTo(pic, { opacity: 0 }, { opacity: 1, duration: 0.045, ease: 'none' }, now);
        time.to(come, { at: 1, duration: 0.09, ease: 'none', onUpdate: rise }, now);
      } else {
        const wipe = { at: -HALF };
        const move = () => {
          const seam = Math.min(100, Math.max(0, wipe.at));
          gsap.set(pic, { xPercent: seam - 100, visibility: seam ? 'visible' : 'hidden' });
          put(100 - seam);
          gsap.set(bar, { xPercent: ((wipe.at - HALF) / (2 * HALF)) * 100 });
          gsap.set(lens, { opacity: clip((50 - HALF - Math.abs(wipe.at - 50)) / 5) });
          come.at = clip((wipe.at - 4) / 92);
          rise();
        };
        move();
        time.to(wipe, { at: 100 + HALF, duration: 0.17, ease: 'sine.inOut', onUpdate: move }, from);
      }
    });
  });

  const high = Number(pics[0].querySelector('img')!.getAttribute('height')) / Number(pics[0].querySelector('img')!.getAttribute('width')) / 2;
  cast.el = box;
  cast.segs = [[-0.5, -high, 0.5, -high, 1], [0.5, -high, 0.5, high, 1], [0.5, high, -0.5, high, 1], [-0.5, high, -0.5, -high, 1]];
  undo.push(() => {
    if (cast.el === box) cast.el = null;
  });

  undo.push(
    foll(el, (p) => {
      time.progress(p);
      tell(at.findLastIndex((from) => p >= from + (from && 0.04)));
    }, { from: 0, to: 1, lag: 0.09 }),
  );
  if (mark) {
    const span = el.offsetHeight / innerHeight;
    const ease = gsap.parseEase('sine.inOut');
    undo.push(foll(el, (p) => {
      cam.go = ease(p);
      draw();
    }, { from: 0.22, to: span - OPEN * (span - 1), lag: 0.09 }));
    undo.push(foll(box, (p) => {
      cam.side = p;
      draw();
    }, { from: 0.8, to: 1, lag: 0.09 }));
  }

  return () => {
    undo.forEach((fn) => fn());
    time.kill();
    all.revert();
    text.forEach((li) => li.removeAttribute('data-ahead'));
  };
}
