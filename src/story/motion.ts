import { gsap } from '../motion/gsap';
import { follow } from '../motion/scroll';
import { KEY, languages as sources } from '../content/machine';
import { beats, played, shared, tokens } from './model';

type Timeline = gsap.core.Timeline;

const all = (root: Element, selector: string) => [...root.querySelectorAll<HTMLElement>(selector)];
const box = (el: Element) => el.getBoundingClientRect();
const paused = () => gsap.timeline({ paused: true, defaults: { ease: 'none' } });
const HELD = { from: 0, to: 1, lag: 0.06 };

/** From one opacity to another, whichever way the page moves. */
const fade = (tl: Timeline, els: gsap.TweenTarget, from: number, to: number, at: number, duration: number, stagger: gsap.StaggerVars | number = 0) =>
  tl.fromTo(els, { opacity: from }, { opacity: to, duration, stagger, immediateRender: false }, at);

type Drive = (tl: Timeline, el: Element, options: Parameters<typeof follow>[2], fn?: (p: number) => void) => void;

function scenes(make: (drive: Drive) => void) {
  const stops: (() => void)[] = [];
  make((tl, el, options, fn) => {
    // Every start and end is read now, while the page still has its written layout.
    tl.progress(1).progress(0);
    const stop = follow(el, (p) => {
      tl.progress(p);
      fn?.(p);
    }, options);
    stops.push(() => {
      stop();
      const touched = tl.getChildren(true, true, false).flatMap((tween) => (tween as gsap.core.Tween).targets<Element>());
      tl.kill();
      gsap.set(touched.filter((target) => target instanceof Element), { clearProps: 'all' });
    });
  });
  return () => stops.forEach((stop) => stop());
}

export function languages(root: HTMLElement, pinned: boolean) {
  const figures = all(root, '.source');
  const code = figures.map((figure) => all(figure, '.t'));

  return scenes((drive) => {
    if (!pinned) {
      for (const [i, figure] of figures.entries()) {
        const tl = paused();
        const rest = code[i].filter((t) => !t.classList.contains('core'));
        tl.from(all(figure, '.tongue-icon'), { opacity: 0, x: -14, duration: 0.3 }, 0);
        tl.from(rest, { opacity: 0, x: 10, duration: 0.3, stagger: { amount: 0.5 } }, 0.2);
        drive(tl, figure, { from: 0.86, to: 0.66 });
      }
      return;
    }

    const tl = paused();
    const names = all(root, 'figcaption');
    const lists = sources.map(({ source }) => tokens(source));
    const at = code.map((list) => list.map(box));
    const starts = [0.25, 0.92, 1.55];
    gsap.set(code.slice(1).flat(), { opacity: 0 });
    gsap.set(names.slice(1), { opacity: 0.5 });

    starts.forEach((t, i) => {
      const pairs = shared(lists[i], lists[i + 1]);
      const stay = [new Set(pairs.map(([a]) => a)), new Set(pairs.map(([, b]) => b))];
      const leaving = code[i].filter((_, k) => !stay[0].has(k));
      const coming = code[i + 1].filter((_, k) => !stay[1].has(k));
      fade(tl, leaving, 1, 0, t, 0.12, { amount: 0.06 });
      fade(tl, coming, 0, 1, t + 0.38, 0.12, { amount: 0.06 });
      fade(tl, names[i], 1, 0.5, t + 0.2, 0.14);
      fade(tl, names[i + 1], 0.5, 1, t + 0.2, 0.14);
      for (const [a, b] of pairs) {
        const x = at[i + 1][b].left - at[i][a].left;
        const y = at[i + 1][b].top - at[i][a].top;
        const move = { duration: 0.28, ease: 'power2.inOut', immediateRender: false };
        tl.fromTo(code[i][a], { x: 0, y: 0 }, { x, y, ...move }, t + 0.13);
        tl.fromTo(code[i + 1][b], { x: -x, y: -y }, { x: 0, y: 0, ...move }, t + 0.13);
        fade(tl, code[i][a], 1, 0, t + 0.27, 0.0001);
        fade(tl, code[i + 1][b], 0, 1, t + 0.27, 0.0001);
      }
    });
    tl.set({}, {}, played.languages);
    drive(tl, root, HELD);
  });
}

