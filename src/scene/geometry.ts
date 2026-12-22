import { BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2 } from 'three';
import { ease, type Pose } from './pose';

export const PLATE = { size: 2, thickness: 0.065, radius: 0.23 };

export type LayerName = 'graphite' | 'engraving' | 'glass';

export type LayerMeasure = {
  bounds: [number, number, number, number];
  center: [number, number];
  west: [number, number];
  north: [number, number];
  east: [number, number];
  south: [number, number];
  clearance: number;
};

const LAYERS: LayerName[] = ['graphite', 'engraving', 'glass'];
const RAD = Math.PI / 180;

/** Projects the three plates into a square frame, in CSS px from its top left. */
export function measure(side: number, pose: Pose) {
  const S = side * pose.scale;
  const mid = side / 2;
  const [sinT, cosT] = [Math.sin(pose.theta * RAD), Math.cos(pose.theta * RAD)];
  const [sinP, cosP] = [Math.sin(pose.phi * RAD), Math.cos(pose.phi * RAD)];
  const half = PLATE.size / 2;
  const wall = PLATE.thickness / 2;
  const reach = S * ((half - PLATE.radius) * (Math.abs(cosT) + Math.abs(sinT)) + PLATE.radius);
  const depth = reach * sinP + S * wall * cosP;

  const layer = (height: number): LayerMeasure => {
    const middle = mid - S * height * cosP;
    const face = middle - S * wall * cosP;
    const at = (x: number, z: number): [number, number] => [
      mid + S * (x * cosT - z * sinT),
      face + S * (x * sinT + z * cosT) * sinP,
    ];
    const bounds: LayerMeasure['bounds'] = [mid - reach, middle - depth, mid + reach, middle + depth];
    return {
      bounds,
      center: at(0, 0),
      west: at(-half, 0),
      north: at(0, -half),
      east: at(half, 0),
      south: at(0, half),
      clearance: Math.min(bounds[0], bounds[1], side - bounds[2], side - bounds[3]),
    };
  };

  const layers = Object.fromEntries(
    LAYERS.map((name, i) => [name, layer((i - 1) * pose.gap)]),
  ) as Record<LayerName, LayerMeasure>;
  return { lift: S * pose.gap * cosP, layers };
}

/**
 * Right-hand corner of each plate's silhouette, halfway up its wall. Near a square-on
 * view the two right-hand corners tie, so the point slides along the edge between them.
 */
export function corners(side: number, pose: Pose) {
  const S = side * pose.scale;
  const [sinP, cosP] = [Math.sin(pose.phi * RAD), Math.cos(pose.phi * RAD)];
  const turn = pose.theta - 90 * Math.round(pose.theta / 90);
  const [sinT, cosT] = [Math.sin(turn * RAD), Math.cos(turn * RAD)];
  const c = PLATE.size / 2 - PLATE.radius;
  const x = c + PLATE.radius * cosT;
  const z = c * (1 - 2 * ease(-10, 10, turn)) - PLATE.radius * sinT;
  const point = (i: number): [number, number] => [
    side / 2 + S * (x * cosT - z * sinT),
    side / 2 + S * ((x * sinT + z * cosT) * sinP - (i - 1) * pose.gap * cosP),
  ];
  return Object.fromEntries(LAYERS.map((name, i) => [name, point(i)])) as Record<LayerName, [number, number]>;
}

type RimPoint = { x: number; z: number; nx: number; nz: number };

function outerRim(steps = 28): RimPoint[] {
  const c = PLATE.size / 2 - PLATE.radius;
  const corners = [[c, c], [-c, c], [-c, -c], [c, -c]];
  return corners.flatMap(([cx, cz], q) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const a = (q + i / steps) * (Math.PI / 2);
      const [nx, nz] = [Math.cos(a), Math.sin(a)];
      return { x: cx + nx * PLATE.radius, z: cz + nz * PLATE.radius, nx, nz };
    }),
  );
}

/** Follows the innermost engraved contour, a little inside it and softened to suit a cutter. */
export const apertureRadius = (a: number) =>
  0.2123 + 0.0215 * Math.sin(2 * a) + 0.0703 * Math.sin(3 * a) + 0.024 * Math.cos(6 * a);

function apertureRim(steps = 288): RimPoint[] {
  return Array.from({ length: steps }, (_, i) => {
    const a = (-i / steps) * Math.PI * 2;
    const r = apertureRadius(a);
    const slope = 0.043 * Math.cos(2 * a) + 0.2109 * Math.cos(3 * a) - 0.144 * Math.sin(6 * a);
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const [tx, tz] = [slope * c - r * s, slope * s + r * c];
    const l = Math.hypot(tx, tz);
    return { x: r * c, z: r * s, nx: -tz / l, nz: tx / l };
  });
}

/**
 * Plate centered on the origin with its faces toward ±Y.
 * Group 0 is the two faces, group 1 the chamfers and walls.
 */
export function buildPlate({ bevel = 0.012, aperture = false } = {}) {
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const h = PLATE.thickness / 2;

  const push = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => {
    position.push(x, y, z);
    normal.push(nx, ny, nz);
    uv.push(x / PLATE.size + 0.5, z / PLATE.size + 0.5);
    return position.length / 3 - 1;
  };

  const rims = [outerRim(), ...(aperture ? [apertureRim()] : [])];
  const cuts = [bevel, bevel / 2];
  const inset = rims.map((rim, r) => rim.map((p) => new Vector2(p.x - p.nx * cuts[r], p.z - p.nz * cuts[r])));
  const flat = inset.flat();
  const faces = ShapeUtils.triangulateShape(inset[0], inset.slice(1));
  const turn = ([a, b, c]: number[]) =>
    (flat[b].x - flat[a].x) * (flat[c].y - flat[a].y) - (flat[b].y - flat[a].y) * (flat[c].x - flat[a].x);
  for (const side of [1, -1]) {
    const base = position.length / 3;
    for (const p of flat) push(p.x, side * h, p.y, 0, side, 0);
    for (const f of faces) {
      const [a, b, c] = f;
      if (turn(f) * side < 0) index.push(base + a, base + b, base + c);
      else index.push(base + a, base + c, base + b);
    }
  }
  const faceCount = index.length;

  // Each band runs downward; tilt is the normal's angle from +Y at its two rims.
  rims.forEach((rim, r) => {
    const cut = cuts[r];
    const bands = [
      { from: [cut, h], to: [0, h - cut], tilt: [24, 66] },
      { from: [0, h - cut], to: [0, cut - h], tilt: [90, 90] },
      { from: [0, cut - h], to: [cut, -h], tilt: [114, 156] },
    ];
    for (const { from, to, tilt } of bands) {
      const base = position.length / 3;
      for (const p of rim) {
        [from, to].forEach(([d, y], i) => {
          const [s, c] = [Math.sin(tilt[i] * RAD), Math.cos(tilt[i] * RAD)];
          push(p.x - p.nx * d, y, p.z - p.nz * d, p.nx * s, c, p.nz * s);
        });
      }
      rim.forEach((_, i) => {
        const a = base + i * 2;
        const b = base + ((i + 1) % rim.length) * 2;
        index.push(a, b, a + 1, b, b + 1, a + 1);
      });
    }
  });

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.addGroup(0, faceCount, 0);
  geometry.addGroup(faceCount, index.length - faceCount, 1);
  return geometry;
}
