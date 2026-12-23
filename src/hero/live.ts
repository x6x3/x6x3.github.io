import type { Pnt } from '../mark/geometry';
import { foll } from '../motion/scroll';
import { setd } from './first';
import { Drop, Rips, Sprg } from './drop';
import { HAIL, hail, shpe, smth, STND } from './figure';
import { glas, type Glas } from './glass';
import { THIN, WIDE, type Lay } from './wall';

type Prts = { hero: HTMLElement; copy: HTMLElement; box: HTMLElement; rest: HTMLElement; host: HTMLElement };

const HEY = STND + 0.1;
const DONE = HEY + HAIL + 0.3;
const HOLD = 1300;
const QUAL = [1, 0.8, 0.62];
const YAW = 0.2;
const PTCH = 0.13;
const FINE = 7e6;

const clmp = (v: number) => Math.max(-1, Math.min(1, v));

export function mnlv({ hero, copy, box, rest: stl, host }: Prts) {
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const wide = matchMedia('(min-width: 900px) and (min-height: 541px)');
  const lnks = copy.querySelector('.hero-links');
  let gls: Glas | null = null;
  let cnv: HTMLCanvasElement | undefined;
  let lay: Lay;
  let stal = true;
  let near = true;
  let raf = 0;
  let rtry = 0;
  let nap = 0;
  let recv = false;
  let clsd = false;
  let anew = getComputedStyle(stl).opacity === '0' && scrollY < 40;

  let last = 0;
  let qual = 0;
  let slow = 0;
  let szd = '';
  let age = anew ? 0 : HEY - 0.35;
  let gone = 0;
  let ptr: { x: number; y: number; at: number; tch: boolean } | null = null;
  let rips = new Rips();
  let drop = new Drop(rips);
  let spls = !anew;
  const arm = new Sprg();
  const hand = new Sprg(0, 0.002, 0.7);
  const nod = new Sprg(0, 0.002, 0.85);
  const yaw = new Sprg(0, 0.001);
  const ptch = new Sprg(0, 0.001);
  const tipy = new Sprg(0, 0.001, 0.62);
  const tipp = new Sprg(0, 0.001, 0.62);

  function meas() {
    const out = hero.getBoundingClientRect();
    const at = box.getBoundingClientRect();
    const wrds = copy.getBoundingClientRect();
    const cap = Math.max(2, Math.min(3, Math.sqrt(FINE / (out.width * out.height))));
    lay = {
      w: out.width,
      h: out.height,
      rat: Math.min(devicePixelRatio || 1, cap),
      x: at.left - out.left,
      y: at.top - out.top,
      unit: at.width / 256,
      grid: wide.matches ? WIDE : THIN,
      calm: {
        left: wrds.left - out.left - 400, top: wrds.top - out.top, right: wrds.right - out.left, bottom: wrds.bottom - out.top,
      },
    };
    gls!.lay(lay, copy, parseFloat(getComputedStyle(hero).paddingTop));
    szd = '';
    stal = false;
  }

  function want(now: number, top: number): Pnt | null {
    const { x, y, unit, w: wdth, h: hght } = lay;
    if (ptr && now - ptr.at < HOLD) {
      const over = lnks?.getBoundingClientRect();
      const { x: px, y: py } = ptr;
      if (over && px > over.left - 12 && px < over.right + 12 && py > over.top && py < over.bottom) return null;
      const down = py - top - (ptr.tch ? 44 : 0);
      if (px < 0 || px > wdth || down < 0 || down > hght - 30) return null;
      return [(px - x) / unit, (down - y) / unit];
    }
    if (!fine.matches && gone > 0.004 && gone < 0.36) return [140 + 104 * smth(0, 0.15, gone), 40];
    return null;
  }

  function pace(step: number) {
    if (step > 0.25) return;
    slow = step > 0.026 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow < 12 || qual === QUAL.length - 1) return;
    qual++;
    slow = 0;
  }

  function frm(now: number) {
    raf = 0;
    if (!gls || !near) return void (last = 0);
    if (stal) meas();
    const { top } = hero.getBoundingClientRect();
    const step = last ? Math.min(0.25, (now - last) / 1000) : 1 / 60;
    const { w: wdth, h: hght, unit, y, rat: rt } = lay;

    const arvn = age < DONE;
    age += step;
    const goal = age > STND ? want(now, top) : null;
    let mvng = arvn;
    const lean = goal ? [clmp((goal[0] - 128) / 260), clmp((goal[1] - 100) / 220)] : [0, 0];
    const roll = fine.matches ? 0 : smth(0, 0.16, gone);
    const look = [YAW * lean[0] + 0.24 * roll, PTCH * lean[1] - 0.1 * roll];
    if (anew && age < STND + 0.1) look[0] -= 0.3 * (1 - smth(1.05, STND, age));
    if (!spls && age > 0.72) {
      spls = true;
      rips.add([127, 190], 3);
    }
    const wave = hail(age - HEY);
    const prts = Math.ceil(step / 0.008);
    for (let i = 0; i < prts; i++) {
      const dt = step / prts;
      const stir = [
        drop.step(goal, gone < 0.08, dt),
        rips.step(dt),
        yaw.step(look[0], 5.5, dt),
        ptch.step(look[1], 5.5, dt),
        tipy.step(yaw.val, 11, dt),
        tipp.step(ptch.val, 11, dt),
        arm.step(0.13 * lean[1] + 0.05 * lean[0], 5, dt),
        hand.step(arm.val * 0.5 + wave * 0.9, 13, dt),
        nod.step(0.12 * lean[0] - 0.2 * wave, 6, dt),
      ];
      if (i === prts - 1) mvng ||= stir.some(Boolean);
    }

    const shp = shpe({
      time: anew ? age : 9, arm: arm.val + wave, hand: hand.val, nod: nod.val,
      turn: [yaw.val, ptch.val], tips: [tipy.val, tipp.val], gone,
      flr: (hght - y) / unit - 12, trav: hght / unit,
    });

    const shrp = rt * (mvng ? QUAL[qual] : 1);
    if (szd !== (szd = `${wdth},${hght},${shrp}`)) gls.size(wdth, hght, shrp);
    const drwn = gls.draw(shp, drop.bead, {
      wrtn: anew ? Math.min(1, age / 0.55) : 1,
      pull: anew && age < STND ? 8 * Math.sin((Math.PI * age) / STND) : 0,
      rips: rips.list,
    });
    if (!drwn) return lost();
    if (!anew) hero.dataset.live = 'land';
    if (!mvng) setd();
    if (mvng && last) pace(step);
    last = mvng ? now : 0;
    clearTimeout(nap);
    if (mvng) wake();
    else if (goal && ptr) nap = window.setTimeout(wake, Math.max(0, ptr.at + HOLD - now) + 16);
  }

  function wake() {
    if (!raf && gls && near && !document.hidden) raf = requestAnimationFrame(frm);
  }
  const redo = () => {
    stal = true;
    wake();
  };
  const rsum = () => {
    last = 0;
    cancelAnimationFrame(raf);
    raf = 0;
    wake();
  };
  const pnt = (e: PointerEvent) => {
    const tch = e.pointerType === 'touch';
    if (tch && !box.contains(e.target as Node)) return;
    ptr = { x: e.clientX, y: e.clientY, at: performance.now(), tch };
    wake();
  };

  function open() {
    cnv = document.createElement('canvas');
    try {
      gls = glas(cnv);
    } catch {
      hero.dataset.live = 'lost';
      setd();
      return;
    }
    cnv.addEventListener('webglcontextlost', lost);
    host.append(cnv);
    stal = true;
    wake();
  }
  function shut() {
    cancelAnimationFrame(raf);
    clearTimeout(nap);
    raf = last = 0;
    hero.dataset.live = 'lost';
    cnv?.removeEventListener('webglcontextlost', lost);
    cnv?.remove();
    gls?.dsps();
    gls = null;
  }
  function lost() {
    shut();
    if (recv) return;
    recv = true;
    anew = false;
    age = DONE;
    rips = new Rips();
    drop = new Drop(rips);
    rtry = window.setTimeout(open, 1200);
  }

  const vws = new IntersectionObserver(([{ isIntersecting: seen }]) => {
    near = seen;
    rsum();
  });
  vws.observe(hero);
  const szs = new ResizeObserver(() => {
    stal = true;
    if (!cnv?.isConnected) return;
    cancelAnimationFrame(raf);
    frm(performance.now());
  });
  for (const el of [hero, box, copy]) szs.observe(el);
  Promise.allSettled(copy.getAnimations({ subtree: true }).map((a) => a.finished)).then(redo);
  const quit = foll(hero, (p) => {
    gone = p;
    wake();
  }, { from: 0, to: 0, lag: 0.1 });
  document.addEventListener('visibilitychange', rsum);
  addEventListener('pageshow', rsum);
  addEventListener('pointermove', pnt, { passive: true });

  if (anew) {
    hero.dataset.live = 'form';
    open();
  } else {
    const come = stl.getAnimations()[0];
    if (come) come.finished.then(() => !clsd && open(), () => {});
    else open();
  }

  return () => {
    clsd = true;
    clearTimeout(rtry);
    vws.disconnect();
    szs.disconnect();
    quit();
    document.removeEventListener('visibilitychange', rsum);
    removeEventListener('pageshow', rsum);
    removeEventListener('pointermove', pnt);
    if (gls) shut();
    delete hero.dataset.live;
  };
}
