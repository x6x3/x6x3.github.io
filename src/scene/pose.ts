export type Pose = {
  /** degrees */
  theta: number;
  /** degrees */
  phi: number;
  /** plate spacing in world units */
  gap: number;
  /** pixels per world unit, as a fraction of the square frame side */
  scale: number;
};

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function ease(a: number, b: number, t: number) {
  const q = clamp01((t - a) / (b - a));
  return q * q * (3 - 2 * q);
}

export function poseAt(progress: number): Pose {
  const t = clamp01(progress);
  return {
    theta: 31 + 18 * ease(0, 0.48, t) - 12 * ease(0.56, 1, t),
    phi: 32 + 14 * ease(0, 0.3, t) - 20 * ease(0.3, 0.73, t) + 9 * ease(0.76, 1, t),
    gap: 0.105 + 0.515 * (ease(0.11, 0.45, t) - ease(0.68, 0.98, t)),
    scale: 0.268 - 0.021 * ease(0.12, 0.42, t) + 0.018 * ease(0.72, 1, t),
  };
}

/** The hero's own opening, 0 closed (its poster) to 1 fully apart. */
export function spreadAt(spread: number): Pose {
  const from = poseAt(0);
  const s = clamp01(spread);
  return {
    theta: from.theta + 12 * s,
    phi: from.phi - 3 * s,
    gap: from.gap + 0.62 * s,
    scale: from.scale - 0.018 * s,
  };
}

export type Light = {
  /** Brightness of graphite, glass and engraving; 1 is how the posters are lit. */
  lead: [number, number, number];
  /** Direction in radians of the light running along the engraved lines, and its strength. */
  band: [number, number];
};

/** Which plate leads at a point of the practice sequence. `amount` 0 is the posters' even light. */
export function lightAt(progress: number, amount: number, yaw = 0): Light {
  const first = 1 - ease(0.28, 0.38, progress);
  const last = ease(0.62, 0.72, progress);
  const weigh = (on: number, low: number, high: number) => 1 + (low + (high - low) * on - 1) * amount;
  return {
    lead: [weigh(first, 0.38, 1.5), weigh(1 - first - last, 0.4, 1.5), weigh(last, 0.3, 1.3)],
    band: [2.6 - 7 * (progress - 0.62) - (yaw * Math.PI) / 60, last * amount],
  };
}
