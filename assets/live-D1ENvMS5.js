import{C as e,S as t,_ as n,b as r,d as i,t as a,v as o,x as s,y as c}from"./index-GbjdJeSL.js";var l=15.6,u=13.6,d=e=>Math.min(1,Math.max(0,e)),f=(e,t,n)=>{let r=d((n-e)/(t-e));return r*r*(3-2*r)},p=(e,t,n)=>e+(t-e)*n,m=(e,t,n)=>[p(e[0],t[0],n),p(e[1],t[1],n)],h=([e,t],[n,r],i)=>{let[a,o]=[Math.sin(i),Math.cos(i)];return[n+(e-n)*o-(t-r)*a,r+(e-n)*a+(t-r)*o]},g=[[.1,.92,0],[.05,1.08,6],[.14,.86,2],[.02,1,9],[.16,.8,4],[.1,.9,0],[.18,.84,7],[.12,.96,3]],_=[.1,.3,.06,.34,.14,.26,.02,.38],v=(e,t,n)=>(1-f(t-60,t-10,e)*f(.04,.3,n))*(1-f(.68,.9,n));function y({formed:e,arm:t,nod:n,gone:r,floor:a,travel:o}){let{head:s,hub:c,limbs:y}=i,b=(e,t)=>o*t*e*e/(e+.09),x=y.flatMap(([n,i],o)=>{let s=o===1?t:0,u=h(n,c,s*.45),y=h(h(i,c,s*.45),u,s);return[[c,u],[u,y]].map(([t,n],i)=>{let s=o*2+i,[c,u,h]=g[s],y=f(_[s],_[s]+.5,e),x=Math.max(0,r-c),S=m(t,n,.5),C=b(x,u),w=Math.min(S[1]+C,a),T=l*f(0,.7,y)*v(w,a,r),E=f(.35,1,y)*(1-f(0,.2,x))*f(0,l*.8,T),D=Math.min(16,C*.3,T*1.1)*(1-E),O=(e,t)=>[p(S[0],e[0],E)+h*f(0,.4,x)*(s%2?1:-1),p(S[1],e[1],E)+w-S[1]-t];return{a:O(t,D),b:O(n,0),ra:p(T,T*.55,d(D/16)),rb:T}})}),S=Math.max(0,r-.06),C=f(.45,.95,e)*(1-f(.02,.24,S)),w=Math.min(s.at[1]+b(S,1.02),a),T=[s.at[0]+8,s.at[1]+s.ry+14],E=h(s.at,T,n),D=p(19,u,C)*f(.18,.6,e)*v(w,a,r);return{head:{at:[E[0]-5*f(0,.5,S),E[1]+w-s.at[1]],rx:p(.8,s.rx,C),ry:p(1,s.ry,C),r:D,turn:n},tubes:x,loose:p(3,13,Math.max(1-f(.75,1,e),f(0,.12,r)))}}function b([e,t]){let{head:n,hub:r,limbs:a}=i,o=Math.atan2((t-n.at[1])/n.ry,(e-n.at[0])/n.rx),s=[[n.at[0]+Math.cos(o)*n.rx,n.at[1]+Math.sin(o)*n.ry]];for(let[,n]of a){let[i,a]=[n[0]-r[0],n[1]-r[1]];s.push(m(r,n,d(((e-r[0])*i+(t-r[1])*a)/(i*i+a*a))))}let c=n=>Math.hypot(n[0]-e,n[1]-t);return s.reduce((e,t)=>c(t)<c(e)?t:e)}var x=class{value;rest;speed=0;constructor(e=0,t=.002){this.value=e,this.rest=t}step(e,t,n){let r=t*t*(e-this.value)-2*t*this.speed;return this.speed+=r*n,this.value+=this.speed*n,Math.abs(e-this.value)>this.rest||Math.abs(this.speed)>this.rest*6||(this.value=e,this.speed=0,!1)}},S=class{x=new x(127,.05);y=new x(168,.05);hold=new x(1);home=!0;step(e,t,n){if(e&&this.home){let[t,n]=b(e);Object.assign(this.x,{value:t,speed:0}),Object.assign(this.y,{value:n,speed:0})}let r=e??b([this.x.value,this.y.value]),i=e?9.5:4.6,a=[this.x.step(r[0],i,n),this.y.step(r[1],i,n),this.hold.step(e||t?1:0,6,n)].some(Boolean);return this.home=!e&&!a,a}get bead(){let e=[this.x.value,this.y.value],[t,n]=b(e),r=-24+49*(this.home?0:f(0,30,Math.hypot(t-e[0],n-e[1]))*this.hold.value),i=Math.hypot(this.x.speed,this.y.speed),a=r>0?1+.42*(1-Math.exp(-i/520)):1;return{at:e,long:r*a,wide:r/Math.sqrt(a),way:Math.atan2(this.y.speed,this.x.speed)}}},C=`
in vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`,w=`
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
`,T=[s,e,r,...o,c,...t.flatMap(({title:e,text:t,using:n})=>[e,t,n])].join(`
`),E=new TextEncoder().encode(T),D=[...T].flatMap(e=>[e.trim(),...Array(new TextEncoder().encode(e).length-1).fill(``)]),O={row:155,left:104,start:872,w:6.6,h:9.4},k={row:103,left:60,start:978,w:9.6,h:12.8},A=(e,t)=>(e%t+t)%t;function j(e,t,n){e.width=Math.round(t.width*t.ratio),e.height=Math.round(t.height*t.ratio);let r=e.getContext(`2d`),i=getComputedStyle(document.documentElement).getPropertyValue(`--mono`)||`monospace`;r.fillRect(0,0,e.width,e.height),r.globalCompositeOperation=`lighter`,r.scale(e.width/t.width,e.height/t.height),r.textAlign=`center`,r.textBaseline=`alphabetic`;let{row:a,left:o,start:s}=t.grid,[c,l]=[t.grid.w*t.unit,t.grid.h*t.unit],[u,d]=[t.x+128*t.unit,t.y+128*t.unit],f=[];for(let e=Math.floor(-d/l)-1;d+e*l<t.height+l;e++)for(let n=-o;n<a-o;n++){let r=u+(n+.5)*c;r>-c&&r<t.width+c&&f.push([r,d+(e+.5)*l,A(s+e*a+n,E.length)])}let p=c*.62;r.font=`450 ${p}px ${i}`;for(let[e,t,n]of f)r.fillStyle=D[n]?`#f00`:`#700`,r.fillText(E[n].toString(16).padStart(2,`0`),e,t+p*.36);let m=c*1.34;r.font=`500 ${m}px ${i}`,r.fillStyle=`#0f0`;for(let[e,t,n]of f)D[n]&&r.fillText(D[n],e,t+m*.33);M(r,n)}function M(e,t){let n=t.closest(`.hero`).getBoundingClientRect(),r=document.createTreeWalker(t,NodeFilter.SHOW_TEXT),i=document.createRange();e.textAlign=`left`;for(let t=r.nextNode();t;t=r.nextNode()){let r=getComputedStyle(t.parentElement),[a]=r.color.match(/\d+/g).map(Number);e.font=`${r.fontWeight} ${r.fontSize} ${r.fontFamily}`,e.fillStyle=`rgb(0 0 ${a})`;let{fontBoundingBoxAscent:o,fontBoundingBoxDescent:s}=e.measureText(`x`);for(let r=0;r<t.nodeValue.length;r++){let a=t.nodeValue[r];if(!a.trim())continue;i.setStart(t,r),i.setEnd(t,r+1);let c=i.getBoundingClientRect();e.fillText(a,c.left-n.left,c.top-n.top+(c.height+o-s)/2)}}}var N=60,P={alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1};function F(e){let t=e.getContext(`webgl2`,P);if(!t)throw Error(`No WebGL 2`);let n=t,r=n.createProgram();for(let[e,t]of[[n.VERTEX_SHADER,C],[n.FRAGMENT_SHADER,w]]){let i=n.createShader(e);n.shaderSource(i,`#version 300 es
${t}`),n.compileShader(i),n.attachShader(r,i)}if(n.linkProgram(r),!n.getProgramParameter(r,n.LINK_STATUS)&&!n.isContextLost())throw Error(`The glass did not compile`);n.useProgram(r),n.bindBuffer(n.ARRAY_BUFFER,n.createBuffer()),n.bufferData(n.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),n.STATIC_DRAW);let i=n.getAttribLocation(r,`position`);n.enableVertexAttribArray(i),n.vertexAttribPointer(i,2,n.FLOAT,!1,0,0),n.bindTexture(n.TEXTURE_2D,n.createTexture());for(let[e,t]of[[n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE],[n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE],[n.TEXTURE_MIN_FILTER,n.LINEAR_MIPMAP_LINEAR],[n.TEXTURE_MAG_FILTER,n.LINEAR]])n.texParameteri(n.TEXTURE_2D,e,t);n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,n.NONE);let a=new Map,o=[n.uniform1fv,n.uniform2fv,n.uniform3fv,n.uniform4fv],s=(e,t,i=t.length)=>{a.has(e)||a.set(e,n.getUniformLocation(r,e)),o[i-1].call(n,a.get(e),t)};return{lay(e,t,r){let i=document.createElement(`canvas`);j(i,e,t),n.texImage2D(n.TEXTURE_2D,0,n.RGBA8,n.RGBA,n.UNSIGNED_BYTE,i),n.generateMipmap(n.TEXTURE_2D),i.width=i.height=0;let{width:a,height:o,x:c,y:l,unit:u,grid:d,calm:f}=e;s(`uSize`,[a,o]),s(`uFrame`,[c,l,u]),s(`uCell`,[d.w*u,d.h*u]),s(`uCalm`,[f.left,f.top,f.right,f.bottom]),s(`uTop`,[r])},size(t,r,i){e.width=Math.floor(t*i),e.height=Math.floor(r*i),n.viewport(0,0,e.width,e.height),s(`uDots`,[e.width,e.height])},draw({head:t,tubes:r,loose:i},a,o){let c=[[...t.at,Math.max(t.rx,t.ry)+t.r],[...a.at,Math.max(a.long,0)],...r.flatMap(({a:e,b:t,ra:n,rb:r})=>[[...e,n],[...t,r]])],l=(e,t)=>t*(Math.max(...c.map(n=>t*n[e]+n[2]))+N);return s(`uTube`,r.flatMap(({a:e,b:t})=>[...e,...t]),4),s(`uRound`,r.flatMap(({ra:e,rb:t})=>[e,t]),2),s(`uReach`,[l(0,-1),l(1,-1),l(0,1),l(1,1)]),s(`uDrop`,[...a.at,a.long,a.wide]),s(`uWay`,[Math.cos(a.way),Math.sin(a.way)]),s(`uHead`,[...t.at,t.rx,t.ry]),s(`uRing`,[Math.cos(t.turn),Math.sin(t.turn),t.r]),s(`uLoose`,[i]),s(`uWritten`,[o.written]),s(`uPull`,[o.pull]),n.drawArrays(n.TRIANGLES,0,3),e.dispatchEvent(new Event(`drawn`)),!n.isContextLost()},dispose(){n.isContextLost()||n.getExtension(`WEBGL_lose_context`)?.loseContext()}}}var I=.95,L=.95,R=1300,z=[1,.8,.62];function B({hero:e,copy:t,box:r,still:i,host:o}){let s=matchMedia(`(hover: hover) and (pointer: fine)`),c=matchMedia(`(min-width: 900px) and (min-height: 541px)`),l=t.querySelector(`.hero-links`),u=null,d,p,m=!0,h=!0,g=0,_=0,v=0,b=!1,C=!1,w=getComputedStyle(i).opacity===`0`&&scrollY<40,T=0,E=0,D=0,A=``,j=w?0:.44999999999999996,M=0,N=null,P=new S,B=new x,V=new x;function H(){let n=e.getBoundingClientRect(),i=r.getBoundingClientRect(),a=t.getBoundingClientRect(),o=s.matches&&innerWidth>=768?2:2.5;p={width:n.width,height:n.height,ratio:Math.min(devicePixelRatio||1,o),x:i.left-n.left,y:i.top-n.top,unit:i.width/256,grid:c.matches?O:k,calm:{left:a.left-n.left-400,top:a.top-n.top,right:a.right-n.left,bottom:a.bottom-n.top}},u.lay(p,t,parseFloat(getComputedStyle(e).paddingTop)),A=``,m=!1}function U(e,t){let{x:n,y:r,unit:i,width:a,height:o}=p;if(N&&e-N.at<R){let e=l?.getBoundingClientRect(),{x:s,y:c}=N;if(e&&s>e.left-12&&s<e.right+12&&c>e.top&&c<e.bottom)return null;let u=c-t-(N.touch?44:0);return s<0||s>a||u<0||u>o-30?null:[(s-n)/i,(u-r)/i]}return!s.matches&&M>.004&&M<.36?[120+118*f(0,.3,M),34]:null}function W(e){e>.25||(D=e>.026?D+1:Math.max(0,D-.5))<12||E===z.length-1||(E++,D=0)}function ee(t){if(g=0,!u||!h)return void(T=0);m&&H();let{top:r}=e.getBoundingClientRect(),i=T?Math.min(.25,(t-T)/1e3):1/60,{width:a,height:o,unit:s,y:c,ratio:l}=p,d=j<1.9;j+=i;let f=j>I?U(t,r):null,_=d,b=f?[Math.max(-1,Math.min(1,(f[0]-128)/260)),Math.max(-1,Math.min(1,(f[1]-100)/220))]:[0,0],x=Math.ceil(i/.012);for(let e=0;e<x;e++){let t=i/x,n=[P.step(f,M<.08,t),B.step(.16*b[1]+.05*b[0],5,t),V.step(.15*b[0],4.4,t)];e===x-1&&(_||=n.some(Boolean))}let S=Math.max(0,Math.min(1,(j-I+.12)/L)),C=-.24*Math.sin(S*Math.PI*4)*Math.sin(S*Math.PI),D=w?Math.min(1,j/I):1,O=y({formed:D,arm:B.value+C,nod:V.value-C*.16,gone:M,floor:(o-c)/s-12,travel:o/s}),k=l*(_?z[E]:1);if(A!==(A=`${a},${o},${k}`)&&u.size(a,o,k),!u.draw(O,P.bead,{written:w?Math.min(1,j/.55):1,pull:D<1?9*Math.sin(Math.PI*D):0}))return Z();w||(e.dataset.live=`land`),_||n(),_&&T&&W(i),T=_?t:0,clearTimeout(v),_?G():f&&N&&(v=window.setTimeout(G,Math.max(0,N.at+R-t)+16))}function G(){!g&&u&&h&&!document.hidden&&(g=requestAnimationFrame(ee))}let K=()=>{m=!0,G()},q=()=>{T=0,cancelAnimationFrame(g),g=0,G()},J=e=>{let t=e.pointerType===`touch`;(!t||r.contains(e.target))&&(N={x:e.clientX,y:e.clientY,at:performance.now(),touch:t},G())};function Y(){d=document.createElement(`canvas`);try{u=F(d)}catch{e.dataset.live=`lost`,n();return}d.addEventListener(`webglcontextlost`,Z),o.append(d),m=!0,G()}function X(){cancelAnimationFrame(g),clearTimeout(v),g=T=0,e.dataset.live=`lost`,d.removeEventListener(`webglcontextlost`,Z),d.remove(),u?.dispose(),u=null}function Z(){X(),b||(b=!0,w=!1,j=1.9,P=new S,_=window.setTimeout(Y,1200))}let Q=new IntersectionObserver(([{isIntersecting:e}])=>{h=e,q()});Q.observe(e);let $=new ResizeObserver(K);for(let n of[e,r,t])$.observe(n);Promise.allSettled(t.getAnimations({subtree:!0}).map(e=>e.finished)).then(K);let te=a(e,e=>{M=e,G()},{from:0,to:0,lag:.1});if(document.addEventListener(`visibilitychange`,q),addEventListener(`pageshow`,q),addEventListener(`pointermove`,J,{passive:!0}),w)e.dataset.live=`form`,Y();else{let e=i.getAnimations()[0];e?e.finished.then(()=>!C&&Y(),()=>{}):Y()}return()=>{C=!0,clearTimeout(_),Q.disconnect(),$.disconnect(),te(),document.removeEventListener(`visibilitychange`,q),removeEventListener(`pageshow`,q),removeEventListener(`pointermove`,J),u&&X(),delete e.dataset.live}}export{B as mountLive};