/** The crossing lines, followed point by point. */
const across = (u: number) => u * u * (3 - 2 * u);
const down = (u: number) => 1.5 * u * (1 - u) + u ** 3;

function unfold(tl: Timeline, row: HTMLElement, mem: DOMRect[], t: number, long: number) {
  const enc = all(row, '.enc .b');
  const cross = row.querySelector('.cross')!;
  const fall = long * 0.5;
  tl.fromTo(cross, { yPercent: -100 }, { yPercent: 0, duration: fall, ease: down }, t);
  tl.fromTo(cross.firstElementChild, { yPercent: 100 }, { yPercent: 0, duration: fall, ease: down }, t);
  const middle = ({ left, width }: DOMRect) => left + width / 2;
  enc.map(box).forEach((to, k) => {
    // One behind the other, so no two meet where the lines cross.
    const at = t + (3 - k) * long * 0.17;
    tl.fromTo(enc[k], { x: middle(mem[3 - k]) - middle(to) }, { x: 0, duration: fall, ease: across }, at);
    tl.fromTo(enc[k], { y: mem[0].top - to.top }, { y: 0, duration: fall, ease: down }, at);
    tl.fromTo(enc[k], { opacity: 0 }, { opacity: 1, duration: fall * 0.4 }, at + fall * 0.1);
  });
  tl.fromTo(row.querySelector('.head'), { opacity: 0, x: -18 }, { opacity: 1, x: 0, duration: long * 0.6, ease: 'power2.out' }, t + long * 0.75);
}

/** The row of bytes under the four languages, where the next scene can pick it up. */
function row(part: HTMLElement, pinned: boolean) {
  const last = document.querySelector<HTMLElement>(`.tongues[data-live=${pinned ? 'pin' : 'flow'}] .tongues-bytes`);
  const beside = pinned || getComputedStyle(part).gridTemplateColumns.includes(' ');
  return beside ? last : null;
}

function decode(tl: Timeline, part: HTMLElement, note: Element | null, pinned: boolean) {
  const rows = all(part, '.decode li');
  const first = row(part, pinned);
  const mem = all(part, '.mem .b');
  const stage = box(part.querySelector('.decode')!);
  const source = first && all(first, '.b').map(box);
  // Held scenes share the top of the window. In a flowing page the row may still be stuck to its lower edge.
  const top = !first ? 0 : pinned ? box(first).top : stage.top + box(first).top - box(first.previousElementSibling!).bottom;
  const pitch = stage.width / 12;
  const seats = mem.map(box);

  if (source) {
    fade(tl, mem, 0, 1, 0.02, 0.0001);
    gsap.set(mem, { opacity: 0 });
    fade(tl, first!.querySelector('.bytes')!, 1, 0, 0.02, 0.0001);
  }
  mem.forEach((b, i) => {
    const to = seats[i];
    const group = Math.floor(i / 4);
    const x = (source ? source[i].left : stage.left + pitch * i) - to.left;
    const y = source ? source[i].top - top - (to.top - stage.top) : stage.top - to.top;
    const apart = (group - 1) * (pinned ? to.width * 0.42 : 0);
    const scale = pinned ? 1 : source ? source[i].width / to.width : Math.min(1, (pitch * 0.76) / to.width);
    const move = { transformOrigin: '0 0', ease: 'power2.inOut', duration: 0.3, immediateRender: false };
    tl.fromTo(b, { x, y, scale }, { x: x + apart, transformOrigin: '0 0', ease: 'power2.inOut', duration: 0.12 }, 0.03);
    if (pinned) tl.fromTo(b, { x: x + apart, y, scale }, { x: 0, y: 0, scale: 1, ...move }, 0.16 + group * 0.05);
    else {
      // The groups lie closer together here, so each falls clear of the one before it and only then moves across.
      const at = 0.05 + (2 - group) * 0.06;
      tl.fromTo(b, { y }, { y: 0, ...move, ease: 'power2.out' }, at);
      tl.fromTo(b, { x, scale }, { x: 0, scale: 1, ...move, ease: 'power2.in' }, at);
    }
  });
  rows.forEach((row, i) => unfold(tl, row, seats.slice(i * 4, i * 4 + 4), 0.54 + i * 0.12, 0.32));
  tl.from(part.querySelector('figcaption'), { opacity: 0, duration: 0.12 }, 0.7);

  const key = part.querySelector('.key')!;
  const around = [...mem, ...all(part, '.cross'), ...all(part, '.decode li:not(:first-child) .ins')];
  fade(tl, around, 1, 0.5, 1.42, 0.16);
  tl.fromTo(key, { scale: 1 }, { scale: pinned ? 1.42 : 1.22, transformOrigin: '0 72%', duration: 0.2, ease: 'power2.inOut' }, 1.42);
  if (note) tl.from(note, { opacity: 0, y: 10, duration: 0.14 }, 1.5);
}

