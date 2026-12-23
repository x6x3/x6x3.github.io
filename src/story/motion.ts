import { gsap } from '../motion/gsap';
import { follow } from '../motion/scroll';
import { languages as sources } from '../content/machine';
import type { Clip } from '../mark/clip';
import { MARK } from '../mark/poses';
import { draw, hand, type Rig } from '../mark/rig';
import { climb, walker } from './acts';
import { cap, far, mix, part as span, slab, soft, type Plan } from './deep';
import { beats, played, shared, tokens } from './model';

type Timeline = gsap.core.Timeline;

const all = (root: Element, selector: string) => [...root.querySelectorAll<HTMLElement>(selector)];
const box = (el: Element) => el.getBoundingClientRect();
const paused = () => gsap.timeline({ paused: true, defaults: { ease: 'none' } });
const HELD = { from: 0, to: 1, lag: 0.06 };

/** From one opacity to another, whichever way the page moves. */
const fade = (tl: Timeline, els: gsap.TweenTarget, from: number, to: number, at: number, duration: number, stagger: gsap.StaggerVars | number = 0) =>
  tl.fromTo(els, { opacity: from }, { opacity: to, duration, stagger, immediateRender: false }, at);

/** Down with some weight: a small lift first, then it falls. */
const drop = (u: number) => u * u * 1.5 - u * 0.5;

/** A movement of the figure, from `at` for as long as it takes at this many units of the scroll for each of its own. */
function act(tl: Timeline, person: Element, move: Clip, at: number, rate: number, also?: (rig: Rig, t: number) => void, undo?: () => void) {
  const now = { t: 0 };
  const show = () => {
    const rig = move(now.t);
    draw(person, rig);
    also?.(rig, now.t);
  };
  tl.fromTo(now, { t: 0 }, { t: move.long, duration: move.long * rate, onUpdate: show, data: () => (draw(person, MARK), undo?.()) }, at);
}

const quad = gsap.parseEase('power2.inOut');

function roll(tl: Timeline, els: HTMLElement[], at: number, long: number, from: number, to: number) {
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
      const tweens = tl.getChildren(true, true, false) as gsap.core.Tween[];
      const touched = tweens.flatMap((tween) => tween.targets<Element>());
      for (const { data } of tweens) data?.();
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
      // Each line comes up out of the row of bytes. A shade over it would do, but any colour that sticks to the
      // edge of the window makes Safari cut the page off at its bars.
      const edge = 1 - (box(root.querySelector('.tongues-bytes')!).height + 14) / innerHeight;
      for (const figure of figures) {
        for (const line of [figure.querySelector('figcaption')!, ...all(figure, '.line')]) {
          const tl = paused();
          const rest = all(line, '.t:not(.core)');
          tl.fromTo(line, { opacity: 0 }, { opacity: 1, duration: 0.5 }, 0);
          tl.from(all(line, '.tongue-icon'), { x: -14, duration: 0.8, ease: 'power2.out' }, 0.2);
          if (rest.length) roll(tl, rest, 0.2, 0.8, -1, 0);
          drive(tl, line, { from: edge, to: edge - 0.11 });
        }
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
      if (leaving.length) roll(tl, leaving, t - 0.04, 0.24, 0, 1);
      if (coming.length) roll(tl, coming, t + 0.3, 0.26, -1, 0);
      fade(tl, names[i], 1, 0.5, t + 0.2, 0.14);
      fade(tl, names[i + 1], 0.5, 1, t + 0.2, 0.14);
      pairs.forEach(([a, b], k) => {
        const x = at[i + 1][b].left - at[i][a].left;
        const y = at[i + 1][b].top - at[i][a].top;
        // One after the other, sideways before up or down, so each piece of the source goes over in an arc of its own.
        const go = t + 0.11 + 0.07 * (k / pairs.length);
        const move = { duration: 0.24, immediateRender: false };
        tl.fromTo(code[i][a], { x: 0 }, { x, ...move, ease: 'power2.inOut' }, go);
        tl.fromTo(code[i][a], { y: 0 }, { y, ...move, ease: 'power3.inOut' }, go);
        tl.fromTo(code[i + 1][b], { x: -x }, { x: 0, ...move, ease: 'power2.inOut' }, go);
        tl.fromTo(code[i + 1][b], { y: -y }, { y: 0, ...move, ease: 'power3.inOut' }, go);
        fade(tl, code[i][a], 1, 0, go + 0.12, 0.0001);
        fade(tl, code[i + 1][b], 0, 1, go + 0.12, 0.0001);
      });
    });
    tl.set({}, {}, played.languages);
    drive(tl, root, HELD);
  });
}

