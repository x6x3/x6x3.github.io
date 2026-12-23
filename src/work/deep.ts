import { EYE } from './rows';

type Spot = [number, number, number];
type Cam = { eye: Spot; yaw: number; tip: number };

const SIZE = 0.42;
const WIDE = 0.62;
const SLAB = 0.085;
const FAR = 2.15;
const YAW = 0.44;
const TIP = -0.2;
const SPOT = [81, 80];
const ROOM = [0.52, 0.16, -FAR] as Spot;
const SUN = [-0.56, -0.68, 0.47];
const EDGE = 0.004;

const read = (path: string) =>
  path.split('Z').filter(Boolean).map((sub) => {
    let y = 0;
    return [...sub.matchAll(/[MLH]([\d.]+)(?: ([\d.]+))?/g)].map((m) => [+m[1], (y = m[2] ? +m[2] : y)].map((n) => ((n - 128) / 256) * SIZE));
  });

const turn = ([x, y, z]: number[], { yaw, tip }: Cam): Spot => {
  const a = x * Math.cos(yaw) + z * Math.sin(yaw);
  const b = z * Math.cos(yaw) - x * Math.sin(yaw);
  return [a, y * Math.cos(tip) - b * Math.sin(tip), y * Math.sin(tip) + b * Math.cos(tip)];
};
const back = (z: number, yaw: number, tip: number): Spot => [-z * Math.cos(tip) * Math.sin(yaw), z * Math.sin(tip), z * Math.cos(tip) * Math.cos(yaw)];
const seen = (at: number[], cam: Cam) => turn(at.map((n, i) => n - cam.eye[i]), cam);

const HOLE = SPOT.map((n) => ((n - 128) / 256) * SIZE).concat(-SLAB / 2);
const FROM = back((EYE * SIZE) / WIDE, YAW, TIP);
const TO = [ROOM[0], ROOM[1], EYE - FAR];
const unit = (a: number[], b: number[]) => {
  const long = Math.hypot(...a.map((n, i) => b[i] - n));
  return { long, way: a.map((n, i) => (b[i] - n) / long) };
};
const ONE = unit(FROM, HOLE);
const TWO = unit(HOLE, TO);
const WAY = unit(HOLE, ROOM).way;
const PASS = ONE.long / (ONE.long + TWO.long);

const bend = (a: number[], b: number[], m: number[], n: number[], long: number, t: number) =>
  a.map((from, i) => from + (b[i] - from) * t * t * (3 - 2 * t) + (m[i] * (1 - t) - n[i] * t) * t * (1 - t) * long) as Spot;

const aim = (eye: number[], at: number[]) => {
  const [x, y, z] = at.map((n, i) => n - eye[i]);
  return [Math.atan2(x, -z), -Math.atan2(y, Math.hypot(x, z))];
};

export function look(go: number, side: number): Cam {
  const from = back((EYE * SIZE) / WIDE, YAW * side, TIP * side);
  const eye = go < PASS
    ? bend(from, HOLE, unit(from, HOLE).way, WAY, ONE.long, go / PASS)
    : bend(HOLE, TO, WAY, [0, 0, -1], TWO.long, (go - PASS) / (1 - PASS));
  const t = Math.min(1, go / (PASS * 0.86));
  const mix = t * t * (3 - 2 * t);
  const [a, b] = [aim(eye, [0, 0, 0]), aim(eye, ROOM)];
  const [yaw, tip] = go === 1 ? [0, 0] : a.map((n, i) => (mix === 1 ? b[i] : n + (b[i] - n) * mix));
  return { eye, yaw, tip };
}

export function room(cam: Cam, wide: number) {
  const [x, y, z] = seen(ROOM, cam).map((n) => (n * wide).toFixed(2));
  return `perspective(${EYE * wide}px) translate3d(${x}px, ${y}px, ${(EYE * wide + +z).toFixed(2)}px) rotateX(${cam.tip}rad) rotateY(${cam.yaw}rad)`;
}

const gray = (n: number) => `rgb(${n.toFixed(0)} ${(n + 1).toFixed(0)} ${(n + 3).toFixed(0)})`;

export function bulk(path: string) {
  const el = document.createElement('canvas');
  const pen = el.getContext('2d')!;
  const subs = read(path);
  let bare = true;
  const side = subs.flatMap((sub) => sub.map((a, i) => {
    const b = sub[(i + 1) % sub.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const out = [(b[1] - a[1]) / len, (a[0] - b[0]) / len, 0];
    return { a, b, out, lit: Math.max(0, out[0] * SUN[0] + out[1] * SUN[1]) };
  }));
  el.className = 'cover deep';
  el.ariaHidden = 'true';

  const fore = ([x, y, z]: Spot): Spot => [x, y, Math.min(z, -EDGE)];
  const trim = (list: Spot[]) => list.flatMap((p, i) => {
    const q = list[(i + 1) % list.length];
    const [d, e] = [-p[2] - EDGE, -q[2] - EDGE];
    const cut = d * e < 0 ? [p.map((n, k) => n + ((q[k] - n) * d) / (d - e)) as Spot] : [];
    return d >= 0 ? [p, ...cut] : cut;
  });

  return {
    el,
    draw(cam: Cam) {
      const { width: w, height: h } = el;
      const shot = ([x, y, z]: Spot) => [w / 2 + (x / -z) * EYE * w, h / 2 + (y / -z) * EYE * w];
      const line = (list: Spot[]) => {
        trim(list).map(shot).forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
        pen.closePath();
      };
      if (!bare) pen.clearRect(0, 0, w, h);
      bare = cam.eye[2] <= -SLAB;
      if (bare) return;
      side
        .filter(({ a, out }) => out[0] * (cam.eye[0] - a[0]) + out[1] * (cam.eye[1] - a[1]) > 0)
        .map(({ a, b, lit }) => {
          const list = [[...a, 0], [...b, 0], [...b, -SLAB], [...a, -SLAB]].map((p) => seen(p, cam));
          return { list, lit, far: Math.hypot(...[0, 1, 2].map((k) => (list[0][k] + list[1][k] + list[2][k] + list[3][k]) / 4)) };
        })
        .sort((a, b) => b.far - a.far)
        .forEach(({ list, lit }) => {
          const mid = (p: Spot, q: Spot) => p.map((n, i) => (n + q[i]) / 2) as Spot;
          const near = mid(list[0], list[1]);
          const deep = mid(list[3], list[2]);
          const [[x, y], [u, v]] = [shot(fore(near)), shot(fore(deep))];
          const [p, q] = [shot(fore(list[0])), shot(fore(list[1]))];
          const long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
          const [i, j] = [(p[1] - q[1]) / long, (q[0] - p[0]) / long];
          const off = (u - x) * i + (v - y) * j;
          const tone = pen.createLinearGradient(x, y, x + i * off, y + j * off);
          const top = 44 + 150 * lit;
          tone.addColorStop(0, gray(top));
          tone.addColorStop(1, gray(top * 0.6));
          pen.beginPath();
          line(list);
          pen.fillStyle = pen.strokeStyle = tone;
          pen.fill();
          pen.stroke();
        });
      if (cam.eye[2] <= 0) return;
      pen.beginPath();
      for (const sub of subs) line(sub.map((p) => seen([...p, 0], cam)));
      const [[x, y], [u, v]] = [subs[0][0], subs[1][5]].map((p) => shot(fore(seen([...p, 0], cam))));
      const face = pen.createLinearGradient(x, y, u, v);
      face.addColorStop(0, '#fdfdfc');
      face.addColorStop(1, '#e2e2e1');
      pen.fillStyle = face;
      pen.fill();
    },
  };
}
