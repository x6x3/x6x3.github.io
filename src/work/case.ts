import {
  BufferGeometry, CanvasTexture, CircleGeometry, CylinderGeometry, Float32BufferAttribute, Group, LatheGeometry, Mesh, MeshPhysicalMaterial, MeshStandardMaterial,
  PlaneGeometry, RepeatWrapping, SRGBColorSpace, Vector2, type Material, type Texture,
} from 'three';
import { WAVE } from '../mark/geometry';

export const MM = 440 / 72.9;
export const SIZE = { w: 78 * MM, h: 163.4 * MM, d: 8.75 * MM };
const HALF = SIZE.d / 2;
const BUMP = 2.45 * MM;
const RAD = 13.1 * MM;

type Dot = { x: number; y: number; u: number; v: number };
type Step = [inn: number, z: number];

function ring(w: number, h: number, r: number): Dot[] {
  const [x, y] = [w / 2, h / 2];
  const k = 0.36;
  const out: Dot[] = [];
  const turn = [[1, -1], [1, 1], [-1, 1], [-1, -1]];
  turn.forEach(([sx, sy], q) => {
    const odd = q % 2 === 1;
    for (let i = 0; i <= 26; i++) {
      const t = i / 26;
      const [a, b, c, d] = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
      const far = a + b * k;
      const near = c * k + d;
      const [ox, oy] = odd ? [near * r, far * r] : [far * r, near * r];
      const [da, db] = [-3 * (1 - t) ** 2 + 3 * k * (1 - t) * (1 - 3 * t), 3 * t * t + 3 * k * t * (2 - 3 * t)];
      const [tx, ty] = odd ? [-sx * db, -sy * da] : [-sx * da, -sy * db];
      const len = Math.hypot(tx, ty);
      out.push({ x: sx * (x - ox), y: sy * (y - oy), u: ty / len, v: -tx / len });
    }
  });
  return out;
}

function loft(dots: Dot[], path: Step[], grid = 40) {
  const [pos, nor, uvs, ids]: number[][] = [[], [], [], []];
  const n = dots.length;
  let far = 0;
  path.forEach(([inn, z], j) => {
    const a = path[Math.max(0, j - 1)];
    const b = path[Math.min(path.length - 1, j + 1)];
    const [dr, dz] = [a[0] - b[0], b[1] - a[1]];
    const len = Math.hypot(dr, dz) || 1;
    if (j) far += Math.hypot(inn - path[j - 1][0], z - path[j - 1][1]);
    let run = 0;
    for (let i = 0; i <= n; i++) {
      const p = dots[i % n];
      const o = dots[(i + n - 1) % n];
      if (i) run += Math.hypot(p.x - o.x, p.y - o.y);
      pos.push(p.x - p.u * inn, p.y - p.v * inn, z);
      nor.push((-dz / len) * p.u, (-dz / len) * p.v, dr / len);
      uvs.push(run / grid, far / grid);
      if (j && i) {
        const at = j * (n + 1) + i;
        ids.push(at, at - n - 1, at - 1, at - 1, at - n - 1, at - n - 2);
      }
    }
  });
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geo.setIndex(ids);
  return geo;
}

function lid(dots: Dot[], inn: number, z: number, side: 1 | -1, box?: [number, number], grid = 40) {
  const pos = [0, 0, z];
  const uvs = [0.5, 0.5];
  const ids: number[] = [];
  const n = dots.length;
  dots.forEach((p, i) => {
    const [x, y] = [p.x - p.u * inn, p.y - p.v * inn];
    pos.push(x, y, z);
    uvs.push(...(box ? [0.5 + (side * x) / box[0], 0.5 + y / box[1]] : [x / grid, y / grid]));
    const j = ((i + 1) % n) + 1;
    ids.push(0, ...(side > 0 ? [i + 1, j] : [j, i + 1]));
  });
  if (!box) uvs.splice(0, 2, 0, 0);
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new Float32BufferAttribute(pos.map((_, i) => (i % 3 === 2 ? side : 0)), 3));
  geo.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geo.setIndex(ids);
  return geo;
}

const bend = (cx: number, cz: number, rx: number, rz: number, from: number, to: number, n: number): Step[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
    return [cx - rx * Math.cos(a), cz + rz * Math.sin(a)];
  });

