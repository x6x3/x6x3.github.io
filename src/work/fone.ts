import {
  ACESFilmicToneMapping, AdditiveBlending, AmbientLight, BackSide, BoxGeometry, BufferGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Group, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Path, Scene, ShapeGeometry, Shape, SRGBColorSpace, Vector3, WebGLRenderer,
  type Material, type Texture,
} from 'three';
import { SIZE, hull } from './case';
import { KEYS, call, lays, type Lay } from '../content/lock';

const [W, H] = [440, 956];
const RAD = 62;
const DEEP = SIZE.d;
const BASE = DEEP / 2 + 0.6;
const LIFT = 128;
const SINK = 292;
const FOV = 20;
const BTN = { x: 394, y: 164, s: 36 };
const PAN = { x: 90, y: 208, w: 340, h: 480, r: 22 };
const CUT = { x: 90, y: 164, k: 2.5 };
const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

export type Pose = { x: number; y: number; w: number; tip: number; roll: number; yaw: number; pan: number; lift: (n: number) => number; fall: number };

function rond<T extends Path>(s: T, w: number, h: number, r: number) {
  const [x, y] = [w / 2, h / 2];
  const k = r * 0.36;
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y);
  s.bezierCurveTo(x - k, -y, x, -y + k, x, -y + r);
  s.lineTo(x, y - r);
  s.bezierCurveTo(x, y - k, x - k, y, x - r, y);
  s.lineTo(-x + r, y);
  s.bezierCurveTo(-x + k, y, -x, y - k, -x, y - r);
  s.lineTo(-x, -y + r);
  s.bezierCurveTo(-x, -y + k, -x + k, -y, -x + r, -y);
  return s;
}

const flat = (w: number, h: number, r: number) => {
  const geo: BufferGeometry = r ? new ShapeGeometry(rond(new Shape(), w, h, r), 20) : new PlaneGeometry(w, h);
  if (!r) return geo;
  const [at, uv] = [geo.attributes.position, geo.attributes.uv];
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / w + 0.5, at.getY(i) / h + 0.5);
  return geo;
};

const load = (src: string) =>
  new Promise<HTMLImageElement>((ok, bad) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = bad;
    img.src = src;
  });

const sheet = (w: number, h: number) => {
  const el = document.createElement('canvas');
  [el.width, el.height] = [Math.round(w), Math.round(h)];
  return [el, el.getContext('2d', { willReadFrequently: true })!] as const;
};

