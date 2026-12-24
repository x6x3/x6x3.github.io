var e=(e,t,n,r,i,a)=>{let[o,s]=[i-n,a-r],c=Math.min(1,Math.max(0,((e-n)*o+(t-r)*s)/(o*o+s*s||1))),[l,u]=[e-n-o*c,t-r-s*c];return l*l+u*u};function t(e,t,n){let r=Math.ceil(n*2.6),i=Array.from({length:r+1},(e,t)=>Math.exp(-t*t/(2*n*n))),a=i[0]+2*i.slice(1).reduce((e,t)=>e+t,0),o=(n,o,s)=>{let c=new Float32Array(t);for(let l=0;l<t;l++){for(let r=0;r<t;r++)c[r]=e[(l*s+r*o)*2+n];for(let n=0;n<t;n++){let u=c[n]*i[0];for(let e=1;e<=r;e++)u+=(c[Math.max(0,n-e)]+c[Math.min(t-1,n+e)])*i[e];e[(l*s+n*o)*2+1]=u/a}}};o(0,1,t),o(1,t,1)}function n(n,r,i,a){let o=new Float32Array(i*i*2),s=n.flatMap(e=>e.map(([t,n],r)=>[t,n,...e[(r+1)%e.length]])),c=2*r.r/i,[l,u]=[r.x-r.r+c/2,r.y-r.r+c/2],d=new Float32Array(i*i).fill(1/0),f=new Int32Array(i*i).fill(-1),p=(t,n,r)=>{let a=n*i+t;if(r<0||f[a]===r)return;let[o,p,m,h]=s[r],g=e(l+t*c,u+n*c,o,p,m,h);g<d[a]&&(d[a]=g,f[a]=r)};s.forEach(([e,t,n,r],a)=>{let o=Math.ceil(Math.hypot(n-e,r-t)/c*2)+1;for(let s=0;s<=o;s++){let d=Math.floor((e+(n-e)*s/o-l)/c),f=Math.floor((t+(r-t)*s/o-u)/c);for(let e=Math.max(0,f);e<=Math.min(i-1,f+1);e++)for(let t=Math.max(0,d);t<=Math.min(i-1,d+1);t++)p(t,e,a)}});for(let e=0;e<2;e++)for(let e of[1,-1])for(let t=0;t<i;t++){let n=e>0?t:i-1-t,r=n-e;for(let t=0;t<i;t++){let a=e>0?t:i-1-t;if(r>=0&&r<i)for(let e=Math.max(0,a-1);e<=Math.min(i-1,a+1);e++)p(a,n,f[r*i+e]);let o=a-e;o>=0&&o<i&&p(a,n,f[n*i+o])}for(let t=i-2;t>=0;t--){let r=e>0?t:i-1-t;p(r,n,f[n*i+r+e])}}for(let e=0;e<i;e++){let t=u+e*c,n=s.flatMap(([e,n,r,i])=>n>t==i>t?[]:[(r-e)*(t-n)/(i-n)+e]).sort((e,t)=>e-t),r=0;for(let t=0;t<i;t++){for(;r<n.length&&n[r]<=l+t*c;)r++;let a=e*i+t;o[a*2]=Math.sqrt(d[a])*((n.length-r)%2?-1:1)}}return t(o,i,a/r.r/2*i),{rect:r,many:i,data:o}}function r(t,n,r,i,a,o=!1){let s=new Float32Array(i*i*2),c=t.map(e=>e.slice(+!o).map(([t,n],r)=>[...e[o?(r+e.length-1)%e.length:r],t,n]));for(let t=0;t<i;t++){let o=r.y+((t+.5)/i*2-1)*r.r;for(let l=0;l<i;l++){let u=r.x+((l+.5)/i*2-1)*r.r,d=1/0,f=1/0;for(let t of c){let n=1/0;for(let[r,i,a,s]of t)n=Math.min(n,e(u,o,r,i,a,s));n=Math.sqrt(n);let r=Math.max(a-Math.abs(f-n),0)/a;f=Math.min(f,n)-(f<1/0?r*r*a*.25:0),d=Math.min(d,n)}let p=(t*i+l)*2;s[p]=d-n,s[p+1]=f-n}}return{rect:r,many:i,data:s}}var i=`#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`,a=`#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D dist, back;
uniform vec3 eye, size, veil;
uniform mat3 ray, turn;
uniform vec4 rect, form, tone, pane, fade;
uniform int kind;
out vec4 col;

const vec3 PAGE = vec3(0.0353, 0.0392, 0.0431);
const vec3 HEAD = vec3(0.953, 0.957, 0.961);
const float BEND = 1.45;

float flt(vec2 p) {
  vec2 q = (p - rect.xy) / rect.z * 0.5 + 0.5;
  vec2 k = clamp(q, 0.004, 0.996);
  vec2 d = texture(dist, k).rg;
  return mix(d.r, d.g, form.z) + length(q - k) * 2.0 * rect.z;
}
float map(vec3 p) {
  vec2 w = vec2(flt(p.xy), abs(p.z + form.x) - form.x) + form.y;
  return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - form.y;
}
vec3 norm(vec3 p) {
  vec2 e = vec2(form.w, 0.0);
  return normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx)) + 1e-7);
}
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float wave(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
}
float rows(vec2 q) {
  float l = (wave(q) + 0.4 * wave(q * 2.1 + 3.0)) * 13.0;
  float w = clamp(fwidth(l), 0.05, 0.6);
  return smoothstep(w * 1.3 + 0.05, 0.0, abs(fract(l) - 0.5)) * min(1.0, 0.02 / (w * w));
}
float lamp(vec3 d, vec3 n, vec3 u, vec2 s, float soft) {
  float k = dot(d, n);
  if (k <= 0.0) return 0.0;
  vec2 q = abs(vec2(dot(d, u), dot(d, cross(n, u))) / k) - s;
  return smoothstep(soft, -soft, max(q.x, q.y));
}
float room(vec3 d) {
  d = turn * d;
  d.y = -d.y;
  float v = 0.01 + 0.06 * smoothstep(-0.3, 1.0, d.y);
  v += 2.6 * lamp(d, normalize(vec3(-0.55, 0.72, 0.42)), normalize(vec3(0.8, 0.6, 0.0)), vec2(0.62, 0.26), 0.06);
  v += 1.5 * lamp(d, normalize(vec3(0.9, 0.25, 0.35)), vec3(0, 1, 0), vec2(1.1, 0.12), 0.05);
  v += 1.1 * lamp(d, normalize(vec3(-0.98, -0.1, 0.05)), vec3(0, 1, 0), vec2(1.2, 0.09), 0.05);
  v += 0.55 * lamp(d, normalize(vec3(0.15, -0.95, 0.25)), vec3(1, 0, 0), vec2(1.1, 0.16), 0.1);
  v += 0.9 * lamp(d, normalize(vec3(0.2, 0.5, -0.85)), normalize(vec3(1.0, 0.1, 0.0)), vec2(0.8, 0.16), 0.12);
  return v;
}
vec3 seen(vec3 o, vec3 d) {
  float down = min(d.z, -0.08);
  if (kind == 1) {
    vec2 q = (o + d * (-form.x * 2.0 - 0.12 - o.z) / down).xy;
    return PAGE + 0.82 * textureGrad(back, q * 0.42 + 0.5, dFdx(q) * 0.42, dFdy(q) * 0.42).r;
  }
  vec2 q = (o + d * (-0.6 - o.z) / down).xy;
  vec3 c = PAGE * 1.6 + 0.42 * rows(q * 1.55 + 4.0);
  if (tone.z <= 0.0 || d.z > -0.02) return c;
  vec2 w = ((o + d * (veil.z - o.z) / d.z).xy - pane.xy) / pane.zw;
  float on = smoothstep(1.0, 0.985, max(abs(w.x), abs(w.y)));
  vec2 g = w * 0.5 + 0.5;
  return mix(c, textureLod(back, g, 1.0).rgb * 0.92, on * tone.z);
}
float walk(vec3 o, vec3 d, float side, float far) {
  float t = 0.0;
  for (int i = 0; i < 48; i++) {
    float h = side * map(o + d * t);
    if (h < 0.0004) break;
    t += h;
    if (t > far) break;
  }
  return t;
}
vec3 glas(vec3 p, vec3 d, vec3 n) {
  float f = 0.04 + 0.96 * pow(1.0 - max(dot(n, -d), 0.0), 5.0);
  vec3 c = vec3(room(reflect(d, n)) * max(f, 0.11) * 2.0);
  vec3 g = refract(d, n, 1.0 / BEND), e = p - n * 0.004, b = vec3(0.0);
  float left = 1.0, len = 0.0;
  for (int i = 0; i < 3; i++) {
    float s = max(walk(e, g, -1.0, 1.2), 0.0);
    vec3 x = e + g * s, m = -norm(x), h = refract(g, m, BEND);
    len += s;
    float k = dot(h, h) < 0.01 ? 1.0 : 0.04 + 0.96 * pow(1.0 - max(dot(-g, m), 0.0), 5.0);
    if (i == 2) { k = min(k, 0.0); h = dot(h, h) < 0.01 ? g : h; }
    if (k < 0.999) b += left * (1.0 - k) * (seen(x, h) * 1.7 + room(h) * 0.5);
    left *= k;
    if (left < 0.03) break;
    g = reflect(g, m);
    e = x + m * 0.004;
  }
  return c + b * exp(-0.9 * len) + 0.05 * smoothstep(0.0, 0.2, len) + 0.34 * pow(1.0 - max(dot(n, -d), 0.0), 3.0);
}
void main() {
  vec2 at = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size.z;
  vec3 way = ray * vec3(at, 1.0);
  float pix = length(ray[0]) / size.z;
  float leng = length(way);
  vec3 d = way / leng;
  pix /= leng;
  vec3 low = vec3(rect.xy - rect.z, -2.0 * form.x), high = vec3(rect.xy + rect.z, 0.0);
  vec3 a = (low - eye) / d, b = (high - eye) / d;
  vec3 lo = min(a, b), hi = max(a, b);
  float t = max(max(lo.x, max(lo.y, lo.z)) - pix * 2.0, 0.0), end = min(hi.x, min(hi.y, hi.z)) + pix * 2.0;
  if (end < t) discard;
  if (kind == 2) {
    vec3 p = eye + d * (-eye.z / d.z);
    col = vec4(0.0, 0.0, 0.0, tone.x * smoothstep(0.07, -0.05, flt(p.xy)));
    return;
  }
  float near = 9.0, best = t;
  for (int i = 0; i < 80; i++) {
    float h = map(eye + d * t);
    float r = h / max(pix * t, 1e-5);
    if (r < near) { near = r; best = t; }
    if (r < 0.12 || t > end) break;
    t += max(h, 0.0002);
  }
  float full = 1.0 - smoothstep(0.1, 1.1, near);
  if (full <= 0.0) discard;
  vec3 p = eye + d * best, n = norm(p);
  vec3 c = vec3(0.0);
  if (tone.x < 0.999 && tone.w < 0.999) {
    c = glas(p, d, n);
    c = c / (1.0 + 0.16 * max(c.r, max(c.g, c.b)));
    c *= vec3(0.992, 0.997, 1.0);
  }
  float face = mix(0.62, 1.0, clamp((turn * n).z, 0.0, 1.0));
  float run = (p.y - rect.y) / rect.z;
  float up = 1.12 - 2.24 * tone.w + 0.07 * sin(p.x * 9.0 + tone.w * 11.0) * sin(3.1416 * tone.w);
  float wet = tone.w > 0.999 ? 1.0 : smoothstep(-0.012, 0.012, run - up) * step(0.001, tone.w);
  float rim = smoothstep(0.05, 0.0, abs(run - up - 0.02)) * step(0.001, tone.w) * step(tone.w, 0.999);
  c = mix(c, HEAD * face, max(tone.x, wet));
  c += rim * 0.25 * (1.0 - wet * 0.6);
  c = mix(PAGE, min(c, 1.0), tone.y);
  if (fade.w > 0.0) {
    float s = (dot(at, fade.xy) - fade.z) / veil.x;
    c = mix(c, PAGE, fade.w * (1.0 - smoothstep(0.1, 1.04, s)));
    full *= 1.0 - fade.w * (1.0 - smoothstep(-0.05, 0.11, s));
  }
  col = vec4(c * full, full);
}`,o=[1,0,0,0,1,0,0,0,1],s=[1,.75,.55];function c(e,t){let n=e.getContext(`webgl2`,{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!n)return null;let r=new Map,c=new Map,l=new Map,u,d=null,f=null,[p,m,h,g,_]=[0,0,0,0,0],v=!1,y=(e,r=!1)=>{let i=n.createTexture();n.activeTexture(n.TEXTURE0+e),n.bindTexture(n.TEXTURE_2D,i);let a=t&&e?n.REPEAT:n.CLAMP_TO_EDGE;return n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,a),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,a),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,r?n.LINEAR:n.LINEAR_MIPMAP_LINEAR),i},b=e=>{let{many:t,data:i}=r.get(e),a=c.get(e);a?(n.activeTexture(n.TEXTURE0),n.bindTexture(n.TEXTURE_2D,a)):c.set(e,y(0,!0)),n.texImage2D(n.TEXTURE_2D,0,n.RG16F,t,t,0,n.RG,n.FLOAT,i)},x=()=>{d&&(f&&n.deleteTexture(f),f=y(1),n.texImage2D(n.TEXTURE_2D,0,n.RGBA,n.RGBA,n.UNSIGNED_BYTE,d),n.generateMipmap(n.TEXTURE_2D))},S=()=>{l.clear(),c.clear(),f=null,u=n.createProgram();for(let[e,t]of[[n.VERTEX_SHADER,i],[n.FRAGMENT_SHADER,a]]){let r=n.createShader(e);n.shaderSource(r,t),n.compileShader(r),n.attachShader(u,r)}n.linkProgram(u),n.useProgram(u),n.bindBuffer(n.ARRAY_BUFFER,n.createBuffer()),n.bufferData(n.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),n.STATIC_DRAW);let e=n.getAttribLocation(u,`p`);n.enableVertexAttribArray(e),n.vertexAttribPointer(e,2,n.FLOAT,!1,0,0),n.enable(n.BLEND),n.enable(n.SCISSOR_TEST),n.uniform1i(C(`dist`),0),n.uniform1i(C(`back`),1);for(let e of r.keys())b(e);x()},C=e=>(l.has(e)||l.set(e,n.getUniformLocation(u,e)),l.get(e)),w=()=>{e.width=Math.max(1,Math.round(p*s[h])),e.height=Math.max(1,Math.round(m*s[h]))},T=e=>{e.preventDefault(),v=!0},E=()=>{v=!1,S()},D=({dist:e,eye:t,ray:n,deep:i})=>{let{x:a,y:o,r:s}=r.get(e).rect,[c,l,u,d,f,h,g,_,v]=n,y=c*(f*v-h*_)-d*(l*v-u*_)+g*(l*h-u*f),b=[1/0,1/0,-1/0,-1/0];for(let e of[a-s,a+s])for(let n of[o-s,o+s])for(let r of[0,-i]){let[i,a,o]=[e-t[0],n-t[1],r-t[2]],s=(c*(f*o-a*h)-d*(l*o-a*u)+i*(l*h-u*f))/y;if(s<=1e-4)return[0,0,p,m];let x=(i*(f*v-h*_)-d*(a*v-o*_)+g*(a*h-o*f))/y/s,S=(c*(a*v-o*_)-i*(l*v-u*_)+g*(l*o-a*u))/y/s;b[0]=Math.min(b[0],x),b[1]=Math.min(b[1],S),b[2]=Math.max(b[2],x),b[3]=Math.max(b[3],S)}return[Math.max(0,b[0]-2),Math.max(0,b[1]-2),Math.min(p,b[2]+2),Math.min(m,b[3]+2)]};return S(),!n.getProgramParameter(u,n.LINK_STATUS)&&!n.isContextLost()?null:(e.addEventListener(`webglcontextlost`,T),e.addEventListener(`webglcontextrestored`,E),{dist(e,t){r.set(e,t),v||b(e)},back(e){d=e,v||x()},size(e,t){[p,m]=[e,t],w()},draw(i){if(v||!p)return;let a=performance.now(),l=a-_;_=a,l<140&&(g=l>24?g+1:Math.max(0,g-.25)),g>10&&h<s.length-1&&(h++,g=0,w());let[u,d]=[e.width,e.height],m=u/p;n.viewport(0,0,u,d),n.scissor(0,0,u,d),n.clearColor(0,0,0,0),n.clear(n.COLOR_BUFFER_BIT),n.uniform3f(C(`size`),u,d,m),n.activeTexture(n.TEXTURE1),n.bindTexture(n.TEXTURE_2D,f),n.activeTexture(n.TEXTURE0);for(let e of i){let[i,a,s,l]=D(e);if(s<=i||l<=a)continue;let{rect:u}=r.get(e.dist),{pane:p,fade:h}=e,g=Math.max(e.deep/2,6e-4);n.scissor(Math.floor(i*m),Math.floor(d-l*m),Math.ceil((s-i)*m)+1,Math.ceil((l-a)*m)+1),n.bindTexture(n.TEXTURE_2D,c.get(e.dist)),n.uniform3f(C(`eye`),...e.eye),n.uniformMatrix3fv(C(`ray`),!1,e.ray),n.uniformMatrix3fv(C(`turn`),!1,e.turn??o),n.uniform4f(C(`rect`),u.x,u.y,u.r,0),n.uniform4f(C(`form`),g,Math.min(e.rad,g*.96),e.soft??1,Math.max(6e-4,Math.min(.003,g*.2))),n.uniform4f(C(`pane`),p?.at[0]??0,p?.at[1]??0,(p?.w??1)/2,(p?.h??1)/2),n.uniform3f(C(`veil`),h?.rch??1,0,p?.at[2]??-1),n.uniform4f(C(`fade`),h?.way[0]??0,h?.way[1]??0,h?.from??0,h?.need??0);let _=(t,r)=>{n.uniform1i(C(`kind`),t),n.uniform4f(C(`tone`),r,e.lit??1,f?p?.seen??0:0,e.pour??0),n.drawArrays(n.TRIANGLES,0,3)};e.dark&&(n.blendFunc(n.ZERO,n.ONE_MINUS_SRC_ALPHA),n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_ALPHA,n.ZERO,n.ONE),_(2,e.dark)),n.blendFunc(n.ONE,n.ONE_MINUS_SRC_ALPHA),_(t,e.fill??0)}},free(){e.removeEventListener(`webglcontextlost`,T),e.removeEventListener(`webglcontextrestored`,E),n.getExtension(`WEBGL_lose_context`)?.loseContext()}})}export{n,r,c as t};