const sheet = (w: number, h: number) => {
  const el = document.createElement('canvas');
  [el.width, el.height] = [Math.round(w), Math.round(h)];
  return [el, el.getContext('2d')!] as const;
};

export const LENS = [[15.8, 15.4], [15.8, 36.7], [35.2, 26.1]];
const SIDE = [[63, 15.2], [63, 26], [63, 37.1]];
const DECK = { x: 39.15, y: 26.1, w: 68.5, h: 42.2, r: 13.4 };
const PANE = { x: 39, y: 106.75, w: 70.4, h: 106.9, r: 10.4 };
const at = (x: number, y: number) => [(39 - x) * MM, (81.7 - y) * MM] as const;

export function hull(to: Group, keep: <T extends { dispose(): void }>(one: T) => T, best: number) {
  const put = (geo: BufferGeometry, mat: Material, x = 0, y = 0, z = 0, on: Group = to) => {
    const one = new Mesh(keep(geo), mat);
    one.position.set(x, y, z);
    on.add(one);
    return one;
  };
  const skin = (from: HTMLCanvasElement, tint = true): Texture => {
    const tex = keep(new CanvasTexture(from));
    if (tint) tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = best;
    return tex;
  };

  const [dust, ink] = sheet(256, 256);
  const bits = ink.createImageData(256, 256);
  let seed = 7;
  for (let i = 0; i < bits.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    bits.data[i] = bits.data[i + 1] = bits.data[i + 2] = 128 + ((seed / 2147483647) * 2 - 1) * 70;
    bits.data[i + 3] = 255;
  }
  ink.putImageData(bits, 0, 0);
  const sand = skin(dust, false);
  sand.wrapS = sand.wrapT = RepeatWrapping;

  const TONE = '#d2d3d6';
  const alum = keep(new MeshPhysicalMaterial({ color: TONE, metalness: 1, roughness: 0.36, bumpMap: sand, bumpScale: 0.35 }));
  const edge = keep(new MeshPhysicalMaterial({ color: '#d3d5d8', metalness: 1, roughness: 0.2 }));
  const band = keep(new MeshStandardMaterial({ color: '#85888d', metalness: 0.1, roughness: 0.6 }));
  const dark = keep(new MeshStandardMaterial({ color: '#08090a', metalness: 0.2, roughness: 0.6 }));
  const gap = keep(new MeshStandardMaterial({ color: '#2a2c2f', metalness: 0.6, roughness: 0.6 }));

  const body = ring(SIZE.w, SIZE.h, RAD);
  const [nose, tail] = [0.95 * MM, 3 * MM];
  const side: Step[] = [
    ...bend(nose, HALF - nose, nose, nose, 90, 0, 9),
    [0, 0.6 * MM],
    ...bend(tail, -HALF + tail, tail, tail, 0, -90, 18),
  ];
  put(loft(body, side), alum);

  const shade = (w: number, h: number, draw: (pen: CanvasRenderingContext2D) => void) => {
    const f = 1.6;
    const [el, pen] = sheet(w * f, h * f);
    pen.fillStyle = '#fff';
    pen.fillRect(0, 0, el.width, el.height);
    pen.scale(f, f);
    draw(pen);
    return skin(el);
  };
  const soft = (pen: CanvasRenderingContext2D, blur: number, dark: number, path: () => void, dy = 0) => {
    pen.save();
    pen.shadowColor = `rgb(0 0 0 / ${dark})`;
    pen.shadowBlur = blur * 1.6;
    pen.shadowOffsetX = 4000;
    pen.shadowOffsetY = dy * 1.6;
    pen.translate(-2500, 0);
    pen.beginPath();
    path();
    pen.fill();
    pen.restore();
  };

  const rear = shade(SIZE.w, SIZE.h, (pen) => {
    const [x, y] = [(DECK.x - DECK.w / 2 - 1.4) * MM, (DECK.y - DECK.h / 2 - 1.4) * MM];
    soft(pen, 20, 0.62, () => pen.roundRect(x, y, (DECK.w + 2.8) * MM, (DECK.h + 2.8) * MM, (DECK.r + 1.4) * MM), 7);
  });
  const flat = keep(new MeshPhysicalMaterial({ color: TONE, map: rear, metalness: 1, roughness: 0.4 }));
  put(lid(body, tail - 0.4, -HALF, -1, [SIZE.w, SIZE.h]), flat);

  const deck = new Group();
  deck.position.set(...at(DECK.x, DECK.y), -HALF);
  to.add(deck);
  const rim = ring(DECK.w * MM, DECK.h * MM, DECK.r * MM);
  const [foot, lip] = [1.7 * MM, 0.42 * MM];
  put(loft(rim, [
    ...Array.from({ length: 13 }, (_, i): Step => {
      const a = (i / 12) * (Math.PI / 2);
      return [-foot * (1 - Math.sin(a)), -(foot * 0.8) * (1 - Math.cos(a)) + 0.4];
    }),
    [0, -BUMP + lip * 1.4],
  ]), alum, 0, 0, 0, deck);
  put(loft(rim, bend(lip, -BUMP + lip, lip, lip, 0, -90, 7)), edge, 0, 0, 0, deck);
  const top = shade(DECK.w * MM, DECK.h * MM, (pen) => {
    for (const [x, y] of LENS) {
      const [cx, cy] = [(x - DECK.x + DECK.w / 2) * MM, (y - DECK.y + DECK.h / 2) * MM];
      soft(pen, 15, 0.75, () => pen.arc(cx, cy, 9.2 * MM, 0, 7), 6);
      soft(pen, 34, 0.35, () => pen.arc(cx, cy, 9.2 * MM, 0, 7), 14);
    }
  });
  put(lid(rim, lip - 0.3, -BUMP, -1, [DECK.w * MM, DECK.h * MM]), keep(new MeshPhysicalMaterial({ color: TONE, map: top, metalness: 1, roughness: 0.37 })), 0, 0, 0, deck);

  const spun = (list: number[][], mat: Material, n = 72) => {
    const geo = new LatheGeometry(list.map(([r, z]) => new Vector2(r * MM, z * MM)), n);
    geo.rotateX(-Math.PI / 2);
    return [geo, mat] as const;
  };
  const well = keep(new MeshStandardMaterial({ color: '#0b0c0e', metalness: 0.5, roughness: 0.42, side: 2 }));
  const step = keep(new MeshStandardMaterial({ color: '#1f2124', metalness: 0.8, roughness: 0.3, side: 2 }));
  const eye = keep(new MeshPhysicalMaterial({ color: '#10131b', metalness: 0.3, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.5 }));
  const cover = keep(new MeshPhysicalMaterial({ color: '#000', metalness: 0, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.3, envMapIntensity: 0.55, depthWrite: false }));
  const RISE = 1.75;
  LENS.forEach(([x, y], i) => {
    const one = new Group();
    one.position.set(...at(x, y), -HALF - BUMP);
    to.add(one);
    put(...spun([[8.95, -0.05], [8.9, 0.15], [8.86, RISE - 0.35], [8.78, RISE - 0.12], [8.62, RISE]], alum), 0, 0, 0, one);
    put(...spun([[8.62, RISE], [8.3, RISE + 0.02], [8.12, RISE - 0.06], [8.04, RISE - 0.3]], edge), 0, 0, 0, one);
    put(...spun([[8.04, RISE - 0.12], [6.1, RISE - 0.14], [6, RISE - 0.5], [5.1, RISE - 0.7]], well), 0, 0, 0, one);
    put(...spun([[5.1, RISE - 0.7], [4.95, RISE - 0.72], [4.7, RISE - 1.3], [3.7, RISE - 1.5]], step), 0, 0, 0, one);
    put(...spun([[3.7, RISE - 1.5], [3.55, RISE - 1.52], [3.1, RISE - 2.1], [0, RISE - 2.2]], well), 0, 0, 0, one);
    const r = [2.5, 2.9, 2.35][i];
    put(...spun(Array.from({ length: 12 }, (_, j) => [r * Math.cos((j / 11) * (Math.PI / 2)), RISE - 1.9 + 0.75 * Math.sin((j / 11) * (Math.PI / 2))]), eye, 48), 0, 0, 0, one);
    const pane = put(new CircleGeometry(8.08 * MM, 64), cover, 0, 0, -(RISE - 0.05) * MM, one);
    pane.rotation.y = Math.PI;
  });

  const spot = (x: number, y: number, r: number, mat: Material, up = 0.06) => {
    const one = put(new CircleGeometry(r * MM, 48), mat, ...at(x, y), -HALF - BUMP - up * MM);
    one.rotation.y = Math.PI;
  };
  const [glow, gpen] = sheet(256, 256);
  const lit = gpen.createRadialGradient(128, 128, 4, 128, 128, 128);
  for (const [s, c] of [[0, '#ffffff'], [0.3, '#e9eaec'], [0.36, '#c6c8cc'], [0.62, '#eeeff1'], [0.68, '#bfc2c6'], [0.94, '#f5f5f6'], [1, '#a2a5aa']] as const) lit.addColorStop(s, c);
  gpen.fillStyle = lit;
  gpen.fillRect(0, 0, 256, 256);
  spot(SIDE[0][0], SIDE[0][1], 4.05, gap, 0.03);
  spot(SIDE[0][0], SIDE[0][1], 3.85, keep(new MeshPhysicalMaterial({ map: skin(glow), roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 })));
  spot(SIDE[1][0], SIDE[1][1], 0.55, dark);
  spot(SIDE[2][0], SIDE[2][1], 4, gap, 0.03);
  spot(SIDE[2][0], SIDE[2][1], 3.85, keep(new MeshPhysicalMaterial({ color: '#020203', roughness: 0.12, envMapIntensity: 0.35 })));

  const pane = new Group();
  pane.position.set(...at(PANE.x, PANE.y), -HALF);
  to.add(pane);
  const line = ring(PANE.w * MM, PANE.h * MM, PANE.r * MM);
  put(lid(line, -0.09 * MM, -0.25, -1), gap, 0, 0, 0, pane);
  const wash = shade(PANE.w * MM, PANE.h * MM, (pen) => {
    const [w, h] = [PANE.w * MM, PANE.h * MM];
    const fall = pen.createLinearGradient(w * 0.62, 0, w * 0.3, h);
    fall.addColorStop(0, '#ffffff');
    fall.addColorStop(0.32, '#e2e3e5');
    fall.addColorStop(1, '#84868a');
    pen.fillStyle = fall;
    pen.fillRect(0, 0, w, h);
  });
  const lite = { metalness: 0.3, roughness: 0.46, clearcoat: 0.5, clearcoatRoughness: 0.36 };
  const milk = keep(new MeshPhysicalMaterial({ color: '#d9dadd', map: wash, ...lite }));
  const hem = keep(new MeshPhysicalMaterial({ color: '#c9cacd', ...lite, roughness: 0.25 }));
  put(loft(line, bend(0.5 * MM, 0, 0.5 * MM, 0.16 * MM, 0, -90, 5)), hem, 0, 0, 0, pane);
  put(lid(line, 0.5 * MM, -0.16 * MM, -1, [PANE.w * MM, PANE.h * MM]), milk, 0, 0, 0, pane);
  const [logo, pen] = sheet(512, 512);
  pen.fillStyle = '#000';
  pen.fillRect(0, 0, 512, 512);
  pen.scale(2, 2);
  pen.strokeStyle = '#fff';
  pen.lineCap = 'round';
  pen.lineWidth = 27;
  pen.beginPath();
  pen.ellipse(...WAVE.head.at, WAVE.head.rx, WAVE.head.ry, 0, 0, 7);
  for (const [, tip] of WAVE.limb) {
    pen.moveTo(...WAVE.hub);
    pen.lineTo(...tip);
  }
  pen.stroke();
  const sign = put(new PlaneGeometry(21 * MM, 21 * MM), keep(new MeshPhysicalMaterial({ color: '#a9abb0', metalness: 0.75, roughness: 0.34, opacity: 0.8, alphaMap: skin(logo, false), transparent: true, depthWrite: false })), 0, (106.75 - 104.6) * MM, -0.2 * MM, pane);
  sign.rotation.y = Math.PI;

  const key = (x: 1 | -1, y: number, long: number, flush = false) => {
    const [wide, high] = [(flush ? 3.3 : 2.9) * MM, long * MM];
    const out = flush ? 0.06 * MM : 0.5 * MM;
    const one = new Group();
    one.position.set((x * SIZE.w) / 2, (81.7 - y) * MM, -0.1 * MM);
    one.rotation.y = (x * Math.PI) / 2;
    to.add(one);
    const cap = ring(wide, high, wide / 2 - 0.1);
    put(lid(cap, -0.2 * MM, 0.12, 1), dark, 0, 0, 0, one);
    const face = flush ? keep(new MeshPhysicalMaterial({ color: '#909398', metalness: 0.6, roughness: 0.12, clearcoat: 1 })) : alum;
    const soft = Math.min(0.3 * MM, out);
    put(loft(cap, [...bend(soft, out - soft, soft, soft, 90, 0, 5), [0, -1]]), flush ? edge : alum, 0, 0, 0, one);
    put(lid(cap, soft, out, 1), face, 0, 0, 0, one);
  };
  key(-1, 37.3, 7.2);
  key(-1, 52.9, 11.8);
  key(-1, 68.3, 11.8);
  key(1, 60.5, 19);
  key(1, 112.5, 18.6, true);

  const cut: Step[] = side.map(([inn, z]) => [inn - 0.05 * MM, z]);
  const tape = (from: Dot, dir: number) => {
    const wide = 0.62 * MM;
    const strip = [-wide, wide].map((d) => ({ ...from, y: from.y + d * dir }));
    const [pos, nor, ids]: number[][] = [[], [], []];
    cut.forEach(([inn, z], j) => {
      for (const p of strip) {
        pos.push(p.x - p.u * inn, p.y, z);
        nor.push(p.u, 0, z / HALF);
      }
      if (j) ids.push(j * 2, j * 2 - 2, j * 2 + 1, j * 2 + 1, j * 2 - 2, j * 2 - 1, j * 2, j * 2 + 1, j * 2 - 2, j * 2 + 1, j * 2 - 1, j * 2 - 2);
    });
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new Float32BufferAttribute(nor, 3));
    geo.setIndex(ids);
    put(geo, band);
  };
  for (const y of [17.4, 146]) for (const x of [1, -1]) tape({ x: (x * SIZE.w) / 2, y: (81.7 - y) * MM, u: x, v: 0 }, 1);

  const base = new Group();
  base.position.set(0, -SIZE.h / 2 - 0.12, 0.2 * MM);
  base.rotation.x = Math.PI / 2;
  to.add(base);
  const port = ring(9 * MM, 3.2 * MM, 1.59 * MM);
  put(lid(port, -0.22 * MM, 0, 1), edge, 0, 0, 0, base);
  put(lid(port, 0, 0.1, 1), dark, 0, 0, 0, base);
  put(lid(ring(6.6 * MM, 0.75 * MM, 0.3 * MM), 0, 0.2, 1), gap, 0, 0, 0, base);
  for (const x of [1, -1]) {
    put(new CircleGeometry(0.95 * MM, 24), gap, x * 7.4 * MM, 0, 0.1, base);
    put(new CircleGeometry(0.78 * MM, 24), edge, x * 7.4 * MM, 0, 0.18, base);
    for (let i = 0; i < 5; i++) put(new CircleGeometry(0.8 * MM, 24), dark, x * (11.2 + i * 2.55) * MM, 0, 0.1, base);
  }

  const glass = keep(new MeshPhysicalMaterial({ color: '#020203', roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03 }));
  put(lid(body, nose - 0.35 * MM, HALF - 0.1, 1), edge);
  put(lid(body, nose + 0.1 * MM, HALF + 0.25, 1), glass);
  const mesh = put(lid(ring(13 * MM, 0.5 * MM, 0.24 * MM), 0, HALF + 0.35, 1), gap, 0, SIZE.h / 2 - 1.35 * MM);
  mesh.renderOrder = 1;
  const cam = put(new CylinderGeometry(4.6, 4.6, 0.2, 32), keep(new MeshPhysicalMaterial({ color: '#0d1016', roughness: 0.08, clearcoat: 1 })), 40, 478 - 32.5, HALF + 1.1);
  cam.rotation.x = Math.PI / 2;
}
