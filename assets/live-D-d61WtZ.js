import{S as e,_ as t,b as n,d as r,s as i,v as a,x as o,y as s}from"./index-D7ki_-yv.js";import{_ as c,a as l,c as u,d,f,g as p,h as m,l as h,n as g,o as _,p as v,r as y,s as b,t as x,u as S}from"./three.module-YZxq1TIX.js";var C=15.6,w=13.6,T=e=>Math.min(1,Math.max(0,e)),E=(e,t,n)=>{let r=T((n-e)/(t-e));return r*r*(3-2*r)},D=(e,t,n)=>e+(t-e)*n,O=(e,t,n)=>[D(e[0],t[0],n),D(e[1],t[1],n)],k=([e,t],[n,r],i)=>{let[a,o]=[Math.sin(i),Math.cos(i)];return[n+(e-n)*o-(t-r)*a,r+(e-n)*a+(t-r)*o]},A=[[.1,.92,0],[.05,1.08,6],[.14,.86,2],[.02,1,9],[.16,.8,4],[.1,.9,0],[.18,.84,7],[.12,.96,3]],j=[.1,.3,.06,.34,.14,.26,.02,.38],M=(e,t,n)=>(1-E(t-60,t-10,e)*E(.04,.3,n))*(1-E(.68,.9,n));function N({formed:e,arm:t,nod:n,gone:i,floor:a,travel:o}){let{head:s,hub:c,limbs:l}=r,u=(e,t)=>o*t*e*e/(e+.09),d=l.flatMap(([n,r],o)=>{let s=o===1?t:0,l=k(n,c,s*.45),d=k(k(r,c,s*.45),l,s);return[[c,l],[l,d]].map(([t,n],r)=>{let s=o*2+r,[c,l,d]=A[s],f=E(j[s],j[s]+.5,e),p=Math.max(0,i-c),m=O(t,n,.5),h=u(p,l),g=Math.min(m[1]+h,a),_=C*E(0,.7,f)*M(g,a,i),v=E(.35,1,f)*(1-E(0,.2,p))*E(0,C*.8,_),y=Math.min(16,h*.3,_*1.1)*(1-v),b=(e,t)=>[D(m[0],e[0],v)+d*E(0,.4,p)*(s%2?1:-1),D(m[1],e[1],v)+g-m[1]-t];return{a:b(t,y),b:b(n,0),ra:D(_,_*.55,T(y/16)),rb:_}})}),f=Math.max(0,i-.06),p=E(.45,.95,e)*(1-E(.02,.24,f)),m=Math.min(s.at[1]+u(f,1.02),a),h=[s.at[0]+8,s.at[1]+s.ry+14],g=k(s.at,h,n),_=D(19,w,p)*E(.18,.6,e)*M(m,a,i);return{head:{at:[g[0]-5*E(0,.5,f),g[1]+m-s.at[1]],rx:D(.8,s.rx,p),ry:D(1,s.ry,p),r:_,turn:n},tubes:d,loose:D(3,13,Math.max(1-E(.75,1,e),E(0,.12,i)))}}function P([e,t]){let{head:n,hub:i,limbs:a}=r,o=Math.atan2((t-n.at[1])/n.ry,(e-n.at[0])/n.rx),s=[[n.at[0]+Math.cos(o)*n.rx,n.at[1]+Math.sin(o)*n.ry]];for(let[,n]of a){let[r,a]=[n[0]-i[0],n[1]-i[1]];s.push(O(i,n,T(((e-i[0])*r+(t-i[1])*a)/(r*r+a*a))))}let c=n=>Math.hypot(n[0]-e,n[1]-t);return s.reduce((e,t)=>c(t)<c(e)?t:e)}var F=class{value;rest;speed=0;constructor(e=0,t=.002){this.value=e,this.rest=t}step(e,t,n){let r=t*t*(e-this.value)-2*t*this.speed;return this.speed+=r*n,this.value+=this.speed*n,Math.abs(e-this.value)>this.rest||Math.abs(this.speed)>this.rest*6||(this.value=e,this.speed=0,!1)}},I=class{x=new F(127,.05);y=new F(168,.05);hold=new F(1);home=!0;step(e,t,n){if(e&&this.home){let[t,n]=P(e);Object.assign(this.x,{value:t,speed:0}),Object.assign(this.y,{value:n,speed:0})}let r=e??P([this.x.value,this.y.value]),i=e?9.5:4.6,a=[this.x.step(r[0],i,n),this.y.step(r[1],i,n),this.hold.step(e||t?1:0,6,n)].some(Boolean);return this.home=!e&&!a,a}get bead(){let e=[this.x.value,this.y.value],[t,n]=P(e),r=-24+49*(this.home?0:E(0,30,Math.hypot(t-e[0],n-e[1]))*this.hold.value),i=Math.hypot(this.x.speed,this.y.speed),a=r>0?1+.42*(1-Math.exp(-i/520)):1;return{at:e,long:r*a,wide:r/Math.sqrt(a),way:Math.atan2(this.y.speed,this.x.speed)}}},L=`
in vec3 position;
void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
`,R=`
precision highp float;
precision highp sampler2D;

uniform sampler2D uWall;
uniform vec2 uSize;
uniform vec2 uDots;
uniform vec3 uFrame;
uniform vec4 uCalm;
uniform vec2 uCell;
uniform float uTop;
uniform vec4 uTube[8];
uniform vec2 uRound[8];
uniform vec4 uReach;
uniform vec4 uDrop;
uniform vec2 uWay;
uniform vec4 uHead;
uniform vec3 uRing;
uniform float uLoose;
uniform float uWritten;
uniform float uPull;
out vec4 color;

const vec3 PAGE = vec3(9.0, 10.0, 11.0) / 255.0;
const vec3 HEX = vec3(0.345, 0.36, 0.38);
const vec3 INK = vec3(0.953, 0.957, 0.961);
const vec3 TINT = vec3(0.965, 0.985, 1.0);
const vec3 LIGHT = normalize(vec3(-0.52, -0.66, 0.62));
const float FLAT = 0.66;
const float LIFT = 7.0;
const float JOIN = 4.4;

float flatTo[8];
vec2 away[8];
float round_[8];
vec2 dropTo;
float bulk;
float ringTo;
vec2 ringAway;

void place(vec2 p) {
  float heft = 1e-9;
  bulk = 0.0;
  for (int i = 0; i < 8; i++) {
    vec4 s = uTube[i];
    vec2 pa = p - s.xy, ba = s.zw - s.xy;
    float t = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
    away[i] = pa - ba * t;
    flatTo[i] = dot(away[i], away[i]);
    round_[i] = mix(uRound[i].x, uRound[i].y, t);
    float w = exp(-0.12 * (sqrt(flatTo[i]) - round_[i]));
    bulk += w * round_[i];
    heft += w;
  }
  vec2 e = p - uDrop.xy;
  dropTo = vec2(dot(e, uWay), dot(e, vec2(-uWay.y, uWay.x)));
  vec2 q = p - uHead.xy;
  q = vec2(q.x * uRing.x + q.y * uRing.y, q.y * uRing.x - q.x * uRing.y);
  vec2 g = q / (uHead.zw * uHead.zw);
  float k0 = length(q / uHead.zw), k1 = max(length(g), 1e-5);
  ringTo = k0 * (k0 - 1.0) / k1;
  g /= k1;
  float w = exp(-0.12 * (abs(ringTo) - uRing.z)), v = exp(-0.12 * (length(e) - uDrop.w));
  bulk = smoothstep(1.0, 9.0, (bulk + w * uRing.z + v * max(uDrop.w, 0.0)) / (heft + w + v));
  ringAway = ringTo * vec2(g.x * uRing.x - g.y * uRing.y, g.y * uRing.x + g.x * uRing.y);
}

vec4 tube(int i, float z) {
  float l = sqrt(flatTo[i] + z * z + 1e-3);
  return vec4(vec3(away[i], z) / l, l - round_[i]);
}

/** An ellipsoid, drawn out along the way it moves. */
vec4 drop(float z) {
  vec3 q = vec3(dropTo, z), r = max(uDrop.zww, 0.5);
  vec3 g = q / (r * r);
  float k0 = length(q / r), k1 = max(length(g), 1e-5);
  g /= k1;
  float shut = max(0.0, 0.5 - uDrop.z);
  return vec4(uWay * g.x + vec2(-uWay.y, uWay.x) * g.y, g.z, k0 * (k0 - 1.0) / k1 + shut);
}

vec4 blend(vec4 a, vec4 b, float k) {
  float h = clamp(0.5 + 0.5 * (b.w - a.w) / k, 0.0, 1.0);
  vec4 m = mix(b, a, h);
  m.w -= k * h * (1.0 - h);
  return m;
}

/** Gradient in xyz, distance in w. */
vec4 body(float z) {
  vec4 part[5];
  float least = 1e5;
  for (int i = 0; i < 4; i++) {
    part[i] = blend(tube(i * 2, z), tube(i * 2 + 1, z), 0.02 + uLoose - 3.0);
    least = min(least, part[i].w);
  }
  float l = sqrt(ringTo * ringTo + z * z + 1e-3);
  part[4] = vec4(vec3(ringAway, z) / l, l - uRing.z);
  least = min(least, part[4].w);
  float join = max(JOIN, uLoose * 0.6), sum = 0.0;
  vec3 g = vec3(0.0);
  for (int i = 0; i < 5; i++) {
    float w = exp((least - part[i].w) / join);
    sum += w;
    g += w * part[i].xyz;
  }
  vec4 all = vec4(g / sum, least - join * log(sum));
  return blend(all, drop(z), 20.0);
}

float inside(vec2 q, vec4 box, float grow, float soft) {
  vec2 half_ = 0.5 * (box.zw - box.xy) + grow;
  vec2 d = abs(q - 0.5 * (box.xy + box.zw)) - half_;
  return 1.0 - smoothstep(0.0, soft, length(max(d, 0.0)));
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }

/** How present the bytes are at a place on the wall. */
float presence(vec2 q, float grow, float soft) {
  float edge = smoothstep(uTop * 0.45, uTop * 0.45 + soft * 0.7, q.y) * smoothstep(0.0, soft * 0.55, uSize.y - q.y);
  float cell = hash(floor((q - uFrame.xy - 128.0 * uFrame.z) / uCell));
  return edge * (1.0 - inside(q, uCalm, grow, soft)) * smoothstep(cell * 0.75, cell * 0.75 + 0.25, uWritten);
}

float focus(vec2 q) {
  vec2 d = (q - uFrame.xy) / uFrame.z - vec2(128.0, 140.0);
  return mix(0.2, 1.0, exp(-dot(d, d) / 62000.0));
}

/** One soft panel overhead to the left, brighter along its upper edge. */
float key(vec3 r, float soft) {
  vec3 u = normalize(cross(LIGHT, vec3(0.0, 0.0, 1.0))), v = cross(u, LIGHT);
  float a = dot(r, LIGHT);
  vec2 s = vec2(dot(r, u), dot(r, v)) / max(a, 1e-3);
  float panel = (1.0 - smoothstep(0.4 - soft, 0.5 + soft * 2.0, abs(s.x))) * (1.0 - smoothstep(0.3 - soft, 0.3 + soft, abs(s.y)));
  return step(0.0, a) * panel * (0.25 + 4.2 * smoothstep(-0.34, 0.26, s.y));
}

vec3 look(vec2 q) { return texture(uWall, q / uSize).rgb; }

/** The bare wall. Its level is given, since neighbouring pixels may take different branches. */
float bytes(vec2 q) {
  float level = max(0.0, log2(float(textureSize(uWall, 0).y) / uDots.y));
  return textureLod(uWall, q / uSize, level).r;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uDots.y - gl_FragCoord.y) / uDots * uSize;
  vec2 p = (px - uFrame.xy) / uFrame.z;
  float dot_ = uSize.y / uDots.y / uFrame.z;
  if (any(lessThan(p, uReach.xy)) || any(greaterThan(p, uReach.zw))) {
    float shown = bytes(px) * presence(px, 34.0, min(120.0, uSize.x * 0.2)) * focus(px);
    color = vec4(HEX * shown, shown);
    return;
  }
  place(p);
  vec4 rim = body(0.0);
  float d = rim.w;
  vec2 out_ = normalize(rim.xy + 1e-5);
  float cover = clamp(0.5 - d / dot_, 0.0, 1.0);

  vec4 wall = vec4(0.0);
  if (cover < 1.0) {
    float near = exp(-max(d, 0.0) / 16.0) * (1.0 - smoothstep(28.0, 44.0, d));
    vec2 q = px + out_ * near * uPull * uFrame.z;
    float under = d + dot(out_, LIGHT.xy) * 13.0;
    float shade = 1.0 - 0.72 * bulk * (1.0 - smoothstep(-6.0, 20.0, under));
    float gather = (1.0 - smoothstep(0.0, 15.0, abs(under + 3.0))) * max(0.0, dot(out_, -normalize(LIGHT.xy))) * bulk * smoothstep(0.0, 28.0, uSize.y - px.y);
    float shown = bytes(q) * presence(q, 34.0, min(120.0, uSize.x * 0.2)) * focus(q) * (1.0 + 1.1 * near * near);
    wall.rgb = HEX * shown * shade + vec3(0.085, 0.088, 0.094) * gather * gather;
    wall.a = max(shown, 0.09 * gather);
  }
  if (d > 2.0 * dot_) {
    color = wall;
    return;
  }

  float z = 34.0;
  vec4 s;
  for (int i = 0; i < 6; i++) {
    s = body(z);
    z = max(0.0, z - s.w / max(s.z, 0.05));
  }
  vec3 n = normalize(vec3(s.xy, s.z / FLAT + 1e-4));
  float depth = z * FLAT + LIFT;

  vec3 seen = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    vec3 t = refract(vec3(0.0, 0.0, -1.0), n, 1.0 / (1.46 + 0.007 * float(i)));
    vec2 q = px + t.xy / -t.z * depth * uFrame.z;
    vec3 w = look(q);
    seen[i] = max(w.g * presence(q, 4.0, 40.0) * 0.86, w.b);
  }

  float slope = 1.0 - n.z;
  float across = dot(n.xy, -normalize(LIGHT.xy));
  float gathered = pow(max(0.0, across), 1.5) * smoothstep(0.95, 0.35, slope);
  vec3 glass = PAGE + TINT * (0.05 + 0.03 * across + 0.22 * gathered);
  glass = mix(glass, INK, seen * (1.0 - 0.8 * smoothstep(0.5, 0.96, slope)));
  glass *= 1.0 - 0.4 * smoothstep(0.62, 1.0, slope);
  float edge = smoothstep(0.62, 0.9, slope);
  vec2 beside = px + n.xy * (26.0 - 30.0 * edge) * uFrame.z * 0.5;
  glass += HEX * 1.3 * edge * look(beside).r * presence(beside, 34.0, min(120.0, uSize.x * 0.2));

  vec3 r = vec3(2.0 * n.z * n.xy, 2.0 * n.z * n.z - 1.0);
  float fresnel = 0.04 + 0.96 * pow(1.0 - n.z, 4.0);
  float sky = 0.1 + 0.5 * smoothstep(-0.4, 1.0, -r.y);
  float back = key(vec3(-r.xy, r.z), 0.24) * 0.05 * (1.0 - fresnel);
  float bright = mix(4.6, 1.5, inside(px, uCalm, 0.0, 40.0));
  glass += TINT * (fresnel * (key(r, 0.09) * bright + sky) + back);

  color = mix(wall, vec4(min(glass, 1.0), 1.0), cover);
}
`,z=[n,e,s,...t,a,...o.flatMap(({title:e,text:t,using:n})=>[e,t,n])].join(`
`),B=new TextEncoder().encode(z),V=[...z].flatMap(e=>[e.trim(),...Array(new TextEncoder().encode(e).length-1).fill(``)]),H={row:155,left:104,start:872,w:6.6,h:9.4},U={row:103,left:60,start:978,w:9.6,h:12.8},W=(e,t)=>(e%t+t)%t;function G(e,t,n){e.width=Math.round(t.width*t.ratio),e.height=Math.round(t.height*t.ratio);let r=e.getContext(`2d`),i=getComputedStyle(document.documentElement).getPropertyValue(`--mono`)||`monospace`;r.fillRect(0,0,e.width,e.height),r.globalCompositeOperation=`lighter`,r.scale(e.width/t.width,e.height/t.height),r.textAlign=`center`,r.textBaseline=`alphabetic`;let{row:a,left:o,start:s}=t.grid,[c,l]=[t.grid.w*t.unit,t.grid.h*t.unit],[u,d]=[t.x+128*t.unit,t.y+128*t.unit],f=[];for(let e=Math.floor(-d/l)-1;d+e*l<t.height+l;e++)for(let n=-o;n<a-o;n++){let r=u+(n+.5)*c;r>-c&&r<t.width+c&&f.push([r,d+(e+.5)*l,W(s+e*a+n,B.length)])}let p=c*.62;r.font=`450 ${p}px ${i}`;for(let[e,t,n]of f)r.fillStyle=V[n]?`#f00`:`#700`,r.fillText(B[n].toString(16).padStart(2,`0`),e,t+p*.36);let m=c*1.34;r.font=`500 ${m}px ${i}`,r.fillStyle=`#0f0`;for(let[e,t,n]of f)V[n]&&r.fillText(V[n],e,t+m*.33);K(r,n)}function K(e,t){let n=t.closest(`.hero`).getBoundingClientRect(),r=document.createTreeWalker(t,NodeFilter.SHOW_TEXT),i=document.createRange();e.textAlign=`left`;for(let t=r.nextNode();t;t=r.nextNode()){let r=getComputedStyle(t.parentElement),[a]=r.color.match(/\d+/g).map(Number);e.font=`${r.fontWeight} ${r.fontSize} ${r.fontFamily}`,e.fillStyle=`rgb(0 0 ${a})`;let{fontBoundingBoxAscent:o,fontBoundingBoxDescent:s}=e.measureText(`x`);for(let r=0;r<t.nodeValue.length;r++){let a=t.nodeValue[r];if(!a.trim())continue;i.setStart(t,r),i.setEnd(t,r+1);let c=i.getBoundingClientRect();e.fillText(a,c.left-n.left,c.top-n.top+(c.height+o-s)/2)}}}var q=60;function J(e){let t=new x({canvas:e,alpha:!0,antialias:!1,depth:!1,stencil:!1});t.outputColorSpace=h,t.setClearColor(0,0);let n=!1;t.debug.onShaderError=()=>n=!0;let r={uWall:{value:null},uSize:{value:new m},uDots:{value:new m},uFrame:{value:new p},uCalm:{value:new c},uCell:{value:new m},uTop:{value:0},uTube:{value:Array.from({length:8},()=>new c)},uRound:{value:Array.from({length:8},()=>new m)},uReach:{value:new c},uDrop:{value:new c},uWay:{value:new m(1,0)},uHead:{value:new c},uRing:{value:new p},uLoose:{value:0},uWritten:{value:1},uPull:{value:0}},i=new y;i.setAttribute(`position`,new g(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));let a=new f({glslVersion:_,vertexShader:L,fragmentShader:R,uniforms:r,blending:0,depthTest:!1,depthWrite:!1}),o=new S(i,a);o.frustumCulled=!1;let s=new v().add(o),C=new d;return{renderer:t,lay(e,t,n){let i=document.createElement(`canvas`);G(i,e,t),r.uWall.value?.dispose();let a=new l(i);a.colorSpace=``,a.flipY=!1,a.minFilter=u,a.magFilter=b,a.onUpdate=()=>i.width=i.height=0,r.uWall.value=a;let{width:o,height:s,x:c,y:d,unit:f,grid:p,calm:m}=e;r.uSize.value.set(o,s),r.uFrame.value.set(c,d,f),r.uCell.value.set(p.w*f,p.h*f),r.uCalm.value.set(m.left,m.top,m.right,m.bottom),r.uTop.value=n},size(n,i,a){t.setPixelRatio(a),t.setSize(n,i,!1),r.uDots.value.set(e.width,e.height)},draw({head:i,tubes:a,loose:o},c,l){a.forEach(({a:e,b:t,ra:n,rb:i},a)=>{r.uTube.value[a].set(e[0],e[1],t[0],t[1]),r.uRound.value[a].set(n,i)});let u=[[...i.at,Math.max(i.rx,i.ry)+i.r],[...c.at,Math.max(c.long,0)],...a.flatMap(({a:e,b:t,ra:n,rb:r})=>[[...e,n],[...t,r]])],d=(e,t)=>t*(Math.max(...u.map(n=>t*n[e]+n[2]))+q);return r.uReach.value.set(d(0,-1),d(1,-1),d(0,1),d(1,1)),r.uDrop.value.set(c.at[0],c.at[1],c.long,c.wide),r.uWay.value.set(Math.cos(c.way),Math.sin(c.way)),r.uHead.value.set(i.at[0],i.at[1],i.rx,i.ry),r.uRing.value.set(Math.cos(i.turn),Math.sin(i.turn),i.r),r.uLoose.value=o,r.uWritten.value=l.written,r.uPull.value=l.pull,t.render(s,C),e.dispatchEvent(new Event(`drawn`)),!n&&!t.getContext().isContextLost()},dispose(){r.uWall.value?.dispose(),i.dispose(),a.dispose(),t.dispose(),t.getContext().isContextLost()||t.forceContextLoss()}}}var Y=.95,X=.95,Z=1300,Q=[1,.8,.62];function $({hero:e,copy:t,box:n,still:r,host:a}){let o=matchMedia(`(hover: hover) and (pointer: fine)`),s=matchMedia(`(min-width: 900px) and (min-height: 541px)`),c=t.querySelector(`.hero-links`),l=null,u,d,f=!0,p=!0,m=0,h=0,g=0,_=!1,v=!1,y=getComputedStyle(r).opacity===`0`&&scrollY<40,b=0,x=0,S=0,C=``,w=y?0:.44999999999999996,T=0,D=null,O=new I,k=new F,A=new F;function j(){let r=e.getBoundingClientRect(),i=n.getBoundingClientRect(),a=t.getBoundingClientRect(),c=o.matches&&innerWidth>=768?2:2.5;d={width:r.width,height:r.height,ratio:Math.min(devicePixelRatio||1,c),x:i.left-r.left,y:i.top-r.top,unit:i.width/256,grid:s.matches?H:U,calm:{left:a.left-r.left-400,top:a.top-r.top,right:a.right-r.left,bottom:a.bottom-r.top}},l.lay(d,t,parseFloat(getComputedStyle(e).paddingTop)),C=``,f=!1}function M(e,t){let{x:n,y:r,unit:i,width:a,height:s}=d;if(D&&e-D.at<Z){let e=c?.getBoundingClientRect(),{x:o,y:l}=D;if(e&&o>e.left-12&&o<e.right+12&&l>e.top&&l<e.bottom)return null;let u=l-t-(D.touch?44:0);return o<0||o>a||u<0||u>s-30?null:[(o-n)/i,(u-r)/i]}return!o.matches&&T>.004&&T<.36?[120+118*E(0,.3,T),34]:null}function P(e){e>.25||(S=e>.026?S+1:Math.max(0,S-.5))<12||x===Q.length-1||(x++,S=0)}function L(t){if(m=0,!l||!p)return void(b=0);f&&j();let{top:n}=e.getBoundingClientRect(),r=b?Math.min(.25,(t-b)/1e3):1/60,{width:i,height:a,unit:o,y:s,ratio:c}=d,u=w<1.9;w+=r;let h=w>Y?M(t,n):null,_=u,v=h?[Math.max(-1,Math.min(1,(h[0]-128)/260)),Math.max(-1,Math.min(1,(h[1]-100)/220))]:[0,0],S=Math.ceil(r/.012);for(let e=0;e<S;e++){let t=r/S,n=[O.step(h,T<.08,t),k.step(.16*v[1]+.05*v[0],5,t),A.step(.15*v[0],4.4,t)];e===S-1&&(_||=n.some(Boolean))}let E=Math.max(0,Math.min(1,(w-Y+.12)/X)),F=-.24*Math.sin(E*Math.PI*4)*Math.sin(E*Math.PI),I=y?Math.min(1,w/Y):1,L=N({formed:I,arm:k.value+F,nod:A.value-F*.16,gone:T,floor:(a-s)/o-12,travel:a/o}),z=c*(_?Q[x]:1);if(C!==(C=`${i},${a},${z}`)&&l.size(i,a,z),!l.draw(L,O.bead,{written:y?Math.min(1,w/.55):1,pull:I<1?9*Math.sin(Math.PI*I):0}))return K();y||(e.dataset.live=`land`),_&&b&&P(r),b=_?t:0,clearTimeout(g),_?R():h&&D&&(g=window.setTimeout(R,Math.max(0,D.at+Z-t)+16))}function R(){!m&&l&&p&&!document.hidden&&(m=requestAnimationFrame(L))}let z=()=>{f=!0,R()},B=()=>{b=0,cancelAnimationFrame(m),m=0,R()},V=e=>{let t=e.pointerType===`touch`;(!t||n.contains(e.target))&&(D={x:e.clientX,y:e.clientY,at:performance.now(),touch:t},R())};function W(){u=document.createElement(`canvas`);try{l=J(u)}catch{e.dataset.live=`lost`;return}u.addEventListener(`webglcontextlost`,K),a.append(u),f=!0,R()}function G(){cancelAnimationFrame(m),clearTimeout(g),m=b=0,e.dataset.live=`lost`,u.removeEventListener(`webglcontextlost`,K),u.remove(),l?.dispose(),l=null}function K(){G(),_||(_=!0,y=!1,w=1.9,O=new I,h=window.setTimeout(W,1200))}let q=new IntersectionObserver(([{isIntersecting:e}])=>{p=e,B()});q.observe(e);let $=new ResizeObserver(z);for(let r of[e,n,t])$.observe(r);Promise.allSettled(t.getAnimations({subtree:!0}).map(e=>e.finished)).then(z);let ee=i(e,e=>{T=e,R()},{from:0,to:0,lag:.1});if(document.addEventListener(`visibilitychange`,B),addEventListener(`pageshow`,B),addEventListener(`pointermove`,V,{passive:!0}),y)e.dataset.live=`form`,W();else{let e=r.getAnimations()[0];e?e.finished.then(()=>!v&&W(),()=>{}):W()}return()=>{v=!0,clearTimeout(h),q.disconnect(),$.disconnect(),ee(),document.removeEventListener(`visibilitychange`,B),removeEventListener(`pageshow`,B),removeEventListener(`pointermove`,V),l&&G(),delete e.dataset.live}}export{$ as mountLive};