const LIT = [243, 244, 245];
const DIM = [164, 168, 175];
const LOW = [107, 111, 118];
const down = (u: number) => 1.5 * u * (1 - u) + u ** 3;

function unfold(tl: Timeline, row: HTMLElement, mem: DOMRect[], t: number, long: number) {
  const enc = all(row, '.enc .b');
  const cross = row.querySelector('.cross')!;
  const fall = long * 0.5;
  tl.fromTo(cross, { yPercent: -100 }, { yPercent: 0, duration: fall, ease: down }, t);
  tl.fromTo(cross.firstElementChild, { yPercent: 100 }, { yPercent: 0, duration: fall, ease: down }, t);
  const seats = enc.map(box);
  const axis = (seats[0].left + seats[3].right) / 2;
  const rise = mem[0].top + mem[0].height / 2 - seats[0].top - seats[0].height / 2;
  const size = mem[0].height / seats[0].height;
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
      const arm = seats[k].left + seats[k].width / 2 - axis;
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
    if (pinned) {
      // Up first and then across, and the one with the clear way goes first, so no two meet.
      const at = 0.15 + group * 0.055 + 0.012 * (x < 0 ? 3 - (i % 4) : i % 4);
      tl.fromTo(b, { y }, { y: 0, ...move, duration: 0.29 }, at);
      tl.fromTo(b, { x: x + apart, scale }, { x: 0, scale: 1, ...move, duration: 0.28 }, at + 0.035);
    }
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
  const figure = cells[3].querySelector<HTMLElement>('.walker')!;
  const [carried, person] = figure.children as unknown as HTMLElement[];
  const [byte, answer] = all(carried, 'code');
  const result = cells[3].querySelector<HTMLElement>('.told code')!;
  const move = walker('match' in cells[3].dataset);
  const unit = box(person).height / 256;
  const foot = box(cells[3]).bottom;
  const heights = cells.map((cell) => box(cell).bottom - foot);
  // Where the words lie across both lanes, he is out of sight while he passes them.
  const across = box(floors[3].querySelector('.head')!).bottom <= box(cells[3]).top;

  const [from, to] = [box(answer), box(result)];
  const load = (rig: Rig) => (Math.max(hand(rig, 0)[1], hand(rig, 1)[1]) - 19) * unit;
  const held = load(move(3.5));
  act(tl, person, move, t, beat, (rig, at) => {
    const above = 18 * (1 - Math.min(1, at / 0.17) ** 2);
    carried.style.transform = `translateY(${((at < 3.5 ? load(rig) : held) - above).toFixed(2)}px)`;
  }, () => (carried.style.transform = ''));
  fade(tl, figure, 0, 1, t, beat * 0.12);
  gsap.set(figure, { opacity: 0, y: heights[0] });
  gsap.set(answer, { opacity: 0 });
  cells.forEach((cell, i) => {
    const at = t + i * beat;
    if (i) {
      tl.fromTo(figure, { y: heights[i - 1] }, { y: heights[i], duration: beat * 0.18, ease: drop, immediateRender: false }, at + beat * 0.02);
      if (across) {
        fade(tl, figure, 1, 0, at + beat * 0.04, beat * 0.05);
        fade(tl, figure, 0, 1, at + beat * 0.18, beat * 0.06);
      }
    }
    if (i < 3) tl.from(cell.querySelector('.told'), { opacity: 0, x: 12, duration: beat * 0.34, ease: 'power3.out' }, at + beat * 0.26);
  });
  // The byte turns over and is the answer.
  const turn = t + beat * 2.62;
  tl.fromTo(byte, { scaleY: 1 }, { scaleY: 0, duration: beat * 0.1, ease: 'power1.in' }, turn);
  fade(tl, byte, 1, 0, turn + beat * 0.1, 0.0001);
  fade(tl, answer, 0, 1, turn + beat * 0.1, 0.0001);
  // Drawn at its last size from the start, so it is sharp when it gets there.
  const small = parseFloat(getComputedStyle(byte).fontSize) / parseFloat(getComputedStyle(result).fontSize);
  gsap.set(answer, { scale: small, transformOrigin: '50% 100%' });
  tl.fromTo(answer, { scaleY: 0 }, { scaleY: small, duration: beat * 0.12, ease: 'power1.out' }, turn + beat * 0.1);
  // He hands it over, and it is as large as it matters.
  const given = t + beat * 3.5;
  const go = { duration: beat * 0.34, immediateRender: false };
  tl.fromTo(answer, { x: 0, scaleX: small }, { x: to.left + to.width / 2 - from.left - from.width / 2, scaleX: 1, ...go, ease: 'power1.inOut' }, given);
  tl.fromTo(answer, { y: 0, scaleY: small }, { y: to.bottom - from.bottom - held, scaleY: 1, ...go, ease: drop }, given);
  fade(tl, answer, 1, 0, given + beat * 0.34, 0.0001);
  fade(tl, result, 0, 1, given + beat * 0.34, 0.0001);
  gsap.set(result, { opacity: 0 });
}

