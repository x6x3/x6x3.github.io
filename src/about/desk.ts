import { foll } from '../motion/scroll';
import { OPEN, SHUT, SKID } from './acts';
import { DEEP, capt, find, leaf, spot, WIDE } from './mac';
import { man } from './man';
import { flee, pose, REST, WORK, type Act, type Fig, type Hand } from './pose';
import { FROM, HOME, road, STOP } from './road';
import { slow, step as part, tape, type Gate } from './tape';
import { tile, type Glyf, type Hole, type Word } from './tile';
import { film, LAST } from './film';
import { dump } from './view';

type Mode = 'off' | 'run' | 'flee' | 'skid' | 'open' | 'work' | 'shut' | 'done';
type Fly = { w: Word; list: Glyf[]; t: number; back: boolean; hold: number; fade: number; lag: number };
type Paw = Hand & { from: Hand; to: Hand; t: number; key: number; i: number };

const FAST = 640;
const EDGE = 1.05;
const SIDE = '(min-width: 900px), (min-width: 600px) and (max-height: 540px)';
const HIGH = -12;
const AIR = 0.56;
const MOST = 2;
const KEYS = (Object.keys(WORK) as (keyof Act)[]).filter((key) => key !== 'over' && key !== 'way');

const clip = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const soft = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const seat = (sign: string): Hand => {
  const [x, z] = capt(find(sign));
  return { x, z, y: 2 };
};
const paw = (sign: string): Paw => ({ ...seat(sign), from: seat(sign), to: seat(sign), t: 1, key: -1, i: -1 });

