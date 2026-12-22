import type { PlateFrame } from './Figure';
import { clamp01, ease, lightAt, poseAt, spreadAt } from './pose';
import type { Stage } from './Scene';
import { Spring } from './spring';

type Third = 0 | 1 | 2;

export type SlotOptions = {
  slot: 'hero' | 'practice';
  root: HTMLElement;
  host: HTMLElement;
  grip: HTMLElement;
  track: () => HTMLElement | null;
  onFrame: (frame: PlateFrame) => void;
  onLive: (live: boolean) => void;
  onStage: (stage: Third) => void;
};

type Slot = SlotOptions & {
  near: boolean;
  selected: number | null;
  open: boolean;
  progress: Spring;
  /** A chosen pose is being travelled to; otherwise progress is tied to the scroll. */
  gliding: boolean;
  spread: Spring;
  /** How far the practice light replaces the poster's. */
  light: Spring;
  /** Progress follows the scroll, as opposed to an inline figure showing its poster. */
  tracked: boolean;
  third: Third | null;
};

type Hold = { slot: Slot; id: number; x: number; y: number; yaw: number; pitch: number; engaged: boolean };

/** Progress shown by each poster, so the first live frame can land on top of it. */
export const POSTER = { hero: 0, practice: 0.3 };

const ENGRAVING = `${import.meta.env.BASE_URL}art/engraving.webp`;
const QUALITY = [1, 0.8, 0.65];
const RECOVERIES = 1;

/** Follow rates per second: under the pointer, in the hand, and coming to rest. */
const RATE = { hover: 9, held: 18, rest: 4.2, glide: 6.5 };
const REACH = { yaw: 62, pitch: 8 };
const INTRO = { ms: 620, spread: 0.3, yaw: -9 };

const resist = (angle: number, reach: number) => reach * Math.tanh(angle / reach);
const unresist = (angle: number, reach: number) => reach * Math.atanh(Math.max(-0.96, Math.min(0.96, angle / reach)));

const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

async function quiet(root: HTMLElement) {
  if (document.readyState !== 'complete') {
    await new Promise((done) => addEventListener('load', done, { once: true }));
  }
  const poster = root.querySelector('img');
  if (poster && !poster.complete) {
    await new Promise((done) => {
      poster.addEventListener('load', done, { once: true });
      poster.addEventListener('error', done, { once: true });
    });
  }
  if ('requestIdleCallback' in window) {
    await new Promise<void>((done) => requestIdleCallback(() => done(), { timeout: 1500 }));
  } else {
    await pause(200);
  }
}

function pinned(root: HTMLElement, track: HTMLElement) {
  for (let el: HTMLElement | null = root; el && el !== track; el = el.parentElement) {
    if (getComputedStyle(el).position === 'sticky') return true;
  }
  return false;
}

class Director {
  private slots = new Set<Slot>();
  private stage: Stage | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private current: Slot | null = null;
  private frameId = 0;
  private retry = 0;
  private lastFrame = 0;
  private drawn = '';
  private loading = false;
  private failed = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;
  private losses = 0;
  private closed = false;
  private rush = () => {};
  private yaw = new Spring(0.02);
  private pitch = new Spring(0.02);
  private aim = { yaw: 0, pitch: 0 };
  private pull = { yaw: 0, pitch: 0 };
  private rate = RATE.hover;
  private hold: Hold | null = null;
  /** Milliseconds into the hero's introduction; null before and after. */
  private intro: number | null = null;
  private introduced = false;
  private scrolled = false;
  private rest = 0;
  private quality = 0;
  private slow = 0;
  private steady = 0;
  private patience = 240;

