import { STRK } from '../mark/geometry';
import { cast } from './cast';
import { BOXS, cont, EDGE, SEGS, type Cont } from './contours';
import { meas, type Page } from './measure';

const DRFT = 3400;
const QUAL = [1, 0.75, 0.55];
const PTCH = 16;
const NEAR = 7.5;
const TALL = 250;
const FROM = 350;
const TO = 129;
const REST = 6e6;
const LIVE = 4.6e6;

const SPAN = 1.32;
const BANK = 0.4;
const TURN = Math.PI / 180;

const ease = (a: number, b: number, v: number) => {
  const t = unit((v - a) / (b - a));
  return t * t * t * (t * (6 * t - 15) + 10);
};
const unit = (v: number) => Math.min(1, Math.max(0, v));

export function mntl(root: HTMLElement, rest: boolean) {
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  let cnv: HTMLCanvasElement;
  let cntr: Cont | null = null;
  let page: Page;
  let stal = true;
  let raf = 0;
  let rtry = 0;
  let recv = false;
  let shwn = false;
  let rdy = false;

  let last = 0;
  let strd = 0;
  let phas = 0;
  let scrl = NaN;
  let qual = 0;
  let slow = 0;
  let wdth = 0;
  let hght = 0;
  let rat = 0;
  const ptr = { x: 0, y: 0, at: -1e4 };
  const prss = { x: 0, y: 0, frc: 0 };
  const lean = { x: 0, y: 0 };
  let flat = true;

  function fit() {
    root.style.height = rest ? `${page.height}px` : '';
    const [w, h] = [root.clientWidth, root.clientHeight];
    const cap = rest ? Math.min(1.5, Math.sqrt(REST / (w * h))) : Math.max(1.5, Math.min(2, Math.sqrt(LIVE / (w * h))));
    const next = Math.min(devicePixelRatio || 1, cap) * QUAL[qual];
    if (w === wdth && h === hght && next === rat) return;
    [wdth, hght, rat] = [w, h, next];
    cntr!.fit(w, h, next);
  }

  function plc(top: number, esd: number) {
    const u = cntr!.unis;
    const view = rest ? innerHeight : hght;
    const { abt, code, work, fig, hero } = page;

    let cnt = 0;
    for (const box of page.boxs) {
      const { x, y, w, h } = box.at(top);
      if (cnt === BOXS || y + h < -300 || y - h > hght + 300) continue;
      u.uBox.value[cnt++].set(x, y, w, h);
    }
    u.uCnt.value = cnt;
    const pane = cast.el?.getBoundingClientRect();
    const by = pane?.width ?? 0;
    const span = Math.min(by * 0.6, 460);
    u.uNum.value = 0;
    if (pane && !rest && pane.bottom > -span && pane.top < hght + span) {
      const [x, y] = [(pane.left + pane.right) / 2, (pane.top + pane.bottom) / 2];
      u.uNum.value = Math.min(SEGS, cast.segs.length);
      u.uMid.value.set(x, y, span, by);
      cast.segs.slice(0, SEGS).forEach(([x0, y0, x1, y1, wt], i) => {
        u.uSeg.value[i].set(x + x0 * by, y + y0 * by, x + x1 * by, y + y1 * by);
        u.uWt.value[i] = wt;
      });
    }
    u.uVw.value = view;
    u.uRms.value.set(abt - top, code - top, work - top);
    u.uEnt.value = rest ? 1 : unit((1.6 * esd) / hero);

    const sm = fig.size / TALL;
    const ptch = ((STRK / 2) * sm) / (EDGE - 0.5);
    const last = page.height - view;
    const near = 0.35 * (abt - esd) + 0.5 * view;
    const far = unit((esd - last) / (SPAN * view) + 1);
    const late = rest ? 1 : ease(0.12, 0.86, far);
    const wide = Math.min(NEAR, 0.0057 * wdth, 0.0024 * wdth + 0.0025 * view);
    const zoom = wide * (sm / wide) ** ease(0.35, 0.96, far);
    const seat = fig.y - top;

    if (rest) {
      u.uNr.value.set(wdth * 0.5, abt + 0.5 * view, NEAR, FROM);
      u.uEnd.value.set(fig.x, seat, sm, TO);
      u.uPtc.value.set(PTCH, ptch);
      u.uSwy.value.set(1, 0);
      u.uGth.value.set(0, 1);
    } else {
      const drop = Math.max(0, last - SPAN * view - esd);
      const x = wdth * 0.5 + (fig.x - wdth * 0.5) * ease(0.3, 1, far);
      const y = seat - 0.3 * view * ease(0, 0.4, far) * (1 - ease(0.5, 0.95, far)) - 0.65 * drop;
      const tilt = 73 * ease(0, 0.4, far) * (1 - ease(0.52, 0.98, far));
      const turn = -32 * ease(0, 0.5, far) * (1 - ease(0.48, 0.98, far));
      const hold = unit(tilt / 30);
      const a = (tilt + 1.4 * lean.y * hold) * TURN;
      const b = (turn + 2 * lean.x * hold) * TURN;
      const [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
      u.spin.value.set(cb, -sb, 0, ca * sb, ca * cb, -sa, sa * sb, sa * cb, ca);
      u.slew.value = BANK * Math.sin(1.57 * Math.max(-1, Math.min(1, (0.5 * (abt + code) - esd) / view - 0.5)));
      u.eye.value.set(wdth / 2, view / 2, 0.75 * Math.hypot(wdth, view));
      u.rise.value = ease(0.04, 0.4, far) * (1 - ease(0.6, 0.98, far));
      u.land.value = unit(tilt / 24);
      u.calm.value = unit(drop / (0.2 * view));
      flat = tilt < 0.01;
      u.uNr.value.set(wdth * 0.5, near, NEAR, FROM);
      u.uEnd.value.set(x, y, zoom, TO);
      u.uPtc.value.set(PTCH, PTCH + (ptch - PTCH) * late);
      u.uSwy.value.set(1, 1 - late);
      u.uGth.value.set(0, late ** 2);
    }
    u.uSpl.value = work - top;
    return rest || (top + hght > abt - 0.1 * view && top < code && esd > 0) || top + hght > work;
  }

  function pace(step: number) {
    if (step > 250) return;
    slow = step > 26 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow < 14 || qual === QUAL.length - 1) return;
    qual++;
    slow = 0;
  }

  function frm(now: number) {
    raf = 0;
    if (!cntr) return;
    const step = last ? now - last : 16;
    if (last && step < 12) return wake();
    if (stal) page = meas(rest);
    stal = false;
    fit();

    const top = rest ? 0 : scrollY;
    const u = cntr.unis;
    let mvng = false;
    if (!rest) {
      strd ||= now;
      const foll = 1 - Math.exp(-step / 130);
      const engy = unit(1 - (now - strd) / DRFT);
      phas += (step / 1000) * engy * engy;
      mvng = engy > 0;

      scrl = Math.abs(top - scrl) > 0.5 ? scrl + (top - scrl) * foll : top;
      mvng ||= scrl !== top;

      const hold = unit(1 - (now - ptr.at) / 1600);
      prss.x += (ptr.x - prss.x) * foll;
      prss.y += (ptr.y - prss.y) * foll;
      prss.frc += (hold * hold - prss.frc) * foll;
      if (ptr.at > 0) {
        lean.x += ((2 * ptr.x) / wdth - 1 - lean.x) * foll;
        lean.y += ((2 * ptr.y) / hght - 1 - lean.y) * foll;
      }
      u.uTm.value = phas;
      u.uPrs.value.set(prss.x, prss.y, 0.5 * prss.frc);
    }

    const here = plc(top, rest ? 0 : scrl);
    if (here || shwn) {
      cntr.draw(flat);
      cnv.dispatchEvent(new Event('drawn'));
      root.dataset.drawn = '';
    }
    shwn = here;
    if (!here) scrl = top;
    mvng &&= here;
    if (mvng) pace(step);
    last = mvng ? now : 0;
    if (mvng) wake();
  }

  function wake() {
    if (!raf && rdy && !document.hidden) raf = requestAnimationFrame(frm);
  }
  const stir = () => {
    const now = performance.now();
    if (!raf && now - strd > 500) stal = true;
    strd = now;
    wake();
  };
  const redo = () => {
    stal = true;
    wake();
  };
  const rsum = () => {
    last = 0;
    if (document.hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else {
      redo();
    }
  };
  const pnt = (ev: PointerEvent) => {
    if (ev.pointerType === 'touch' || !fine.matches) return;
    if (prss.frc < 0.02) Object.assign(prss, { x: ev.clientX, y: ev.clientY });
    Object.assign(ptr, { x: ev.clientX, y: ev.clientY, at: performance.now() });
    stir();
  };

  function open() {
    cnv = document.createElement('canvas');
    cntr = cont(cnv, true);
    if (!cntr) return;
    wdth = 0;
    cnv.addEventListener('webglcontextlost', lost);
    root.append(cnv);
    const mine = cntr;
    const init = () => {
      if (cntr !== mine) return;
      rdy = shwn = true;
      redo();
    };
    mine.rdy().then(init, init);
  }
  function shut() {
    cancelAnimationFrame(raf);
    raf = 0;
    delete root.dataset.drawn;
    cnv.removeEventListener('webglcontextlost', lost);
    cnv.remove();
    cntr?.dsps();
    cntr = null;
    rdy = false;
  }
  function lost() {
    shut();
    if (recv) return;
    recv = true;
    rtry = window.setTimeout(open, 1200);
  }

  root.toggleAttribute('data-still', rest);
  const szs = new ResizeObserver(redo);
  szs.observe(root);
  szs.observe(document.body);
  document.fonts.addEventListener('loadingdone', redo);
  document.addEventListener('visibilitychange', rsum);
  addEventListener('pageshow', rsum);
  if (!rest) {
    addEventListener('scroll', stir, { passive: true });
    addEventListener('pointermove', pnt, { passive: true });
  }
  open();

  return () => {
    clearTimeout(rtry);
    szs.disconnect();
    document.fonts.removeEventListener('loadingdone', redo);
    document.removeEventListener('visibilitychange', rsum);
    removeEventListener('pageshow', rsum);
    removeEventListener('scroll', stir);
    removeEventListener('pointermove', pnt);
    shut();
    root.removeAttribute('data-still');
    root.style.height = '';
  };
}