function walk(tl: Timeline, floors: HTMLElement[], lane: number, t: number, beat: number) {
  const cells = floors.map((floor) => all(floor, '.cell')[lane]);
  const walker = cells[3].querySelector<HTMLElement>('.walker')!;
  const [byte, answer] = all(walker, '.carried code');
  const [head, ...limbs] = all(walker, 'svg > *');
  const match = 'match' in cells[3].dataset;
  const foot = box(cells[3]).bottom;
  const heights = cells.map((cell) => box(cell).bottom - foot);
  // Where the words lie across both lanes, the walker is out of sight while it passes them.
  const across = box(floors[3].querySelector('.head')!).bottom <= box(cells[3]).top;
  const turn = (el: Element, rotation: number, at: number, duration: number) =>
    tl.to(el, { rotation, svgOrigin: '126.8 168.2', duration, ease: 'sine.inOut' }, at);

  tl.fromTo(walker, { opacity: 0, y: heights[0] - (across ? 10 : 20) }, { opacity: 1, y: heights[0], duration: beat * 0.4, ease: 'power2.out' }, t);
  gsap.set(answer, { opacity: 0 });
  cells.forEach((cell, i) => {
    const at = t + i * beat;
    if (i) {
      tl.fromTo(walker, { y: heights[i - 1] }, { y: heights[i], duration: beat * 0.42, ease: 'power2.inOut', immediateRender: false }, at - beat * 0.1);
      if (across) {
        fade(tl, walker, 1, 0, at - beat * 0.06, beat * 0.08);
        fade(tl, walker, 0, 1, at + beat * 0.24, beat * 0.08);
      }
      limbs.forEach((limb, k) => {
        const swing = [26, 0, 13, -13][k];
        if (!swing) return;
        turn(limb, swing, at - beat * 0.1, beat * 0.2);
        turn(limb, 0, at + beat * 0.12, beat * 0.2);
      });
    }
    tl.from(cell.querySelector('.told'), { opacity: 0, x: 10, duration: beat * 0.3, ease: 'power2.out' }, at + beat * 0.36);
  });
  fade(tl, byte, 1, 0, t + beat * 2.4, beat * 0.14);
  fade(tl, answer, 0, 1, t + beat * 2.5, beat * 0.14);
  fade(tl, answer, 1, 0, t + beat * 3.36, beat * 0.2);

  const end = t + beat * 3.4;
  if (match) turn(limbs[0], 34, end, beat * 0.4);
  else {
    turn(limbs[1], 24, end, beat * 0.4);
    tl.to(head, { x: 8, y: 7, duration: beat * 0.4, ease: 'sine.inOut' }, end);
  }
}

