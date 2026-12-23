import { rim, type Look } from './lens';

type Sprg = { at: number; spd: number };
type Shp = { x: number; y: number; w: number; h: number };

export const PAD = 28;
const JOIN = 20;
const LONG = 54;
const SWIP = 6;

const stl = matchMedia('(prefers-reduced-motion: reduce)');
const sprg = (at = 0): Sprg => ({ at, spd: 0 });
const clmp = (v: number) => Math.min(1, Math.max(0, v));
const smth = (v: number) => clmp(v) ** 2 * (3 - 2 * clmp(v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function pull(s: Sprg, goal: number, stif: number, calm: number, dt: number) {
  if (stl.matches) {
    s.at = goal;
    s.spd = 0;
    return false;
  }
  for (let left = dt; left > 0; left -= 1 / 240) {
    const step = Math.min(left, 1 / 240);
    s.spd += (stif * (goal - s.at) - 2 * calm * Math.sqrt(stif) * s.spd) * step;
    s.at += s.spd * step;
  }
  if (Math.abs(goal - s.at) > 0.002 || Math.abs(s.spd) > 0.02) return true;
  s.at = goal;
  s.spd = 0;
  return false;
}

export function crbd(host: HTMLElement, wake: () => void) {
  const prts = host.matches('.glass') ? [host] : [...host.querySelectorAll<HTMLElement>('.glass')];
  const grp = prts.find((el) => el.matches('.glass-group'));
  const itms = grp ? [...grp.querySelectorAll<HTMLElement>('a, button')] : [];
  const hdr = host.closest('header');
  let hms: Shp[] = [];
  let plcs: Shp[] = [];
  let size = { w: 0, h: 0 };

  const here = sprg(hdr?.hasAttribute('data-away') ? 0 : 1);
  const left = sprg(), rt = sprg(), lift = sprg(), shwn = sprg();
  const prss = sprg(), sprd = sprg();
  let tch = { x: 0, y: 0, part: 0, down: false };
  let drag: number | null = null;
  let movd = false;

  const spot = (el: HTMLElement): Shp => {
    let x = el.offsetWidth / 2, y = el.offsetHeight / 2;
    for (let e: HTMLElement | null = el; e && e !== host; e = e.offsetParent as HTMLElement | null) {
      x += e.offsetLeft;
      y += e.offsetTop;
    }
    return { x, y, w: el.offsetWidth / 2, h: el.offsetHeight / 2 };
  };
  const meas = () => {
    hms = prts.map(spot);
    plcs = itms.filter((el) => el.offsetWidth).map(spot);
    size = { w: host.offsetWidth, h: host.offsetHeight };
  };
  const sel = () => plcs[itms.filter((el) => el.offsetWidth).findIndex((el) => el.hasAttribute('aria-current'))];
  const near = (x: number) => plcs.reduce((best, p, i) => (Math.abs(p.x - x) < Math.abs(plcs[best].x - x) ? i : best), 0);

  function lay(): { shps: Shp[]; alph: number; gap: number } {
    if (!hdr || here.at === 1) return { shps: hms.map((s) => ({ ...s })), alph: 1, gap: 1 };
    const h = here.at;
    const down = smth(h / 0.52), aprt = Math.max(0, (h - 0.38) / 0.62);
    const shp = hms.map((s) => {
      const r = s.h * mix(0.35, 1, smth(h / 0.45)) - (LONG / 4) * Math.max(0, 1 - 2 * aprt);
      return {
        x: mix(size.w / 2, s.x, aprt), y: s.y - (1 - down) * (size.h + 20), w: Math.max(r, mix(r, s.w, aprt)), h: r,
      };
    });
    return { shps: shp, alph: smth(h / 0.2), gap: aprt };
  }

  function hold({ shps: shp, gap: aprt }: ReturnType<typeof lay>) {
    if (!hdr) return;
    const rest = here.at === 1;
    prts.forEach((el, i) => {
      const [now, home] = [shp[i], hms[i]];
      el.style.transform = rest ? '' : `translate(${(now.x - home.x).toFixed(2)}px, ${(now.y - home.y).toFixed(2)}px)`;
      el.style.opacity = rest ? '' : `${smth((aprt - 0.84) / 0.16).toFixed(3)}`;
    });
  }

  return {
    prts,
    meas,
    grp,
    move(dt: number) {
      let busy = false;
      const on = (goes: boolean) => (busy ||= goes);
      const goal = hdr?.hasAttribute('data-away') ? 0 : 1;
      on(pull(here, goal, goal ? 150 : 260, goal ? 0.84 : 1, dt));
      on(pull(prss, +tch.down, tch.down ? 520 : 170, tch.down ? 0.8 : 0.62, dt));
      on(pull(sprd, tch.down || prss.at > 0.02 ? 1 : 0, 60, 1, dt));

      const to = sel();
      if (drag !== null && grp) {
        const over = plcs[near(drag)];
        const w = over.w + 3;
        const head = plcs[0], last = plcs[plcs.length - 1];
        const x = Math.min(last.x + 6, Math.max(head.x - 6, drag));
        on(pull(left, x - w, 700, 0.82, dt));
        on(pull(rt, x + w, 700, 0.82, dt));
      } else if (to) {
        if (shwn.at < 0.02) {
          left.at = to.x - to.w;
          rt.at = to.x + to.w;
          left.spd = rt.spd = 0;
        }
        const fore = to.x > (left.at + rt.at) / 2;
        on(pull(left, to.x - to.w, fore ? 170 : 330, fore ? 0.92 : 0.84, dt));
        on(pull(rt, to.x + to.w, fore ? 330 : 170, fore ? 0.84 : 0.92, dt));
      }
      const pace = Math.max(Math.abs(left.spd), Math.abs(rt.spd));
      on(pull(lift, drag !== null || pace > 90 ? 1 : 0, 210, 1, dt));
      on(pull(shwn, to || drag !== null ? 1 : 0, 200, 1, dt));
      return busy;
    },
    gone: () => !!hdr && here.at < 0.01,
    rsd: () => lift.at > 0.01 && here.at > 0.9,
    look(): Pick<Look, 'a' | 'b' | 'join' | 'bvl' | 'drop' | 'lift' | 'tch' | 'alph'> & { spts: number[][] } {
      const now = lay();
      hold(now);
      const { shps: shp } = now;
      if (shp[tch.part]) {
        shp[tch.part].w += 2.4 * prss.at;
        shp[tch.part].h += 1.6 * prss.at;
      }
      const [a, b] = shp;
      const list = (s?: Shp) => (s ? [s.x + PAD, s.y + PAD, s.w, s.h] : [0, 0, 0, 0]);
      const wide = (rt.at - left.at) / 2;
      const bar = grp ? shp[prts.indexOf(grp)] : null;
      const home = grp ? hms[prts.indexOf(grp)] : null;
      const inn = plcs[0]?.h ?? 0;
      const norm = drag === null ? sel()?.w ?? wide : wide;
      const slak = clmp(wide / Math.max(1, norm) - 1);
      const drop = bar && home && shwn.at > 0.01 && here.at > 0.9
        ? { x: (left.at + rt.at) / 2 + bar.x - home.x, y: bar.y, w: wide + 2 * lift.at, h: inn * (1 - 0.14 * slak) + 7 * lift.at }
        : undefined;
      const spt = shp.map((s) => [s.x - s.w, s.y - s.h, 2 * (s.w + PAD), 2 * (s.h + PAD)]);
      if (b && Math.abs(a.x - b.x) < a.w + b.w + 2 * PAD) {
        const [l, t] = [0, 1].map((i) => Math.min(spt[0][i], spt[1][i]));
        const [r, m] = [0, 1].map((i) => Math.max(...spt.map((s) => s[i] + s[i + 2])));
        spt.splice(0, 2, [l, t, r - l, m - t]);
      }
      return {
        spts: spt,
        a: list(a),
        b: list(b),
        join: [mix(LONG, JOIN, clmp(now.gap))],
        bvl: [rim(2 * Math.min(...shp.map((s) => Math.min(s.w, s.h))))],
        drop: list(drop),
        lift: [clmp(lift.at), clmp(shwn.at)],
        tch: [tch.x + PAD, tch.y + PAD, mix(900, 26000, clmp(sprd.at)), prss.at],
        alph: [now.alph],
      };
    },
    prss(e: PointerEvent, el: Element) {
      const box = host.getBoundingClientRect();
      tch = { x: e.clientX - box.left, y: e.clientY - box.top, part: Math.max(0, prts.findIndex((p) => p.contains(el) || el.contains(p))), down: true };
      wake();
    },
    rel() {
      tch.down = false;
      wake();
    },
    slid() {
      if (!grp) return () => {};
      let from: { id: number; x: number } | null = null;
      const down = (e: PointerEvent) => {
        movd = false;
        if (e.button === 0 && e.isPrimary) from = { id: e.pointerId, x: e.clientX };
      };
      const go = (e: PointerEvent) => {
        if (e.pointerId !== from?.id) return;
        const box = host.getBoundingClientRect();
        if (drag === null) {
          if (Math.abs(e.clientX - from.x) < SWIP) return;
          movd = true;
          grp.setPointerCapture(e.pointerId);
          if (!sel()) {
            const strt = plcs[near(from.x - box.left)];
            left.at = strt.x - strt.w;
            rt.at = strt.x + strt.w;
          }
        }
        drag = e.clientX - box.left;
        tch.x = drag;
        tch.down = true;
        wake();
      };
      const end = (e: PointerEvent) => {
        if (e.pointerId !== from?.id) return;
        from = null;
        if (drag === null) return;
        const { top, bottom: bot } = grp.getBoundingClientRect();
        const item = itms.filter((el) => el.offsetWidth)[near(drag)];
        drag = null;
        tch.down = false;
        if (e.type === 'pointerup' && e.clientY > top - 48 && e.clientY < bot + 48) {
          movd = false;
          item.click();
        }
        movd = true;
        setTimeout(() => (movd = false));
        wake();
      };
      const clik = (e: MouseEvent) => {
        if (!movd || !e.isTrusted) return;
        e.preventDefault();
        e.stopPropagation();
      };
      const lead = (e: Event) => e.preventDefault();
      grp.addEventListener('pointerdown', down);
      grp.addEventListener('pointermove', go);
      grp.addEventListener('pointerup', end);
      grp.addEventListener('pointercancel', end);
      grp.addEventListener('click', clik, true);
      grp.addEventListener('dragstart', lead);
      return () => {
        grp.removeEventListener('pointerdown', down);
        grp.removeEventListener('pointermove', go);
        grp.removeEventListener('pointerup', end);
        grp.removeEventListener('pointercancel', end);
        grp.removeEventListener('click', clik, true);
        grp.removeEventListener('dragstart', lead);
      };
    },
    setl() {
      for (const el of prts) el.style.transform = el.style.opacity = '';
    },
  };
}