function found(tl: Timeline, part: HTMLElement, t: number) {
  const flight = part.querySelector<HTMLElement>('.found')!;
  const name = flight.querySelector<HTMLElement>('.found-name')!;
  const [mark, six, gap, three] = [...name.children] as HTMLElement[];
  const [letter, x] = [...gap.children];
  const digits = [six, three];
  const advance = box(six).width;

  // Room for the 0 while it stands beside the x.
  const aside = advance * 0.5;
  tl.fromTo(name, { x: advance * 0.5 + aside }, { x: aside, duration: 0.26, ease: 'power3.inOut' }, t + 0.5);
  tl.to(name, { x: 0, duration: 0.42, ease: 'sine.inOut' }, t + 1.2);
  tl.fromTo(mark, { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.14, ease: 'power2.out' }, t + 0.36);
  const code = [mark, ...digits];
  tl.to(code, { opacity: 0.5, duration: 0.14 }, t + 0.62);
  fade(tl, letter, 0, 1, t + 0.68, 0.1);
  tl.from(flight.querySelector('.found-line'), { opacity: 0, y: 12, duration: 0.14 }, t + 0.7);
  fade(tl, letter, 1, 0, t + 1, 0.08);
  tl.to(code, { opacity: 1, duration: 0.14 }, t + 1.02);
  fade(tl, x, 0, 1, t + 1.07, 0.1);
  gsap.set([letter, x], { opacity: 0 });
  act(tl, mark, climb, t + 1.14, 0.52);
}

function test(part: HTMLElement, plan: Plan, held: boolean) {
  const deck = slab(part, plan, held);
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

export function reading(root: HTMLElement, pinned: boolean) {
  const [first, second, third] = all(root, '.part');
  const floors = all(second, '.floor');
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
      const last = third.querySelector('.found')!;
      const c = paused();
      const unit = (0.24 * innerHeight + box(last).height) / 1.66;
      const area = box(third.querySelector('.sieve')!);
      const away = box(last).top - area.top;
      const from = Math.min(0.6, Math.max(0.42, 1.02 - area.height / innerHeight));
      const run = ((from - 0.55) * innerHeight + area.height) / unit;
      const go = Math.max(run * 0.42, (away - (0.86 - from) * innerHeight) / unit);
      const seen = (from * innerHeight + area.height * 0.15 - 90) / unit;
      const plan: Plan = { lean: [0.04, 0.34], run: [0.14, run], fly: [Math.min(go, Math.max(seen, run * 0.42)), go + 0.5], flat: [run, run + 0.32] };
      const deal = test(third, plan, false);
      found(c, third, go + 0.1);
      const long = Math.max(c.duration(), run + 0.34);
      c.set({}, {}, long);
      drive(c, last, { from: from + away / innerHeight, to: from + (away + box(last).height - long * unit) / innerHeight }, (p) => deal.show(p * long));
      undo = deal.stop;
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
    const plan: Plan = { lean: [0.08, 0.42], run: [0.16, 1.24], fly: [1.24, 1.98], gone: [1.26, 1.78] };
    const bits = test(third, plan, true);
    found(c, third, 1.58);
    c.set({}, {}, played.tools);
    drive(c, third, HELD, (p) => bits.show(p * played.tools));

    const reach = () => {
      const pace = beats.tools.length / played.tools;
      const top = -box(third).top / innerHeight;
      if (top >= 0 && top <= plan.fly[0] * pace) return bits.deck.hold();
      bits.deck.hold(0.05);
      scrollBy({ top: (0.05 * pace - top) * innerHeight, behavior: 'instant' });
    };
    third.addEventListener('reach', reach);
    undo = () => {
      third.removeEventListener('reach', reach);
      bits.stop();
    };
  });

  return () => {
    undo();
    stop();
  };
}
