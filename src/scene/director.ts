import { clamp01, ease, poseAt } from './pose';
import type { Stage } from './Scene';

type Third = 0 | 1 | 2;

export type SlotOptions = {
  slot: 'hero' | 'practice';
  root: HTMLElement;
  host: HTMLElement;
  track: () => HTMLElement | null;
  onLive: (live: boolean) => void;
  onStage: (stage: Third) => void;
};

type Slot = SlotOptions & {
  near: boolean;
  selected: number | null;
  progress: number;
  tween: { from: number; start: number | null } | null;
  third: Third | null;
};

/** Progress shown by each poster, so the first live frame can land on top of it. */
export const POSTER = { hero: 0, practice: 0.3 };

const ENGRAVING = `${import.meta.env.BASE_URL}art/engraving.webp`;
const QUALITY = [1, 0.8, 0.65];
const RECOVERIES = 1;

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
  private tilt = { yaw: 0, pitch: 0 };
  private aim = { yaw: 0, pitch: 0 };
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
    addEventListener('scroll', this.level, { passive: true });
    addEventListener('resize', this.wake);
    addEventListener('pageshow', this.refresh);
    addEventListener('blur', this.level);
    document.addEventListener('visibilitychange', this.refresh);
    this.still.addEventListener('change', this.refresh);
    this.fine.addEventListener('change', this.refresh);
  }

  add(options: SlotOptions) {
    const slot: Slot = {
      ...options, near: false, selected: null, progress: POSTER[options.slot], tween: null, third: null,
    };
    const move = (event: PointerEvent) => this.point(slot, event);
    slot.root.addEventListener('pointermove', move, { passive: true });
    slot.root.addEventListener('pointerleave', this.level);
    this.slots.add(slot);
    this.views.observe(slot.root);
    this.sizes.observe(slot.root);

    return {
      select: (value: number | null) => {
        if (value === slot.selected) return;
        slot.selected = value;
        slot.tween = this.still.matches || this.current !== slot ? null : { from: slot.progress, start: null };
        this.wake();
      },
      remove: () => {
        slot.root.removeEventListener('pointermove', move);
        slot.root.removeEventListener('pointerleave', this.level);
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
    this.views.disconnect();
    this.sizes.disconnect();
    removeEventListener('scroll', this.level);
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

  private point(slot: Slot, event: PointerEvent) {
    if (event.pointerType === 'touch' || !this.fine.matches || this.still.matches || this.current !== slot) return;
    const box = slot.root.getBoundingClientRect();
    this.aim = {
      yaw: -3 * clamp01((event.clientX - box.left) / box.width) + 1.5,
      pitch: -2.4 * clamp01((event.clientY - box.top) / box.height) + 1.2,
    };
    this.wake();
  }

  private eligible(slot: Slot) {
    return slot.near && (slot.slot === 'practice' || (this.fine.matches && !this.still.matches));
  }

  private choose() {
    let best: { slot: Slot; box: DOMRect; seen: number } | null = null;
    for (const slot of this.slots) {
      if (!this.eligible(slot)) continue;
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
    if (!track || this.still.matches || !pinned(slot.root, track)) {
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

  private frame = (now: number) => {
    this.frameId = 0;
    const pick = this.choose();
    if (this.current?.near && !this.eligible(this.current)) this.vacate();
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
    const arriving = this.current !== slot;
    if (arriving) {
      this.vacate();
      this.tilt = { yaw: 0, pitch: 0 };
      this.aim = { yaw: 0, pitch: 0 };
    }
    if (this.still.matches) {
      slot.tween = null;
      this.aim = { yaw: 0, pitch: 0 };
      this.tilt = { yaw: 0, pitch: 0 };
    }

    slot.progress = this.goal(slot);
    if (slot.tween) {
      const { from } = slot.tween;
      slot.tween.start ??= now;
      const t = (now - slot.tween.start) / (450 + 650 * Math.abs(slot.progress - from));
      if (t < 1) slot.progress = from + (slot.progress - from) * ease(0, 1, t);
      else slot.tween = null;
    }

    const follow = 1 - Math.exp(-Math.max(step, 8) / 110);
    let turning = false;
    for (const axis of ['yaw', 'pitch'] as const) {
      const gap = this.aim[axis] - this.tilt[axis];
      if (Math.abs(gap) > 0.01) {
        this.tilt[axis] += gap * follow;
        turning = true;
      } else {
        this.tilt[axis] = this.aim[axis];
      }
    }

    const cap = this.fine.matches && innerWidth >= 768 ? 2 : 1.5;
    const ratio = Math.min(devicePixelRatio || 1, cap) * QUALITY[this.quality];
    const key = [slot.progress, this.tilt.yaw, this.tilt.pitch, box.width, ratio].join();
    if (arriving || key !== this.drawn) {
      this.drawn = key;
      if (arriving) slot.host.append(this.canvas!);
      this.stage.resize(box.width, ratio);
      if (!this.stage.draw(poseAt(slot.progress), slot.progress, this.tilt)) {
        this.onLost();
        return;
      }
    }
    if (arriving) this.present(slot);
    if (this.resting(slot)) slot.root.dataset.live = 'rest';
    else if (slot.root.dataset.live === 'rest') slot.root.dataset.live = 'cut';

    const moving = turning || slot.tween !== null;
    if (moving && step) this.pace(step);
    this.lastFrame = moving ? now : 0;
    if (moving) this.wake();
  };

  /** An untouched inline figure keeps its poster, which is sharper than a capped canvas. */
  private resting(slot: Slot) {
    return slot.slot === 'practice' && slot.selected === null && !slot.tween && slot.third === null
      && slot.progress === POSTER.practice;
  }

  private present(slot: Slot) {
    this.current = slot;
    if (!this.resting(slot)) slot.root.dataset.live = slot.progress === POSTER[slot.slot] ? 'cut' : 'fade';
    slot.third = null;
    slot.onLive(true);
    this.goal(slot);
  }

  private vacate() {
    if (!this.current) return;
    delete this.current.root.dataset.live;
    this.current.tween = null;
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
      await quiet(slot.root);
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
    unmount() {
      if (slot.remove() > 0) return;
      owner.close();
      if (director === owner) director = null;
    },
  };
}
