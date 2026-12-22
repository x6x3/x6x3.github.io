import{c as e,d as t,g as n,h as r,i,m as a,n as o,r as s,s as c,t as l}from"./three.module-DtImNJz9.js";var u=`
#define BOXES 24
uniform vec4 uBox[BOXES];
uniform int uCount;
uniform vec2 uSize;
uniform vec3 uHero;
uniform vec4 uClose;
uniform float uTurns;
uniform vec3 uMarks;
uniform vec3 uBand;
uniform float uFocus;
uniform float uSpread;
uniform float uShift;
uniform vec2 uEdges;
uniform float uTime;

/* x: strata, y: parted layers, z: closing form. The hero rings are what remains. */
vec3 chapters(float y) {
  float at = mix(uFocus, y, uSpread);
  return smoothstep(uMarks - uBand, uMarks + uBand, vec3(at));
}

/* The engraving's outline: three folds and six ripples that turn and flatten with distance. */
float ring(vec2 q, float turn, float ripple) {
  float r = length(q) + 1e-4;
  vec2 c = q / r;
  vec2 c2 = vec2(c.x * c.x - c.y * c.y, 2.0 * c.x * c.y);
  vec2 c3 = vec2(c2.x * c.x - c2.y * c.y, c2.x * c.y + c2.y * c.x);
  vec2 c6 = vec2(c3.x * c3.x - c3.y * c3.y, 2.0 * c3.x * c3.y);
  float a = turn * r + 0.20 * uTime;
  float b = 0.8 - 1.6 * turn * r - 0.14 * uTime;
  float fold = 0.19 * (c3.y * cos(a) + c3.x * sin(a)) + ripple * (c6.x * cos(b) - c6.y * sin(b));
  return r * (1.0 + fold * 1.5 / (0.6 + r));
}

vec2 plane(vec2 p, vec3 at) { return (p - at.xy) / (at.z * vec2(1.0, 0.61)); }

float strata(vec2 p, float part) {
  float y = p.y + uShift;
  vec2 past = smoothstep(uEdges - 50.0, uEdges + 50.0, p.yy);
  float x = (p.x - part * 210.0 * (past.x + past.y - 1.0)) / 400.0;
  y /= 400.0;
  float w = 0.115 * sin(x * 0.95 + y * 0.5 + 0.9 + 0.10 * uTime);
  w += 0.075 * sin(y * 4.4 + x * 0.55 - 0.12 * uTime);
  w += 0.030 * sin(x * 2.3 - y * 2.6 + 1.7);
  return (y + w) * 26.0;
}

float field(vec2 p) {
  vec3 w = chapters(p.y);
  float h = 0.0;
  if (w.x < 1.0) h += (1.0 - w.x) * 21.0 * log(ring(plane(p, uHero), 1.5, 0.055));
  if (w.x > 0.0) h += w.x * strata(p, w.y * (1.0 - w.z));
  if (w.z > 0.0) h = mix(h, uClose.w + uTurns * ring(plane(p, uClose.xyz), 3.2, 0.03), w.z);
  return h;
}
`,d=`
${u}
flat varying vec4 vLevel[BOXES / 4];
void main() {
  for (int i = 0; i < BOXES; i++) vLevel[i / 4][i % 4] = i < uCount ? field(uBox[i].xy) : 0.0;
  gl_Position = vec4(position, 1.0);
}`,f=`
${u}
uniform float uRatio;
uniform vec3 uPress;
uniform float uReveal;
uniform vec2 uParts;
flat varying vec4 vLevel[BOXES / 4];

const vec2 LIGHT = vec2(0.53, 0.85);

float roundBox(vec2 p, vec2 b, float r) {
  vec2 d = abs(p) - b + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}

void main() {
  vec2 p = gl_FragCoord.xy / uRatio;
  p.y = uSize.y - p.y;
  vec3 w = chapters(p.y);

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
  float tone = mix(mix(0.07, 0.10, w.z), mix(0.18, 0.165, w.x), catches * catches) * (0.8 + 0.35 * sin(level * 0.33));

  float part = w.y * (1.0 - w.z);
  if (part > 0.0) {
    vec2 from = level - uParts;
    vec2 open = smoothstep(4.0, 5.0, abs(from));
    float depth = from.y > 0.0 ? from.y : from.x > 0.0 ? from.x : 100.0;
    tone *= mix(1.0, open.x * open.y * (0.65 + 1.1 * exp(-0.3 * (depth - 4.0))), part);
  }

  float r = length(plane(p, uHero));
  tone *= mix(smoothstep(0.90, 1.3, r) * mix(1.35, 0.5, smoothstep(1.2, 3.4, r)), 1.0, w.x);
  r = (h - uClose.w) / uTurns;
  float form = 1.35 * smoothstep(0.27, 0.29, r) * (1.0 - smoothstep(0.98, 1.0, r));
  tone *= mix(1.0 - smoothstep(0.0, 0.3, w.z), form, smoothstep(0.5, 1.0, w.z));

  float arrive = 1.0;
  if (uReveal < 1.0) {
    float reach = distance(p, clamp(uHero.xy, vec2(0.0), uSize)) / length(uSize);
    arrive = 1.0 - smoothstep(uReveal * 1.6 - 0.6, uReveal * 1.6, reach);
  }

  float a = min(line * tone, 0.21) * room * arrive;
  gl_FragColor = vec4(vec3(0.93, 0.95, 0.98) * a, a);
}`,p={alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,powerPreference:`low-power`,failIfMajorPerformanceCaveat:!0};function m(u){let m=u.getContext(`webgl2`,p);if(!m)return null;let h=new l({canvas:u,context:m,...p});h.outputColorSpace=c,h.setClearColor(0,0);let g={uBox:{value:Array.from({length:24},()=>new n)},uCount:{value:0},uSize:{value:new a(1,1)},uRatio:{value:1},uHero:{value:new r},uClose:{value:new n},uTurns:{value:1},uMarks:{value:new r},uBand:{value:new r},uFocus:{value:0},uSpread:{value:1},uShift:{value:0},uTime:{value:0},uEdges:{value:new a},uParts:{value:new a},uPress:{value:new r},uReveal:{value:1}},_=new t({uniforms:g,vertexShader:d,fragmentShader:f,blending:0,depthTest:!1,depthWrite:!1}),v=new s;v.setAttribute(`position`,new o(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));let y=new e(v,_);y.frustumCulled=!1;let b=new i;return{uniforms:g,resize(e,t,n){h.setPixelRatio(n),h.setSize(e,t,!1),g.uSize.value.set(e,t),g.uRatio.value=n},draw:()=>h.render(y,b),dispose(){v.dispose(),_.dispose(),h.dispose(),m.isContextLost()||h.forceContextLoss()}}}var h=`[data-calm]`,g=`.hero-copy, .about h2, .prose, .practice h2, .step, .site-footer a`,_=`.home, figcaption, .practice-art .figure`;function v(e){let t={left:1/0,top:1/0,right:-1/0,bottom:-1/0},n=document.createRange(),r=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);for(;r.nextNode();){n.selectNodeContents(r.currentNode);for(let e of n.getClientRects())e.width<2||(t.left=Math.min(t.left,e.left),t.top=Math.min(t.top,e.top),t.right=Math.max(t.right,e.right),t.bottom=Math.max(t.bottom,e.bottom))}return t.right>t.left?t:null}function y(e){let{left:t,top:n,width:r,height:i}=e.getBoundingClientRect();return{left:t+.2*r,right:t+.8*r,top:n+.24*i,bottom:n+.76*i}}function b(e){for(;e&&e!==document.body;e=e.parentElement)if(/sticky|fixed/.test(getComputedStyle(e).position))return e;return null}function x(e){let t=scrollY,n=e=>document.querySelector(e)?.getBoundingClientRect(),r=document.querySelector(h)?h:g,i=[...document.querySelectorAll(`${r}, ${_}`)],a=[];for(let n of i){if(i.some(e=>e!==n&&e.contains(n)))continue;let r=n.matches(`.figure`)?y(n):v(n);if(!r)continue;let o={x:(r.left+r.right)/2,y:(r.top+r.bottom)/2,w:(r.right-r.left)/2,h:(r.bottom-r.top)/2},s=b(n);if(s&&e){let[e,t]=[s.getBoundingClientRect(),s.parentElement.getBoundingClientRect()],n=Math.max(0,t.height-e.height)/2;o.y+=t.top-e.top+n,o.h+=n}if(s&&!e){let e=n.getBoundingClientRect().top;a.push({at:()=>({...o,y:o.y+n.getBoundingClientRect().top-e})})}else a.push({at:e=>({...o,y:o.y+t-e})})}let o=n(`.hero-art .figure`),s=n(`#about`),c=n(`#practice`),l=document.body.getBoundingClientRect().height,u=document.querySelector(`.site-footer`),d=u&&v(u);return{boxes:a,height:l,foot:d?(d.top+d.bottom)/2+t:l,hero:o?{x:o.left+o.width/2,y:o.top+o.height/2+t,r:o.width*.345}:{x:innerWidth*.7,y:innerHeight/2,r:200},about:(s?.top??innerHeight)+t,practice:{top:(c?.top??l)+t,height:c?.height||innerHeight}}}var S=3400,C=1800,w=[1,.75,.55],T=400/26,E=6e6,D=e=>Math.min(1,Math.max(0,e));function O(e,t){let n=matchMedia(`(hover: hover) and (pointer: fine)`),r,i=null,a,o=!0,s=0,c=0,l=!1,u=0,d=0,f=0,p=0,h=NaN,g=0,_=0,v=0,y=0,b=0,O={x:0,y:0,at:-1e4},k={x:0,y:0,force:0};function A(){e.style.height=t?`${a.height}px`:``;let[r,o]=[e.clientWidth,e.clientHeight],s=t?Math.min(1.5,Math.sqrt(E/(r*o))):innerWidth<768||!n.matches?1.25:1.5,c=Math.min(devicePixelRatio||1,s)*w[g];(r!==v||o!==y||c!==b)&&([v,y,b]=[r,o,c],i.resize(r,o,c))}function j(e){let n=i.uniforms,r=t?innerHeight:y,o=a.height-e,s=0;for(let t of a.boxes){let{x:r,y:i,w:a,h:o}=t.at(e);s===24||i+o<-300||i-o>y+300||n.uBox.value[s++].set(r,i,a,o)}n.uCount.value=s;let{hero:c,about:l,practice:u}=a;n.uHero.value.set(c.x,c.y-e,c.r),n.uMarks.value.set(l-e-.04*r,u.top-e+.12*r,o-.68*r),n.uBand.value.set(.3,.3,.14).multiplyScalar(r),n.uSpread.value=t?1:.6;let d=t?0:.35,f=l-.5*r,p=t?-l:d*(e-f)-.5*r;n.uShift.value=p;let m=v<768&&v<r,h=m?.54*v:Math.min(.35*r,320),g=Math.min(30,Math.max(14,Math.round(h/9))),_=t?0:d*(a.height-r-f);n.uTurns.value=g,n.uClose.value.set((m?.5:.69)*v,m?a.foot-e:o-.33*r,h,Math.round(_/T-g/2));let b=D((e+.5*r-u.top)/u.height)-.5;t?n.uEdges.value.set(u.top+.3*u.height,u.top+.65*u.height):n.uEdges.value.set((.36-.12*b)*y,(.7-.24*b)*y),n.uParts.value.copy(n.uEdges.value).addScalar(p).divideScalar(T)}function M(e){e>250||(_=e>26?_+1:Math.max(0,_-.5))<14||g===w.length-1||(g++,_=0)}function N(n){if(s=0,!i)return;let r=u?n-u:16;if(u&&r<12)return P();o&&(a=x(t)),o=!1,A();let c=t?0:scrollY,l=i.uniforms;j(c);let m=!1;if(t)l.uFocus.value=0;else{d||=n,f||=n;let e=1-Math.exp(-r/130),t=D(1-(n-f)/S);p+=r/1e3*t*t,m=t>0;let i=c+y/2;h=Math.abs(i-h)>.5?h+(i-h)*e:i,m||=h!==i;let a=D(1-(n-O.at)/1600);k.x+=(O.x-k.x)*e,k.y+=(O.y-k.y)*e,k.force+=(a*a-k.force)*e;let o=D((n-d)/C);l.uReveal.value=1-(1-o)**3,l.uTime.value=p,l.uFocus.value=h-c,l.uPress.value.set(k.x,k.y,.5*k.force)}i.draw(),e.dataset.drawn=``,m&&M(r),u=m?n:0,m&&P()}function P(){!s&&i&&!document.hidden&&(s=requestAnimationFrame(N))}let F=()=>{s||(o=!0),f=performance.now(),P()},I=()=>{o=!0,P()},L=()=>{u=0,document.hidden?(cancelAnimationFrame(s),s=0):I()},R=e=>{e.pointerType!==`touch`&&n.matches&&(k.force<.02&&Object.assign(k,{x:e.clientX,y:e.clientY}),Object.assign(O,{x:e.clientX,y:e.clientY,at:performance.now()}),F())};function z(){r=document.createElement(`canvas`),(i=m(r))&&(v=0,r.addEventListener(`webglcontextlost`,V),e.append(r),I())}function B(){cancelAnimationFrame(s),s=0,delete e.dataset.drawn,r.removeEventListener(`webglcontextlost`,V),r.remove(),i?.dispose(),i=null}function V(){B(),l||(l=!0,c=window.setTimeout(z,1200))}e.toggleAttribute(`data-still`,t);let H=new ResizeObserver(I);return H.observe(e),H.observe(document.body),document.fonts.addEventListener(`loadingdone`,I),document.addEventListener(`visibilitychange`,L),addEventListener(`pageshow`,L),t||(addEventListener(`scroll`,F,{passive:!0}),addEventListener(`pointermove`,R,{passive:!0})),z(),()=>{clearTimeout(c),H.disconnect(),document.fonts.removeEventListener(`loadingdone`,I),document.removeEventListener(`visibilitychange`,L),removeEventListener(`pageshow`,L),removeEventListener(`scroll`,F),removeEventListener(`pointermove`,R),B(),e.removeAttribute(`data-still`),e.style.height=``}}export{O as mountLayer};