/** Where the 0 and the x stand while they are still two characters. */
const BESIDE = { x: -92, y: 121, scaleX: 1.1, scaleY: 1.36, transformOrigin: '50% 50%' };
const FEET = '126.8 251';

function found(tl: Timeline, part: HTMLElement, t: number, cell?: Element) {
  const flight = part.querySelector<HTMLElement>('.found')!;
  const name = flight.querySelector<HTMLElement>('.found-name')!;
  const [mark, six, gap, three] = [...name.children] as HTMLElement[];
  const [letter, x] = [...gap.children];
  const [head, ...limbs] = [...mark.children];
  const digits = [six, three];
  const seats = digits.map(box);
  const advance = seats[0].width;

  // Room for the 0 while it stands beside the x.
  const aside = advance * 0.5;
  tl.fromTo(name, { x: advance * 0.5 + aside }, { x: aside, duration: 0.26, ease: 'power3.inOut' }, t + 0.5);
  tl.to(name, { x: 0, duration: 0.26, ease: 'power2.inOut' }, t + 1.2);
  tl.fromTo(three, { x: -advance }, { x: 0, duration: 0.26, ease: 'power3.inOut' }, t + 0.5);
  if (cell) {
    const from = box(cell.lastElementChild!);
    const lift = from.top + from.height / 2 - box(cell.closest('.sieve')!).top - (seats[0].top + seats[0].height / 2 - box(flight).top);
    tl.fromTo(flight, { opacity: 0 }, { opacity: 1, duration: 0.0001 }, t);
    digits.forEach((digit, k) => {
      const start = from.left + from.width * (0.25 + 0.5 * k) - (seats[k].left + advance + aside);
      tl.fromTo(digit, { x: start, y: lift, scale: from.width / (advance * 2) }, { x: k ? -advance : 0, y: 0, scale: 1, duration: 0.42, ease: 'power3.inOut' }, t);
    });
    tl.fromTo(mark, { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.14, ease: 'power2.out' }, t + 0.36);
  }
  const code = [mark, ...digits];
  tl.to(code, { opacity: 0.5, duration: 0.14 }, t + 0.62);
  fade(tl, letter, 0, 1, t + 0.68, 0.1);
  tl.from(flight.querySelector('.found-line'), { opacity: 0, y: 12, duration: 0.14 }, t + 0.7);
  fade(tl, letter, 1, 0, t + 1, 0.08);
  tl.to(code, { opacity: 1, duration: 0.14 }, t + 1.02);
  fade(tl, x, 0, 1, t + 1.07, 0.1);
  gsap.set([letter, x], { opacity: 0 });
  tl.fromTo(limbs, { scale: 0.78, svgOrigin: FEET }, { scale: 1, svgOrigin: FEET, duration: 0.26, ease: 'power2.inOut' }, t + 1.2);
  tl.fromTo(head, BESIDE, { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: 0.26, ease: 'power2.inOut' }, t + 1.2);
}

function sieve(part: HTMLElement) {
  let last: number | null = null;
  return (p: number) => {
    const byte = p >= 1 ? null : Math.floor(p * 256);
    if (byte === last) return;
    last = byte;
    part.dispatchEvent(new CustomEvent('test', { detail: byte }));
  };
}

function sweep(tl: Timeline, part: HTMLElement, t: number, long: number) {
  const cells = all(part, '[data-byte]');
  const one = long / 24;
  const digits = cells.map((cell) => cell.lastElementChild!);
  const dots = cells.map((cell) => cell.firstElementChild!);
  fade(tl, digits, 1, 0, t, one, { amount: long - one });
  fade(tl, dots, 0, 1, t + one / 2, one / 2, { amount: long - one });
  gsap.set(digits, { opacity: 1 });
  gsap.set(dots, { opacity: 0 });
}