export function desk(root: HTMLElement, body: HTMLElement, self: HTMLElement) {
  const side = matchMedia(SIDE);
  const text = tile(body);
  text.read();
  const cnv = document.createElement('canvas');
  cnv.className = 'watch-view';
  self.append(cnv);
  const pen = cnv.getContext('2d')!;
  const fogs = document.createElement('canvas').getContext('2d')!;
  const face = getComputedStyle(root).fontFamily;
  const mono = getComputedStyle(root).getPropertyValue('--mono');

  let mode: Mode = 'off';
  let when = 0;
  let edge = 0;
  let pace = 0;
  let goal = 0;
  let sure = 0;
  let top = 9999;
  let s = FROM;
  let from = FROM;
  let v = 0;
  let way = 1;
  let now: Act = REST;
  let off = {} as Act;
  let ago = 9;
  let lead = 0;
  let cur = -1;
  let line = 0;
  let last = 9;
  let sent = 9;
  let calm = 9;
  let next = 0;
  let id = 0;
  let old = 0;
  let live = false;
  let gone = false;
  let hole: Hole[] = [];
  let area = { left: 0, u: 1, k: 1, x: 0, y: 0, w: 0, h: 0 };
  let feed: number[] = [];
  let fly: Fly[] = [];
  let gate: Gate | null = null;
  const spin = { ax: [0, 0], ay: [0, 0], tap: [0, 0] };
  const paws: [Paw, Paw] = [paw('k'), paw('d')];
  const down = new Map<number, number>();

  const seen = () => mode !== 'off';

  const turn = (to: Mode) => {
    const was = seen();
    mode = to;
    when = 0;
    ago = 0;
    const act = plan();
    for (const key of KEYS) off[key] = was ? now[key] - act[key] : 0;
  };

  const plan = (): Act => {
    if (mode === 'run' || mode === 'flee' || mode === 'off') return flee(s, way, clip(Math.abs(v) / FAST, 0.35, 1));
    if (mode === 'skid') return SKID(when);
    if (mode === 'done') return REST;
    const act = mode === 'open' ? OPEN(when) : mode === 'shut' ? SHUT(when) : { ...WORK };
    const w = act.e0 * act.w0;
    const [ax, ay, tap] = [spin.ax[0], spin.ay[0], spin.tap[0]];
    act.hx += w * (ax * 7 - 3 + tap * 1.2);
    act.hy += w * (ay * 5 + tap * 2.4);
    act.y += w * tap * 0.6;
    act.gy += w * tap * 0.8;
    return act;
  };

  const type = (i: number) => {
    const { char } = text.get(i);
    const key = find(char);
    if (key < 0) return;
    const [x, z] = capt(key);
    const hand = paws[x < 0 ? 1 : 0];
    Object.assign(hand, { from: { x: hand.x, z: hand.z, y: hand.y }, to: { x: char === ' ' ? 30 : x, z, y: 0 }, t: 0, key, i });
    if (/\p{Lu}/u.test(char)) {
      const oth = paws[x < 0 ? 0 : 1];
      const [a, b] = capt(x < 0 ? find('shift', true) : find('shift'));
      Object.assign(oth, { from: { x: oth.x, z: oth.z, y: oth.y }, to: { x: a * 0.94, z: b, y: 0 }, t: 0, key: x < 0 ? find('shift', true) : find('shift'), i: -1 });
    }
  };

  const work = (dt: number) => {
    let busy = false;
    for (const [key, one] of down) {
      if (one <= 0.02) down.delete(key);
      else down.set(key, one * Math.exp(-dt * 15));
      busy = true;
    }
    for (const hand of paws) {
      if (hand.t >= 1) continue;
      busy = true;
      hand.t = Math.min(1, hand.t + dt / 0.078);
      const t = soft(hand.t);
      hand.x = lerp(hand.from.x, hand.to.x, t);
      hand.z = lerp(hand.from.z, hand.to.z, t);
      const far = Math.hypot(hand.from.x - hand.to.x, hand.from.z - hand.to.z);
      hand.y = lerp(hand.from.y, 0, t) + Math.sin(Math.PI * hand.t) * Math.min(16, 7 + far * 0.12);
      if (hand.t < 1) continue;
      down.set(hand.key, 1);
      if (hand.i >= 0) cur = hand.i;
      spin.tap[1] += 6;
    }
    return busy;
  };

  const air = (dt: number) => {
    for (const one of fly) {
      const { w, back } = one;
      const n = w.to - w.from;
      const past = !text.get(w.from).away && !text.get(w.to - 1).away;
      if (past) {
        one.fade = Math.max(0, one.fade - dt * 7);
        if (!back) continue;
      }
      if (one.hold > 0) {
        one.hold -= dt;
        continue;
      }
      one.t = Math.min(1, one.t + dt / (AIR * (0.85 + 0.03 * n)));
      for (let j = 0; j < n; j++) {
        const i = w.from + j;
        if (!back && !text.get(i).got && part(one.t, j, n, one.lag) >= 1) {
          text.get(i).got = true;
          feed.push(i);
        }
        if (back && text.get(i).away && part(one.t, n - 1 - j, n, one.lag) >= 1) text.land(i);
      }
      if (one.t < 1) continue;
      for (let i = w.from; i < w.to; i++) {
        text.get(i).got = true;
        if (back && text.get(i).away) text.land(i);
      }
      if (back) one.fade = 0;
      else [one.back, one.t, one.hold] = [true, 0, 0.07];
    }
    fly = fly.filter((one) => one.fade > 0);
    if (fly.length > MOST - 1 || sent < 0.27 || mode !== 'work' || calm > 1.6 || goal - edge > 150 || goal <= edge) return;
    const all = text.wrds();
    while (next < all.length && all[next].from < Math.max(edge, sure)) next++;
    const keep = next;
    while (next < all.length && all[next].to <= goal) {
      const w = all[next];
      const list = text.glyf(w);
      if (w.to - w.from > 3 && list.every(({ bits }) => bits.length === 8) && text.get(w.from).t === 0 && !text.get(w.from).away) {
        if (w.from - edge > 70) return;
        text.lift(w);
        fly.push({ w, list, t: 0, back: false, hold: 0, fade: 1, lag: gate ? slow(list[0], gate, text.font()) : 0.03 });
        sent = 0;
        next += 2;
        return;
      }
      next++;
    }
    next = keep;
  };

  const till = () => {
    if (mode === 'skid') return STOP + when;
    if (mode === 'open') return STOP + SKID.long + when;
    if (mode !== 'run' && mode !== 'flee') return 1e9;
    return s < STOP ? s : STOP + ((s - STOP) / (HOME - STOP)) * (SKID.long + LAST);
  };

  const xfrm = (to: CanvasRenderingContext2D) => {
    const { u, k, x, y } = area;
    to.setTransform(u * k, 0, 0, u * k, (-area.left * u - x) * k, (-HIGH * u - y) * k);
  };

  const show = () => {
    const { u, k, x, y } = area;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, cnv.width, cnv.height);
    const holz: Hole[] = [];
    if (!seen()) return holz;
    const [home, box] = [body.getBoundingClientRect(), self.getBoundingClientRect()];
    const act = now;
    const fig: Fig = pose(act, paws);
    xfrm(pen);
    film(pen, till(), side.matches ? 3 : 1);
    const cols = side.matches ? 8 : 4;
    const at = text.byte(Math.max(0, cur));
    const gear = {
      face, down, fine: u * k > 1.7, hand: fig.tips,
      view: (to: CanvasRenderingContext2D, on: Parameters<typeof dump>[1]) => dump(to, on, { list: text.byts(), cols, row: line, at: cur < 0 ? -1 : at, turn: text.got }, mono),
    };
    const fog = mode === 'run' || mode === 'flee' ? 1 - soft(clip((s - FROM) / 300)) : 0;
    if (fog > 0.003) {
      fogs.setTransform(1, 0, 0, 1, 0, 0);
      fogs.clearRect(0, 0, cnv.width, cnv.height);
      xfrm(fogs);
      man(fogs, fig, gear);
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.globalAlpha = 1 - fog;
      pen.drawImage(fogs.canvas, 0, 0);
      pen.globalAlpha = 1;
    } else man(pen, fig, gear);
    const [dx, dy] = [home.left - box.left, home.top - box.top];
    if (mode === 'work') {
      const dot = spot(fig.at, side.matches ? leaf(fig.at, WIDE / 2 - 3, 118) : leaf(fig.at, 40, DEEP - 4));
      gate = {
        x: (dot[0] - area.left) * u - dx, y: (dot[1] - HIGH) * u - dy,
        dx: side.matches ? 1 : 0.15, dy: side.matches ? 0.16 : -1, cell: 6.4 * u * (side.matches ? 1 : 1.5),
      };
      pen.setTransform(k, 0, 0, k, (dx - x) * k, (dy - y) * k);
      const font = text.font();
      for (const one of fly) holz.push(tape(pen, one.list, gate, font, one.t, one.back, one.lag, one.fade));
    }
    if (!side.matches) holz.push({ x: (now.x + 20 - area.left) * u - dx, y: (lerp(150, 168, clip(now.over)) - HIGH) * u - dy, r: 142 * u });
    if (!side.matches && now.x > HOME - 120) holz.push({ x: (HOME - 180 - area.left) * u - dx, y: (140 - HIGH) * u - dy, r: 92 * u });
    return holz.filter(({ r }) => r > 2);
  };

  const frm = (time: number) => {
    const rush = 1 + 0.45 * clip((goal - edge) / 40);
    const dt = old ? Math.min(0.034, (time - old) / 1000) : 1 / 60;
    old = time;
    when += dt * (mode === 'work' || mode === 'done' ? 1 : rush);
    ago += dt;
    last += dt;
    sent += dt;
    calm += dt;
    const { all } = text.size();
    if (gone) {
      const end = top < 0;
      edge = end ? all : 0;
      pace = 0;
      text.snap(edge);
      fly = [];
      feed = [];
      next = 0;
      mode = end ? 'done' : 'off';
      s = end ? HOME : FROM;
      cur = end ? all - 1 : -1;
      off = {} as Act;
      ago = 9;
    }
    const past = edge;
    const want = top > (seen() ? 0.93 : side.matches ? 0.83 : 0.88) * innerHeight ? 'away' : goal === all && edge === all && !fly.length ? 'done' : 'work';

    if (mode === 'off' && want !== 'away') {
      [s, v, way] = [from, FAST, 1];
      turn(want === 'done' ? 'done' : 'run');
    } else if (mode === 'run' && s >= STOP) turn('skid');
    else if (mode === 'run' && want === 'away') {
      [way, v] = [-1, 0];
      turn('flee');
    } else if (mode === 'flee' && want !== 'away') {
      [way, v] = [1, 0];
      turn('run');
    } else if (mode === 'flee' && s <= from) mode = 'off';
    else if (mode === 'skid' && when > SKID.long) turn(want === 'done' ? 'done' : 'open');
    else if (mode === 'open' && when > OPEN.long) turn('work');
    else if (mode === 'work' && want !== 'work' && !live && !fly.length && when > 0.3) turn('shut');
    else if ((mode === 'shut' && when > SHUT.long) || mode === 'done') {
      if (want === 'away') {
        [s, way, v] = [HOME, -1, 0];
        turn('flee');
      } else if (want === 'work') turn('open');
      else if (mode === 'shut') turn('done');
    }
    if (mode === 'run' || mode === 'flee') {
      const fast = FAST * (mode === 'flee' ? 1.15 : rush) * (mode === 'run' ? lerp(0.8, 1, clip((STOP - s) / 150)) : 1);
      v += (fast - v) * (1 - Math.exp(-dt * 7));
      s += v * way * dt;
    }

    const busy = mode === 'work';
    let aim = busy ? goal : clip(edge, sure, Math.max(sure, goal));
    if (fly.length && edge <= fly[0].w.from) aim = Math.min(aim, Math.max(sure, fly[0].w.from));
    const far = aim - edge;
    if (far) {
      const fast = clip(Math.abs(far) * 4.5, calm > 1.5 ? 170 : 40, 700) * Math.sign(far);
      pace += (fast - pace) * (1 - Math.exp(-dt * 12));
      edge = Math.abs(far) <= Math.abs(pace * dt) ? aim : edge + pace * dt;
    } else pace = 0;
    edge = clip(edge, sure, all);
    if (edge < past) next = 0;
    air(dt);
    live = text.step(edge, Math.min(past, edge), sure, dt);

    const here = Math.min(all - 1, Math.ceil(edge) - 1);
    if (busy && last > 0.084) {
      const i = feed.length ? feed.shift()! : edge !== past ? here : -1;
      if (feed.length > 3) feed.splice(0, feed.length - 3);
      if (i >= 0 && text.get(i)) {
        last = 0;
        type(i);
      }
    } else if (!busy && far) cur = here;
    const tapp = work(dt);

    const at = text.spot(edge);
    const low = side.matches ? clip((top + at.y - 0.72 * innerHeight) / (0.14 * innerHeight), -1.2, 1) : -0.6;
    let loud = false;
    for (const [key, to, k, c] of [['ax', edge ? at.x : 0, 60, 14], ['ay', low, 60, 14], ['tap', 0, 700, 34]] as const) {
      const one = spin[key];
      for (let n = 0; n < 2; n++) {
        one[1] += ((to - one[0]) * k - one[1] * c) * (dt / 2);
        one[0] += one[1] * (dt / 2);
      }
      if (Math.abs(to - one[0]) + Math.abs(one[1]) * 0.05 > 0.004) loud = true;
      else [one[0], one[1]] = [to, 0];
    }

    const act = plan();
    const fade = (1 + 13 * ago) * Math.exp(-13 * ago);
    now = { ...act };
    if (ago < 0.7) for (const key of KEYS) now[key] += (off[key] ?? 0) * fade;
    for (const key of ['k2', 'k3', 'd0', 'd1'] as const) now[key] = clip(now[key], -1);
    for (const key of ['w0', 'w1', 'e0', 'e1', 'u0', 'pale'] as const) now[key] = clip(now[key]);
    lead += ((busy ? 1 : 0) - lead) * (1 - Math.exp(-dt * 8));
    if (Math.abs((busy ? 1 : 0) - lead) < 0.01) lead = busy ? 1 : 0;
    const row = Math.floor(text.byte(Math.max(0, cur)) / (side.matches ? 8 : 4));
    line = Math.abs(row - line) > 7 || Math.abs(row - line) < 0.004 ? row : line + (row - line) * (1 - Math.exp(-dt * 13));
    hole = show();
    text.show(edge, lead, hole);

    const more = far || live || loud || tapp || fly.length || feed.length || line !== row || ago < 0.7 || (lead > 0 && lead < 1)
      || !(mode === 'off' || mode === 'work' || mode === 'done') || (mode === 'off' ? want !== 'away' : want !== mode && !(mode === 'work' && want === 'work'));
    id = more && !gone ? requestAnimationFrame(frm) : 0;
    if (!id) {
      old = 0;
      cnv.dispatchEvent(new Event('drawn'));
    }
  };
  const wake = () => {
    if (!id) id = requestAnimationFrame(frm);
  };

  const size = () => {
    const [box, home] = [self.getBoundingClientRect(), root.getBoundingClientRect()];
    const wide = side.matches;
    const k = Math.min(3, devicePixelRatio || 1);
    const x = -box.left;
    const y = wide ? -84 : -Math.round(innerHeight * 0.17);
    const [w, h] = [home.right - box.left - x, box.height - y + (wide ? 34 : 16)];
    area = { left: HOME - (wide ? 150 : 214), u: box.height / 256, k, x, y, w, h };
    for (const one of [cnv, fogs.canvas]) [one.width, one.height] = [Math.round(w * k), Math.round(h * k)];
    from = FROM;
    while (from < HOME - 300 && road(from, 0)[0] + 128 < area.left + x / area.u) from += 8;
    cnv.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
  };

  const rule = () => (side.matches ? [0.8, 0.6] : [0.76, 0.7]);
  let foot = 0;
  let free: (() => void) | undefined;
  const bind = () => {
    free?.();
    foot = rule()[1];
    const { high } = text.size();
    free = foll(body, (p) => {
      const h = innerHeight;
      top = EDGE * h - p * (high + (EDGE - foot) * h);
      const next = text.rch(rule()[0] * h - top);
      if (next !== goal) calm = 0;
      goal = next;
      sure = p === 1 ? text.size().all : text.rch((foot + 0.02) * h - top);
      wake();
    }, { from: EDGE, to: foot, lag: 0 });
  };

  const fit = () => {
    fly = [];
    text.read();
    text.snap(edge);
    size();
    bind();
    wake();
  };
  root.dataset.live = '';
  size();
  const box = body.getBoundingClientRect();
  gone = box.bottom < 0 || box.top > innerHeight;
  bind();

  let wide = body.clientWidth;
  let tall = body.clientHeight;
  let high = self.clientHeight;
  const szs = new ResizeObserver(() => {
    if (body.clientWidth === wide && body.clientHeight === tall && self.clientHeight === high) return;
    [wide, tall, high] = [body.clientWidth, body.clientHeight, self.clientHeight];
    fit();
  });
  szs.observe(body);
  szs.observe(self);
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
    free?.();
    szs.disconnect();
    view.disconnect();
    document.removeEventListener('selectionchange', pick);
    text.stop();
    cnv.remove();
    delete root.dataset.live;
    root.removeAttribute('data-bare');
  };
}
