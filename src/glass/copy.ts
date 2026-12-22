import { BODY, drop as dropLens, FRAME, TONE } from './lens';
import { createPainter } from './paint';

const f = (v: number) => v.toFixed(4);
const RANGE = (TONE.high - TONE.low) / (1 - Math.exp(-TONE.bend));

const vertexShader = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const fragmentShader = `precision highp float;
uniform sampler2D page, own;
uniform vec2 size;
uniform float ratio, radius, over, raised;
uniform vec2 rim, edge;
uniform vec4 drop;
uniform vec4 dent;

vec2 bend(vec2 p, vec2 b, float r, vec2 lens) {
  vec2 q = abs(p) - b + r;
  vec2 round = max(q, 0.);
  bool corner = q.x > 0. && q.y > 0.;
  float far = corner ? length(round) : max(q.x, q.y);
  float t = clamp(1. + (far - r) / lens.x, 0., 1.);
  vec2 n = corner ? round / max(far, .001) : q.x > q.y ? vec2(1., 0.) : vec2(0., 1.);
  return -sign(p) * n * (1. - sqrt(1. - t * t)) * lens.y;
}
vec3 see(vec2 p) { return texture2D(page, p / size).rgb; }
vec3 body(vec2 p) {
  p += bend(p - size * .5, size * .5, radius, rim);
  vec2 a = vec2(1.25), b = vec2(1.25, -1.25), c = vec2(2.4, 0.), d = vec2(0., 2.4);
  vec3 soft = see(p) * .2 + (see(p + a) + see(p - a) + see(p + b) + see(p - b)) * .125
    + (see(p + c) + see(p - c) + see(p + d) + see(p - d)) * .075;
  return ${f(TONE.low)} + ${f(RANGE)} * (1. - exp(-${f(TONE.bend)} * soft));
}
vec3 scene(vec2 p) {
  vec4 ink = texture2D(own, p / size) * raised;
  return body(p) * (1. - ink.a) + ink.rgb;
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y * ratio - gl_FragCoord.y) / ratio;
  if (over > .5) {
    vec2 b = bend(p - size * .5, size * .5, radius, rim);
    float a = smoothstep(.05, .6, length(b));
    gl_FragColor = vec4(see(p + b) * a, a);
    return;
  }
  if (dent.w > 0.) {
    vec2 at = (p - dent.xy) / dent.z;
    float fall = max(0., 1. - dot(at, at));
    p -= at * fall * fall * 17. * dent.w;
  }
  vec3 color = scene(p);
  vec2 at = p - drop.xy;
  if (drop.z > 0. && abs(at.x) < drop.z + 1. && abs(at.y) < drop.w + 1.) {
    float r = min(drop.z, drop.w);
    vec2 q = abs(at) - drop.zw + r;
    float far = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
    color = mix(color, scene(p + bend(at, drop.zw, r, edge)), clamp(.5 - far * ratio, 0., 1.));
  }
  gl_FragColor = vec4(color, 1.);
}`;

type Surface = {
  el: HTMLElement;
  body: HTMLElement;
  view: HTMLCanvasElement;
  drop: HTMLElement | null;
  dent: HTMLElement;
  over: boolean;
  scope: Element;
  seen: boolean;
  done: boolean;
};

function createLens() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { antialias: false, depth: false, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) return null;
  let at: (name: string) => WebGLUniformLocation | null = () => null;
  let textures: (WebGLTexture | null)[] = [];

  const make = () => {
    const program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, fragmentShader]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    textures = [0, 1].map((unit) => {
      const texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
      for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      return texture;
    });
    at = (name) => gl.getUniformLocation(program, name);
    gl.uniform1i(at('own'), 1);
    return true;
  };
  if (!make()) return null;

  return {
    canvas,
    make,
    lost: () => gl.isContextLost(),
    load(unit: number, source: HTMLCanvasElement) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, textures[unit]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    },
    draw(view: HTMLCanvasElement, values: Record<string, number[]>) {
      const { width, height } = view;
      if (canvas.width < width) canvas.width = width;
      if (canvas.height < height) canvas.height = height;
      gl.viewport(0, 0, width, height);
      for (const [name, v] of Object.entries(values)) {
        if (v.length === 1) gl.uniform1f(at(name), v[0]);
        else if (v.length === 2) gl.uniform2f(at(name), v[0], v[1]);
        else gl.uniform4f(at(name), v[0], v[1], v[2], v[3]);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const pen = view.getContext('2d')!;
      pen.clearRect(0, 0, width, height);
      pen.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, width, height);
    },
    free: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}

