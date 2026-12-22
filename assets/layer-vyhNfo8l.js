import{a as e,d as t}from"./index-CTKBuLPG.js";import{_ as n,g as r,h as i,i as a,l as o,m as s,n as c,r as l,t as u,u as d}from"./three.module-YZxq1TIX.js";var f=e=>e.toFixed(3),p=([e,t])=>`vec2(${f(e)}, ${f(t)})`,{head:m,hub:h,limbs:g}=t,_=`
#define BOXES 24
uniform vec4 uBox[BOXES];
uniform int uCount;
/* The mark's place in the window: middle, pixels per unit, and the point of the mark found there. */
uniform vec4 uNear;
uniform vec4 uEnd;
uniform vec2 uPitch;
uniform vec2 uSway;
uniform float uSplit;
uniform float uTime;

float limb(vec2 p, vec2 tip) {
  vec2 a = p - ${p(h)}, b = tip - ${p(h)};
  return length(a - b * clamp(dot(a, b) / dot(b, b), 0.0, 1.0));
}

float ring(vec2 p) {
  const vec2 r = vec2(${f(m.rx)}, ${f(m.ry)});
  p -= ${p(m.at)};
  float k = length(p / r);
  float d = k * (k - 1.0) / max(length(p / (r * r)), 1e-4);
  return k < 1.0 ? min(-d, r.x) : d;
}

/* Distance to the lines of the mark. Close by the figure is exact; further out the joins round off like the foot of a hill. */
float mark(vec2 p) {
  float d[5] = float[](ring(p)${g.map(([,e])=>`, limb(p, ${p(e)})`).join(``)});
  float least = min(min(min(d[0], d[1]), min(d[2], d[3])), d[4]);
  float k = mix(1.5, 46.0, smoothstep(${f(13)}, 130.0, least));
  float sum = 0.0;
  for (int i = 0; i < 5; i++) sum += exp((least - d[i]) / k);
  return least - k * log(sum);
}

/* Where a point of the window falls on the mark, and how the ground sways on the way there. */
float field(vec2 p) {
  bool end = p.y > uSplit;
  vec4 at = end ? uEnd : uNear;
  float sway = end ? uSway.y : uSway.x;
  vec2 q = p / 400.0;
  p += sway * 46.0 * vec2(
    sin(q.y * 1.7 + q.x * 0.6 + 0.12 * uTime) + 0.4 * sin(q.x * 2.9 - q.y * 1.3 + 1.7),
    sin(q.x * 1.3 - q.y * 0.8 + 0.9 - 0.10 * uTime) + 0.5 * sin(q.x * 2.3 + q.y * 2.6 + 0.08 * uTime)
  );
  return mark((p - at.xy) / at.z + vec2(131.0, at.w)) * at.z / (end ? uPitch.y : uPitch.x) + 0.5;
}
`,v=`
${_}
flat varying vec4 vLevel[BOXES / 4];
void main() {
  for (int i = 0; i < BOXES; i++) vLevel[i / 4][i % 4] = i < uCount ? field(uBox[i].xy) : 0.0;
  gl_Position = vec4(position, 1.0);
}`,y=`
${_}
uniform vec2 uSize;
uniform float uRatio;
uniform vec3 uRooms;
uniform float uView;
uniform float uEnter;
uniform vec2 uGather;
uniform vec3 uPress;
flat varying vec4 vLevel[BOXES / 4];

const vec2 LIGHT = vec2(0.53, 0.85);

float roundBox(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}

/* Present beside About, absent beside the code, faint around Work and whole at the end. */
float amount(float y) {
  float about = smoothstep(uRooms.x - 0.1 * uView, uRooms.x + 0.3 * uView, y) * (1.0 - smoothstep(uRooms.y - 0.3 * uView, uRooms.y, y));
  float work = smoothstep(uRooms.z, uRooms.z + 0.35 * uView, y);
  return uEnter * about + 0.6 * work;
}

void main() {
  vec2 p = gl_FragCoord.xy / uRatio;
  p.y = uSize.y - p.y;
  float present = amount(p.y);
  /* Decided for whole pixel blocks, which share their derivatives. */
  float block = uSize.y - 2.0 * floor(gl_FragCoord.y / 2.0) / uRatio;
  if (amount(block) + amount(block - 2.0 / uRatio) <= 0.0) { gl_FragColor = vec4(0.0); return; }

  vec2 away = p - uPress.xy;
  float h = field(p - away * uPress.z * exp(-dot(away, away) / 26000.0));

  float room = 1.0;
  for (int i = 0; i < BOXES; i++) {
    if (i >= uCount) break;
    vec2 at = p - uBox[i].xy, b = uBox[i].zw;
    float r = min(min(b.x, b.y), 90.0);
    float d = roundBox(at, b + 0.3 * r + 8.0, 1.3 * r + 8.0);
    float near = clamp(1.0 - d / (120.0 + r), 0.0, 1.0);
    h = mix(h, vLevel[i / 4][i % 4], near * near * near);
    room *= smoothstep(8.0, min(64.0, 24.0 + b.y), roundBox(at, b + 8.0, 8.0));
  }
  vec2 slope = vec2(dFdx(h), -dFdy(h)) * uRatio;
  float g = max(length(slope), 1e-5);
  float level = floor(h + 0.5);

  float wide = 0.45 * uRatio;
  float line = 1.0 - smoothstep(max(wide - 0.8, 0.0), wide + 0.8, abs(h - level) / g * uRatio);
  line *= 1.0 - smoothstep(0.17, 0.32, g);

  float catches = abs(dot(slope / g, LIGHT));
  float tone = mix(0.09, 0.19, catches * catches) * (0.8 + 0.35 * sin(level * 0.33));

  float gather = p.y > uSplit ? uGather.y : uGather.x;
  float form = h < ${f(4)} + 0.5 ? 0.27 : 0.10 * exp(-0.2 * (h - ${f(4)}));
  form *= smoothstep(0.3, 0.75, g * uPitch.y);
  tone = mix(present * tone, form, gather);

  float a = min(line * tone, mix(0.21, 0.27, gather)) * room;
  gl_FragColor = vec4(vec3(0.93, 0.95, 0.98) * a, a);
}`,b={alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,powerPreference:`low-power`,failIfMajorPerformanceCaveat:!0};function x(e,t){let f={...b,preserveDrawingBuffer:t},p=e.getContext(`webgl2`,f);if(!p)return null;let m=new u({canvas:e,context:p,...f});m.outputColorSpace=o,m.setClearColor(0,0);let h={uBox:{value:Array.from({length:24},()=>new n)},uCount:{value:0},uSize:{value:new i(1,1)},uRatio:{value:1},uView:{value:1},uNear:{value:new n},uEnd:{value:new n},uPitch:{value:new i(16,16)},uSway:{value:new i},uGather:{value:new i},uSplit:{value:0},uRooms:{value:new r},uEnter:{value:1},uTime:{value:0},uPress:{value:new r}},g=new s({uniforms:h,vertexShader:v,fragmentShader:y,blending:0,depthTest:!1,depthWrite:!1}),_=new l;_.setAttribute(`position`,new c(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));let x=new d(_,g);x.frustumCulled=!1;let S=new a;return{uniforms:h,resize(e,t,n){m.setPixelRatio(n),m.setSize(e,t,!1),h.uSize.value.set(e,t),h.uRatio.value=n},ready:async()=>{p.getExtension(`KHR_parallel_shader_compile`)&&await m.compileAsync(x,S)},draw:()=>m.render(x,S),dispose(){_.dispose(),g.dispose(),m.dispose(),p.isContextLost()||m.forceContextLoss()}}}var S=`[data-calm]`;function C(e){let t={left:1/0,top:1/0,right:-1/0,bottom:-1/0},n=document.createRange(),r=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);for(;r.nextNode();)if(!r.currentNode.parentElement.closest(`.glass`)){n.selectNodeContents(r.currentNode);for(let e of n.getClientRects())e.width<2||(t.left=Math.min(t.left,e.left),t.top=Math.min(t.top,e.top),t.right=Math.max(t.right,e.right),t.bottom=Math.max(t.bottom,e.bottom))}return t.right>t.left?t:null}function w(e){for(;e&&e!==document.body;e=e.parentElement)if(/sticky|fixed/.test(getComputedStyle(e).position))return e;return null}function T(e){let t=scrollY,n=e=>document.querySelector(e)?.getBoundingClientRect(),r=[...document.querySelectorAll(S)],i=[];for(let n of r){if(r.some(e=>e!==n&&e.contains(n)))continue;let a=C(n);if(!a)continue;let o={x:(a.left+a.right)/2,y:(a.top+a.bottom)/2,w:(a.right-a.left)/2,h:(a.bottom-a.top)/2},s=w(n);if(s&&e){let[e,t]=[s.getBoundingClientRect(),s.parentElement.getBoundingClientRect()],n=Math.max(0,t.height-e.height)/2;o.y+=t.top-e.top+n,o.h+=n}if(s&&!e){let e=n.getBoundingClientRect().top;i.push({at:()=>({...o,y:o.y+n.getBoundingClientRect().top-e})})}else i.push({at:e=>({...o,y:o.y+t-e})})}let a=document.body.getBoundingClientRect().height,o=e=>{let r=n(e);return r&&r.top+t},s=o(`.site-footer`)??a,c=o(`#work`)??s,l=o(`#about`)??innerHeight,u=n(`[data-gather]`);return{boxes:i,height:a,hero:n(`.hero`)?.height??innerHeight,about:l,code:o(`#languages`)??o(`#practice`)??c,work:c,figure:u?.height?{x:u.left+u.width/2,y:u.top+u.height/2+t,size:Math.min(u.height,u.width*1.3)}:{x:innerWidth*(innerWidth<768?.5:.3),y:a-.38*innerHeight,size:Math.min(.62*innerHeight,.9*innerWidth)}}}var E=3400,D=[1,.75,.55],O=16,k=7.5,A=250,j=350,M=129,N=6e6,P=e=>Math.min(1,Math.max(0,e));function F(t,n){let r=matchMedia(`(hover: hover) and (pointer: fine)`),i,a=null,o,s=!0,c=0,l=0,u=!1,d=!1,f=!1,p=0,m=0,h=0,g=NaN,_=0,v=0,y=0,b=0,S=0,C={x:0,y:0,at:-1e4},w={x:0,y:0,force:0};function F(){t.style.height=n?`${o.height}px`:``;let[e,i]=[t.clientWidth,t.clientHeight],s=n?Math.min(1.5,Math.sqrt(N/(e*i))):innerWidth<768||!r.matches?1.25:1.5,c=Math.min(devicePixelRatio||1,s)*D[_];(e!==y||i!==b||c!==S)&&([y,b,S]=[e,i,c],a.resize(e,i,c))}function I(e,t){let r=a.uniforms,i=n?innerHeight:b,{about:s,code:c,work:l,figure:u,hero:d}=o,f=0;for(let t of o.boxes){let{x:n,y:i,w:a,h:o}=t.at(e);f===24||i+o<-300||i-o>b+300||r.uBox.value[f++].set(n,i,a,o)}r.uCount.value=f,r.uView.value=i,r.uRooms.value.set(s-e,c-e,l-e),r.uEnter.value=n?1:P(1.6*t/d);let p=u.size/A,m=13*p/3.5,h=o.height-i,g=.35*(s-t)+.5*i,_=t=>{let n=t*t*(3-2*t),r=k*(p/k)**n,i=(r-p)/(k-p);return{at:[y*.5+(u.x-y*.5)*n,g+(u.y-e-g)*n,r,M+221*i],pitch:O+(m-O)*n,t:n}},v=_(n?1:P((t-h)/(.9*i)+1)),x=n?_(0):v;return n&&(x.at=[y*.5,s+.5*i,k,j]),r.uNear.value.set(...x.at),r.uEnd.value.set(...v.at),r.uPitch.value.set(x.pitch,v.pitch),r.uSway.value.set(1-x.t,1-v.t),r.uGather.value.set(x.t**2,v.t**2),r.uSplit.value=l-e,n||e+b>s-.1*i&&e<c&&t>0||e+b>l}function L(e){e>250||(v=e>26?v+1:Math.max(0,v-.5))<14||_===D.length-1||(_++,v=0)}function R(e){if(c=0,!a)return;let r=p?e-p:16;if(p&&r<12)return z();s&&(o=T(n)),s=!1,F();let l=n?0:scrollY,u=a.uniforms,f=!1;if(!n){m||=e;let t=1-Math.exp(-r/130),n=P(1-(e-m)/E);h+=r/1e3*n*n,f=n>0,g=Math.abs(l-g)>.5?g+(l-g)*t:l,f||=g!==l;let i=P(1-(e-C.at)/1600);w.x+=(C.x-w.x)*t,w.y+=(C.y-w.y)*t,w.force+=(i*i-w.force)*t,u.uTime.value=h,u.uPress.value.set(w.x,w.y,.5*w.force)}let _=I(l,n?0:g);(_||d)&&(a.draw(),i.dispatchEvent(new Event(`drawn`)),t.dataset.drawn=``),d=_,_||(g=l),(f&&=_)&&L(r),p=f?e:0,f&&z()}function z(){!c&&f&&!document.hidden&&(c=requestAnimationFrame(R))}let B=()=>{c||(s=!0),m=performance.now(),z()},V=()=>{s=!0,z()},H=()=>{p=0,document.hidden?(cancelAnimationFrame(c),c=0):V()},U=e=>{e.pointerType!==`touch`&&r.matches&&(w.force<.02&&Object.assign(w,{x:e.clientX,y:e.clientY}),Object.assign(C,{x:e.clientX,y:e.clientY,at:performance.now()}),B())};function W(){if(i=document.createElement(`canvas`),!(a=x(i,!e())))return;y=0,i.addEventListener(`webglcontextlost`,K),t.append(i);let n=a,r=()=>{a===n&&(f=d=!0,V())};n.ready().then(r,r)}function G(){cancelAnimationFrame(c),c=0,delete t.dataset.drawn,i.removeEventListener(`webglcontextlost`,K),i.remove(),a?.dispose(),a=null,f=!1}function K(){G(),u||(u=!0,l=window.setTimeout(W,1200))}t.toggleAttribute(`data-still`,n);let q=new ResizeObserver(V);return q.observe(t),q.observe(document.body),document.fonts.addEventListener(`loadingdone`,V),document.addEventListener(`visibilitychange`,H),addEventListener(`pageshow`,H),n||(addEventListener(`scroll`,B,{passive:!0}),addEventListener(`pointermove`,U,{passive:!0})),W(),()=>{clearTimeout(l),q.disconnect(),document.fonts.removeEventListener(`loadingdone`,V),document.removeEventListener(`visibilitychange`,H),removeEventListener(`pageshow`,H),removeEventListener(`scroll`,B),removeEventListener(`pointermove`,U),G(),t.removeAttribute(`data-still`),t.style.height=``}}export{F as mountLayer};