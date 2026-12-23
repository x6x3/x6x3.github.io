import type { Bead, Rip } from './drop';
import type { Shp } from './figure';
import { frag, vert } from './shader';
import { wall, type Lay } from './wall';

export type Look = { wrtn: number; pull: number; rips: Rip[] };

const RCH = 64;

const atts: WebGLContextAttributes = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false };

export function glas(cnv: HTMLCanvasElement) {
  const ctx = cnv.getContext('webgl2', atts);
  if (!ctx) throw new Error('No WebGL 2');
  const gl = ctx;

  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
    const shad = gl.createShader(type)!;
    gl.shaderSource(shad, `#version 300 es\n${src}`);
    gl.compileShader(shad);
    gl.attachShader(prog, shad);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('The glass did not compile');
  gl.useProgram(prog);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corn = gl.getAttribLocation(prog, 'position');
  gl.enableVertexAttribArray(corn);
  gl.vertexAttribPointer(corn, 2, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [name, val] of [
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
  ]) gl.texParameteri(gl.TEXTURE_2D, name, val);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);

  const plcs = new Map<string, WebGLUniformLocation | null>();
  const sets = [gl.uniform1fv, gl.uniform2fv, gl.uniform3fv, gl.uniform4fv];
  const set = (name: string, vals: number[], size = vals.length) => {
    if (!plcs.has(name)) plcs.set(name, gl.getUniformLocation(prog, name));
    sets[size - 1].call(gl, plcs.get(name)!, vals);
  };

  return {
    lay(lyt: Lay, copy: HTMLElement, top: number) {
      const sht = document.createElement('canvas');
      wall(sht, lyt, copy);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, sht);
      gl.generateMipmap(gl.TEXTURE_2D);
      sht.width = sht.height = 0;
      const { w, h, x, y, unit, grid, calm } = lyt;
      set('uSz', [w, h]);
      set('uFrm', [x, y, unit]);
      set('uCl', [grid.w * unit, grid.h * unit]);
      set('uClm', [calm.left, calm.top, calm.right, calm.bottom]);
      set('uTop', [top]);
    },
    size(w: number, h: number, rat: number) {
      cnv.width = Math.round(w * rat);
      cnv.height = Math.round(h * rat);
      gl.viewport(0, 0, cnv.width, cnv.height);
      set('uDts', [cnv.width, cnv.height]);
    },
    draw({ head, tube: tbs, slak: ls, turn, trls: trl, wet }: Shp, drop: Bead, look: Look) {
      const prts = [
        [head.at[0], head.at[1], Math.max(head.rx, head.ry) + head.r], [...drop.at, Math.max(drop.long, 0)],
        ...tbs.flatMap(({ a, b, ra, rb }) => [[a[0], a[1], ra], [b[0], b[1], rb]]),
      ].filter(([, , r]) => r > 0);
      const edge = (axis: 0 | 1, way: 1 | -1) => way * (Math.max(-1e4, ...prts.map((p) => way * p[axis] + p[2])) + RCH);
      set('uTb', tbs.flatMap(({ a, b }) => [a[0], a[1], b[0], b[1]]), 4);
      set('uRnd', tbs.flatMap(({ a, b, ra, rb }) => [ra, rb, a[2], b[2]]), 4);
      set('uRch', [edge(0, -1), edge(1, -1), edge(0, 1), edge(1, 1)]);
      set('uDrp', [...drop.at, drop.long, drop.wide]);
      set('uWay', [Math.cos(drop.way), Math.sin(drop.way), 0]);
      set('uHd', [head.at[0], head.at[1], head.rx, head.ry]);
      set('uRng', [Math.cos(head.turn), Math.sin(head.turn), head.r, head.at[2]]);
      set('uLn', [...head.lean]);
      set('uTrn', [Math.tan(turn[0]), Math.tan(turn[1])]);
      set('uLs', [ls]);
      set('uTrl', trl.flat(), 4);
      set('uWet', [wet]);
      set('uRip', [...look.rips, ...Array<Rip>(4).fill([0, 0, 0, 0])].slice(0, 4).flat(), 4);
      set('uWrt', [look.wrtn]);
      set('uPl', [look.pull]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      cnv.dispatchEvent(new Event('drawn'));
      return !gl.isContextLost();
    },
    dsps() {
      if (!gl.isContextLost()) gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

export type Glas = ReturnType<typeof glas>;
