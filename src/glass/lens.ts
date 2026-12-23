const RIM = 20;
const RCH = 3;

export const rim = (thck: number) => Math.min(RIM, thck * 0.35);

const vert = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const frag = `precision highp float;
uniform sampler2D page, own, hazy;
uniform vec2 size, lght, lift;
uniform float rat, rad, join, bvl, over, rsd, alph;
uniform vec4 a, b, drop, tch;

float box(vec2 p, vec4 s) {
  float r = min(rad, min(s.z, s.w));
  vec2 q = abs(p - s.xy) - s.zw + r;
  vec2 w = max(min(vec2(.36 * r), s.zw - r), .001);
  vec2 k = max(q + w, 0.);
  vec2 m = mix(k * k / (4. * w), q, step(w, q));
  return length(m) + min(max(q.x, q.y), 0.) - r;
}

float lqd(vec2 p) {
  float d = box(p, a);
  if (b.z > 0.) {
    float e = box(p, b);
    float h = max(join - abs(d - e), 0.) / join;
    d = min(d, e) - h * h * join * .25;
  }
  vec2 t = p - tch.xy;
  return d - 2.6 * tch.w * exp(-dot(t, t) / 2600.);
}
vec2 slp(vec2 p) {
  vec2 e = vec2(.4, 0.);
  vec2 g = vec2(lqd(p + e) - lqd(p - e), lqd(p + e.yx) - lqd(p - e.yx));
  return g / max(length(g), .0001);
}
float rch(float t, float wdth) {
  float k = clamp(1. - t / wdth, 0., 1.);
  return ${RCH}. * wdth * (1. - sqrt(1. - k * k));
}
vec3 see(vec2 p) { return texture2D(page, p / size).rgb; }
vec3 soft(vec2 p) { return texture2D(hazy, p / size).rgb; }

float glnt(vec2 p, vec2 n, float t) {
  vec2 to = lght - p;
  float far = length(to), fcng = dot(n, to / max(far, 1.));
  return max(0., 1. - t / 1.3) * abs(fcng) * (fcng > 0. ? 1. : .8) * (.8 + 1.1 * exp(-far / 90.));
}
vec3 shn(vec3 c, float amt) { return c + (1. - c) * min(amt * (.19 + 1.2 * c), 1.); }

vec4 scn(vec2 p, float sld) {
  float d = lqd(p);
  float cov = clamp(.5 - d * rat, 0., 1.);
  float down = max(0., lqd(p - vec2(0., 5.)));
  vec4 out_ = vec4(0., 0., 0., .12 * exp(-down * down / 170.) * (1. - sld));
  if (sld > 0.) out_ = vec4(see(p), 1.);
  if (cov > 0.) {
    vec2 n = slp(p);
    float t = max(0., -d);
    vec3 c = soft(p - n * rch(t, bvl));
    vec3 brgh = min(c * 1.04 + .075, 1.);
    vec3 calm = .05 + .385 * (1. - exp(-4. * c));
    c = mix(brgh, calm, smoothstep(.1, .52, t / bvl));
    vec2 r = p - tch.xy;
    c += tch.w * (.03 + .13 * exp(-dot(r, r) / tch.z)) * max(1. - 2.2 * c, 0.);
    c = shn(c, glnt(p, n, t));
    out_ = mix(out_, vec4(c, 1.), cov);
  }
  vec4 ink = texture2D(own, p / size) * rsd;
  return out_ * (1. - ink.a) + ink;
}

vec4 pane(vec2 p) {
  float d = lqd(p), t = max(0., -d);
  vec2 n = slp(p);
  float far = rch(t, bvl);
  float bent = smoothstep(.02, .5, far);
  vec3 c = mix(see(p - n * far), soft(p - n * far), smoothstep(1., 12., far));
  c *= 1. - .22 * exp(-t / 5.);
  return vec4(shn(c, glnt(p, n, t)), 1.) * bent * clamp(.5 - d * rat, 0., 1.);
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y * rat - gl_FragCoord.y) / rat;
  if (over > .5) {
    gl_FragColor = pane(p) * alph;
    return;
  }
  vec4 col;
  float d = drop.z > 0. ? box(p, drop) : 9.;
  float insd = clamp(.5 - d * rat, 0., 1.);
  if (insd < 1.) col = scn(p, 0.);
  if (insd > 0.) {
    vec2 e = vec2(.4, 0.);
    vec2 n = vec2(box(p + e, drop) - box(p - e, drop), box(p + e.yx, drop) - box(p - e.yx, drop));
    n /= max(length(n), .0001);
    float t = max(0., -d);
    vec4 seen = vec4(0.);
    for (int i = -1; i <= 1; i++) {
      float fold = rch(max(t + float(i) * .4, .5), bvl * .5) * .85;
      seen += scn(p - n * fold * lift.x - (p - drop.xy) * .1 * lift.x, step(.01, lift.x)) / 3.;
    }
    seen.rgb += (.12 + .03 * lift.x) * lift.y * seen.a * max(1. - 2.25 * seen.rgb, 0.);
    seen.rgb = shn(seen.rgb, glnt(p, n, t) * lift.x);
    col = mix(col, seen, insd);
  }
  gl_FragColor = col * alph;
}`;

