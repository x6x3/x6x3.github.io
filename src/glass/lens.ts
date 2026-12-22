/** Measured from iOS: a quarter-round rim this wide, that throws light three times as far. */
const RIM = 20;
const REACH = 3;

/** The rim narrows on shapes too thin to hold it. */
export const rim = (thickness: number) => Math.min(RIM, thickness * 0.35);

const vertexShader = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const fragmentShader = `precision highp float;
uniform sampler2D page, own, hazy;
uniform vec2 size, light, lift;
uniform float ratio, radius, join, bevel, over, raised, alpha;
uniform vec4 a, b, drop, touch;

float box(vec2 p, vec4 s) {
  float r = min(radius, min(s.z, s.w));
  vec2 q = abs(p - s.xy) - s.zw + r;
  // Straight sides ease into the round ends, as on iOS, so nothing seen in them has a crease.
  vec2 w = max(min(vec2(.36 * r), s.zw - r), .001);
  vec2 k = max(q + w, 0.);
  vec2 m = mix(k * k / (4. * w), q, step(w, q));
  return length(m) + min(max(q.x, q.y), 0.) - r;
}
/** Two shapes closer than the join run together. */
float liquid(vec2 p) {
  float d = box(p, a);
  if (b.z > 0.) {
    float e = box(p, b);
    float h = max(join - abs(d - e), 0.) / join;
    d = min(d, e) - h * h * join * .25;
  }
  vec2 t = p - touch.xy;
  return d - 2.6 * touch.w * exp(-dot(t, t) / 2600.);
}
vec2 slope(vec2 p) {
  vec2 e = vec2(.4, 0.);
  vec2 g = vec2(liquid(p + e) - liquid(p - e), liquid(p + e.yx) - liquid(p - e.yx));
  return g / max(length(g), .0001);
}
float reach(float t, float width) {
  float k = clamp(1. - t / width, 0., 1.);
  return ${REACH}. * width * (1. - sqrt(1. - k * k));
}
vec3 see(vec2 p) { return texture2D(page, p / size).rgb; }
vec3 soft(vec2 p) { return texture2D(hazy, p / size).rgb; }
/** Bright edges and hidden ones, by where the light stands. */
float glint(vec2 p, vec2 n, float t) {
  vec2 to = light - p;
  float far = length(to), facing = dot(n, to / max(far, 1.));
  return max(0., 1. - t / 1.3) * abs(facing) * (facing > 0. ? 1. : .8) * (.8 + 1.1 * exp(-far / 90.));
}
vec3 shine(vec3 c, float amount) { return c + (1. - c) * min(amount * (.19 + 1.2 * c), 1.); }

/** The page through the glass, without the selection. */
vec4 scene(vec2 p, float solid) {
  float d = liquid(p);
  float cover = clamp(.5 - d * ratio, 0., 1.);
  float below = max(0., liquid(p - vec2(0., 5.)));
  vec4 out_ = vec4(0., 0., 0., .12 * exp(-below * below / 170.) * (1. - solid));
  if (solid > 0.) out_ = vec4(see(p), 1.);
  if (cover > 0.) {
    vec2 n = slope(p);
    float t = max(0., -d);
    vec3 c = soft(p - n * reach(t, bevel));
    vec3 bright = min(c * 1.04 + .075, 1.);
    vec3 calm = .05 + .385 * (1. - exp(-4. * c));
    c = mix(bright, calm, smoothstep(.1, .52, t / bevel));
    vec2 r = p - touch.xy;
    c += touch.w * (.03 + .13 * exp(-dot(r, r) / touch.z)) * max(1. - 2.2 * c, 0.);
    c = shine(c, glint(p, n, t));
    out_ = mix(out_, vec4(c, 1.), cover);
  }
  vec4 ink = texture2D(own, p / size) * raised;
  return out_ * (1. - ink.a) + ink;
}
/** Laid over a picture it leaves the middle to the picture itself. */
vec4 pane(vec2 p) {
  float d = liquid(p), t = max(0., -d);
  vec2 n = slope(p);
  float far = reach(t, bevel);
  float bent = smoothstep(.02, .5, far);
  vec3 c = mix(see(p - n * far), soft(p - n * far), smoothstep(1., 12., far));
  c *= 1. - .22 * exp(-t / 5.);
  return vec4(shine(c, glint(p, n, t)), 1.) * bent * clamp(.5 - d * ratio, 0., 1.);
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y * ratio - gl_FragCoord.y) / ratio;
  if (over > .5) {
    gl_FragColor = pane(p) * alpha;
    return;
  }
  vec4 color;
  float d = drop.z > 0. ? box(p, drop) : 9.;
  float inside = clamp(.5 - d * ratio, 0., 1.);
  if (inside < 1.) color = scene(p, 0.);
  if (inside > 0.) {
    vec2 e = vec2(.4, 0.);
    vec2 n = vec2(box(p + e, drop) - box(p - e, drop), box(p + e.yx, drop) - box(p - e.yx, drop));
    n /= max(length(n), .0001);
    float t = max(0., -d);
    // The rim folds a whole label into a pixel or two, so it is looked at more than once.
    vec4 seen = vec4(0.);
    for (int i = -1; i <= 1; i++) {
      float fold = reach(max(t + float(i) * .4, .5), bevel * .5) * .85;
      seen += scene(p - n * fold * lift.x - (p - drop.xy) * .1 * lift.x, step(.01, lift.x)) / 3.;
    }
    seen.rgb += (.12 + .03 * lift.x) * lift.y * seen.a * max(1. - 2.25 * seen.rgb, 0.);
    seen.rgb = shine(seen.rgb, glint(p, n, t) * lift.x);
    color = mix(color, seen, inside);
  }
  gl_FragColor = color * alpha;
}`;