export async function fone(el: HTMLCanvasElement) {
  const [app, tool] = await Promise.all(['app', 'tool'].map((name) => load(`/work/hexiar-${name}.webp`)));
  const gl = new WebGLRenderer({ canvas: el, alpha: true, antialias: true, powerPreference: 'high-performance' });
  gl.outputColorSpace = SRGBColorSpace;
  gl.toneMapping = ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.05;
  const best = gl.capabilities.getMaxAnisotropy();
  const junk: { dispose(): void }[] = [gl];
  const keep = <T extends { dispose(): void }>(one: T) => (junk.push(one), one);
  const skin = (from: HTMLCanvasElement): Texture => {
    const tex = keep(new CanvasTexture(from));
    tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = best;
    return tex;
  };
  const face = (map: Texture, open = false) => keep(new MeshBasicMaterial({ map, transparent: open, depthWrite: !open, toneMapped: false, side: DoubleSide }));

  const room = new Scene();
  const card = (x: number, y: number, z: number, w: number, h: number, lit: number, fade = 0.5) => {
    const [out, ink] = sheet(64, 64);
    const wash = ink.createRadialGradient(32, 32, 32 * (1 - fade), 32, 32, 45);
    wash.addColorStop(0, '#fff');
    wash.addColorStop(1, '#000');
    ink.fillStyle = wash;
    ink.fillRect(0, 0, 64, 64);
    const one = new Mesh(keep(new PlaneGeometry(w, h)), keep(new MeshBasicMaterial({ map: skin(out), color: new Color(lit, lit, lit), side: DoubleSide, blending: AdditiveBlending, depthWrite: false })));
    one.position.set(x, y, z);
    one.lookAt(0, 0, 0);
    room.add(one);
  };
  room.add(new Mesh(keep(new BoxGeometry(60, 60, 60)), keep(new MeshBasicMaterial({ color: '#101113', side: BackSide }))));
  card(-10, 9, 11, 11, 16, 3);
  card(14, 3, 5, 3, 22, 7, 0.3);
  card(-15, 0, -2, 3, 24, 4, 0.3);
  card(0, 15, 2, 20, 6, 3.4);
  card(7, 9, 15, 20, 15, 1.7, 0.95);
  card(-8, -4, 17, 9, 14, 0.5, 0.95);
  card(0, -14, 8, 18, 4, 2.4);
  const pm = keep(new PMREMGenerator(gl));
  const env = keep(pm.fromScene(room, 0.02));

  const scn = new Scene();
  scn.environment = env.texture;
  scn.add(new AmbientLight('#fff', 0.12));
  const sun = new DirectionalLight('#fff', 0.5);
  sun.position.set(-500, 900, 900);
  scn.add(sun);
  const cam = new PerspectiveCamera(FOV, 1, 100, 20000);
  const body = new Group();
  body.rotation.order = 'XZY';
  scn.add(body);

  const put = (geo: BufferGeometry, mat: Material | Material[], x = 0, y = 0, z = 0, to: Group = body) => {
    const one = new Mesh(keep(geo), mat);
    one.position.set(x, y, z);
    to.add(one);
    return one;
  };
  hull(body, keep, best);

  const k = app.naturalWidth / W;
  const [main, pen] = sheet(W * k, H * k);
  pen.drawImage(app, 0, 0);
  const full = pen.getImageData(0, 0, main.width, main.height);
  const wipe = ({ x, y, w, h }: Pick<Lay, 'x' | 'y' | 'w' | 'h'>) => pen.fillRect((x - 2) * k, (y - 2) * k, (w + 4) * k, (h + 4) * k);
  pen.fillStyle = '#090a0b';
  lays.forEach(wipe);
  put(flat(W, H, RAD), face(skin(main)), 0, 0, BASE);

  const snip = ({ x, y, w, h }: Pick<Lay, 'x' | 'y' | 'w' | 'h'>, bare: boolean) => {
    const [out, ink] = sheet(w * k, h * k);
    ink.putImageData(full, -Math.round(x * k), -Math.round(y * k));
    if (!bare) return out;
    const bits = ink.getImageData(0, 0, out.width, out.height);
    for (let i = 0; i < bits.data.length; i += 4) {
      const lit = bits.data[i + 1];
      bits.data[i + 3] = Math.min(255, Math.max(0, (lit - 12) * 1.12));
      bits.data[i] = bits.data[i + 1] = bits.data[i + 2] = 243;
    }
    ink.putImageData(bits, 0, 0);
    return out;
  };

  const side = keep(new MeshStandardMaterial({ color: '#3a3d42', metalness: 0.5, roughness: 0.45 }));
  const pale = keep(new MeshStandardMaterial({ color: '#b9bcc1', metalness: 0.2, roughness: 0.5 }));
  const mid = ({ x, y, w, h }: Pick<Lay, 'x' | 'y' | 'w' | 'h'>) => [x + w / 2 - W / 2, H / 2 - y - h / 2] as const;
  const flys: { one: Group; z: number; at: number; slab?: Mesh }[] = [];
  const fly = (box: Pick<Lay, 'x' | 'y' | 'w' | 'h' | 'z' | 'r'>, at: number, mat: Material, rim?: Material) => {
    const one = new Group();
    const [x, y] = mid(box);
    one.position.set(x, y, BASE);
    body.add(one);
    let slab: Mesh | undefined;
    if (rim) {
      const geo = new ExtrudeGeometry(rond(new Shape(), box.w - 1.5, box.h - 1.5, box.r - 0.7), { depth: 1, bevelEnabled: false, curveSegments: 18 });
      geo.translate(0, 0, -1);
      slab = put(geo, rim, 0, 0, 0, one);
    }
    put(flat(box.w, box.h, box.r), mat, 0, 0, 0.3, one);
    flys.push({ one, z: box.z, at, slab });
    return one;
  };
  const line = (w: number, h: number, r: number, text?: string[]) => {
    const f = 2;
    const [out, ink] = sheet(w * f, h * f);
    ink.scale(f, f);
    if (text) {
      ink.fillStyle = 'rgb(13 14 16 / 0.94)';
      ink.beginPath();
      ink.roundRect(1, 1, w - 2, h - 2, r);
      ink.fill();
    }
    ink.strokeStyle = text ? '#a4a8af' : '#6e737b';
    ink.lineWidth = text ? 2.4 : 2;
    ink.beginPath();
    ink.roundRect(1.5, 1.5, w - 3, h - 3, r);
    ink.stroke();
    ink.fillStyle = '#f3f4f5';
    ink.font = `500 38px ${MONO}`;
    text?.forEach((row, i) => ink.fillText(row, 44, h - 148 + i * 50));
    return face(skin(out), true);
  };
  const pad = line(376, 376, 14);
  lays.forEach((box, i) => {
    if (box.name === 'KeypadView') fly(box, 0.1, pad);
    else fly(box, i * 0.05, face(skin(snip(box, !box.r)), !box.r), box.r ? (box.name === 'OpenButton' ? pale : side) : undefined);
  });
  for (let i = 0; i < 16; i++) {
    const [col, row] = [i % 4, i >> 2];
    const box = { x: KEYS.x + col * KEYS.at, y: KEYS.y + row * KEYS.at, w: KEYS.size, h: KEYS.size, z: 2, r: KEYS.size / 2 };
    const [x, y] = mid(box);
    const one = new Group();
    one.position.set(x, y, BASE);
    body.add(one);
    const puck = new CylinderGeometry(box.r - 0.7, box.r - 0.7, 1, 48, 1);
    puck.rotateX(Math.PI / 2);
    puck.translate(0, 0, -0.5);
    const slab = put(puck, side, 0, 0, 0, one);
    put(new CircleGeometry(box.r - 0.4, 48), face(skin(snip(box, false))), 0, 0, 0.3, one);
    flys.push({ one, z: 2, at: 0.05 + (col + row) * 0.045, slab });
  }
  const deed = put(flat(W, H, 0), line(W, H, 56, call.code), 0, 0, -DEEP);

  const crop = (x: number, y: number, w: number, h: number) => {
    const [out, ink] = sheet(w * CUT.k, h * CUT.k);
    ink.drawImage(tool, -(x - CUT.x) * CUT.k, -(y - CUT.y) * CUT.k);
    return face(skin(out), true);
  };
  const knob = put(flat(BTN.s, BTN.s, 10), crop(BTN.x, BTN.y, BTN.s, BTN.s), ...mid({ x: BTN.x, y: BTN.y, w: BTN.s, h: BTN.s }), BASE + 1.4);
  const pan = new Group();
  const from = mid({ x: BTN.x, y: BTN.y, w: BTN.s, h: BTN.s });
  const to = mid(PAN);
  pan.position.set(...from, BASE + 1);
  body.add(pan);
  const slip = put(flat(PAN.w, PAN.h, PAN.r), crop(PAN.x, PAN.y, PAN.w, PAN.h), to[0] - from[0], to[1] - from[1], 0, pan);
  const dusk = keep(new MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0 }));
  const dim = put(flat(W, H, RAD), dusk, 0, 0, BASE + 0.8);

  let [wide, high] = [1, 1];
  const pos = new Vector3();

  const show = (p: Pose) => {
    const far = high / 2 / Math.tan((FOV * Math.PI) / 360);
    cam.position.set(wide / 2, -high / 2, far);
    cam.near = far * 0.45;
    cam.far = far * 1.9;
    cam.updateProjectionMatrix();
    body.position.set(p.x, -p.y, 0);
    body.scale.setScalar(p.w / SIZE.w);
    body.rotation.set(p.tip, p.yaw, p.roll);
    for (const { one, z, at, slab } of flys) {
      const up = p.lift(at);
      one.position.z = BASE + 0.4 * z + up * z * LIFT;
      if (slab) slab.scale.z = Math.max(0.01, up * 13);
    }
    const low = p.fall;
    deed.visible = low > 0.002;
    deed.position.z = -DEEP / 2 - 6 - low * SINK;
    (deed.material as MeshBasicMaterial).opacity = Math.min(1, low * 3);
    pan.visible = p.pan > 0.01;
    pan.scale.setScalar(0.12 + 0.88 * p.pan);
    pan.position.z = BASE + 1 + p.pan * 26;
    (slip.material as MeshBasicMaterial).opacity = Math.min(1, p.pan * 2.4);
    const tuck = Math.max(...flys.map(({ at }) => p.lift(at)));
    pad.opacity = Math.min(1, p.lift(0.1) * 1.5);
    dusk.opacity = Math.min(1, p.pan) * 0.3;
    dim.visible = dusk.opacity > 0.01 && tuck < 0.01;
    knob.visible = tuck < 0.5;
    (knob.material as MeshBasicMaterial).opacity = 1 - Math.min(1, tuck * 4);
    body.updateMatrixWorld(true);
  };

  return {
    size(w: number, h: number, dpr: number) {
      [wide, high] = [w, h];
      gl.setPixelRatio(dpr);
      gl.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    },
    draw(p: Pose) {
      show(p);
      gl.render(scn, cam);
    },
    spot(p: Pose, x: number, y: number, z: number) {
      show(p);
      pos.set(x - W / 2, H / 2 - y, z >= 0 ? BASE + z * LIFT : -DEEP / 2 - 6 - SINK);
      body.localToWorld(pos);
      cam.updateMatrixWorld(true);
      pos.project(cam);
      return [((pos.x + 1) / 2) * wide, ((1 - pos.y) / 2) * high];
    },
    free() {
      junk.forEach((one) => one.dispose());
      gl.forceContextLoss();
    },
  };
}
