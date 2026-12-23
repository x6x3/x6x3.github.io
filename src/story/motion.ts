import { gsap } from '../motion/gsap';
import { foll } from '../motion/scroll';
import { lngs as srcs } from '../content/machine';
import type { Clip } from '../mark/clip';
import { MARK } from '../mark/poses';
import { draw, hand, type Rig } from '../mark/rig';
import { clmb, wlkr } from './acts';
import { cap, far, mix, part as span, slab, soft, type Plan } from './deep';
import { bts, plyd, both, toks } from './model';

type Tl = gsap.core.Timeline;

const all = (root: Element, sel: string) => [...root.querySelectorAll<HTMLElement>(sel)];
const box = (el: Element) => el.getBoundingClientRect();
const psd = () => gsap.timeline({ paused: true, defaults: { ease: 'none' } });
const HELD = { from: 0, to: 1, lag: 0.06 };

const fade = (tl: Tl, els: gsap.TweenTarget, from: number, to: number, at: number, dur: number, stag: gsap.StaggerVars | number = 0) =>
  tl.fromTo(els, { opacity: from }, { opacity: to, duration: dur, stagger: stag, immediateRender: false }, at);

const drop = (u: number) => u * u * 1.5 - u * 0.5;

function act(tl: Tl, prsn: Element, move: Clip, at: number, rate: number, also?: (rig: Rig, t: number) => void, undo?: () => void) {
  const now = { t: 0 };
  const show = () => {
    const rig = move(now.t);
    draw(prsn, rig);
    also?.(rig, now.t);
  };
  tl.fromTo(now, { t: 0 }, { t: move.long, duration: move.long * rate, onUpdate: show, data: () => (draw(prsn, MARK), undo?.()) }, at);
}

const quad = gsap.parseEase('power2.inOut');

function roll(tl: Tl, els: HTMLElement[], at: number, long: number, from: number, to: number) {
  const now = { t: 0 };
  const lag = els.length > 1 ? 0.45 / (els.length - 1) : 0;
  const show = () => els.forEach((el, i) => {
    const a = mix(from, to, quad(span(now.t, [i * lag, i * lag + 0.55])));
    const w = Math.abs(a);
    const turn = (a * Math.PI) / 2;
    el.style.opacity = w === 1 ? '0' : w ? `${Math.cos(turn) ** 0.8}` : '';
    el.style.transform = w && w < 1
      ? `perspective(${far()}px) translate3d(0,${(-0.75 * Math.sin(turn)).toFixed(3)}em,${(0.75 * (Math.cos(turn) - 1)).toFixed(3)}em) rotateX(${turn.toFixed(4)}rad)`
      : '';
  });
  tl.fromTo(now, { t: 0 }, { t: 1, duration: long, onUpdate: show, data: () => els.forEach((el) => (el.style.opacity = el.style.transform = '')) }, at);
}

type Drv = (tl: Tl, el: Element, opts: Parameters<typeof foll>[2], fn?: (p: number) => void) => void;

function scns(make: (drv: Drv) => void) {
  const stps: (() => void)[] = [];
  make((tl, el, opts, fn) => {
    tl.progress(1).progress(0);
    const stop = foll(el, (p) => {
      tl.progress(p);
      fn?.(p);
    }, opts);
    stps.push(() => {
      stop();
      const twns = tl.getChildren(true, true, false) as gsap.core.Tween[];
      const tchd = twns.flatMap((twn) => twn.targets<Element>());
      for (const { data } of twns) data?.();
      tl.kill();
      gsap.set(tchd.filter((targ) => targ instanceof Element), { clearProps: 'all' });
    });
  });
  return () => stps.forEach((stop) => stop());
}