const blurShader = `precision mediump float;
uniform sampler2D page;
uniform vec2 pace;
uniform vec2 full;
void main() {
  vec3 sum = vec3(0.);
  float all = 0.;
  for (int i = -6; i <= 6; i++) {
    float w = exp(-float(i * i) / 8.);
    sum += texture2D(page, gl_FragCoord.xy / full + pace * float(i)).rgb * w;
    all += w;
  }
  gl_FragColor = vec4(sum / all, 1.);
}`;
/** How far the glass softens, in CSS pixels. */
const HAZE = 1.35;

const uniforms = ['size', 'light', 'ratio', 'radius', 'join', 'bevel', 'over', 'raised', 'lift', 'alpha', 'a', 'b', 'drop', 'touch'] as const;
export type Look = Record<(typeof uniforms)[number], number[]>;

export function createLens() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { antialias: false, depth: false, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) return null;
  let at = new Map<string, WebGLUniformLocation | null>();
  let glass: WebGLProgram, blur: WebGLProgram;
  let textures: (WebGLTexture | null)[] = [];
  let buffer: WebGLFramebuffer | null;
  let pace: WebGLUniformLocation | null, full: WebGLUniformLocation | null;

  const build = (fragment: string) => {
    const program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, 'p');
    gl.linkProgram(program);
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
    throw new Error(gl.getProgramInfoLog(program) || 'The lens did not link');
  };
  const make = () => {
    try {
      glass = build(fragmentShader);
      blur = build(blurShader);
    } catch {
      return false;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    textures = [0, 1, 2, 3].map((unit) => {
      const texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
      for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      return texture;
    });
    buffer = gl.createFramebuffer();
    pace = gl.getUniformLocation(blur, 'pace');
    full = gl.getUniformLocation(blur, 'full');
    at = new Map(uniforms.map((name) => [name, gl.getUniformLocation(glass, name)]));
    gl.useProgram(glass);
    gl.uniform1i(gl.getUniformLocation(glass, 'own'), 1);
    gl.uniform1i(gl.getUniformLocation(glass, 'hazy'), 2);
    room = '';
    return true;
  };
  let room = '';
  if (!make()) return null;

  const load = (unit: number, source: HTMLCanvasElement) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  };
  return {
    canvas,
    make,
    lost: () => gl.isContextLost(),
    labels: (source: HTMLCanvasElement) => load(1, source),
    page(source: HTMLCanvasElement, scale: number) {
      load(0, source);
      const { width, height } = source;
      if (room !== (room = `${width} ${height}`)) {
        for (const unit of [2, 3]) {
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        }
      }
      const step = (HAZE * scale) / 2;
      gl.useProgram(blur);
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.viewport(0, 0, width, height);
      gl.uniform2f(full, width, height);
      for (const [from, to, x, y] of [[0, 3, step / width, 0], [3, 2, 0, step / height]]) {
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, textures[to], 0);
        gl.uniform1i(gl.getUniformLocation(blur, 'page'), from);
        gl.uniform2f(pace, x, y);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.useProgram(glass);
    },
    /** Draws only the given places, each as left, top, width and height in CSS pixels. */
    draw(view: HTMLCanvasElement, look: Look, spots: number[][]) {
      const { width, height } = view;
      const ratio = look.ratio[0];
      if (canvas.width < width) canvas.width = width;
      if (canvas.height < height) canvas.height = height;
      gl.viewport(0, 0, width, height);
      for (const name of uniforms) {
        const v = look[name];
        if (v.length === 1) gl.uniform1f(at.get(name)!, v[0]);
        else if (v.length === 2) gl.uniform2f(at.get(name)!, v[0], v[1]);
        else gl.uniform4f(at.get(name)!, v[0], v[1], v[2], v[3]);
      }
      const pen = view.getContext('2d')!;
      const boxes = spots.map(([x, y, w, h]) => {
        const left = Math.max(0, Math.floor(x * ratio)), top = Math.max(0, Math.floor(y * ratio));
        return [left, top, Math.min(width, Math.ceil((x + w) * ratio)) - left, Math.min(height, Math.ceil((y + h) * ratio)) - top];
      }).filter(([, , w, h]) => w > 0 && h > 0);
      gl.enable(gl.SCISSOR_TEST);
      for (const [x, y, w, h] of boxes) {
        gl.scissor(x, height - y - h, w, h);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      gl.disable(gl.SCISSOR_TEST);
      pen.clearRect(0, 0, width, height);
      for (const [x, y, w, h] of boxes) pen.drawImage(canvas, x, canvas.height - height + y, w, h, x, y, w, h);
    },
    free: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}