  private still = matchMedia('(prefers-reduced-motion: reduce)');
  private fine = matchMedia('(hover: hover) and (pointer: fine)');
  private views = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      for (const slot of this.slots) if (slot.root === target) slot.near = isIntersecting;
    }
    this.wake();
  }, { rootMargin: '30% 0px' });
  private sizes = new ResizeObserver(() => this.wake());

  constructor() {
    addEventListener('scroll', this.onScroll, { passive: true });
    addEventListener('resize', this.wake);
    addEventListener('pageshow', this.refresh);
    addEventListener('blur', this.level);
    document.addEventListener('visibilitychange', this.refresh);
    this.still.addEventListener('change', this.refresh);
    this.fine.addEventListener('change', this.refresh);
  }

  add(options: SlotOptions) {
    const slot: Slot = {
      ...options, near: false, selected: null, open: false, gliding: false, tracked: false, third: null,
      progress: new Spring(0.0004, POSTER[options.slot]), spread: new Spring(0.0004), light: new Spring(0.002),
    };
    const listening = new AbortController();
    const on = { signal: listening.signal, passive: true };
    const release = (event: PointerEvent) => event.pointerId === this.hold?.id && this.release();
    slot.grip.addEventListener('pointerdown', (event) => this.grab(slot, event), on);
    slot.grip.addEventListener('pointermove', (event) => this.move(slot, event), on);
    slot.grip.addEventListener('pointerup', release, on);
    slot.grip.addEventListener('pointercancel', release, on);
    slot.grip.addEventListener('pointerleave', this.level, on);
    this.slots.add(slot);
    this.views.observe(slot.root);
    this.sizes.observe(slot.root);
    if (this.failed) slot.onLive(false);

    return {
      select: (value: number | null) => {
        if (value === slot.selected) return;
        slot.selected = value;
        slot.gliding = this.current === slot;
        this.rush();
        this.wake();
      },
      open: (value: boolean) => {
        if (value === slot.open) return;
        slot.open = value;
        this.rush();
        this.wake();
      },
      remove: () => {
        listening.abort();
        this.views.unobserve(slot.root);
        this.sizes.unobserve(slot.root);
        if (this.current === slot) this.vacate();
        this.slots.delete(slot);
        return this.slots.size;
      },
    };
  }

  close() {
    this.closed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.retry);
    clearTimeout(this.rest);
    this.views.disconnect();
    this.sizes.disconnect();
    removeEventListener('scroll', this.onScroll);
    removeEventListener('resize', this.wake);
    removeEventListener('pageshow', this.refresh);
    removeEventListener('blur', this.level);
    document.removeEventListener('visibilitychange', this.refresh);
    this.still.removeEventListener('change', this.refresh);
    this.fine.removeEventListener('change', this.refresh);
    this.strike();
  }

  private wake = () => {
    if (!this.frameId && !this.closed && !document.hidden) this.frameId = requestAnimationFrame(this.frame);
  };

  private refresh = () => {
    this.drawn = '';
    this.lastFrame = 0;
    if (document.hidden) {
      this.release();
      cancelAnimationFrame(this.frameId);
      this.frameId = 0;
    } else {
      this.wake();
    }
  };

  private level = () => {
    this.aim = { yaw: 0, pitch: 0 };
    this.wake();
  };

  private onScroll = () => {
    this.scrolled = true;
    this.level();
  };

  private grab(slot: Slot, { isPrimary, button, pointerId: id, clientX: x, clientY: y }: PointerEvent) {
    if (!isPrimary || button || this.hold || this.still.matches || this.current !== slot) return;
    this.hold = { slot, id, x, y, yaw: 0, pitch: 0, engaged: false };
  }

  private move(slot: Slot, event: PointerEvent) {
    if (!event.buttons) this.release();
    const { hold } = this;
    if (hold?.id !== event.pointerId) return this.point(slot, event);
    const [dx, dy] = [event.clientX - hold.x, event.clientY - hold.y];
    if (!hold.engaged) {
      const touch = event.pointerType === 'touch';
      if (Math.hypot(dx, dy) < (touch ? 7 : 3)) return;
      if (touch && Math.abs(dy) >= Math.abs(dx)) {
        this.hold = null;
        return;
      }
      slot.grip.setPointerCapture(hold.id);
      slot.root.dataset.held = '';
      this.rate = RATE.held;
      this.hold = {
        ...hold, engaged: true, x: event.clientX, y: event.clientY,
        yaw: unresist(this.yaw.value - this.aim.yaw, REACH.yaw),
        pitch: unresist(this.pitch.value - this.aim.pitch, REACH.pitch),
      };
      return;
    }
    const side = slot.root.clientWidth;
    this.pull = {
      yaw: resist(hold.yaw - (150 * dx) / side, REACH.yaw),
      pitch: resist(hold.pitch + (30 * dy) / side, REACH.pitch),
    };
    this.wake();
  }

  private release() {
    if (!this.hold) return;
    delete this.hold.slot.root.dataset.held;
    if (this.hold.engaged) this.rate = RATE.rest;
    this.hold = null;
    this.pull = { yaw: 0, pitch: 0 };
    this.wake();
  }

  private point(slot: Slot, event: PointerEvent) {
    if (event.pointerType === 'touch' || !this.fine.matches || this.still.matches || this.current !== slot) return;
    const box = slot.root.getBoundingClientRect();
    this.aim = {
      yaw: -3 * clamp01((event.clientX - box.left) / box.width) + 1.5,
      pitch: -2.4 * clamp01((event.clientY - box.top) / box.height) + 1.2,
    };
    this.wake();
  }

  private choose() {
    let best: { slot: Slot; box: DOMRect; seen: number } | null = null;
    for (const slot of this.slots) {
      if (!slot.near) continue;
      const box = slot.root.getBoundingClientRect();
      const seen = Math.min(box.bottom, innerHeight) - Math.max(box.top, 0);
      if (box.width && (!best || seen > best.seen)) best = { slot, box, seen };
    }
    return best;
  }

  private goal(slot: Slot) {
    if (slot.selected !== null) return clamp01(slot.selected);
    if (slot.slot === 'hero') return 0;
    const track = slot.track();
    slot.tracked = !!track && !this.still.matches && pinned(slot.root, track);
    if (!track || !slot.tracked) {
      slot.third = null;
      return POSTER.practice;
    }
    const { top, height } = track.getBoundingClientRect();
    const progress = clamp01(-top / Math.max(1, height - innerHeight));
    const third = Math.min(2, Math.floor(progress * 3)) as Third;
    if (this.current === slot && third !== slot.third) {
      slot.third = third;
      slot.onStage(third);
    }
    return progress;
  }

  /** How far the hero has been scrolled away, 0 until it has clearly begun to leave. */
  private leaving(slot: Slot, box: DOMRect) {
    if (slot.slot !== 'hero' || this.still.matches) return 0;
    return ease(0.06, 0.95, scrollY / Math.max(1, box.bottom + scrollY));
  }

  private frame = (now: number) => {
    this.frameId = 0;
    const pick = this.choose();
    if (!pick) {
      this.lastFrame = 0;
      return;
    }
    const { slot, box } = pick;
    if (!this.stage) {
      void this.load(slot);
      return;
    }

    const step = this.lastFrame ? now - this.lastFrame : 0;
    const seconds = Math.min(step || 16, 250) / 1000;
    const still = this.still.matches;
    const arriving = this.current !== slot;
    if (arriving) this.vacate();
    if (still) this.release();
    if (arriving || still) {
      this.aim = { yaw: 0, pitch: 0 };
      this.yaw.set(0);
      this.pitch.set(0);
    }

    const leaving = this.leaving(slot, box);
    if (this.intro !== null) {
      this.intro += seconds * 1000;
      if (this.intro > INTRO.ms || leaving || slot.open || this.hold?.engaged) this.intro = null;
    }
    const intro = this.intro === null ? { spread: 0, yaw: 0 } : INTRO;

    let moving = this.intro !== null;
    const follow = (spring: Spring, target: number, rate: number) => {
      if (still) spring.set(target);
      else if (!arriving && spring.step(target, rate, seconds)) moving = true;
      return spring.value;
    };

    const goal = this.goal(slot);
    if (still || arriving || !slot.gliding) slot.progress.set(goal);
    else slot.gliding = slot.progress.step(goal, RATE.glide, seconds);
    moving ||= slot.gliding;
    const lit = slot.slot === 'practice' && (slot.selected !== null || slot.tracked) ? 1 : 0;
    if (arriving) slot.light.set(lit);

    const progress = slot.progress.value;
    const open = follow(slot.spread, slot.open ? 1 : intro.spread, RATE.rest);
    const spread = open + (1 - open) * 0.42 * leaving;
    const light = follow(slot.light, lit, RATE.glide);
    const tilt = {
      yaw: follow(this.yaw, this.aim.yaw + this.pull.yaw + intro.yaw, this.rate),
      pitch: follow(this.pitch, this.aim.pitch + this.pull.pitch, this.rate),
    };
    if (!moving && !this.hold) this.rate = RATE.hover;

    const cap = this.fine.matches && innerWidth >= 768 ? 2 : 2.5;
    const hurried = moving || this.scrolled;
    const ratio = Math.min(devicePixelRatio || 1, cap) * (hurried ? QUALITY[this.quality] : 1);
    if (this.scrolled && this.quality) {
      clearTimeout(this.rest);
      this.rest = window.setTimeout(this.wake, 160);
    }
    this.scrolled = false;

    const pose = slot.slot === 'hero' ? spreadAt(spread) : poseAt(progress);
    const key = [progress, spread, light, tilt.yaw, tilt.pitch, box.width, ratio].join();
    const drawing = arriving || key !== this.drawn;
    if (drawing) {
      this.drawn = key;
      if (arriving) slot.host.append(this.canvas!);
      this.stage.resize(box.width, ratio);
      if (!this.stage.draw(pose, progress, tilt, lightAt(progress, light, tilt.yaw))) {
        this.onLost();
        return;
      }
    }

    const settled = !spread && !light && !tilt.yaw && !tilt.pitch && progress === POSTER[slot.slot];
    if (arriving) {
      this.present(slot, settled);
      const seen = Math.min(box.bottom, innerHeight) - Math.max(box.top, 0);
      if (slot.slot === 'hero' && !this.introduced) {
        this.introduced = true;
        if (settled && !still && !slot.open && seen > box.height * 0.6) {
          this.intro = 0;
          this.rate = RATE.rest;
        }
      }
      moving ||= this.intro !== null || slot.open !== (slot.spread.value === 1);
    }
    if (settled && !moving && this.posed(slot)) slot.root.dataset.live = 'rest';
    else if (slot.root.dataset.live === 'rest') slot.root.dataset.live = 'cut';
    if (drawing) slot.onFrame({ progress, side: box.width, anchors: this.stage.anchors(box.width, pose, tilt) });

    if (moving && step) this.pace(step);
    this.lastFrame = moving ? now : 0;
    if (moving) this.wake();
  };

  /** At rest the poster shows instead, being sharper than a capped canvas; a mouse always finds the live one. */
  private posed(slot: Slot) {
    return slot.slot === 'practice' ? !slot.tracked : this.still.matches || !this.fine.matches;
  }

  private present(slot: Slot, settled: boolean) {
    this.current = slot;
    slot.root.dataset.live = settled ? 'cut' : 'fade';
    slot.third = null;
    slot.onLive(true);
    this.goal(slot);
  }

  private vacate() {
    if (!this.current) return;
    this.release();
    this.intro = null;
    delete this.current.root.dataset.live;
    this.current.gliding = false;
    this.current = null;
    this.canvas?.remove();
  }

  /** Lowers resolution after a run of late frames and earns it back slowly. */
  private pace(step: number) {
    if (step > 250) return;
    this.slow = step > 26 ? this.slow + 1 : Math.max(0, this.slow - 0.5);
    this.steady = step < 21 ? this.steady + 1 : 0;
    if (this.slow >= 14 && this.quality < QUALITY.length - 1) {
      this.quality += 1;
      this.slow = this.steady = 0;
      this.patience *= 2;
    } else if (this.steady >= this.patience && this.quality > 0) {
      this.quality -= 1;
      this.slow = this.steady = 0;
    }
  }

  private async load(slot: Slot) {
    if (this.loading || this.failed || this.retry) return;
    this.loading = true;
    try {
      const pressed = new Promise<void>((done) => (this.rush = done));
      if (!slot.open && slot.selected === null) await Promise.race([quiet(slot.root), pressed]);
      if (this.closed) return;
      const { createStage } = await import('./Scene');
      if (this.closed) return;
      const canvas = document.createElement('canvas');
      const stage = await createStage(canvas, ENGRAVING);
      if (this.closed) {
        stage.dispose();
        return;
      }
      canvas.addEventListener('webglcontextlost', this.onLost);
      this.canvas = canvas;
      this.stage = stage;
      this.wake();
    } catch {
      this.failed = true;
      for (const each of this.slots) each.onLive(false);
    } finally {
      this.loading = false;
    }
  }

  private onLost = () => {
    if (!this.stage) return;
    this.strike();
    for (const slot of this.slots) {
      slot.third = null;
      slot.onLive(false);
    }
    if (this.losses++ >= RECOVERIES) {
      this.failed = true;
      return;
    }
    this.retry = window.setTimeout(() => {
      this.retry = 0;
      this.wake();
    }, 1200);
  };

  private strike() {
    this.vacate();
    this.canvas?.removeEventListener('webglcontextlost', this.onLost);
    this.stage?.dispose();
    this.canvas = null;
    this.stage = null;
    this.drawn = '';
  }
}

let director: Director | null = null;

export function mountFigure(options: SlotOptions) {
  const owner = (director ??= new Director());
  const slot = owner.add(options);
  return {
    select: slot.select,
    open: slot.open,
    unmount() {
      if (slot.remove() > 0) return;
      owner.close();
      if (director === owner) director = null;
    },
  };
}