export function lng(root: HTMLElement, pin: boolean) {
  const figs = all(root, '.source');
  const code = figs.map((fig) => all(fig, '.t'));

  return scns((drv) => {
    if (!pin) {
      const edge = 1 - (box(root.querySelector('.tongues-bytes')!).height + 14) / innerHeight;
      for (const fig of figs) {
        for (const line of [fig.querySelector('figcaption')!, ...all(fig, '.line')]) {
          const tl = psd();
          const rest = all(line, '.t:not(.core)');
          tl.fromTo(line, { opacity: 0 }, { opacity: 1, duration: 0.5 }, 0);
          const icon = all(line, '.tongue-icon');
          if (icon.length) tl.from(icon, { x: -14, duration: 0.8, ease: 'power2.out' }, 0.2);
          if (rest.length) roll(tl, rest, 0.2, 0.8, -1, 0);
          drv(tl, line, { from: edge, to: edge - 0.11 });
        }
      }
      return;
    }

    const tl = psd();
    const nams = all(root, 'figcaption');
    const lsts = srcs.map(({ src: sour }) => toks(sour));
    const at = code.map((list) => list.map(box));
    const strs = [0.25, 0.92, 1.55];
    gsap.set(code.slice(1).flat(), { opacity: 0 });
    gsap.set(nams.slice(1), { opacity: 0.5 });

    strs.forEach((t, i) => {
      const prs = both(lsts[i], lsts[i + 1]);
      const stay = [new Set(prs.map(([a]) => a)), new Set(prs.map(([, b]) => b))];
      const left = code[i].filter((_, k) => !stay[0].has(k));
      const soon = code[i + 1].filter((_, k) => !stay[1].has(k));
      if (left.length) roll(tl, left, t - 0.04, 0.24, 0, 1);
      if (soon.length) roll(tl, soon, t + 0.3, 0.26, -1, 0);
      fade(tl, nams[i], 1, 0.5, t + 0.2, 0.14);
      fade(tl, nams[i + 1], 0.5, 1, t + 0.2, 0.14);
      prs.forEach(([a, b], k) => {
        const x = at[i + 1][b].left - at[i][a].left;
        const y = at[i + 1][b].top - at[i][a].top;
        const go = t + 0.11 + 0.07 * (k / prs.length);
        const move = { duration: 0.24, immediateRender: false };
        tl.fromTo(code[i][a], { x: 0 }, { x, ...move, ease: 'power2.inOut' }, go);
        tl.fromTo(code[i][a], { y: 0 }, { y, ...move, ease: 'power3.inOut' }, go);
        tl.fromTo(code[i + 1][b], { x: -x }, { x: 0, ...move, ease: 'power2.inOut' }, go);
        tl.fromTo(code[i + 1][b], { y: -y }, { y: 0, ...move, ease: 'power3.inOut' }, go);
        fade(tl, code[i][a], 1, 0, go + 0.12, 0.0001);
        fade(tl, code[i + 1][b], 0, 1, go + 0.12, 0.0001);
      });
    });
    tl.set({}, {}, plyd.lngs);
    drv(tl, root, HELD);
  });
}

const LIT = [243, 244, 245];
const DIM = [164, 168, 175];
const LOW = [107, 111, 118];
const down = (u: number) => 1.5 * u * (1 - u) + u ** 3;