export function reading(root: HTMLElement, pinned: boolean) {
  const [first, second, third] = all(root, '.part');
  const floors = all(second, '.floor');
  const cell = third.querySelector(`[data-byte="${KEY}"]`)!;
  const test = sieve(third);
  let undo = () => {};

  const stop = scenes((drive) => {
    const a = paused();
    const b = paused();
    decode(a, first, pinned ? first.querySelector('.part-note') : null, pinned);

    if (!pinned) {
      drive(a, first.querySelector('.decode')!, { from: 0.8, to: 0.62 });
      walk(b, floors, 0, 0, 0.5);
      walk(b, floors, 1, 0.2, 0.5);
      drive(b, second.querySelector('.trace')!, { from: 0.7, to: 0.78 });
      const c = paused();
      sweep(c, third, 0, 1);
      drive(c, third.querySelector('.sieve')!, { from: 0.6, to: 0.55 }, test);
      const d = paused();
      found(d, third, 0);
      drive(d, third.querySelector('.found')!, { from: 0.92, to: 0.7 });
      return;
    }

    const { overlap, length } = beats.static;
    const swap = length + 1 - overlap;
    const heads = all(first, '.decode .head');
    const seats = all(second, '.floor .head').slice(1);
    const lit = all(first, '.enc, figcaption');
    const dim = all(first, '.mem .b, .cross');
    fade(a, all(first, '.decode li:not(:first-child) .ins'), 0.5, 1, swap - 0.14, 0.12);
    a.fromTo(first.querySelector('.key'), { scale: 1.42 }, { scale: 1, duration: 0.12, ease: 'power2.inOut', immediateRender: false }, swap - 0.14);
    fade(a, lit, 1, 0, swap - 0.04, 0.16);
    fade(a, dim, 0.5, 0, swap - 0.04, 0.16);
    // The next scene shows its own copy in the same place just before these go.
    fade(a, heads, 1, 0, swap + 0.05, 0.0001);
    a.set({}, {}, length);
    drive(a, first, HELD);

    const stage = [box(first.querySelector('.decode')!).top, box(second.querySelector('.trace')!).top];
    gsap.set(all(second, '.trace'), { opacity: 0 });
    fade(b, all(second, '.trace'), 0, 1, 0.03, 0.0001);
    heads.forEach((head, i) => {
      const from = box(head.querySelector('.ins')!);
      const to = box(seats[i].querySelector('.ins')!);
      const size = (el: Element) => parseFloat(getComputedStyle(el).fontSize);
      const scale = size(head.querySelector('.ins')!) / size(seats[i].querySelector('.ins')!);
      b.fromTo(seats[i], {
        x: from.left - to.left, y: from.top - stage[0] - (to.top - stage[1]), scale, transformOrigin: '0 0',
      }, { x: 0, y: 0, scale: 1, duration: 0.36, ease: 'power2.inOut' }, 0.08 + i * 0.03);
    });
    b.from([floors[0].querySelector('.head'), ...all(second, '.ground')], { opacity: 0, duration: 0.12 }, 0.4);
    walk(b, floors, 0, 0.6, 0.27);
    walk(b, floors, 1, 1.5, 0.2);
    b.set({}, {}, played.runtime);
    drive(b, second, HELD);

    const c = paused();
    const grid = third.querySelector('.bytes-grid')!;
    const swept = 0.95;
    sweep(c, third, 0.02, swept - 0.02);
    fade(c, grid, 1, 0, 1.6, 0.2);
    found(c, third, 1.58, cell);
    c.set({}, {}, played.tools);
    drive(c, third, HELD, (p) => test((p * played.tools) / swept));

    const reach = () => {
      const pace = beats.tools.length / played.tools;
      const p = -box(third).top / innerHeight;
      if (p < swept * pace || p > 1.5 * pace) scrollBy({ top: (1.15 * pace - p) * innerHeight, behavior: 'instant' });
    };
    third.addEventListener('reach', reach);
    undo = () => third.removeEventListener('reach', reach);
  });

  return () => {
    undo();
    stop();
    test(1);
  };
}