const sheet = () => {
  const canvas = document.createElement('canvas');
  return { canvas, pen: canvas.getContext('2d')! };
};
const fit = (canvas: HTMLCanvasElement, width: number, height: number) => {
  const [w, h] = [Math.max(1, Math.round(width)), Math.max(1, Math.round(height))];
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
};
const running = (el: Element | null) => !!el?.getAnimations().some((a) => a.playState === 'running');

/** One small WebGL lens shared by every surface, over a painted copy of the page behind it. */
function createStage() {
  const lens = createLens();
  if (!lens) return null;
  const surfaces = new Set<Surface>();
  const behind = sheet();
  const labels = sheet();
  // Safari takes a canvas's font smoothing from its place in the document.
  labels.canvas.hidden = true;
  document.body.append(labels.canvas);
  let frame = 0;
  let until = 0;

  const wake = (ms = 0) => {
    until = Math.max(until, performance.now() + ms);
    frame ||= requestAnimationFrame(step);
  };
  const painter = createPainter(() => wake(60));

  function render(s: Surface) {
    const at = s.body.getBoundingClientRect();
    if (!at.width) return;
    const ratio = Math.min(devicePixelRatio, s.over ? 2 : 3);
    const soft = s.over ? ratio : Math.max(1, ratio / 2);
    fit(s.view, at.width * ratio, at.height * ratio);
    fit(behind.canvas, at.width * soft, at.height * soft);
    behind.pen.setTransform(1, 0, 0, 1, 0, 0);
    behind.pen.fillStyle = getComputedStyle(document.documentElement).backgroundColor;
    behind.pen.fillRect(0, 0, behind.canvas.width, behind.canvas.height);
    painter.paint(behind.pen, at, soft, s.over ? (el) => !el.closest('.glass-body, .glass-top') : (el) => !s.scope.contains(el));
    lens!.load(0, behind.canvas);

    const swell = Number(getComputedStyle(s.dent).opacity);
    const raised = !s.over && (swell > 0 || running(s.drop));
    if (raised) {
      fit(labels.canvas, at.width * ratio, at.height * ratio);
      labels.pen.setTransform(1, 0, 0, 1, 0, 0);
      labels.pen.clearRect(0, 0, labels.canvas.width, labels.canvas.height);
      painter.paint(labels.pen, at, ratio, (el) => s.el.contains(el) && !el.closest('.glass-body, .glass-top'));
      lens!.load(1, labels.canvas);
    }
    s.el.toggleAttribute('data-raised', raised);

    const place = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      return [r.left + r.width / 2 - at.left, r.top + r.height / 2 - at.top, r.width / 2, r.height / 2];
    };
    const { bevel, depth } = s.el.matches('.glass-panel') ? FRAME : BODY;
    const edge = dropLens(s.el);
    const [x, y, half] = swell > 0 ? place(s.dent) : [0, 0, 1];
    lens!.draw(s.view, {
      size: [at.width, at.height],
      ratio: [ratio],
      radius: [Math.min(parseFloat(getComputedStyle(s.body).borderTopLeftRadius), at.width / 2, at.height / 2)],
      rim: [bevel, depth],
      edge: [edge.bevel, edge.depth],
      over: [+s.over],
      raised: [+raised],
      drop: s.drop?.hasAttribute('data-on') ? place(s.drop) : [0, 0, 0, 0],
      dent: [x, y, half, swell],
    });
    s.done = true;
    s.el.dataset.glass = 'copy';
  }

  function step(now: number) {
    frame = 0;
    if (lens!.lost() || document.hidden) return;
    let moving = now < until;
    for (const s of surfaces) {
      if (!s.seen || (s.over && s.done && !s.el.hasAttribute('data-moving'))) continue;
      render(s);
      moving ||= running(s.drop) || running(s.dent);
    }
    if (moving) wake();
  }

  /** Canvases on the page announce each frame with a 'drawn' event, while their pixels can still be read. */
  const drawn = (e: Event) => {
    if (e.target instanceof HTMLCanvasElement) painter.keep(e.target);
    cancelAnimationFrame(frame);
    step(performance.now());
  };
  const scrolled = () => wake(500);
  const redo = () => {
    painter.relayout();
    for (const s of surfaces) s.done = false;
    wake(60);
  };
  const lost = (e: Event) => {
    e.preventDefault();
    for (const s of surfaces) delete s.el.dataset.glass;
  };
  const back = () => {
    if (lens.make()) redo();
  };
  const loaded = (e: Event) => {
    if (e.target instanceof HTMLImageElement) redo();
  };

  const visible = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) for (const s of surfaces) if (s.body === target) s.seen = isIntersecting;
    wake();
  });
  const sizes = new ResizeObserver(redo);
  sizes.observe(document.body);
  const changes = new MutationObserver(() => wake());
  addEventListener('scroll', scrolled, { passive: true });
  document.addEventListener('drawn', drawn, true);
  document.addEventListener('load', loaded, true);
  document.addEventListener('visibilitychange', redo);
  document.fonts.addEventListener('loadingdone', redo);
  lens.canvas.addEventListener('webglcontextlost', lost);
  lens.canvas.addEventListener('webglcontextrestored', back);

  return {
    wake,
    add(s: Surface) {
      surfaces.add(s);
      visible.observe(s.body);
      sizes.observe(s.body);
      if (s.drop) changes.observe(s.drop, { attributes: true });
    },
    /** True once nothing is left. */
    remove(s: Surface) {
      surfaces.delete(s);
      visible.unobserve(s.body);
      sizes.unobserve(s.body);
      return !surfaces.size;
    },
    stop() {
      cancelAnimationFrame(frame);
      painter.stop();
      labels.canvas.remove();
      visible.disconnect();
      sizes.disconnect();
      changes.disconnect();
      removeEventListener('scroll', scrolled);
      document.removeEventListener('drawn', drawn, true);
      document.removeEventListener('load', loaded, true);
      document.removeEventListener('visibilitychange', redo);
      document.fonts.removeEventListener('loadingdone', redo);
      lens.canvas.removeEventListener('webglcontextlost', lost);
      lens.free();
    },
  };
}

let stage: ReturnType<typeof createStage> | undefined;

/** Safari and Firefox: the page behind is painted again and seen through a WebGL lens. */
export function mount(el: HTMLElement) {
  stage ??= createStage();
  if (!stage) return () => {};
  const { wake } = stage;
  const part = (name: string) => el.querySelector<HTMLElement>(`:scope > .glass-${name}, :scope > .glass-top > .glass-${name}`);
  const body = part('body')!;
  const view = body.appendChild(document.createElement('canvas'));
  const surface: Surface = {
    el, body, view, drop: part('drop'), dent: part('dent')!, over: el.hasAttribute('data-over'), scope: el.closest('header') ?? el, seen: false, done: false,
  };
  const press = () => wake(500);
  el.addEventListener('pointerdown', press);
  el.addEventListener('pointerup', press);
  stage.add(surface);

  return () => {
    el.removeEventListener('pointerdown', press);
    el.removeEventListener('pointerup', press);
    view.remove();
    delete el.dataset.glass;
    el.removeAttribute('data-raised');
    if (!stage?.remove(surface)) return;
    stage.stop();
    stage = undefined;
  };
}
