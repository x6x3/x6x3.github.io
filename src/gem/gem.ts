import type { Dist } from './dist';
import { frag, vert } from './look';

export type Vec = [number, number, number];
export type Shot = {
  dist: string;
  eye: Vec;
  ray: number[];
  turn?: number[];
  deep: number;
  rad: number;
  soft?: number;
  fill?: number;
  pour?: number;
  lit?: number;
  dark?: number;
  pane?: { at: Vec; w: number; h: number; seen: number };
  fade?: { way: number[]; from: number; rch: number; need: number };
};

const SAME = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const LESS = [1, 0.75, 0.55];

export function gem(el: HTMLCanvasElement, kind: 0 | 1) {
  const gl = el.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return null;
  const kept = new Map<string, Dist>();
  const texs = new Map<string, WebGLTexture>();
  const spot = new Map<string, WebGLUniformLocation | null>();
  let prog: WebGLProgram;
  let pic: TexImageSource | null = null;
  let back: WebGLTexture | null = null;
  let [wide, high, step, slow, last] = [0, 0, 0, 0, 0];
  let dead = false;

  const tex = (unit: number, near = false) => {
    const one = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, one);
    const edge = kind && unit ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, edge);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, edge);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, near ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
    return one;
  };
  const load = (key: string) => {
    const { many, data } = kept.get(key)!;
    const old = texs.get(key);
    if (old) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, old);
    } else texs.set(key, tex(0, true));
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, many, many, 0, gl.RG, gl.FLOAT, data);
  };
  const show = () => {
    if (!pic) return;
    if (back) gl.deleteTexture(back);
    back = tex(1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic);
    gl.generateMipmap(gl.TEXTURE_2D);
  };
  const init = () => {
    spot.clear();
    texs.clear();
    back = null;
    prog = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
      const one = gl.createShader(type)!;
      gl.shaderSource(one, text);
      gl.compileShader(one);
      gl.attachShader(prog, one);
    }
    gl.linkProgram(prog);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.enable(gl.SCISSOR_TEST);
    gl.uniform1i(at('dist'), 0);
    gl.uniform1i(at('back'), 1);
    for (const key of kept.keys()) load(key);
    show();
  };
  const at = (name: string) => {
    if (!spot.has(name)) spot.set(name, gl.getUniformLocation(prog, name));
    return spot.get(name)!;
  };
  const fit = () => {
    el.width = Math.max(1, Math.round(wide * LESS[step]));
    el.height = Math.max(1, Math.round(high * LESS[step]));
  };
  const lost = (e: Event) => {
    e.preventDefault();
    dead = true;
  };
  const home = () => {
    dead = false;
    init();
  };

  const box = ({ dist, eye, ray, deep }: Shot) => {
    const { x, y, r } = kept.get(dist)!.rect;
    const [a, b, c, d, e, f, g, h, i] = ray;
    const det = a * (e * i - f * h) - d * (b * i - c * h) + g * (b * f - c * e);
    const out = [Infinity, Infinity, -Infinity, -Infinity];
    for (const px of [x - r, x + r]) for (const py of [y - r, y + r]) for (const pz of [0, -deep]) {
      const [u, v, w] = [px - eye[0], py - eye[1], pz - eye[2]];
      const s = (a * (e * w - v * f) - d * (b * w - v * c) + u * (b * f - c * e)) / det;
      if (s <= 1e-4) return [0, 0, wide, high];
      const X = (u * (e * i - f * h) - d * (v * i - w * h) + g * (v * f - w * e)) / det / s;
      const Y = (a * (v * i - w * h) - u * (b * i - c * h) + g * (b * w - v * c)) / det / s;
      out[0] = Math.min(out[0], X);
      out[1] = Math.min(out[1], Y);
      out[2] = Math.max(out[2], X);
      out[3] = Math.max(out[3], Y);
    }
    return [Math.max(0, out[0] - 2), Math.max(0, out[1] - 2), Math.min(wide, out[2] + 2), Math.min(high, out[3] + 2)];
  };

  init();
  if (!gl.getProgramParameter(prog!, gl.LINK_STATUS) && !gl.isContextLost()) return null;
  el.addEventListener('webglcontextlost', lost);
  el.addEventListener('webglcontextrestored', home);

  return {
    dist(key: string, data: Dist) {
      kept.set(key, data);
      if (!dead) load(key);
    },
    back(from: TexImageSource) {
      pic = from;
      if (!dead) show();
    },
    size(w: number, h: number) {
      [wide, high] = [w, h];
      fit();
    },
    draw(list: Shot[]) {
      if (dead || !wide) return;
      const now = performance.now();
      const gap = now - last;
      last = now;
      if (gap < 140) slow = gap > 24 ? slow + 1 : Math.max(0, slow - 0.25);
      if (slow > 10 && step < LESS.length - 1) {
        step++;
        slow = 0;
        fit();
      }
      const [w, h] = [el.width, el.height];
      const k = w / wide;
      gl.viewport(0, 0, w, h);
      gl.scissor(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform3f(at('size'), w, h, k);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, back);
      gl.activeTexture(gl.TEXTURE0);
      for (const one of list) {
        const [l, t, r, b] = box(one);
        if (r <= l || b <= t) continue;
        const { rect } = kept.get(one.dist)!;
        const { pane, fade } = one;
        const half = Math.max(one.deep / 2, 0.0006);
        gl.scissor(Math.floor(l * k), Math.floor(h - b * k), Math.ceil((r - l) * k) + 1, Math.ceil((b - t) * k) + 1);
        gl.bindTexture(gl.TEXTURE_2D, texs.get(one.dist)!);
        gl.uniform3f(at('eye'), ...one.eye);
        gl.uniformMatrix3fv(at('ray'), false, one.ray);
        gl.uniformMatrix3fv(at('turn'), false, one.turn ?? SAME);
        gl.uniform4f(at('rect'), rect.x, rect.y, rect.r, 0);
        gl.uniform4f(at('form'), half, Math.min(one.rad, half * 0.96), one.soft ?? 1, Math.max(0.0006, Math.min(0.003, half * 0.2)));
        gl.uniform4f(at('pane'), pane?.at[0] ?? 0, pane?.at[1] ?? 0, (pane?.w ?? 1) / 2, (pane?.h ?? 1) / 2);
        gl.uniform3f(at('veil'), fade?.rch ?? 1, 0, pane?.at[2] ?? -1);
        gl.uniform4f(at('fade'), fade?.way[0] ?? 0, fade?.way[1] ?? 0, fade?.from ?? 0, fade?.need ?? 0);
        const put = (type: number, fill: number) => {
          gl.uniform1i(at('kind'), type);
          gl.uniform4f(at('tone'), fill, one.lit ?? 1, back ? pane?.seen ?? 0 : 0, one.pour ?? 0);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        };
        if (one.dark) {
          gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
          gl.blendFuncSeparate(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
          put(2, one.dark);
        }
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        put(kind, one.fill ?? 0);
      }
    },
    free() {
      el.removeEventListener('webglcontextlost', lost);
      el.removeEventListener('webglcontextrestored', home);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