const blsh = `precision mediump float;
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
const HAZE = 1.35;

const unis = ['size', 'lght', 'rat', 'rad', 'join', 'bvl', 'over', 'rsd', 'lift', 'alph', 'a', 'b', 'drop', 'tch'] as const;
export type Look = Record<(typeof unis)[number], number[]>;

export function crln() {
  const cnv = document.createElement('canvas');
  const gl = cnv.getContext('webgl', { antialias: false, depth: false, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) return null;
  let at = new Map<string, WebGLUniformLocation | null>();
  let glas: WebGLProgram, blur: WebGLProgram;
  let texs: (WebGLTexture | null)[] = [];
  let buf: WebGLFramebuffer | null;
  let pace: WebGLUniformLocation | null, full: WebGLUniformLocation | null;

  const bld = (frag: string) => {
    const prog = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
      const shad = gl.createShader(type)!;
      gl.shaderSource(shad, src);
      gl.compileShader(shad);
      gl.attachShader(prog, shad);
    }
    gl.bindAttribLocation(prog, 0, 'p');
    gl.linkProgram(prog);
    if (gl.getProgramParameter(prog, gl.LINK_STATUS)) return prog;
    throw new Error(gl.getProgramInfoLog(prog) || 'The lens did not link');
  };
  const make = () => {
    try {
      glas = bld(frag);
      blur = bld(blsh);
    } catch {
      return false;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    texs = [0, 1, 2, 3].map((unit) => {
      const tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
      for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      return tex;
    });
    buf = gl.createFramebuffer();
    pace = gl.getUniformLocation(blur, 'pace');
    full = gl.getUniformLocation(blur, 'full');
    at = new Map(unis.map((name) => [name, gl.getUniformLocation(glas, name)]));
    gl.useProgram(glas);
    gl.uniform1i(gl.getUniformLocation(glas, 'own'), 1);
    gl.uniform1i(gl.getUniformLocation(glas, 'hazy'), 2);
    room = '';
    return true;
  };
  let room = '';
  if (!make()) return null;

  const load = (unit: number, src: HTMLCanvasElement) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  };
  return {
    cnv,
    make,
    lost: () => gl.isContextLost(),
    labs: (src: HTMLCanvasElement) => load(1, src),
    page(src: HTMLCanvasElement, scl: number) {
      load(0, src);
      const { width: w, height: h } = src;
      if (room !== (room = `${w} ${h}`)) {
        for (const unit of [2, 3]) {
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        }
      }
      const step = (HAZE * scl) / 2;
      gl.useProgram(blur);
      gl.bindFramebuffer(gl.FRAMEBUFFER, buf);
      gl.viewport(0, 0, w, h);
      gl.uniform2f(full, w, h);
      for (const [from, to, x, y] of [[0, 3, step / w, 0], [3, 2, 0, step / h]]) {
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texs[to], 0);
        gl.uniform1i(gl.getUniformLocation(blur, 'page'), from);
        gl.uniform2f(pace, x, y);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.useProgram(glas);
    },
    draw(view: HTMLCanvasElement, look: Look, spts: number[][]) {
      const { width: wdth, height: hght } = view;
      const rat = look.rat[0];
      if (cnv.width < wdth) cnv.width = wdth;
      if (cnv.height < hght) cnv.height = hght;
      gl.viewport(0, 0, wdth, hght);
      for (const name of unis) {
        const v = look[name];
        if (v.length === 1) gl.uniform1f(at.get(name)!, v[0]);
        else if (v.length === 2) gl.uniform2f(at.get(name)!, v[0], v[1]);
        else gl.uniform4f(at.get(name)!, v[0], v[1], v[2], v[3]);
      }
      const pen = view.getContext('2d')!;
      const boxs = spts.map(([x, y, w, h]) => {
        const left = Math.max(0, Math.floor(x * rat)), top = Math.max(0, Math.floor(y * rat));
        return [left, top, Math.min(wdth, Math.ceil((x + w) * rat)) - left, Math.min(hght, Math.ceil((y + h) * rat)) - top];
      }).filter(([, , w, h]) => w > 0 && h > 0);
      gl.enable(gl.SCISSOR_TEST);
      for (const [x, y, w, h] of boxs) {
        gl.scissor(x, hght - y - h, w, h);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      gl.disable(gl.SCISSOR_TEST);
      pen.clearRect(0, 0, wdth, hght);
      for (const [x, y, w, h] of boxs) pen.drawImage(cnv, x, cnv.height - hght + y, w, h, x, y, w, h);
    },
    free: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}
