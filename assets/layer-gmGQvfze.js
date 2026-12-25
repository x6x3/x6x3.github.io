import{v as e}from"./index-DC8gabTe.js";import{t}from"./cast-Bzk4USVr.js";import{M as n,N as r,O as i,P as a,_ as o,a as s,h as c,j as l,n as u,o as d,s as f,v as p,y as m}from"./three.module-a8s0UiSy.js";var h=8,g=230,_=e=>e.toFixed(3),v=([e,t])=>`vec2(${_(e)}, ${_(t)})`,{head:y,hub:b,limb:x}=e,S=`
#define BOXS 24
#define SEGS 48
uniform vec4 uBox[BOXS];
uniform int uCnt;

uniform vec4 uNr;
uniform vec4 uEnd;
uniform vec2 uPtc;
uniform vec2 uSwy;
uniform float uSpl;
uniform float uTm;
uniform vec2 uSz;
uniform vec3 eye;
uniform mat3 spin;
uniform float rise;
uniform float land;
uniform float slew;
uniform int uNum;
uniform vec4 uMid;

#ifdef LAND
#define END(y) true
#else
#define END(y) ((y) > uSpl)
#endif

float limb(vec2 p, vec2 tip) {
  vec2 a = p - ${v(b)}, b = tip - ${v(b)};
  return length(a - b * clamp(dot(a, b) / dot(b, b), 0.0, 1.0));
}

float ring(vec2 p) {
  const vec2 r = vec2(${_(y.rx)}, ${_(y.ry)});
  p -= ${v(y.at)};
  float k = length(p / r);
  float d = k * abs(k - 1.0) / max(length(p / (r * r)), 1e-4);
  float oval = r.x * (1.0 - k);
  return k < 1.0 ? mix(d, oval, smoothstep(4.0, 15.0, oval)) : d;
}

float mark(vec2 p) {
  float d[5] = float[](ring(p)${x.map(([,e])=>`, limb(p, ${v(e)})`).join(``)});
  float lst = min(min(min(d[0], d[1]), min(d[2], d[3])), d[4]);
  float sum = 0.0;
  for (int i = 0; i < 5; i++) { float q = d[i] * d[i] + 1.0; sum += 1.0 / (q * q); }
  float k = mix(1.5, 46.0, smoothstep(${_(13)}, 130.0, 1.0 / sqrt(sqrt(sum))));
  sum = 0.0;
  for (int i = 0; i < 5; i++) sum += exp((lst - d[i]) / k);
  return lst - k * log(sum);
}

float fld(vec2 p) {
  bool end = END(p.y);
  vec4 at = end ? uEnd : uNr;
  float sway = end ? uSwy.y : uSwy.x;
  if (!end) {
    vec2 far = p - eye.xy;
    far.y *= eye.z / (eye.z * cos(slew) + far.y * sin(slew));
    p = eye.xy + vec2(far.x * (1.0 - far.y * sin(slew) / eye.z), far.y);
  }
  vec2 q = p / 400.0;
  p += sway * 46.0 * vec2(
    sin(q.y * 1.7 + q.x * 0.6 + 0.12 * uTm) + 0.4 * sin(q.x * 2.9 - q.y * 1.3 + 1.7),
    sin(q.x * 1.3 - q.y * 0.8 + 0.9 - 0.10 * uTm) + 0.5 * sin(q.x * 2.3 + q.y * 2.6 + 0.08 * uTm)
  );
  return mark((p - at.xy) / at.z + vec2(131.0, at.w)) * at.z / (end ? uPtc.y : uPtc.x) + 0.5;
}
`,C=`
float hill(float d) {
  return ${_(50)} * exp(-(sqrt(d * d + 49.0) - 7.0) / ${_(24)});
}
`,w=`
${S}
${C}
#ifdef LAND
varying vec2 flt;
varying vec3 spot;

void main() {
  vec2 p = uEnd.xy + (position.xy - vec2(131.0, uEnd.w)) * uEnd.z;
  float d = (fld(p) - 0.5) * uPtc.y / uEnd.z;
  flt = p;
  spot = spin * vec3(p - uEnd.xy, rise * uEnd.z * hill(d)) + vec3(uEnd.xy - eye.xy, 0.0);
  float w = eye.z - spot.z, a = 0.04 * eye.z, b = 40.0 * eye.z;
  gl_Position = vec4(
    (2.0 * eye.x / uSz.x - 1.0) * w + 2.0 * spot.x * eye.z / uSz.x,
    (1.0 - 2.0 * eye.y / uSz.y) * w - 2.0 * spot.y * eye.z / uSz.y,
    ((b + a) * w - 2.0 * a * b) / (b - a),
    w
  );
}
#else
flat varying vec4 vlv[BOXS / 4];
flat varying float core;
void main() {
  core = uNum > 0 ? fld(uMid.xy) : 0.0;
  for (int i = 0; i < BOXS; i++) vlv[i / 4][i % 4] = i < uCnt ? fld(uBox[i].xy) : 0.0;
  gl_Position = vec4(position, 1.0);
}
#endif`,T=`
${S}
${C}
uniform float uRt;
uniform vec3 uRms;
uniform float uVw;
uniform float uEnt;
uniform vec2 uGth;
uniform vec3 uPrs;

uniform float calm;
uniform sampler2D uMap;
uniform vec2 uGrd;
uniform vec4 uSeg[SEGS];
uniform float uWt[SEGS];
#ifdef LAND
varying vec2 flt;
varying vec3 spot;
#else
flat varying vec4 vlv[BOXS / 4];
flat varying float core;

float tap(vec2 at) {
  return dot(texture2D(uMap, at / uGrd).rg, vec2(1024.0, 4.0));
}

float rim(vec2 p) {
  p = vec2(p.x, uSz.y - p.y) / ${_(h)} + ${_(2.5)};
  vec2 f = fract(p), i = p - f + 0.5;
  vec2 a = f * f, b = a * f;
  vec2 w0 = (1.0 - 3.0 * f + 3.0 * a - b) / 6.0, w1 = (4.0 - 6.0 * a + 3.0 * b) / 6.0, w3 = b / 6.0;
  vec2 w2 = 1.0 - w0 - w1 - w3;
  vec2 g0 = w0 + w1, g1 = w2 + w3;
  vec2 lo = i - 1.0 + w1 / g0, hi = i + 1.0 + w3 / g1;
  return mix(
    mix(tap(hi), tap(vec2(lo.x, hi.y)), g0.x),
    mix(tap(vec2(hi.x, lo.y)), tap(lo), g0.x), g0.y);
}
#endif

const vec2 LIT = vec2(0.53, 0.85);

float rnbx(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}

float amt(float y) {
  float abt = smoothstep(uRms.x - 0.1 * uVw, uRms.x + 0.3 * uVw, y) * (1.0 - smoothstep(uRms.y - 0.3 * uVw, uRms.y, y));
  float work = smoothstep(uRms.z, uRms.z + 0.35 * uVw, y);
  return uEnt * abt + 0.6 * work;
}

void main() {
  vec2 px = gl_FragCoord.xy / uRt;
  px.y = uSz.y - px.y;
  float prsn = amt(px.y);
#ifdef LAND
  vec2 p = flt;
  float deep = eye.z / (eye.z - spot.z);
  float haze = smoothstep(0.42, 1.05, deep) * (1.0 - smoothstep(190.0, 420.0, length((p - uEnd.xy) / uEnd.z + vec2(3.0, uEnd.w - 140.0))));
  if (land >= 1.0 && haze <= 0.0) { gl_FragColor = vec4(0.0); return; }
#else
  vec2 p = px;

  float blk = uSz.y - 2.0 * floor(gl_FragCoord.y / 2.0) / uRt;
  if (amt(blk) + amt(blk - 2.0 / uRt) <= 0.0) { gl_FragColor = vec4(0.0); return; }
#endif

  bool end = END(p.y);
  float gthr = end ? uGth.y : uGth.x;
  vec2 away = px - uPrs.xy;
  float h = fld(p - away * uPrs.z * exp(-dot(away, away) / 26000.0));

  float room = 1.0;
  for (int i = 0; i < BOXS; i++) {
    if (i >= uCnt) break;
    vec2 at = px - uBox[i].xy, b = uBox[i].zw, out_ = abs(at) - b;
    float r = min(min(b.x, b.y), 90.0);
    if (max(out_.x, out_.y) > 128.0 + 1.3 * r) continue;
#ifndef LAND
    float d = rnbx(at, b + 0.3 * r + 8.0, 1.3 * r + 8.0);
    float near = clamp(1.0 - d / (120.0 + r), 0.0, 1.0);
    h = mix(h, vlv[i / 4][i % 4], near * near * near * (1.0 - gthr) * (end ? calm : 1.0));
#endif
    room *= smoothstep(8.0, min(64.0, 24.0 + b.y), rnbx(at, b + 8.0, 8.0));
  }
#ifndef LAND
  if (uNum > 0) {
    float d = rim(px), far = uMid.z;
    float hug = 1.0 - smoothstep(0.2 * far, far, d);
    vec2 q = (px - uMid.xy) / far;
    d += far * 0.06 * smoothstep(0.04, 0.5, d / far) * (sin(q.x * 3.1 + q.y * 1.3 + 0.8) + sin(q.y * 4.3 - q.x * 1.9) + 0.7 * sin(q.x * 6.1 + q.y * 2.7 + 2.0));
    h = mix(h, core + d / uPtc.y, hug * calm);
    float dark = rim(px - vec2(0.08, 0.12) * far);
    float deep = 1e4, seen = uWt[uNum - 1];
    for (int i = uNum - 4; i < uNum; i++) {
      vec2 e = uSeg[i].zw - uSeg[i].xy, a = px - uSeg[i].xy;
      deep = min(deep, (e.x * a.y - e.y * a.x) / length(e));
    }
    room *= 1.0 - smoothstep(-2.0, 26.0, deep) * smoothstep(0.0, 0.02, seen);
    room *= smoothstep(-0.02, 0.15, d / far) * mix(1.0, smoothstep(0.0, 0.3, dark / far), 0.8);
  }
#endif
  vec2 slp = vec2(dFdx(h), -dFdy(h)) * uRt;
  float g = max(length(slp), 1e-5);
  float lvl = floor(h + 0.5);

  float wide = 0.45 * uRt;
  float line = 1.0 - smoothstep(max(wide - 0.8, 0.0), wide + 0.8, abs(h - lvl) / g * uRt);
  line *= (1.0 - smoothstep(0.17, 0.32, g)) * step(0.5, lvl);

  float ctch = abs(dot(slp / g, LIT));
  float tone = mix(0.09, 0.19, ctch * ctch) * (0.8 + 0.35 * sin(lvl * 0.33));

  float inn = ${_(4)} + 0.5, turn = lvl - 1.0;
  vec2 q = (p - (end ? uEnd : uNr).xy) / (end ? uEnd : uNr).z + vec2(131.0, (end ? uEnd : uNr).w);
  vec2 hrt = h > inn ? vec2(128.0, 140.0) : ring(q) < ${_(14)} || length((q - ${v(y.at)}) / vec2(${_(y.rx)}, ${_(y.ry)})) < 1.0 ? ${v(y.at)} : ${v(b)};
  float arnd = atan(q.x - hrt.x, q.y - hrt.y) / 6.2832 + 0.5;
  float late = 0.055 * min(turn, 9.0), pen = smoothstep(late, late + 0.4, sqrt(gthr));
  float form = h < inn ? 0.25 * (0.72 + 0.5 * ctch * ctch) : 0.105 * exp(-0.2 * (h - ${_(4)}));
  form *= smoothstep(0.02, 0.85, g * (end ? uPtc.y : uPtc.x)) * smoothstep(arnd, arnd + 0.16, pen * 1.16);
  tone = prsn * tone * (1.0 - smoothstep(0.1, 0.85, gthr)) + form;

  float a = min(line * tone, mix(0.21, 0.3, gthr)) * room;
#ifdef LAND
  float d = (h - 0.5) * uPtc.y / uEnd.z;
  vec2 ax = dFdx(flt), ay = dFdy(flt), by = vec2(dFdx(h), dFdy(h));
  vec2 fall = vec2(by.x * ay.y - by.y * ax.y, by.y * ax.x - by.x * ay.x) / (ax.x * ay.y - ax.y * ay.x);
  fall *= uPtc.y * rise * hill(d) * d / (sqrt(d * d + 49.0) * ${_(24)});
  vec3 up = spin * normalize(vec3(fall, 1.0));
  float lit = clamp(dot(up, vec3(-0.62, -0.62, 0.48)), 0.0, 1.0);
  float face = dot(up, normalize(vec3(0.0, 0.0, eye.z) - spot));
  float high = exp(-max(d, 0.0) / ${_(24)});
  float fine = clamp(deep, 0.35, 1.5) * mix(0.75, 1.35, lit) * wide;
  float ink = 1.0 - smoothstep(max(fine - 0.8, 0.0), fine + 0.8, abs(h - lvl) / g * uRt);
  ink *= (1.0 - smoothstep(0.24, 0.5, g)) * step(0.5, lvl) * min(1.0, fine / 0.5) * smoothstep(0.06, 0.26, face);
  float shd = mix(0.12, 0.62, lit * high) + 0.06 * high;
  a = mix(a, ink * shd * haze * room, land);
#endif
  gl_FragColor = vec4(vec3(0.93, 0.95, 0.98) * a, a);
}`,E=`
uniform vec4 uSeg[48];
uniform float uWt[48];
uniform int uNum;
uniform vec2 uSz;

void main() {
  vec2 p = (gl_FragCoord.xy - ${_(3)}) * ${_(h)};
  p.y = uSz.y - p.y;
  float sum = 0.0;
  for (int i = 0; i < 48; i++) {
    if (i >= uNum) break;
    vec2 u = p - uSeg[i].xy, v = p - uSeg[i].zw;
    float a = length(u), b = length(v);
    sum += uWt[i] * distance(u, v) * (a + b) / max(a * b * (a * b + dot(u, v)), 1e-3);
  }
  float d = clamp(sqrt(2.0 / max(sum, 1e-9)) / 1024.0, 0.0, 0.9999) * 255.0;
  gl_FragColor = vec4(floor(d) / 255.0, fract(d), 0.0, 1.0);
}`,D={alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!0,stencil:!1,powerPreference:`low-power`,failIfMajorPerformanceCaveat:!0};function O(){let e=(e,t)=>{let n=2*e/g-1;return t*n+720*n**9},t=new Float32Array(160083),n=new Uint32Array(317400);for(let n=0,r=0;n<231;n++)for(let i=0;i<231;i++,r+=3)t.set([128+e(i,104),140-e(n,134),0],r);for(let e=0,t=0;e<g;e++)for(let r=0;r<g;r++,t+=6){let i=e*231+r;n.set([i,i+1,i+231,i+1,i+231+1,i+231],t)}let r=new d;return r.setAttribute(`position`,new s(t,3)),r.setIndex(new s(n,1)),r}function k(e,t){let g={...D,preserveDrawingBuffer:t},_=e.getContext(`webgl2`,g);if(!_)return null;let v=new u({canvas:e,context:_,...g});v.outputColorSpace=o,v.setClearColor(0,0);let y=new a(1,1,{depthBuffer:!1}),b={uBox:{value:Array.from({length:24},()=>new r)},uCnt:{value:0},uSz:{value:new l(1,1)},uRt:{value:1},uVw:{value:1},uNr:{value:new r},uEnd:{value:new r},uPtc:{value:new l(16,16)},uSwy:{value:new l},uGth:{value:new l},uSpl:{value:0},uRms:{value:new n},uEnt:{value:1},uTm:{value:0},uPrs:{value:new n},uSeg:{value:Array.from({length:48},()=>new r)},uWt:{value:Array(48).fill(0)},uNum:{value:0},uMid:{value:new r},uGrd:{value:new l(1,1)},uMap:{value:y.texture},eye:{value:new n(0,0,1)},spin:{value:new p},rise:{value:0},land:{value:0},slew:{value:0},calm:{value:1}},x=new i({uniforms:b,vertexShader:w,fragmentShader:T,blending:0,depthTest:!1,depthWrite:!1}),S=new i({uniforms:b,vertexShader:w,fragmentShader:T,blending:0,side:2,defines:{LAND:1}}),C=new i({uniforms:b,vertexShader:`void main() { gl_Position = vec4(position, 1.0); }`,fragmentShader:E,blending:0,depthTest:!1,depthWrite:!1}),k=new d;k.setAttribute(`position`,new s(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));let A=new m(k,x);A.frustumCulled=!1;let j=new m(O(),S);j.frustumCulled=!1;let M=new c;M.add(A,j);let N=new f,P=new m(k,C);return P.frustumCulled=!1,{unis:b,fit(e,t,n){v.setPixelRatio(n),v.setSize(e,t,!1),b.uSz.value.set(e,t),b.uRt.value=n,b.uGrd.value.set(Math.ceil(e/h)+6,Math.ceil(t/h)+6),y.setSize(b.uGrd.value.x,b.uGrd.value.y)},rdy:async()=>{_.getExtension(`KHR_parallel_shader_compile`)&&await Promise.all([v.compileAsync(M,N),v.compileAsync(P,N)])},draw(e){A.visible=e,j.visible=!e,e&&b.uNum.value&&(v.setRenderTarget(y),v.render(P,N),v.setRenderTarget(null)),v.render(M,N)},dsps(){k.dispose(),x.dispose(),j.geometry.dispose(),S.dispose(),C.dispose(),y.dispose(),v.dispose(),_.isContextLost()||v.forceContextLoss()}}}var A=`[data-calm]`;function j(e){let t={left:1/0,top:1/0,right:-1/0,bottom:-1/0},n=document.createRange(),r=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);for(;r.nextNode();)if(!r.currentNode.parentElement.closest(`.glass, .sr`)){n.selectNodeContents(r.currentNode);for(let e of n.getClientRects())e.width<2||(t.left=Math.min(t.left,e.left),t.top=Math.min(t.top,e.top),t.right=Math.max(t.right,e.right),t.bottom=Math.max(t.bottom,e.bottom))}return t.right>t.left?t:null}function M(e){for(;e&&e!==document.body;e=e.parentElement)if(/sticky|fixed/.test(getComputedStyle(e).position))return e;return null}function N(e){let t=scrollY,n=e=>document.querySelector(e)?.getBoundingClientRect(),r=[...document.querySelectorAll(A)],i=[];for(let n of r){if(r.some(e=>e!==n&&e.contains(n)))continue;let a=j(n);if(!a)continue;let o={x:(a.left+a.right)/2,y:(a.top+a.bottom)/2,w:(a.right-a.left)/2,h:(a.bottom-a.top)/2},s=M(n);if(s&&e){let[e,t]=[s.getBoundingClientRect(),s.parentElement.getBoundingClientRect()],n=Math.max(0,t.height-e.height)/2;o.y+=t.top-e.top+n,o.h+=n}if(s&&!e){let e=n.getBoundingClientRect().top;i.push({at:()=>({...o,y:o.y+n.getBoundingClientRect().top-e})})}else i.push({at:e=>({...o,y:o.y+t-e})})}let a=document.body.getBoundingClientRect().height,o=e=>{let r=n(e);return r&&r.top+t},s=o(`.site-footer`)??a,c=o(`#work`)??s,l=o(`#about`)??innerHeight,u=n(`[data-gather]`);return{boxs:i,height:a,hero:n(`.hero`)?.height??innerHeight,abt:l,code:o(`#languages`)??o(`#practice`)??c,work:c,fig:u?.height?{x:u.left+u.width/2,y:u.top+u.height/2+t,size:Math.min(u.height,u.width*1.3)}:{x:innerWidth*(innerWidth<768?.5:.3),y:a-.38*innerHeight,size:Math.min(.62*innerHeight,.9*innerWidth)}}}var P=3400,F=[1,.75,.55],I=16,L=7.5,R=250,z=350,B=129,V=6e6,H=46e5,U=1.32,ee=.4,W=Math.PI/180,G=(e,t,n)=>{let r=K((n-e)/(t-e));return r*r*r*(r*(6*r-15)+10)},K=e=>Math.min(1,Math.max(0,e));function q(e,n){let r=matchMedia(`(hover: hover) and (pointer: fine)`),i,a=null,o,s=!0,c=0,l=0,u=!1,d=!1,f=!1,p=0,m=0,h=0,g=NaN,_=0,v=0,y=0,b=0,x=0,S={x:0,y:0,at:-1e4},C={x:0,y:0,frc:0},w={x:0,y:0},T=!0;function E(){e.style.height=n?`${o.height}px`:``;let[t,r]=[e.clientWidth,e.clientHeight],i=n?Math.min(1.5,Math.sqrt(V/(t*r))):Math.max(1.5,Math.min(2,Math.sqrt(H/(t*r)))),s=Math.min(devicePixelRatio||1,i)*F[_];(t!==y||r!==b||s!==x)&&([y,b,x]=[t,r,s],a.fit(t,r,s))}function D(e,r){let i=a.unis,s=n?innerHeight:b,{abt:c,code:l,work:u,fig:d,hero:f}=o,p=0;for(let t of o.boxs){let{x:n,y:r,w:a,h:o}=t.at(e);p===24||r+o<-300||r-o>b+300||i.uBox.value[p++].set(n,r,a,o)}i.uCnt.value=p;let m=t.el?.getBoundingClientRect(),h=m?.width??0,g=Math.min(h*.6,460);if(i.uNum.value=0,m&&!n&&m.bottom>-g&&m.top<b+g){let[e,n]=[(m.left+m.right)/2,(m.top+m.bottom)/2];i.uNum.value=Math.min(48,t.segs.length),i.uMid.value.set(e,n,g,h),t.segs.slice(0,48).forEach(([t,r,a,o,s],c)=>{i.uSeg.value[c].set(e+t*h,n+r*h,e+a*h,n+o*h),i.uWt.value[c]=s})}i.uVw.value=s,i.uRms.value.set(c-e,l-e,u-e),i.uEnt.value=n?1:K(1.6*r/f);let _=d.size/R,v=13*_/3.5,x=o.height-s,S=.35*(c-r)+.5*s,C=K((r-x)/(U*s)+1),E=n?1:G(.12,.86,C),D=Math.min(L,.0057*y,.0024*y+.0025*s),O=D*(_/D)**G(.35,.96,C),k=d.y-e;if(n)i.uNr.value.set(y*.5,c+.5*s,L,z),i.uEnd.value.set(d.x,k,_,B),i.uPtc.value.set(I,v),i.uSwy.value.set(1,0),i.uGth.value.set(0,1);else{let e=Math.max(0,x-U*s-r),t=y*.5+(d.x-y*.5)*G(.3,1,C),n=k-.3*s*G(0,.4,C)*(1-G(.5,.95,C))-.65*e,a=73*G(0,.4,C)*(1-G(.52,.98,C)),o=-32*G(0,.5,C)*(1-G(.48,.98,C)),u=K(a/30),f=(a+1.4*w.y*u)*W,p=(o+2*w.x*u)*W,[m,h,g,_]=[Math.cos(f),Math.sin(f),Math.cos(p),Math.sin(p)];i.spin.value.set(g,-_,0,m*_,m*g,-h,h*_,h*g,m),i.slew.value=ee*Math.sin(1.57*Math.max(-1,Math.min(1,(.5*(c+l)-r)/s-.5))),i.eye.value.set(y/2,s/2,.75*Math.hypot(y,s)),i.rise.value=G(.04,.4,C)*(1-G(.6,.98,C)),i.land.value=K(a/24),i.calm.value=K(e/(.2*s)),T=a<.01,i.uNr.value.set(y*.5,S,L,z),i.uEnd.value.set(t,n,O,B),i.uPtc.value.set(I,I+(v-I)*E),i.uSwy.value.set(1,1-E),i.uGth.value.set(0,E**2)}return i.uSpl.value=u-e,n||e+b>c-.1*s&&e<l&&r>0||e+b>u}function O(e){e>250||(v=e>26?v+1:Math.max(0,v-.5))<14||_===F.length-1||(_++,v=0)}function A(t){if(c=0,!a)return;let r=p?t-p:16;if(p&&r<12)return j();s&&(o=N(n)),s=!1,E();let l=n?0:scrollY,u=a.unis,f=!1;if(!n){m||=t;let e=1-Math.exp(-r/130),n=K(1-(t-m)/P);h+=r/1e3*n*n,f=n>0,g=Math.abs(l-g)>.5?g+(l-g)*e:l,f||=g!==l;let i=K(1-(t-S.at)/1600);C.x+=(S.x-C.x)*e,C.y+=(S.y-C.y)*e,C.frc+=(i*i-C.frc)*e,S.at>0&&(w.x+=(2*S.x/y-1-w.x)*e,w.y+=(2*S.y/b-1-w.y)*e),u.uTm.value=h,u.uPrs.value.set(C.x,C.y,.5*C.frc)}let _=D(l,n?0:g);(_||d)&&(a.draw(T),i.dispatchEvent(new Event(`drawn`)),e.dataset.drawn=``),d=_,_||(g=l),(f&&=_)&&O(r),p=f?t:0,f&&j()}function j(){!c&&f&&!document.hidden&&(c=requestAnimationFrame(A))}let M=()=>{let e=performance.now();!c&&e-m>500&&(s=!0),m=e,j()},q=()=>{s=!0,j()},J=()=>{p=0,document.hidden?(cancelAnimationFrame(c),c=0):q()},Y=e=>{e.pointerType!==`touch`&&r.matches&&(C.frc<.02&&Object.assign(C,{x:e.clientX,y:e.clientY}),Object.assign(S,{x:e.clientX,y:e.clientY,at:performance.now()}),M())};function X(){if(i=document.createElement(`canvas`),!(a=k(i,!0)))return;y=0,i.addEventListener(`webglcontextlost`,Q),e.append(i);let t=a,n=()=>{a===t&&(f=d=!0,q())};t.rdy().then(n,n)}function Z(){cancelAnimationFrame(c),c=0,delete e.dataset.drawn,i.removeEventListener(`webglcontextlost`,Q),i.remove(),a?.dsps(),a=null,f=!1}function Q(){Z(),u||(u=!0,l=window.setTimeout(X,1200))}e.toggleAttribute(`data-still`,n);let $=new ResizeObserver(q);return $.observe(e),$.observe(document.body),document.fonts.addEventListener(`loadingdone`,q),document.addEventListener(`visibilitychange`,J),addEventListener(`pageshow`,J),n||(addEventListener(`scroll`,M,{passive:!0}),addEventListener(`pointermove`,Y,{passive:!0})),X(),()=>{clearTimeout(l),$.disconnect(),document.fonts.removeEventListener(`loadingdone`,q),document.removeEventListener(`visibilitychange`,J),removeEventListener(`pageshow`,J),removeEventListener(`scroll`,M),removeEventListener(`pointermove`,Y),Z(),e.removeAttribute(`data-still`),e.style.height=``}}export{q as mntl};