function unfd(tl: Tl, row: HTMLElement, mem: DOMRect[], t: number, long: number) {
  const enc = all(row, '.enc .b');
  const crss = row.querySelector('.cross')!;
  const fall = long * 0.5;
  tl.fromTo(crss, { yPercent: -100 }, { yPercent: 0, duration: fall, ease: down }, t);
  tl.fromTo(crss.firstElementChild, { yPercent: 100 }, { yPercent: 0, duration: fall, ease: down }, t);
  const seat = enc.map(box);
  const axis = (seat[0].left + seat[3].right) / 2;
  const rise = mem[0].top + mem[0].height / 2 - seat[0].top - seat[0].height / 2;
  const size = mem[0].height / seat[0].height;
  const eye = far();
  const now = { t: 0 };
  const top = row.querySelector<HTMLElement>('.mem')!;
  const show = () => {
    const u = now.t;
    top.style.cssText = u && u < 1 ? 'position:relative;z-index:300;background:var(--page)' : '';
    const turn = Math.PI * (1 - soft(cap((u - 0.08) / 0.84)));
    enc.forEach((el, k) => {
      const css = el.style;
      css.opacity = `${u ? 1 : 0}`;
      if (u === 1) return (css.transform = css.zIndex = css.background = css.color = '');
      const arm = seat[k].left + seat[k].width / 2 - axis;
      const z = arm * Math.sin(turn);
      const near = eye / (eye - z);
      const x = arm * Math.cos(turn) * near - arm;
      const y = rise * (1 - down(u)) + z * 0.3;
      css.zIndex = `${Math.round(z) + 200}`;
      css.background = 'var(--page)';
      const lit = Math.sin(turn) * Math.sign(arm);
      css.color = `rgb(${DIM.map((c, n) => Math.round(mix(c, lit > 0 ? LIT[n] : LOW[n], Math.abs(lit)))).join(' ')})`;
      css.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${(mix(size, 1, soft(u)) * near).toFixed(4)})`;
    });
  };
  tl.fromTo(now, { t: 0 }, { t: 1, duration: long, onUpdate: show, data: () => [top, ...enc].forEach((el) => (el.style.cssText = '')) }, t);
  tl.fromTo(row.querySelector('.head'), { opacity: 0, x: -18 }, { opacity: 1, x: 0, duration: long * 0.6, ease: 'power2.out' }, t + long * 0.75);
}

function row(part: HTMLElement, pin: boolean) {
  const last = document.querySelector<HTMLElement>(`.tongues[data-live=${pin ? 'pin' : 'flow'}] .tongues-bytes`);
  const side = pin || getComputedStyle(part).gridTemplateColumns.includes(' ');
  return side ? last : null;
}

function dec(tl: Tl, part: HTMLElement, note: Element | null, pin: boolean) {
  const rows = all(part, '.decode li');
  const head = row(part, pin);
  const mem = all(part, '.mem .b');
  const stg = box(part.querySelector('.decode')!);
  const src = head && all(head, '.b').map(box);
  const top = !head ? 0 : pin ? box(head).top : stg.top + box(head).top - box(head.previousElementSibling!).bottom;
  const ptch = stg.width / 12;
  const seat = mem.map(box);

  if (src) {
    fade(tl, mem, 0, 1, 0.02, 0.0001);
    gsap.set(mem, { opacity: 0 });
    fade(tl, head!.querySelector('.bytes')!, 1, 0, 0.02, 0.0001);
  }
  mem.forEach((b, i) => {
    const to = seat[i];
    const grp = Math.floor(i / 4);
    const x = (src ? src[i].left : stg.left + ptch * i) - to.left;
    const y = src ? src[i].top - top - (to.top - stg.top) : stg.top - to.top;
    const gap = (grp - 1) * (pin ? to.width * 0.42 : 0);
    const scl = pin ? 1 : src ? src[i].width / to.width : Math.min(1, (ptch * 0.76) / to.width);
    const move = { transformOrigin: '0 0', ease: 'power2.inOut', duration: 0.3, immediateRender: false };
    tl.fromTo(b, { x, y, scale: scl }, { x: x + gap, transformOrigin: '0 0', ease: 'power2.inOut', duration: 0.12 }, 0.03);
    if (pin) {
      const at = 0.15 + grp * 0.055 + 0.012 * (x < 0 ? 3 - (i % 4) : i % 4);
      tl.fromTo(b, { y }, { y: 0, ...move, duration: 0.29 }, at);
      tl.fromTo(b, { x: x + gap, scale: scl }, { x: 0, scale: 1, ...move, duration: 0.28 }, at + 0.035);
    }
    else {
      const at = 0.05 + (2 - grp) * 0.06;
      tl.fromTo(b, { y }, { y: 0, ...move, ease: 'power2.out' }, at);
      tl.fromTo(b, { x, scale: scl }, { x: 0, scale: 1, ...move, ease: 'power2.in' }, at);
    }
  });
  rows.forEach((row, i) => unfd(tl, row, seat.slice(i * 4, i * 4 + 4), 0.54 + i * 0.12, 0.32));
  tl.from(part.querySelector('figcaption'), { opacity: 0, duration: 0.12 }, 0.7);

  const key = part.querySelector('.key')!;
  const near = [...mem, ...all(part, '.cross'), ...all(part, '.decode li:not(:first-child) .ins')];
  fade(tl, near, 1, 0.5, 1.42, 0.16);
  tl.fromTo(key, { scale: 1 }, { scale: pin ? 1.42 : 1.22, transformOrigin: '0 72%', duration: 0.2, ease: 'power2.inOut' }, 1.42);
  if (note) tl.from(note, { opacity: 0, y: 10, duration: 0.14 }, 1.5);
}

const SAG = 6;

function cord(flr: HTMLElement) {
  const el = flr.querySelector<HTMLElement>('.ground')!;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  const { width: wide, left } = box(el);
  const lows = [0, 0];
  const mids = all(flr, '.cell').map((cell) => box(cell).left - left);
  svg.append(path);
  el.append(svg);
  el.dataset.cord = '';
  const draw = () => {
    const pts = [[0, 0], ...mids.map((x, i) => [x, lows[i]]), [wide, 0]];
    path.setAttribute('d', pts.map(([x, y], i) => {
      if (!i) return `M${x} .5`;
      const [a, b] = pts[i - 1];
      const mid = (x - a) / 2.6;
      return `C${(a + mid).toFixed(1)} ${(b + 0.5).toFixed(2)} ${(x - mid).toFixed(1)} ${(y + 0.5).toFixed(2)} ${x.toFixed(1)} ${(y + 0.5).toFixed(2)}`;
    }).join(''));
  };
  draw();
  return {
    foot(lane: number, x: number) {
      mids[lane] = x - left;
    },
    low(lane: number, y: number) {
      if (Math.abs(lows[lane] - y) < 0.01) return;
      lows[lane] = y;
      draw();
    },
    stop() {
      svg.remove();
      delete el.dataset.cord;
    },
  };
}

function walk(tl: Tl, flrs: HTMLElement[], cuts: ReturnType<typeof cord>[], lane: number, t: number, beat: number) {
  const cels = flrs.map((flr) => all(flr, '.cell')[lane]);
  const fig = cels[3].querySelector<HTMLElement>('.walker')!;
  const [crd, prsn] = fig.children as unknown as HTMLElement[];
  const [byte, ans] = all(crd, 'code');
  const res = cels[3].querySelector<HTMLElement>('.told code')!;
  const move = wlkr('match' in cels[3].dataset);
  const unit = box(prsn).height / 256;
  const foot = box(cels[3]).bottom;
  const hs = cels.map((cell) => box(cell).bottom - foot);
  const over = box(flrs[3].querySelector('.head')!).bottom <= box(cels[3]).top;

  const [from, to] = [box(ans), box(res)];
  const mid = box(prsn);
  cuts.forEach((one) => one.foot(lane, mid.left + mid.width / 2));
  const sway = { t: 0 };
  const swng = () => {
    let down = 0;
    cuts.forEach((one, i) => {
      const on = (sway.t - i - 0.2) * 1.5;
      const off = (sway.t - i - 1.03) * 1.5;
      const rest = SAG * (1 - Math.exp(-4.2 * on) * Math.cos(11 * on));
      const low = on <= 0 ? 0 : i === 3 || off <= 0 ? rest : SAG * Math.exp(-3.6 * off) * Math.cos(12 * off);
      const fall = i === 3 ? low * (1 - 0.5 * soft(cap((sway.t - 4) / 0.8))) : low;
      one.low(lane, sway.t >= 4.8 && i < 3 ? 0 : fall);
      if (on > 0 && (i === 3 || off <= 0)) down = fall;
    });
    fig.style.translate = down ? `0 ${down.toFixed(2)}px` : '';
  };
  tl.fromTo(sway, { t: 0 }, { t: 4.8, duration: 4.8 * beat, onUpdate: swng, data: () => (fig.style.translate = '') }, t);
  const load = (rig: Rig) => (Math.max(hand(rig, 0)[1], hand(rig, 1)[1]) - 19) * unit;
  const held = load(move(3.5));
  act(tl, prsn, move, t, beat, (rig, at) => {
    const up = 18 * (1 - Math.min(1, at / 0.17) ** 2);
    crd.style.transform = `translateY(${((at < 3.5 ? load(rig) : held) - up).toFixed(2)}px)`;
  }, () => (crd.style.transform = ''));
  fade(tl, fig, 0, 1, t, beat * 0.12);
  gsap.set(fig, { opacity: 0, y: hs[0] });
  gsap.set(ans, { opacity: 0 });
  cels.forEach((cell, i) => {
    const at = t + i * beat;
    if (i) {
      tl.fromTo(fig, { y: hs[i - 1] }, { y: hs[i], duration: beat * 0.18, ease: drop, immediateRender: false }, at + beat * 0.02);
      if (over) {
        fade(tl, fig, 1, 0, at + beat * 0.04, beat * 0.05);
        fade(tl, fig, 0, 1, at + beat * 0.18, beat * 0.06);
      }
    }
    if (i < 3) tl.from(cell.querySelector('.told'), { opacity: 0, x: 12, duration: beat * 0.34, ease: 'power3.out' }, at + beat * 0.26);
  });
  const turn = t + beat * 2.62;
  tl.fromTo(byte, { scaleY: 1 }, { scaleY: 0, duration: beat * 0.1, ease: 'power1.in' }, turn);
  fade(tl, byte, 1, 0, turn + beat * 0.1, 0.0001);
  fade(tl, ans, 0, 1, turn + beat * 0.1, 0.0001);
  const sm = parseFloat(getComputedStyle(byte).fontSize) / parseFloat(getComputedStyle(res).fontSize);
  gsap.set(ans, { scale: sm, transformOrigin: '50% 100%' });
  tl.fromTo(ans, { scaleY: 0 }, { scaleY: sm, duration: beat * 0.12, ease: 'power1.out' }, turn + beat * 0.1);
  const args = t + beat * 3.5;
  const go = { duration: beat * 0.34, immediateRender: false };
  tl.fromTo(ans, { x: 0, scaleX: sm }, { x: to.left + to.width / 2 - from.left - from.width / 2, scaleX: 1, ...go, ease: 'power1.inOut' }, args);
  tl.fromTo(ans, { y: 0, scaleY: sm }, { y: to.bottom - from.bottom - held, scaleY: 1, ...go, ease: drop }, args);
  fade(tl, ans, 1, 0, args + beat * 0.34, 0.0001);
  fade(tl, res, 0, 1, args + beat * 0.34, 0.0001);
  gsap.set(res, { opacity: 0 });
}

function hit(tl: Tl, part: HTMLElement, t: number) {
  const fly = part.querySelector<HTMLElement>('.found')!;
  tl.from(fly.querySelector('.found-line'), { opacity: 0, y: 12, duration: 0.14 }, t + 0.7);
  act(tl, fly.querySelector('.found-mark')!, clmb, t + 1.14, 0.52);
}

function test(part: HTMLElement, plan: Plan, from: number, held: boolean) {
  const deck = slab(part, plan, from, held);
  let last: number | null | undefined;
  const say = (byte: number | null) => {
    if (byte !== last) part.dispatchEvent(new CustomEvent('test', { detail: (last = byte) }));
  };
  const hold = () => deck.hold();
  part.addEventListener('hold', hold);
  return {
    deck,
    show: (t: number) => {
      deck.show(t);
      say(deck.byte(t));
    },
    stop: () => {
      part.removeEventListener('hold', hold);
      deck.stop();
      say(null);
    },
  };
}

export function read(root: HTMLElement, pin: boolean) {
  const [frst, sec, thrd] = all(root, '.part');
  const flrs = all(sec, '.floor');
  let undo = () => {};

  const stop = scns((drv) => {
    const a = psd();
    const b = psd();
    const cuts = flrs.map(cord);
    undo = () => cuts.forEach((one) => one.stop());
    dec(a, frst, pin ? frst.querySelector('.part-note') : null, pin);

    if (!pin) {
      drv(a, frst.querySelector('.decode')!, { from: 0.8, to: 0.62 });
      walk(b, flrs, cuts, 0, 0, 0.5);
      walk(b, flrs, cuts, 1, 0.2, 0.5);
      drv(b, sec.querySelector('.trace')!, { from: 0.7, to: 0.78 });
      const last = thrd.querySelector('.found')!;
      const c = psd();
      const unit = (0.24 * innerHeight + box(last).height) / 1.66;
      const area = box(thrd.querySelector('.sieve')!);
      const away = box(last).top - area.top;
      const from = Math.min(0.6, Math.max(0.42, 1.02 - area.height / innerHeight));
      const run = ((from - 0.55) * innerHeight + area.height) / unit;
      const go = Math.max(run * 0.42, (away - (0.86 - from) * innerHeight) / unit);
      const seen = (from * innerHeight + area.height * 0.15 - 90) / unit;
      const plan: Plan = { lean: [0.04, 0.34], run: [0.14, run], fly: [Math.min(go, Math.max(seen, run * 0.42)), go + 0.5], flat: [run, run + 0.32] };
      const deal = test(thrd, plan, go + 0.1, false);
      hit(c, thrd, go + 0.1);
      const long = Math.max(c.duration(), run + 0.34);
      c.set({}, {}, long);
      drv(c, last, { from: from + away / innerHeight, to: from + (away + box(last).height - long * unit) / innerHeight }, (p) => deal.show(p * long));
      undo = () => {
        cuts.forEach((one) => one.stop());
        deal.stop();
      };
      return;
    }

    const { lap: ovrl, len: lngt } = bts.stic;
    const swap = lngt + 1 - ovrl;
    const hds = all(frst, '.decode .head');
    const seat = all(sec, '.floor .head').slice(1);
    const lit = all(frst, '.enc, figcaption');
    const dim = all(frst, '.mem .b, .cross');
    fade(a, all(frst, '.decode li:not(:first-child) .ins'), 0.5, 1, swap - 0.14, 0.12);
    a.fromTo(frst.querySelector('.key'), { scale: 1.42 }, { scale: 1, duration: 0.12, ease: 'power2.inOut', immediateRender: false }, swap - 0.14);
    fade(a, lit, 1, 0, swap - 0.04, 0.16);
    fade(a, dim, 0.5, 0, swap - 0.04, 0.16);
    fade(a, all(frst, '.decode .means'), 1, 0, swap - 0.12, 0.12);
    a.set({}, {}, lngt);
    drv(a, frst, HELD);

    a.progress(swap / lngt);
    const stg = [box(frst.querySelector('.decode')!).top, box(sec.querySelector('.trace')!).top];
    gsap.set(all(sec, '.trace'), { opacity: 0 });
    fade(b, all(sec, '.trace'), 0, 1, 0.03, 0.0001);
    b.fromTo(hds, { visibility: 'visible' }, { visibility: 'hidden', duration: 0.0001, immediateRender: false }, 0.03);
    fade(b, seat.map((head) => head.querySelector('.means')), 0, 1, 0.34, 0.12);
    gsap.set(seat.map((head) => head.querySelector('.means')), { opacity: 0 });
    hds.forEach((head, i) => {
      const from = box(head.querySelector('.ins')!);
      const to = box(seat[i].querySelector('.ins')!);
      const size = (el: Element) => parseFloat(getComputedStyle(el).fontSize);
      const scl = size(head.querySelector('.ins')!) / size(seat[i].querySelector('.ins')!);
      b.fromTo(seat[i], {
        x: from.left - to.left, y: from.top - stg[0] - (to.top - stg[1]), scale: scl, transformOrigin: '0 0',
      }, { x: 0, y: 0, scale: 1, duration: 0.36, ease: 'power2.inOut' }, 0.08 + i * 0.03);
    });
    a.progress(0);
    b.from([flrs[0].querySelector('.head'), ...all(sec, '.ground')], { opacity: 0, duration: 0.12 }, 0.4);
    walk(b, flrs, cuts, 0, 0.6, 0.27);
    walk(b, flrs, cuts, 1, 1.5, 0.2);
    b.set({}, {}, plyd.rtim);
    drv(b, sec, HELD);

    const c = psd();
    const plan: Plan = { lean: [0.08, 0.42], run: [0.16, 1.24], fly: [1.24, 1.98], gone: [1.26, 1.78] };
    const bits = test(thrd, plan, 1.58, true);
    hit(c, thrd, 1.58);
    c.set({}, {}, plyd.tool);
    drv(c, thrd, HELD, (p) => bits.show(p * plyd.tool));

    const rch = () => {
      const pace = bts.tool.len / plyd.tool;
      const top = -box(thrd).top / innerHeight;
      if (top >= 0 && top <= plan.fly[0] * pace) return bits.deck.hold();
      bits.deck.hold(0.05);
      scrollBy({ top: (0.05 * pace - top) * innerHeight, behavior: 'instant' });
    };
    thrd.addEventListener('reach', rch);
    undo = () => {
      cuts.forEach((one) => one.stop());
      thrd.removeEventListener('reach', rch);
      bits.stop();
    };
  });

  return () => {
    undo();
    stop();
  };
}
