import { crbd, PAD } from './body';
import { crln } from './lens';
import { pntr, type Box } from './paint';

type Surf = {
  host: HTMLElement;
  view: HTMLCanvasElement;
  body: ReturnType<typeof crbd>;
  over: boolean;
  scop: Element;
  seen: boolean;
  frsh: boolean;
};

const sht = () => {
  const cnv = document.createElement('canvas');
  return { cnv, pen: cnv.getContext('2d')! };
};
const fit = (cnv: HTMLCanvasElement, wdth: number, hght: number) => {
  const [w, h] = [Math.max(1, Math.round(wdth)), Math.max(1, Math.round(hght))];
  if (cnv.width !== w) cnv.width = w;
  if (cnv.height !== h) cnv.height = h;
};

function stag() {
  const lens = crln();
  if (!lens) return null;
  const srfs = new Set<Surf>();
  const bhnd = sht();
  const labs = sht();
  labs.cnv.hidden = true;
  document.body.append(labs.cnv);
  let frm = 0;
  let til = 0;
  let last = 0;
  let time = 0;
  let held: Surf | null = null;
  let mous: { x: number; y: number } | null = null;
  const sun = { x: 0, y: -180 };

  const tick = document.createElement('span');
  tick.style.cssText = 'position:fixed;top:0;left:0;height:1px;visibility:hidden;pointer-events:none';
  document.body.append(tick);
  let turn = 0;
  const late = new ResizeObserver(() => {
    if (turn) step();
    turn = 0;
  });
  late.observe(tick);

  const rndr = () => {
    if (!turn) tick.style.width = tick.style.width === '1px' ? '2px' : '1px';
    turn = 1;
  };
  const wake = (ms = 0) => {
    til = Math.max(til, performance.now() + ms);
    frm ||= requestAnimationFrame((now) => {
      frm = 0;
      time = now;
      rndr();
    });
  };
  const stir = (ms = 0) => {
    for (const s of srfs) s.frsh = false;
    wake(ms);
  };
  const pnt = pntr(() => stir(60));

  function shft(dt: number) {
    const turn = -2.36 + 0.7 * Math.sin(scrollY / 460);
    const goal = mous ?? { x: innerWidth * 0.4 + 340 * Math.cos(turn), y: 60 + 340 * Math.sin(turn) };
    const by = 1 - Math.exp(-dt / 0.09);
    sun.x += (goal.x - sun.x) * by;
    sun.y += (goal.y - sun.y) * by;
    return Math.abs(goal.x - sun.x) + Math.abs(goal.y - sun.y) > 1;
  }

  function draw(s: Surf) {
    const { host, view, over, scop: scp } = s;
    const box = host.getBoundingClientRect();
    if (!box.width) return;
    const at: Box = { left: box.left - PAD, top: box.top - PAD, right: box.right + PAD, bottom: box.bottom + PAD };
    const wdth = box.width + 2 * PAD, hght = box.height + 2 * PAD;
    const rat = Math.min(devicePixelRatio, over ? 2 : 3);
    const soft = over ? rat : Math.min(1.5, rat);
    const look = s.body.look();
    const spts = look.spts.map(([x, y, w, h]) => ({ left: at.left + x, top: at.top + y, right: at.left + x + w, bottom: at.top + y + h }));
    fit(view, wdth * rat, hght * rat);

    if (held !== s || !s.frsh) {
      fit(bhnd.cnv, wdth * soft, hght * soft);
      bhnd.pen.setTransform(1, 0, 0, 1, 0, 0);
      bhnd.pen.fillStyle = getComputedStyle(document.documentElement).backgroundColor;
      bhnd.pen.fillRect(0, 0, bhnd.cnv.width, bhnd.cnv.height);
      pnt.pnt(bhnd.pen, at, soft, spts, (el) => !scp.contains(el) && !el.closest('.site-header, .skip-link, .sitter'));
      lens!.page(bhnd.cnv, soft);
      held = s;
      s.frsh = true;
    }
    const rsd = s.body.rsd();
    if (rsd) {
      fit(labs.cnv, wdth * rat, hght * rat);
      labs.pen.setTransform(1, 0, 0, 1, 0, 0);
      labs.pen.clearRect(0, 0, labs.cnv.width, labs.cnv.height);
      pnt.pnt(labs.pen, at, rat, spts, (el) => host.contains(el));
      lens!.labs(labs.cnv);
    }
    host.toggleAttribute('data-raised', rsd);
    lens!.draw(view, {
      ...look,
      size: [wdth, hght],
      rat: [rat],
      lght: [sun.x - at.left, sun.y - at.top],
      rad: [parseFloat(getComputedStyle(s.body.prts[0]).borderTopLeftRadius) || 0],
      over: [+over],
      rsd: [+rsd],
    }, look.spts);
    host.dataset.glass = '';
  }

  function step() {
    const now = time;
    if (lens!.lost() || document.hidden) return;
    const dt = last ? Math.min(0.05, Math.max(0, now - last) / 1000) : 1 / 60;
    let mvng = now < til;
    if (mvng) for (const s of srfs) s.frsh = false;
    mvng = shft(dt) || mvng;
    for (const s of srfs) {
      if (!s.seen) continue;
      const busy = s.body.move(dt);
      mvng ||= busy;
      if (s.body.gone() && !busy) s.body.look();
      else if (getComputedStyle(s.host).visibility !== 'hidden') draw(s);
    }
    last = mvng ? now : 0;
    if (mvng) wake();
  }

  const drwn = (e: Event) => {
    if (e.target instanceof HTMLCanvasElement) pnt.keep(e.target);
    for (const s of srfs) s.frsh = false;
    rndr();
  };
  const scrd = () => stir(500);
  const redo = () => {
    pnt.rlyt();
    for (const s of srfs) s.body.meas();
    stir(60);
  };
  const lost = (e: Event) => {
    e.preventDefault();
    for (const s of srfs) {
      s.body.setl();
      delete s.host.dataset.glass;
    }
  };
  const back = () => {
    held = null;
    if (lens.make()) redo();
  };
  const load = (e: Event) => {
    if (e.target instanceof HTMLImageElement) redo();
  };
  const poin = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    mous = { x: e.clientX, y: e.clientY };
    wake();
  };
  const left = () => {
    mous = null;
    wake();
  };

  const vis = new IntersectionObserver((ents) => {
    for (const { target: targ, isIntersecting: seen } of ents) for (const s of srfs) if (s.host === targ) s.seen = seen;
    stir();
  });
  const szs = new ResizeObserver(redo);
  szs.observe(document.body);
  const chgs = new MutationObserver(() => wake());
  addEventListener('scroll', scrd, { passive: true });
  addEventListener('pointermove', poin, { passive: true });
  document.documentElement.addEventListener('pointerleave', left);
  document.addEventListener('drawn', drwn, true);
  document.addEventListener('load', load, true);
  document.addEventListener('visibilitychange', redo);
  document.fonts.addEventListener('loadingdone', redo);
  lens.cnv.addEventListener('webglcontextlost', lost);
  lens.cnv.addEventListener('webglcontextrestored', back);

  return {
    wake,
    add(s: Surf) {
      s.body.meas();
      srfs.add(s);
      vis.observe(s.host);
      szs.observe(s.host);
      const { grp: grou } = s.body;
      if (grou) {
        szs.observe(grou);
        chgs.observe(grou, { subtree: true, attributeFilter: ['aria-current'] });
      }
      const hdr = s.host.closest('header');
      if (hdr) chgs.observe(hdr, { attributeFilter: ['data-away'] });
    },
    rem(s: Surf) {
      srfs.delete(s);
      vis.unobserve(s.host);
      szs.unobserve(s.host);
      if (held === s) held = null;
      return !srfs.size;
    },
    stop() {
      cancelAnimationFrame(frm);
      late.disconnect();
      tick.remove();
      pnt.stop();
      labs.cnv.remove();
      vis.disconnect();
      szs.disconnect();
      chgs.disconnect();
      removeEventListener('scroll', scrd);
      removeEventListener('pointermove', poin);
      document.documentElement.removeEventListener('pointerleave', left);
      document.removeEventListener('drawn', drwn, true);
      document.removeEventListener('load', load, true);
      document.removeEventListener('visibilitychange', redo);
      document.fonts.removeEventListener('loadingdone', redo);
      lens.cnv.removeEventListener('webglcontextlost', lost);
      lens.free();
    },
  };
}

let stg: ReturnType<typeof stag> | undefined;

export type Mnt = { prss: (e: PointerEvent, el: Element) => void; rel: () => void; stop: () => void };

export function mnt(host: HTMLElement): Mnt | null {
  stg ??= stag();
  if (!stg) return null;
  const { wake } = stg;
  const view = host.querySelector(':scope > .glass-body')!.appendChild(document.createElement('canvas'));
  view.style.cssText = `inset:-${PAD}px;width:calc(100% + ${2 * PAD}px);height:calc(100% + ${2 * PAD}px)`;
  const body = crbd(host, wake);
  const surf: Surf = { host, view, body, over: host.hasAttribute('data-over'), scop: host.closest('header') ?? host, seen: false, frsh: false };
  stg.add(surf);
  const unsl = body.slid();

  return {
    prss: body.prss,
    rel: body.rel,
    stop() {
      unsl();
      body.setl();
      view.remove();
      delete host.dataset.glass;
      host.removeAttribute('data-raised');
      if (!stg?.rem(surf)) return;
      stg.stop();
      stg = undefined;
    },
  };
}
