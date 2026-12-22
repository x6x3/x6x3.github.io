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
