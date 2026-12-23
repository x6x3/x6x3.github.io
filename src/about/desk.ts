import { draw, outline, place, type Rig } from '../mark/rig';
import { runner } from '../mark/runner';
import { follow } from '../motion/scroll';
import { OPEN, SHUT } from './acts';
import { HOME, pack, pose, REST, WORK, type Act } from './pose';
import { tile } from './tile';
import { tool } from './tool';

type Mode = 'away' | 'open' | 'work' | 'shut' | 'done';

const FROM = 1.05;
const SIDE = '(min-width: 900px), (min-width: 600px) and (max-height: 540px)';
const LINK = 'http://www.w3.org/2000/svg';
const KEYS = Object.keys(WORK) as (keyof Act)[];

const clip = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const move = (act: Act, by: number) => place(act, by) as Act;

export function desk(root: HTMLElement, body: HTMLElement, svg: SVGSVGElement, seen: readonly number[]) {
  const side = matchMedia(SIDE);
  const text = tile(body);
  text.read();
  const [past, man, gear, near] = svg.children as unknown as SVGElement[];
  const sign = gear.lastElementChild as SVGElement;
  const pool = new Map<string, SVGElement>();
  const spin = { ax: [0, 0], ay: [0, 0], tap: [0, 0] };

  let mode: Mode = 'away';
  let when = 0;
  let edge = 0;
  let pace = 0;
  let goal = 0;
  let sure = 0;
  let top = 9999;
  let base: Act = move(REST, HOME - REST.x);
  let now = base;
  let off = {} as Act;
  let ago = 9;
  let hit = 9;
  let word = 0;
  let lead = 0;
  let glyf = '';
  let hold = 0;
  let read = text.sign(0);
  let id = 0;
  let old = 0;
  let live = false;
  let gone = false;
  let hole: { x: number; y: number; r: number } | null = null;

  const glow = () => {
    const set = new Set([...body.querySelectorAll('p')].flatMap((p) => [...p.textContent!]));
    sign.replaceChildren(...[...set].filter((c) => c !== ' ').map((c) => {
      const one = document.createElementNS(LINK, 'text');
      one.textContent = c;
      one.setAttribute('visibility', 'hidden');
      pool.set(c, one);
      return one;
    }));
  };

  const show = (dt: number) => {
    const { rig, at } = pose(now);
    draw(man, rig);
    const arms = outline(rig).split('M');
    const [fore, back] = [`M${arms[1]}`, `M${arms[2]}`];
    near.setAttribute('d', now.held < 0.3 ? fore + back : fore);
    hold += dt;
    if (hold > 0.07) [read, hold] = [text.sign(edge), 0];
    const view = tool(at, read);
    view.list.forEach((part, i) => {
      for (const [key, to] of Object.entries(part)) gear.children[i].setAttribute(key, to);
    });
    const char = view.sign ? read.char : '';
    if (char !== glyf) {
      pool.get(glyf)?.setAttribute('visibility', 'hidden');
      pool.get(char)?.setAttribute('visibility', 'visible');
      glyf = char;
    }
    if (view.sign) sign.setAttribute('transform', view.sign);
    const { all } = text.size();
    const room = side.matches ? 1 - 0.6 * now.held : edge === all ? 1 - now.held : 0;
    [...past.children].forEach((one, i) => {
      (one as SVGElement).style.opacity = (clip((now.x - seen[i] - 12) / 56) * room).toFixed(3);
    });
  };

  const { to: walk, stop: halt } = runner((rig: Rig) => {
    base = pack(rig);
    if (mode === 'away') wake();
  });

  const turn = (next: Mode) => {
    mode = next;
    when = 0;
    ago = 0;
    const act = plan();
    for (const key of KEYS) off[key] = now[key] - act[key];
  };

  const plan = (): Act => {
    if (mode === 'away') return base;
    const by = HOME - REST.x;
    if (mode === 'done') return move(REST, by);
    const act = move(mode === 'open' ? OPEN(when) : mode === 'shut' ? SHUT(when) : WORK, by);
    const w = act.held * act.near;
    const [ax, ay, tap] = [spin.ax[0], spin.ay[0], spin.tap[0]];
    act.yaw += w * (5 - 13 * ax);
    act.roll += w * (ax - 0.5) * 3;
    act.dy += w * (ay * 18 + tap * 3);
    act.tilt += w * ay * 9;
    act.hx += w * (ax * 9 - 4 + tap * 2);
    act.hy += w * (ay * 10 + tap * 3);
    act.x += w * (ax * 3 - 1.5);
    act.y += w * (Math.max(0, ay) * 9 + tap * 1.5);
    act.tap += w * tap * 8;
    return act;
  };

  const step = (time: number) => {
    const dt = old ? Math.min(0.034, (time - old) / 1000) : 1 / 60;
    old = time;
    when += dt;
    ago += dt;
    hit += dt;
    const { all } = text.size();
    if (gone) {
      const end = top < 0;
      edge = end ? all : 0;
      pace = 0;
      text.snap(edge);
      mode = end ? 'done' : 'away';
      if (end) walk(1);
      off = {} as Act;
      ago = 9;
    }
    const from = edge;
    const want = goal === 0 && top > 0 ? 'away' : goal === all && edge === all ? 'done' : 'work';
    const here = Math.abs(base.x - HOME) < 3;
    if ((mode === 'away' && here && want !== 'away') || (mode === 'done' && want !== 'done')) turn(want === 'done' ? 'done' : 'open');
    else if (mode === 'open' && when > OPEN.long) turn('work');
    else if (mode === 'work' && want !== 'work' && !live && when > 0.25) turn('shut');
    else if (mode === 'shut' && when > SHUT.long) turn(want === 'done' ? 'done' : 'away');

    const busy = mode === 'work' || (mode === 'open' && when > 0.6);
    const aim = busy ? goal : clip(edge, sure, Math.max(sure, goal));
    const far = aim - edge;
    if (far) {
      const fast = clip(Math.abs(far) * 4.5, 46, 430) * Math.sign(far);
      pace += (fast - pace) * (1 - Math.exp(-dt * 12));
      edge = Math.abs(far) <= Math.abs(pace * dt) ? aim : edge + pace * dt;
    } else pace = 0;
    edge = clip(edge, sure, all);
    live = text.step(edge, Math.min(from, edge), sure, dt);

    const at = text.spot(edge);
    const told = text.words(edge);
    if (busy && told !== word && hit > 0.13) {
      hit = 0;
      spin.tap[1] += 15;
    }
    word = told;
    const down = side.matches ? clip((top + at.y - 0.75 * innerHeight) / (0.12 * innerHeight), -1.3, 1) : -0.5;
    let loud = false;
    for (const [key, to, k, c] of [['ax', edge ? at.x : 0, 90, 17], ['ay', down, 70, 15], ['tap', 0, 900, 40]] as const) {
      const one = spin[key];
      for (let n = 0; n < 2; n++) {
        one[1] += ((to - one[0]) * k - one[1] * c) * (dt / 2);
        one[0] += one[1] * (dt / 2);
      }
      if (Math.abs(to - one[0]) + Math.abs(one[1]) * 0.05 > 0.004) loud = true;
      else [one[0], one[1]] = [to, 0];
    }

    const act = plan();
    const fade = (1 + 11 * ago) * Math.exp(-11 * ago);
    now = { ...act };
    if (ago < 0.8) for (const key of KEYS) now[key] += (off[key] ?? 0) * fade;
    lead += ((busy ? 1 : 0) - lead) * (1 - Math.exp(-dt * 8));
    if (Math.abs((busy ? 1 : 0) - lead) < 0.01) lead = busy ? 1 : 0;
    show(dt);
    text.show(edge, lead, hole && { ...hole, x: hole.x + (now.x - HOME) * hole.r / 128 });

    const more = far || live || loud || ago < 0.8 || mode === 'open' || mode === 'shut' || (lead > 0 && lead < 1)
      || (mode === 'work' && want !== 'work') || (mode === 'done' && want !== 'done') || (mode === 'away' && here && want !== 'away') || read.char !== text.sign(edge).char;
    if (mode === 'away') walk(clip((1.02 * innerHeight - top) / (0.16 * innerHeight)));
    id = more && !gone ? requestAnimationFrame(step) : 0;
    if (!id) old = 0;
  };
  const wake = () => {
    if (!id) id = requestAnimationFrame(step);
  };

  const rule = () => (side.matches ? [0.8, 0.6] : [0.76, 0.7]);
  let foot = 0;
  let free: (() => void) | undefined;
  const bind = () => {
    free?.();
    foot = rule()[1];
    const { high } = text.size();
    free = follow(body, (p) => {
      const h = innerHeight;
      top = FROM * h - p * (high + (FROM - foot) * h);
      goal = text.reach(rule()[0] * h - top);
      sure = p === 1 ? text.size().all : text.reach((foot + 0.02) * h - top);
      if (!side.matches) {
        const [box, home] = [svg.getBoundingClientRect(), body.getBoundingClientRect()];
        const k = box.height / 256;
        hole = { x: box.left - home.left + 150 * k, y: box.top - home.top + 140 * k, r: 128 * k };
      } else hole = null;
      wake();
    }, { from: FROM, to: foot, lag: 0 });
  };

  const fit = () => {
    text.read();
    text.snap(edge);
    bind();
    wake();
  };
  glow();
  root.dataset.live = '';
  const box = body.getBoundingClientRect();
  gone = box.bottom < 0 || box.top > innerHeight;
  bind();
  walk(+(box.bottom < 0));

  let wide = body.clientWidth;
  let tall = body.clientHeight;
  const size = new ResizeObserver(() => {
    if (body.clientWidth === wide && body.clientHeight === tall) return;
    [wide, tall] = [body.clientWidth, body.clientHeight];
    fit();
  });
  size.observe(body);
  const view = new IntersectionObserver(([one]) => {
    gone = !one.isIntersecting;
    wake();
  }, { rootMargin: '12% 0px' });
  view.observe(body);
  const pick = () => {
    const all = getSelection();
    root.toggleAttribute('data-bare', !!all && !all.isCollapsed && all.containsNode(body, true));
  };
  document.addEventListener('selectionchange', pick);

  return () => {
    cancelAnimationFrame(id);
    halt();
    free?.();
    size.disconnect();
    view.disconnect();
    document.removeEventListener('selectionchange', pick);
    text.stop();
    sign.replaceChildren();
    delete root.dataset.live;
    root.removeAttribute('data-bare');
  };
}
