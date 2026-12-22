import{a as e,c as t,d as n,f as r,h as i,l as a,m as o,o as s,p as c,r as l,s as u,t as d,u as f}from"./three.module-DtImNJz9.js";import{t as p}from"./index-Qh1OiB-r.js";var m={size:2,thickness:.065,radius:.23},h=[`graphite`,`engraving`,`glass`],g=Math.PI/180;function _(e,t){let n=e*t.scale,[r,i]=[Math.sin(t.phi*g),Math.cos(t.phi*g)],a=t.theta-90*Math.round(t.theta/90),[o,s]=[Math.sin(a*g),Math.cos(a*g)],c=m.size/2-m.radius,l=c+m.radius*s,u=c*(1-2*p(-10,10,a))-m.radius*o,d=a=>[e/2+n*(l*s-u*o),e/2+n*((l*o+u*s)*r-(a-1)*t.gap*i)];return Object.fromEntries(h.map((e,t)=>[e,d(t)]))}function v(e=28){let t=m.size/2-m.radius;return[[t,t],[-t,t],[-t,-t],[t,-t]].flatMap(([t,n],r)=>Array.from({length:e+1},(i,a)=>{let o=(r+a/e)*(Math.PI/2),[s,c]=[Math.cos(o),Math.sin(o)];return{x:t+s*m.radius,z:n+c*m.radius,nx:s,nz:c}}))}var y=e=>.2123+.0215*Math.sin(2*e)+.0703*Math.sin(3*e)+.024*Math.cos(6*e);function b(e=288){return Array.from({length:e},(t,n)=>{let r=-n/e*Math.PI*2,i=y(r),a=.043*Math.cos(2*r)+.2109*Math.cos(3*r)-.144*Math.sin(6*r),[o,s]=[Math.cos(r),Math.sin(r)],[c,l]=[a*o-i*s,a*s+i*o],u=Math.hypot(c,l);return{x:i*o,z:i*s,nx:-l/u,nz:c/u}})}function x({bevel:t=.012,aperture:n=!1}={}){let i=[],a=[],s=[],c=[],u=m.thickness/2,d=(e,t,n,r,o,c)=>(i.push(e,t,n),a.push(r,o,c),s.push(e/m.size+.5,n/m.size+.5),i.length/3-1),f=[v(),...n?[b()]:[]],p=[t,t/2],h=f.map((e,t)=>e.map(e=>new o(e.x-e.nx*p[t],e.z-e.nz*p[t]))),_=h.flat(),y=r.triangulateShape(h[0],h.slice(1)),x=([e,t,n])=>(_[t].x-_[e].x)*(_[n].y-_[e].y)-(_[t].y-_[e].y)*(_[n].x-_[e].x);for(let e of[1,-1]){let t=i.length/3;for(let t of _)d(t.x,e*u,t.y,0,e,0);for(let n of y){let[r,i,a]=n;x(n)*e<0?c.push(t+r,t+i,t+a):c.push(t+r,t+a,t+i)}}let S=c.length;f.forEach((e,t)=>{let n=p[t],r=[{from:[n,u],to:[0,u-n],tilt:[24,66]},{from:[0,u-n],to:[0,n-u],tilt:[90,90]},{from:[0,n-u],to:[n,-u],tilt:[114,156]}];for(let{from:t,to:n,tilt:a}of r){let r=i.length/3;for(let r of e)[t,n].forEach(([e,t],n)=>{let[i,o]=[Math.sin(a[n]*g),Math.cos(a[n]*g)];d(r.x-r.nx*e,t,r.z-r.nz*e,r.nx*i,o,r.nz*i)});e.forEach((t,n)=>{let i=r+n*2,a=r+(n+1)%e.length*2;c.push(i,a,i+1,a,a+1,i+1)})}});let C=new l;return C.setAttribute(`position`,new e(i,3)),C.setAttribute(`normal`,new e(a,3)),C.setAttribute(`uv`,new e(s,2)),C.setIndex(c),C.addGroup(0,S,0),C.addGroup(S,c.length-S,1),C}var S=`
centroid varying vec3 vPos;
centroid varying vec3 vNormal;
varying vec2 vUv;
void main() {
  vec4 p = modelMatrix * vec4(position, 1.0);
  vPos = p.xyz;
  vNormal = normal;
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * p;
}`,C=`
uniform vec3 uView;
uniform vec2 uTurn;
uniform float uGap;
uniform float uStage;
uniform vec3 uLead;
uniform vec2 uBand;
uniform sampler2D uMask;
centroid varying vec3 vPos;
centroid varying vec3 vNormal;
varying vec2 vUv;

const vec3 KEY = vec3(-0.50, 0.80, -0.34);

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

float roundBox(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}

/* The folds wash out first as the penumbra widens. */
float aperture(vec2 p, float soft) {
  float a = atan(p.y, p.x);
  return 0.2123 + 0.0215 * sin(2.0 * a) * exp(-soft * 5.0) + 0.0703 * sin(3.0 * a) * exp(-soft * 9.0)
    + 0.024 * cos(6.0 * a) * exp(-soft * 26.0) - length(p);
}

/* World to lamp space. The lamps stay put while the plates turn. */
vec3 lamp(vec3 v) { return vec3(uTurn.x * v.x - uTurn.y * v.z, v.y, uTurn.y * v.x + uTurn.x * v.z); }
vec3 unlamp(vec3 v) { return vec3(uTurn.x * v.x + uTurn.y * v.z, v.y, -uTurn.y * v.x + uTurn.x * v.z); }

float panel(vec2 q, vec2 b, float blur) {
  float d = roundBox(q, b, min(b.x, b.y) * 0.4);
  return (1.0 - smoothstep(-blur, blur, d)) * (min(b.x, b.y) / (min(b.x, b.y) + blur * 0.6));
}

float room(vec3 p, vec3 r, float rough) {
  p = lamp(p);
  r = lamp(r);
  float light = mix(0.010, 0.050, smoothstep(-0.5, 0.9, r.y));
  if (r.y > 0.05) {
    float t = (4.2 - p.y) / r.y;
    vec2 q = p.xz + r.xz * t - vec2(-1.5, -3.6);
    q = mat2(0.906, 0.423, -0.423, 0.906) * q;
    float hot = exp(-dot(q, q) * 0.055);
    light += 1.15 * hot * panel(q, vec2(4.6, 2.7), 0.06 + rough * t * 0.62);
  }
  light += 0.74 * (1.0 - 0.14 * p.x) * smoothstep(0.02, 0.85, -r.x) * smoothstep(-1.0, -0.2, r.y);
  light += 0.065 * (1.0 + 0.20 * p.z) * smoothstep(0.10, 0.90, r.x);
  if (r.z < -0.05) {
    float t = (-5.0 - p.z) / r.z;
    vec2 q = p.xy + r.xy * t - vec2(0.4, 2.05);
    light += 1.7 * panel(q, vec2(3.6, 0.07), 0.03 + rough * t * 0.16);
  }
  return light;
}

/* Coverage of the plate \`rise\` above a point, looking along \`dir\`. */
float cover(vec3 p, vec3 dir, float rise, float soft, bool pierced) {
  vec2 q = p.xz + dir.xz / max(dir.y, 0.12) * rise;
  float c = 1.0 - smoothstep(-soft, soft, roundBox(q, vec2(1.0), 0.23));
  if (pierced) c *= 1.0 - smoothstep(-soft, soft, aperture(q, soft));
  return c;
}

/* Overhead tube that only the chamfers can see. */
float rim(vec3 refl) { return smoothstep(0.50, 0.97, refl.y); }

/* Far chamfers are slivers thinner than a pixel, so they fade into the face beside them. */
float turned(vec3 n) { return n.y < 0.05 ? 1.0 : smoothstep(0.40, 0.80, dot(n, uView)); }

float develop(float v) {
  v = 1.0 - exp(-v * 1.55);
  v = v < 0.0031308 ? v * 12.92 : 1.055 * pow(v, 1.0 / 2.4) - 0.055;
  return v + (hash(gl_FragCoord.xy) - 0.5) / 255.0;
}

float stage(float at) { return 1.0 - smoothstep(0.10, 0.26, abs(uStage - at)); }
vec3 tint(float v) { return v * mix(vec3(0.965, 0.985, 1.03), vec3(1.0), smoothstep(0.1, 0.8, v)); }
`,w={graphite:`
float dial(vec2 p) {
  float r = length(p);
  float px = fwidth(r) + 0.0004;
  float turn = atan(p.y, p.x) / 6.2831853;
  float major = 1.0 - step(0.5, abs(fract(turn * 12.0 + 0.5) - 0.5) * 6.0);
  float arc = abs(fract(turn * 72.0 + 0.5) - 0.5) / 72.0 * 6.2831853 * r;
  float tick = 1.0 - smoothstep(0.0025, 0.0025 + px, arc);
  tick *= smoothstep(-px, px, r - mix(0.800, 0.770, major)) * smoothstep(-px, px, 0.835 - r);
  float ring = 1.0 - smoothstep(0.0022, 0.0022 + px, abs(r - 0.862));
  return max(tick, ring);
}

void main() {
  vec3 n = normalize(vNormal);
  vec3 key = normalize(unlamp(KEY));
  float up = step(0.99, n.y);
  float rise = uGap - 0.0325;
#ifdef EDGE
  float f0 = 0.40, rough = 0.27;
  float grain = noise(vec2(atan(vPos.z, vPos.x) * 60.0, vPos.y * 900.0));
  float body = 0.05;
#else
  float f0 = 0.075, rough = 0.47;
  float grain = noise(vPos.xz * vec2(9.0, 420.0));
  float body = 0.022;
#endif
  vec3 refl = reflect(-uView, n);
  float spec = room(vPos, refl, rough);
  float wide = room(vPos, normalize(n + vec3(0.0, 0.35, 0.0)), 1.0);
  float shade = 1.0, hide = 0.0, near = 0.0;
  if (n.y > 0.2) {
    float mid = cover(vPos, key, rise, 0.015 + rise * 0.10, true);
    float cap = cover(vPos, key, rise + uGap, 0.03 + rise * 0.4, false);
    shade = (1.0 - 0.92 * mid) * (1.0 - 0.22 * cap);
    hide = cover(vPos, refl, rise, 0.02 + rise * rough * 1.3, true);
    near = cover(vPos, vec3(0, 1, 0), rise, 0.10 + rise * 0.9, true) / (1.0 + rise * 1.8);
  }
  float sun = max(dot(n, key), 0.0) * shade;
  float v = f0 * (spec * (1.0 - 0.94 * hide) + 0.35 * wide * (1.0 - 0.85 * near)) + body * sun * 2.0;
  v *= 0.93 + 0.14 * grain;
#ifdef EDGE
  v = mix(0.10 * v, v + 0.42 * rim(refl) * step(0.05, n.y), turned(n));
#else
  v += dial(vPos.xz) * (0.05 + 0.30 * sun + 0.12 * spec * (1.0 - hide));
#endif
  v *= (1.0 + 0.16 * stage(0.14) - 0.05 * stage(0.86)) * uLead.x;
  gl_FragColor = vec4(tint(develop(v)), 1.0);
}`,engraving:`
void main() {
  vec3 n = normalize(vNormal);
  vec3 key = normalize(unlamp(KEY));
  float rise = uGap - 0.0325;
  float line = 0.0, relief = 0.0;
#ifdef EDGE
  float f0 = 0.82, rough = 0.27;
#else
  float f0 = 0.038, rough = 0.32;
  /* Lines closer than two pixels blur into a tone before they can beat. */
  float dense = max(length(dFdx(vUv)), length(dFdy(vUv))) * 1024.0;
  float soften = 0.8 * smoothstep(4.5, 7.0, dense);
  if (n.y > 0.5) {
    line = texture2D(uMask, vUv, soften).r;
    relief = line - texture2D(uMask, vUv + key.xz * 0.0016, soften).r;
  }
#endif
  vec3 refl = reflect(-uView, n);
  float spec = room(vPos, refl, rough);
  float wide = room(vPos, normalize(n + vec3(0.0, 0.35, 0.0)), 1.0);
  float shade = 1.0, hide = 0.0;
  if (n.y > 0.2) {
    shade = 1.0 - 0.30 * cover(vPos, key, rise, 0.02 + rise * 0.24, false);
    hide = cover(vPos, refl, rise, 0.02 + rise * rough, false);
  }
  float sun = max(dot(n, key), 0.0) * shade;
  float v = f0 * (spec * (1.0 - 0.35 * hide) + 0.35 * wide) + 0.012 * sun;
  v -= 0.03 * max(-relief, 0.0);
#ifdef EDGE
  v = mix(0.05 * v, v + 0.85 * rim(refl) * step(0.05, n.y), turned(n));
#endif
  float lead = (1.0 + 0.16 * stage(0.86)) * uLead.z;
  float cut = (1.15 * spec + 0.65 * wide + 1.2 * sun) * (1.0 + 0.5 * relief) * lead;
  v = max(v * lead, 0.0);
  /* Thin lines cover part of a pixel, so some of the mix belongs after the tone curve. */
  float plate = develop(v);
  float c = mix(develop(mix(v, cut, line)), mix(plate, develop(cut), line), 0.42);
  float along = 0.5 + 0.5 * cos(atan(vPos.z, vPos.x) - uBand.x);
  c = mix(plate, c, 1.0 + uBand.y * (0.95 * pow(along, 6.0) - 0.5));
  gl_FragColor = vec4(tint(c), 1.0);
}`,glass:`
void main() {
  vec3 n = normalize(vNormal);
#ifdef INNER
  n = -n;
#endif
  float facing = max(dot(n, uView), 0.25);
  float fresnel = 0.036 + 0.964 * pow(1.0 - facing, 5.0);
  vec3 refl = reflect(-uView, n);
  float spec = room(vPos, refl, 0.05) * fresnel;
  float v, a;
#ifdef EDGE
  float h = clamp(vPos.y - uGap, -0.0325, 0.0325) / 0.0325;
  float wide = room(vPos, normalize(n + vec3(0.0, 0.3, 0.0)), 1.0);
#ifdef INNER
  a = 0.35;
  v = 0.05 * wide + 0.004;
#else
  float seen = turned(n);
  a = mix(0.17, 0.72, seen);
  v = 0.012 + 0.17 * wide + 0.05 * h * h + spec * 2.0 + 0.55 * rim(refl) * step(0.05, n.y);
  v *= mix(0.06, 1.0, seen);
#endif
#else
  vec3 p = lamp(vPos);
  float run = p.x + 0.5 * (p.z - (4.2 - p.y) * length(refl.xz) / refl.y + 6.2);
  float sheet = smoothstep(-0.025, 0.025, -0.42 - run) * exp((run + 0.42) * 1.1);
  a = 0.17;
  v = 0.0015 + spec * 0.09 + sheet * fresnel * 0.62;
#endif
  v *= (1.0 + 0.16 * stage(0.5)) * uLead.y;
  float c = develop(v);
  gl_FragColor = vec4(tint(c), clamp(a + c * 0.6, 0.0, 1.0));
}`};function T(e,t,r={}){let i=e===`glass`;return new n({uniforms:t,defines:r,vertexShader:S,fragmentShader:C+w[e],side:+(`INNER`in r),transparent:i,depthWrite:!i,premultipliedAlpha:!0,...i&&{blending:5,blendEquation:100,blendSrc:201,blendDst:205}})}var E=Math.PI/180,D={lead:[1,1,1],band:[0,0]};async function O(e,n){let r=await new c().loadAsync(n);r.colorSpace=``,r.flipY=!1,r.minFilter=s;let l;try{l=new d({canvas:e,alpha:!0,antialias:!0,premultipliedAlpha:!0})}catch(e){throw r.dispose(),e}l.outputColorSpace=u,l.toneMapping=0,l.setClearColor(0,0),r.anisotropy=Math.min(8,l.capabilities.getMaxAnisotropy());let p={uView:{value:new i},uTurn:{value:new o},uGap:{value:0},uStage:{value:0},uLead:{value:new i(1,1,1)},uBand:{value:new o},uMask:{value:r}},m=new f,h=new a(-1,1,1,-1,.1,12),g=x(),v=x({aperture:!0}),y=(e,n,r={})=>{let i=new t(e===`engraving`?v:g,[T(e,p,r),T(e,p,{...r,EDGE:``})]);return i.renderOrder=n,i.frustumCulled=!1,m.add(i),i},b=y(`graphite`,0),S=y(`engraving`,1),C=y(`glass`,2,{INNER:``}),w=y(`glass`,3),O=``;return{renderer:l,resize(e,t){O!==(O=`${e},${t}`)&&(l.setPixelRatio(t),l.setSize(e,e,!1))},draw(e,t,n={yaw:0,pitch:0},r=D){let i=(e.theta+n.yaw)*E,a=(e.phi+n.pitch)*E,o=p.uView.value;o.set(Math.sin(i)*Math.cos(a),Math.sin(a),Math.cos(i)*Math.cos(a)),p.uTurn.value.set(Math.cos(i),Math.sin(i)),p.uGap.value=e.gap,p.uStage.value=t,p.uLead.value.set(...r.lead),p.uBand.value.set(...r.band),b.position.y=-e.gap,w.position.y=C.position.y=e.gap;let s=.5/e.scale;return h.left=h.bottom=-s,h.right=h.top=s,h.position.copy(o).multiplyScalar(6),h.lookAt(0,0,0),h.updateProjectionMatrix(),l.render(m,h),!l.getContext().isContextLost()},anchors:(e,t,n)=>_(e,{...t,theta:t.theta+n.yaw,phi:t.phi+n.pitch}),dispose(){for(let e of[b,S,C,w])for(let t of e.material)t.dispose();g.dispose(),v.dispose(),r.dispose(),l.dispose(),l.getContext().isContextLost()||l.forceContextLoss()}}}export{O as createStage};