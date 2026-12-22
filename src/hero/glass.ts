import type { Bead, Ripple } from './drop';
import type { Shape } from './figure';
import { fragment, vertex } from './shader';
import { drawWall, type Layout } from './wall';

export type Look = { written: number; pull: number; ripples: Ripple[] };

/** How far beyond the glass its shadow and pull can reach. */
const REACH = 64;

const attributes: WebGLContextAttributes = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false };

/** One triangle over the whole canvas. That needs no library, so the figure on a phone does not wait for one. */
export function createGlass(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('webgl2', attributes);
  if (!context) throw new Error('No WebGL 2');
  const gl = context;

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, `#version 300 es\n${source}`);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('The glass did not compile');
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [name, value] of [
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
  ]) gl.texParameteri(gl.TEXTURE_2D, name, value);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);

  const places = new Map<string, WebGLUniformLocation | null>();
  const setters = [gl.uniform1fv, gl.uniform2fv, gl.uniform3fv, gl.uniform4fv];
  /** `size` is the number of values in one item, for lists. */
  const set = (name: string, values: number[], size = values.length) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
    setters[size - 1].call(gl, places.get(name)!, values);
  };

  return {
    lay(layout: Layout, copy: HTMLElement, top: number) {
      const sheet = document.createElement('canvas');
      drawWall(sheet, layout, copy);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
      gl.generateMipmap(gl.TEXTURE_2D);
      sheet.width = sheet.height = 0;
      const { width, height, x, y, unit, grid, calm } = layout;
      set('uSize', [width, height]);
      set('uFrame', [x, y, unit]);
      set('uCell', [grid.w * unit, grid.h * unit]);
      set('uCalm', [calm.left, calm.top, calm.right, calm.bottom]);
      set('uTop', [top]);
    },
    size(width: number, height: number, ratio: number) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      set('uDots', [canvas.width, canvas.height]);
    },
    draw({ head, tubes, loose, turn, trails, wet }: Shape, drop: Bead, look: Look) {
      const parts = [
        [head.at[0], head.at[1], Math.max(head.rx, head.ry) + head.r], [...drop.at, Math.max(drop.long, 0)],
        ...tubes.flatMap(({ a, b, ra, rb }) => [[a[0], a[1], ra], [b[0], b[1], rb]]),
      ].filter(([, , r]) => r > 0);
      const edge = (axis: 0 | 1, way: 1 | -1) => way * (Math.max(-1e4, ...parts.map((p) => way * p[axis] + p[2])) + REACH);
      set('uTube', tubes.flatMap(({ a, b }) => [a[0], a[1], b[0], b[1]]), 4);
      set('uRound', tubes.flatMap(({ a, b, ra, rb }) => [ra, rb, a[2], b[2]]), 4);
      set('uReach', [edge(0, -1), edge(1, -1), edge(0, 1), edge(1, 1)]);
      set('uDrop', [...drop.at, drop.long, drop.wide]);
      set('uWay', [Math.cos(drop.way), Math.sin(drop.way), 0]);
      set('uHead', [head.at[0], head.at[1], head.rx, head.ry]);
      set('uRing', [Math.cos(head.turn), Math.sin(head.turn), head.r, head.at[2]]);
      set('uLean', [...head.lean]);
      set('uTurn', [Math.tan(turn[0]), Math.tan(turn[1])]);
      set('uLoose', [loose]);
      set('uTrail', trails.flat(), 4);
      set('uWet', [wet]);
      set('uRipple', [...look.ripples, ...Array<Ripple>(4).fill([0, 0, 0, 0])].slice(0, 4).flat(), 4);
      set('uWritten', [look.written]);
      set('uPull', [look.pull]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.dispatchEvent(new Event('drawn'));
      return !gl.isContextLost();
    },
    dispose() {
      if (!gl.isContextLost()) gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

export type Glass = ReturnType<typeof createGlass>;
