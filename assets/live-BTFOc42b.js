import{C as e,S as t,T as n,b as r,p as i,t as a,w as o,x as s,y as c}from"./index-C-3hvyVJ.js";var l=1.7,u=15.6,d=13.6,f=[128,150,-22],p=760,m={hub:0,head:7,tips:[6,20,-5,3],joints:[2,9,-3,1]},h=e=>Math.min(1,Math.max(0,e)),g=(e,t,n)=>{let r=h((n-e)/(t-e));return r*r*(3-2*r)},_=(e,t,n)=>e+(t-e)*n,v=(e,t,n)=>[_(e[0],t[0],n),_(e[1],t[1],n)],y=([e,t],[n,r],i)=>{let[a,o]=[Math.sin(i),Math.cos(i)];return[n+(e-n)*o-(t-r)*a,r+(e-n)*a+(t-r)*o]},b=(e,t)=>Math.hypot(e[0]-t[0],e[1]-t[1]),x=(e,t)=>e<=0?0:e*t>14?1:1-Math.exp(-.82*t*e)*(Math.cos(.57*t*e)+1.44*Math.sin(.57*t*e));function S(e,t,n=1){let r=u;for(let i=0;i<5;i++){let i=Math.PI*r*r*t+4/3*Math.PI*n*r**3-e;r=Math.max(1,r-i/(2*Math.PI*r*t+4*Math.PI*n*r*r+1e-6))}return r}var C=e=>Math.PI*u*u*e+4/3*Math.PI*u**3,w=e=>e-34*(1-g(0,5,e)),T=[[58,118,.1],[22,172,0],[176,128,.16],[226,96,.04],[92,232,.12],[34,236,.2],[170,226,.06],[222,214,.14],[112,44,.02]],E=[[.12,.98,4],[.05,1.2,5],[.15,.94,6],[.03,1.12,7],[.17,.86,-1],[.09,.9,-1],[.2,.82,-1],[.13,.95,-1]],D=[.09,.93];function O([e,t,n],[r,i]){let[a,o,s]=[e-f[0],t-f[1],n-f[2]],[c,l,u,d]=[Math.sin(r),Math.cos(r),Math.sin(i),Math.cos(i)],m=s*l-a*c,h=m*d-o*u+f[2],g=1+(h-n)/p;return{at:[f[0]+(a*l+s*c)*g,f[1]+(o*d+m*u)*g,h],scale:g}}var k=(e,t,n)=>[_(e[0],t[0],n),_(e[1],t[1],n)],A=(e,t,n,r)=>{let i=n*t*e*e/(e+.1);return i+5*Math.sin(i/19+r*2.1)*g(0,60,i)};function ee({time:e,arm:t,hand:n,nod:r,turn:a,tips:o,gone:s,floor:c,travel:u}){let{head:f,hub:p,limbs:ee}=i,j=g(0,.2,s),M=x(e-.78,7.5),N=[p[0],p[1]+30*(1-M)+9*j],P=N[1]-p[1],F=e=>(1-g(c-74,c-16,e)*g(.04,.3,s))*(1-g(.7,.92,s)),I=5*Math.sin((e-.72)*15)*Math.exp(-6*Math.max(0,e-.72))*g(.66,.74,e),L=ee.flatMap(([r,i],a)=>{let o=a===1?t+.75*(1-x(e-.98,6.2))+.34*j:0,c=a===1?n+.3*(1-x(e-1.06,6.2)):0,l=j*[20,26,-4,-6][a],d=([e,t])=>[e,t+P],f=y(d(r),N,o*.6),p=y(y(d(i),N,o*.6),f,o*.4+c),w=[p[0]+(a%2?1:-1)*5*j,p[1]+l],D=x(e-[.92,1,.78,.84][a],7);return[[N,f],[f,w]].map(([t,n],r)=>{let i=a*2+r,[o,c,l]=T[i],d=[N[0]+13*Math.cos(i*2.4),N[1]+13*Math.sin(i*2.4)+(i%2?I:-I)],f=h((e-l-.12)/.56),p=f*f*(2.3-1.3*f),[y,x]=[(o-d[0])*(1-p),(c-d[1])*(1-p)+7*p*(1-p)],w=e=>[_(d[0],e[0],D)+y,_(d[1],e[1],D)+x],[O,k]=[w(t),w(n)],ee=g(l,l+.3,e),M=C(b(t,n)),P=S(M,b(O,k))*Math.cbrt(ee),[F,L]=E[i],R=Math.max(0,s-F),z=v(O,k,.5),B=A(R,L,u,i),V=g(0,.075,R),H=Math.min(B,44)*(1-.7*g(60,190,B)),U=S(M,H*.4)*.92,W=[z[0],z[1]+B];return{a:v(O,[W[0],W[1]-H],V),b:v(k,W,V),ra:_(P*(1-.14*j*(r?1:.4)),_(U,U*.22,h(H/40)),V),rb:_(P*(1+.1*j*r),U,V),za:_(r?m.joints[a]:m.hub,0,V),zb:_(r?m.tips[a]:m.joints[a],0,V),from:z,ran:B}})}),R=L.map(({b:e,rb:t,from:n,ran:r})=>[e[0],n[1],e[1],r>6?t*1.15:0]);E.forEach(([,,e],t)=>{if(e<0)return;let[n,r]=[L[t],L[e]],i=1-g(-4,20,r.b[1]-n.b[1]);if(!i||!n.ran||!r.ran)return;let a=Math.cbrt(r.rb**3+i*n.rb**3)/r.rb,o=Math.max(0,n.b[1]-r.b[1]),s=e=>[_(e[0],r.b[0],i),e[1]-o];Object.assign(n,{a:s(n.a),b:s(n.b),ra:n.ra*Math.cbrt(1-i),rb:n.rb*Math.cbrt(1-i)}),Object.assign(r,{ra:r.ra*a,rb:r.rb*a})});let z=L.map(({a:e,b:t,ra:n,rb:r,za:i,zb:s},l)=>{let u=l%2,d=F(t[1]),[f,p]=[O([e[0],Math.min(e[1],c),i],k(a,o,u?.45:0)),O([t[0],Math.min(t[1],c),s],k(a,o,u?1:.45))];return{a:f.at,b:p.at,ra:w(n*d*f.scale),rb:w(r*d*p.scale)}}),[B,V]=D,H=Math.max(0,s-B),U=A(H,V,u,9),W=x(e-.86,7),G=g(.98,1.42,e)*(1-g(.02,.17,H)),[te,ne,K]=T[8],q=h((e-K-.12)/.6),re=q*q*(2.3-1.3*q),ie=[f.at[0]+8,f.at[1]+f.ry+14+P],ae=y([f.at[0],f.at[1]+P],ie,r),J=[N[0]-4,N[1]-12],Y=[_(J[0],ae[0],W)+(te-J[0])*(1-re),_(J[1],ae[1],W)+(ne-J[1])*(1-re)+U],oe=2*Math.PI*Math.sqrt((f.rx**2+f.ry**2)/2),se=S(Math.PI*d*d*oe,oe*G,1-G)*Math.cbrt(g(K,K+.3,e)),X=k(a,o,.6),Z=O([Y[0],Math.min(Y[1],c),_(0,m.head,G)],X);return R.push([Y[0],f.at[1],Y[1],U>6?se*1.1:0]),{head:{at:Z.at,turn:r,lean:[-Math.tan(X[0]),-Math.tan(X[1])],rx:Math.max(3,f.rx*G*Math.cos(X[0])*Z.scale),ry:Math.max(3.6,f.ry*G*Math.cos(X[1])*Z.scale),r:w(se*F(Y[1])*Z.scale)},tubes:z,turn:a,trails:R,loose:_(.02,13,Math.max(1-g(1,l,e),g(0,.12,s))),wet:g(.04,.12,s)*(1-g(.7,.95,s))}}var j=[[0,0],[.17,.09],[.42,-.27],[.65,.1],[.88,-.2],[1.1,.045],[1.32,0]];function M(e){if(e<=0||e>=1.32)return 0;let t=j.findIndex(([t])=>t>e),[[n,r],[i,a]]=[j[t-1],j[t]];return _(r,a,g(n,i,e))}function N([e,t]){let{head:n,hub:r,limbs:a}=i,o=Math.atan2((t-n.at[1])/n.ry,(e-n.at[0])/n.rx),s=[[n.at[0]+Math.cos(o)*n.rx,n.at[1]+Math.sin(o)*n.ry]];for(let[,n]of a){let[i,a]=[n[0]-r[0],n[1]-r[1]];s.push(v(r,n,h(((e-r[0])*i+(t-r[1])*a)/(i*i+a*a))))}return s.reduce((n,r)=>b(r,[e,t])<b(n,[e,t])?r:n)}var P=class{value;rest;damping;speed=0;constructor(e=0,t=.002,n=1){this.value=e,this.rest=t,this.damping=n}step(e,t,n){let r=t*t*(e-this.value)-2*this.damping*t*this.speed;return this.speed+=r*n,this.value+=this.speed*n,Math.abs(e-this.value)>this.rest||Math.abs(this.speed)>this.rest*6||(this.value=e,this.speed=0,!1)}},F=1.25,I=class{rings=[];add(e,t){this.rings.unshift({at:e,age:0,force:t}),this.rings.length=Math.min(this.rings.length,4)}step(e){for(let t of this.rings)t.age+=e;return this.rings=this.rings.filter(({age:e})=>e<F),this.rings.length>0}get list(){return this.rings.map(({at:e,age:t,force:n})=>[...e,t,n*g(0,.08,t)*(1-t/F)**2])}},L=class{ripples;x=new P(127,.05);y=new P(168,.05);hold=new P(1);skin=new P(0,.004,.24);home=!0;way=0;free=!1;last=[0,0];constructor(e){this.ripples=e}step(e,t,n){if(e&&this.home){let[t,n]=N(e);Object.assign(this.x,{value:t,speed:0}),Object.assign(this.y,{value:n,speed:0}),this.last=[t,n]}let r=e??N([this.x.value,this.y.value]),i=e?9:4.8,a=[this.x.step(r[0],i,n),this.y.step(r[1],i,n),this.hold.step(e||t?1:0,6,n)].some(Boolean),o=Math.hypot(this.x.speed,this.y.speed);if(o>6){let e=Math.atan2(this.y.speed,this.x.speed)-this.way;e-=Math.PI*Math.round(e/Math.PI),this.way+=e*(1-Math.exp(-n*Math.min(18,o/9)))}let s=this.skin.step(.46*(1-Math.exp(-o/420)),17,n);return this.home=!e&&!a,this.stir(),a||s&&!this.home}get out(){let e=[this.x.value,this.y.value],[t,n]=N(e);return this.home?0:g(0,30,Math.hypot(t-e[0],n-e[1]))*this.hold.value}stir(){let e=[this.x.value,this.y.value],t=this.out>(this.free?.55:.85),n=Math.hypot(e[0]-this.last[0],e[1]-this.last[1]);(t!==this.free||t&&n>74)&&(t!==this.free&&(this.skin.speed+=t?3:-5),this.ripples.add(e,t===this.free?1.5:2.4),this.free=t,this.last=e)}get bead(){let e=-24+49*this.out,t=e>0?1+Math.max(-.22,this.skin.value):1;return{at:[this.x.value,this.y.value],long:e*t,wide:e/Math.sqrt(t),way:this.way}}},R=`
in vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`,z=`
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
uniform vec4 uRound[8];
uniform vec4 uReach;
uniform vec4 uDrop;
uniform vec3 uWay;
uniform vec4 uHead;
uniform vec4 uRing;
uniform vec2 uLean;
uniform vec2 uTurn;
uniform float uLoose;
uniform float uWritten;
uniform float uPull;
uniform vec4 uRipple[4];
uniform vec4 uTrail[9];
uniform float uWet;
out vec4 color;

const vec3 PAGE = vec3(9.0, 10.0, 11.0) / 255.0;
const vec3 HEX = vec3(0.345, 0.36, 0.38);
const vec3 INK = vec3(0.953, 0.957, 0.961);
const vec3 TINT = vec3(0.965, 0.985, 1.0);
/* Where the light comes from, seen from the front. */
const vec2 SUN = normalize(vec2(-0.62, -0.78));
const float FLAT = 0.8;
const float LIFT = 11.0;
const float JOIN = 4.4;
/* How much of the radius the rim takes. Narrower than on a button, so the words keep the middle. */
const float RIM = 0.45;

/** A direction out of the body; then distance to its rim, local radius and height above the wall. */
struct Skin { vec2 way; vec3 at; };

Skin blend(Skin a, Skin b, float k) {
  float h = clamp(0.5 + 0.5 * (b.at.x - a.at.x) / k, 0.0, 1.0);
  Skin s = Skin(mix(b.way, a.way, h), mix(b.at, a.at, h));
  s.at.x -= k * h * (1.0 - h);
  return s;
}

Skin tube(int i, vec2 p) {
  vec4 s = uTube[i];
  vec2 pa = p - s.xy, ba = s.zw - s.xy;
  float t = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
  vec2 away = pa - ba * t;
  float l = length(away) + 1e-5;
  vec2 r = mix(uRound[i].xz, uRound[i].yw, t);
  return Skin(away / l, vec3(l - r.x, r));
}

Skin ring(vec2 p) {
  vec2 q = p - uHead.xy;
  q = vec2(q.x * uRing.x + q.y * uRing.y, q.y * uRing.x - q.x * uRing.y);
  vec2 g = q / (uHead.zw * uHead.zw);
  float k0 = length(q / uHead.zw), k1 = max(length(g), 1e-5);
  float d = k0 * (k0 - 1.0) / k1;
  g *= sign(d) / k1;
  float z = uRing.w + dot(q, uLean) / max(k0, 0.4);
  return Skin(vec2(g.x * uRing.x - g.y * uRing.y, g.y * uRing.x + g.x * uRing.y), vec3(abs(d) - uRing.z, uRing.z, z));
}

Skin drop(vec2 p) {
  vec2 e = p - uDrop.xy, across = vec2(-uWay.y, uWay.x);
  vec2 r = max(uDrop.zw, 0.5), q = vec2(dot(e, uWay.xy), dot(e, across));
  vec2 g = q / (r * r);
  float k0 = length(q / r), k1 = max(length(g), 1e-5);
  g /= k1;
  return Skin(uWay.xy * g.x + across * g.y, vec3(k0 * (k0 - 1.0) / k1 + max(0.0, 0.5 - uDrop.z), r.y, uWay.z));
}

Skin body(vec2 p) {
  Skin part[5];
  part[4] = ring(p);
  float least = part[4].at.x;
  for (int i = 0; i < 4; i++) {
    part[i] = blend(tube(i * 2, p), tube(i * 2 + 1, p), uLoose);
    least = min(least, part[i].at.x);
  }
  float join = max(JOIN, uLoose * 0.7), sum = 0.0;
  Skin all = Skin(vec2(0.0), vec3(0.0));
  for (int i = 0; i < 5; i++) {
    float w = exp((least - part[i].at.x) / join);
    sum += w;
    all.way += w * part[i].way;
    all.at += w * part[i].at;
  }
  all.way /= sum;
  all.at = vec3(least - join * log(sum), all.at.yz / sum);
  if (uDrop.z > -20.0) all = blend(all, drop(p), 18.0);
  return all;
}

float inside(vec2 q, vec4 box, float grow, float soft) {
  vec2 half_ = 0.5 * (box.zw - box.xy) + grow;
  vec2 d = abs(q - 0.5 * (box.xy + box.zw)) - half_;
  return 1.0 - smoothstep(0.0, soft, length(max(d, 0.0)));
}

float hash(vec2 p) {
  vec3 q = fract(p.xyx * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

vec2 cellOf(vec2 q) { return floor((q - uFrame.xy - 128.0 * uFrame.z) / uCell); }

/** How present the bytes are at a place on the wall. */
float presence(vec2 q, float grow, float soft) {
  float edge = smoothstep(uTop * 0.45, uTop * 0.45 + soft * 0.7, q.y) * smoothstep(0.0, soft * 0.55, uSize.y - q.y);
  float seen = edge * (1.0 - inside(q, uCalm, grow, soft));
  if (uWritten >= 1.0) return seen;
  float cell = hash(cellOf(q) + 200.0);
  return seen * smoothstep(cell * 0.75, cell * 0.75 + 0.25, uWritten);
}

float focus(vec2 q) {
  vec2 d = (q - uFrame.xy) / uFrame.z - vec2(128.0, 140.0);
  return mix(0.2, 1.0, exp(-dot(d, d) / 62000.0));
}

/** Rings that run out through the bytes where something touched them. */
vec2 ripple(vec2 p) {
  vec2 push = vec2(0.0);
  for (int i = 0; i < 4; i++) {
    vec4 r = uRipple[i];
    if (r.w <= 0.0) continue;
    vec2 e = p - r.xy;
    float l = length(e) + 1e-4, front = l - 16.0 - 130.0 * r.z;
    push += e / l * r.w * sin(front * 0.21) * exp(-front * front / 700.0);
  }
  return push;
}

/** Where drops have just run, the bytes stay readable for a while. */
float wet(vec2 q) {
  vec2 c = ((cellOf(q) + 0.5) * uCell) / uFrame.z + 128.0;
  float most = 0.0;
  for (int i = 0; i < 9; i++) {
    vec4 t = uTrail[i];
    if (t.w <= 0.0) continue;
    float wide = 1.0 - smoothstep(t.w * 0.55, t.w * 0.95, abs(c.x - t.x));
    float behind = t.z - c.y;
    most = max(most, wide * smoothstep(-4.0, 6.0, behind) * exp(-max(behind, 0.0) / 46.0) * smoothstep(-8.0, 8.0, c.y - t.y));
  }
  return most * uWet;
}

vec4 ground(vec2 px, vec2 p, Skin s, bool close) {
  float level = max(0.0, log2(float(textureSize(uWall, 0).y) / uDots.y)), d = s.at.x;
  vec2 q = px + ripple(p) * uFrame.z;
  float light = 1.0, haze = 0.0;
  if (close) {
    float near = exp(-max(d, 0.0) / 16.0) * (1.0 - smoothstep(28.0, 44.0, d));
    q += normalize(s.way + 1e-5) * near * uPull * uFrame.z;
    if (d < 36.0) {
      Skin c = body(p + SUN * (LIFT + 0.4 * s.at.z));
      float heft = smoothstep(2.0, 10.0, c.at.y), deep = clamp(-c.at.x / max(c.at.y, 1.0), 0.0, 1.0);
      float shade = 1.0 - smoothstep(-9.0, 13.0, c.at.x);
      float touch = exp(-max(d, 0.0) / 5.0) * smoothstep(2.0, 10.0, s.at.y);
      float lit = pow(deep, 2.0) * heft * exp(-max(d, 0.0) / 9.0) * 1.25 * smoothstep(0.0, 28.0, uSize.y - px.y);
      light = (1.0 - 0.66 * shade * heft) * (1.0 - 0.45 * touch) + 1.9 * lit;
      haze = 0.075 * lit + 0.035 * lit * lit;
    }
  }
  vec3 ink = textureLod(uWall, q / uSize, level).rgb;
  float here = presence(q, 34.0, min(120.0, uSize.x * 0.2)), shown = ink.r * here * focus(q);
  vec3 tone = HEX * shown;
  if (uWet > 0.0) {
    float w = wet(q);
    float turned = smoothstep(0.08, 0.3, w), letter = ink.g * here * (0.2 + 0.5 * w);
    shown = mix(shown, letter, turned);
    tone = mix(tone, INK * letter, turned);
  }
  return vec4(min(tone * light + TINT * haze, 1.0), clamp(max(shown, haze * 1.2), 0.0, 1.0));
}

/** The bend of the interface glass, measured from iOS: a quarter-round rim that throws light three times its width. */
float fold(float t, float wide) {
  float k = clamp(1.0 - t / wide, 0.0, 1.0);
  return 3.0 * wide * (1.0 - sqrt(1.0 - k * k));
}

/** The slope of the whole skin, as a lamp sees it. */
float swell(float s) { return FLAT * s / sqrt(max(1.0 - s * s, 2e-3)); }

vec3 flood(vec3 c, float amount) { return c + (1.0 - c) * min(amount * (0.19 + 1.2 * c), 1.0); }

float panel(vec2 at, vec2 half_, float round_, float soft) {
  vec2 d = abs(at) - half_ + round_;
  return 1.0 - smoothstep(-soft, soft, length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - round_);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uDots.y - gl_FragCoord.y) / uDots * uSize;
  vec2 p = (px - uFrame.xy) / uFrame.z;
  float dot_ = uSize.y / uDots.y / uFrame.z;
  float grain = (hash(gl_FragCoord.xy) + hash(gl_FragCoord.yx + 71.0) - 1.0) / 255.0;
  Skin s;
  if (any(lessThan(p, uReach.xy)) || any(greaterThan(p, uReach.zw))) {
    color = ground(px, p, s, false);
    return;
  }
  s = body(p);
  float d = s.at.x;
  float cover = clamp(0.5 - d / dot_, 0.0, 1.0);
  vec4 wall = vec4(0.0);
  if (cover < 1.0) wall = ground(px, p, s, true);
  if (cover <= 0.0) {
    color = vec4(max(wall.rgb + grain * step(0.004, wall.a), 0.0), wall.a);
    return;
  }

  float r = max(s.at.y, 1.0);
  vec2 out_ = normalize(s.way + 1e-5);
  float at = clamp(1.0 + d / r, 0.0, 1.0);
  vec2 tilt = uTurn * (1.0 - at * at * at);
  float lift = LIFT + s.at.z;

  /* Six looks through the skin across the width of one pixel, each in its own colour of light. */
  vec3 seen = vec3(0.0);
  vec2 reach[6];
  float wide = min(20.0 / uFrame.z, RIM * r), high = 0.32 * (r * FLAT + lift);
  for (int i = 0; i < 6; i++) {
    float a = clamp(at + (float(i) - 2.5) / 6.0 * dot_ / r, 0.0, 1.0);
    float hue = i == 0 || i == 5 ? -1.0 : i == 1 || i == 4 ? 1.0 : 0.0;
    reach[i] = out_ * ((a - at - 0.1 * a) * r - fold((1.0 - a) * r, wide) * (1.0 + 0.016 * hue)) - tilt * high;
  }
  float spread = length(reach[5] - reach[0]) * uFrame.z / uSize.y * float(textureSize(uWall, 0).y);
  float level = max(0.0, log2(max(spread / 2.2, 1e-3)));
  for (int i = 0; i < 6; i++) {
    vec3 w = textureLod(uWall, (px + reach[i] * uFrame.z) / uSize, level).rgb;
    seen += max(w.g, w.b) * (i == 0 || i == 5 ? vec3(0.35, 0.075, 0.0) : i == 1 || i == 4 ? vec3(0.0, 0.075, 0.35) : vec3(0.15, 0.35, 0.15));
  }
  vec2 q = px + 0.5 * (reach[2] + reach[3]) * uFrame.z;
  float here = presence(q, 4.0, 40.0);
  float copy = inside(q, uCalm, 0.0, 8.0);
  seen *= max(here * 0.96, copy);

  vec3 n = normalize(vec3(out_ * swell(at) + tilt, 1.0));
  float facing = dot(out_, SUN);

  /* Clear, with light let in on the near side and gathered on the far one. */
  float across = dot(out_ * at, -SUN);
  float pool = smoothstep(0.4, 0.86, at) * (1.0 - smoothstep(0.9, 0.99, at)) * pow(max(0.0, -facing), 1.6);
  vec3 glass = PAGE * 1.04 + TINT * (0.066 + 0.02 * across + 0.17 * pool);
  glass *= 1.0 - 0.35 * smoothstep(0.7, 0.97, at) * (0.55 + 0.45 * facing);
  glass = mix(glass, INK, seen * (1.0 - 0.5 * smoothstep(0.84, 0.98, at)));

  /* One soft window up to the left, close enough that its picture ends somewhere along a limb. */
  vec3 ray = vec3(2.0 * n.z * n.xy, 2.0 * n.z * n.z - 1.0);
  float fresnel = 0.04 + 0.96 * pow(1.0 - n.z, 5.0);
  float up = max(ray.z, 0.02);
  vec2 w = p + ray.xy / up * 200.0 - vec2(-120.0, -210.0);
  w = vec2(dot(w, vec2(-SUN.y, SUN.x)), dot(w, SUN));
  float shine = panel(w, vec2(150.0, 120.0), 46.0, 15.0) * step(0.02, ray.z);
  shine *= 0.1 + 0.5 * smoothstep(-110.0, 125.0, w.y);
  vec2 g = w - vec2(-64.0, 74.0);
  float glint = exp(-dot(g, g) / 420.0);
  glass += TINT * (shine + glint * 0.75 + fresnel * (0.12 + 0.3 * max(facing, 0.0)));

  /* A hair of light on the very rim, brighter where the rim holds something bright. */
  float hair = clamp(1.0 + d / max(1.3 / uFrame.z, 1.5 * dot_), 0.0, 1.0);
  glass = flood(clamp(glass, 0.0, 1.0), hair * abs(facing) * (facing > 0.0 ? 2.1 : 1.3));

  color = mix(wall, vec4(clamp(glass + grain, 0.0, 1.0), 1.0), cover);
}
`,B=[e,n,t,...r,s,...o.flatMap(({title:e,text:t,using:n})=>[e,t,n])].join(`
`),V=new TextEncoder().encode(B),H=[...B].flatMap(e=>[e.trim(),...Array(new TextEncoder().encode(e).length-1).fill(``)]),U={row:155,left:104,start:872,w:6.6,h:9.4},W={row:103,left:60,start:978,w:9.6,h:12.8},G=(e,t)=>(e%t+t)%t;function te(e,t,n){e.width=Math.round(t.width*t.ratio),e.height=Math.round(t.height*t.ratio);let r=e.getContext(`2d`),i=getComputedStyle(document.documentElement).getPropertyValue(`--mono`)||`monospace`;r.fillRect(0,0,e.width,e.height),r.globalCompositeOperation=`lighter`,r.scale(e.width/t.width,e.height/t.height),r.textAlign=`center`,r.textBaseline=`alphabetic`;let{row:a,left:o,start:s}=t.grid,[c,l]=[t.grid.w*t.unit,t.grid.h*t.unit],[u,d]=[t.x+128*t.unit,t.y+128*t.unit],f=[];for(let e=Math.floor(-d/l)-1;d+e*l<t.height+l;e++)for(let n=-o;n<a-o;n++){let r=u+(n+.5)*c;r>-c&&r<t.width+c&&f.push([r,d+(e+.5)*l,G(s+e*a+n,V.length)])}let p=c*.62;r.font=`450 ${p}px ${i}`;for(let[e,t,n]of f)r.fillStyle=H[n]?`#f00`:`#700`,r.fillText(V[n].toString(16).padStart(2,`0`),e,t+p*.36);let m=c*1.34;r.font=`500 ${m}px ${i}`,r.fillStyle=`#0f0`;for(let[e,t,n]of f)H[n]&&r.fillText(H[n],e,t+m*.33);ne(r,n)}function ne(e,t){let n=t.closest(`.hero`).getBoundingClientRect(),r=document.createTreeWalker(t,NodeFilter.SHOW_TEXT),i=document.createRange();e.textAlign=`left`;for(let t=r.nextNode();t;t=r.nextNode()){let r=getComputedStyle(t.parentElement),[a]=r.color.match(/\d+/g).map(Number);e.font=`${r.fontWeight} ${r.fontSize} ${r.fontFamily}`,e.fillStyle=`rgb(0 0 ${a})`;let{fontBoundingBoxAscent:o,fontBoundingBoxDescent:s}=e.measureText(`x`);for(let r=0;r<t.nodeValue.length;r++){let a=t.nodeValue[r];if(!a.trim())continue;i.setStart(t,r),i.setEnd(t,r+1);let c=i.getBoundingClientRect();e.fillText(a,c.left-n.left,c.top-n.top+(c.height+o-s)/2)}}}var K=64,q={alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1};function re(e){let t=e.getContext(`webgl2`,q);if(!t)throw Error(`No WebGL 2`);let n=t,r=n.createProgram();for(let[e,t]of[[n.VERTEX_SHADER,R],[n.FRAGMENT_SHADER,z]]){let i=n.createShader(e);n.shaderSource(i,`#version 300 es
${t}`),n.compileShader(i),n.attachShader(r,i)}if(n.linkProgram(r),!n.getProgramParameter(r,n.LINK_STATUS)&&!n.isContextLost())throw Error(`The glass did not compile`);n.useProgram(r),n.bindBuffer(n.ARRAY_BUFFER,n.createBuffer()),n.bufferData(n.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),n.STATIC_DRAW);let i=n.getAttribLocation(r,`position`);n.enableVertexAttribArray(i),n.vertexAttribPointer(i,2,n.FLOAT,!1,0,0),n.bindTexture(n.TEXTURE_2D,n.createTexture());for(let[e,t]of[[n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE],[n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE],[n.TEXTURE_MIN_FILTER,n.LINEAR_MIPMAP_LINEAR],[n.TEXTURE_MAG_FILTER,n.LINEAR]])n.texParameteri(n.TEXTURE_2D,e,t);n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,n.NONE);let a=new Map,o=[n.uniform1fv,n.uniform2fv,n.uniform3fv,n.uniform4fv],s=(e,t,i=t.length)=>{a.has(e)||a.set(e,n.getUniformLocation(r,e)),o[i-1].call(n,a.get(e),t)};return{lay(e,t,r){let i=document.createElement(`canvas`);te(i,e,t),n.texImage2D(n.TEXTURE_2D,0,n.RGBA8,n.RGBA,n.UNSIGNED_BYTE,i),n.generateMipmap(n.TEXTURE_2D),i.width=i.height=0;let{width:a,height:o,x:c,y:l,unit:u,grid:d,calm:f}=e;s(`uSize`,[a,o]),s(`uFrame`,[c,l,u]),s(`uCell`,[d.w*u,d.h*u]),s(`uCalm`,[f.left,f.top,f.right,f.bottom]),s(`uTop`,[r])},size(t,r,i){e.width=Math.round(t*i),e.height=Math.round(r*i),n.viewport(0,0,e.width,e.height),s(`uDots`,[e.width,e.height])},draw({head:t,tubes:r,loose:i,turn:a,trails:o,wet:c},l,u){let d=[[t.at[0],t.at[1],Math.max(t.rx,t.ry)+t.r],[...l.at,Math.max(l.long,0)],...r.flatMap(({a:e,b:t,ra:n,rb:r})=>[[e[0],e[1],n],[t[0],t[1],r]])].filter(([,,e])=>e>0),f=(e,t)=>t*(Math.max(-1e4,...d.map(n=>t*n[e]+n[2]))+K);return s(`uTube`,r.flatMap(({a:e,b:t})=>[e[0],e[1],t[0],t[1]]),4),s(`uRound`,r.flatMap(({a:e,b:t,ra:n,rb:r})=>[n,r,e[2],t[2]]),4),s(`uReach`,[f(0,-1),f(1,-1),f(0,1),f(1,1)]),s(`uDrop`,[...l.at,l.long,l.wide]),s(`uWay`,[Math.cos(l.way),Math.sin(l.way),0]),s(`uHead`,[t.at[0],t.at[1],t.rx,t.ry]),s(`uRing`,[Math.cos(t.turn),Math.sin(t.turn),t.r,t.at[2]]),s(`uLean`,[...t.lean]),s(`uTurn`,[Math.tan(a[0]),Math.tan(a[1])]),s(`uLoose`,[i]),s(`uTrail`,o.flat(),4),s(`uWet`,[c]),s(`uRipple`,[...u.ripples,...[,,,,].fill([0,0,0,0])].slice(0,4).flat(),4),s(`uWritten`,[u.written]),s(`uPull`,[u.pull]),n.drawArrays(n.TRIANGLES,0,3),e.dispatchEvent(new Event(`drawn`)),!n.isContextLost()},dispose(){n.isContextLost()||n.getExtension(`WEBGL_lose_context`)?.loseContext()}}}var ie=l+.1,ae=ie+1.32+.3,J=1300,Y=[1,.8,.62],oe=.2,se=.13,X=7e6,Z=e=>Math.max(-1,Math.min(1,e));function Q({hero:e,copy:t,box:n,still:r,host:i}){let o=matchMedia(`(hover: hover) and (pointer: fine)`),s=matchMedia(`(min-width: 900px) and (min-height: 541px)`),u=t.querySelector(`.hero-links`),d=null,f,p,m=!0,h=!0,_=0,v=0,y=0,b=!1,x=!1,S=getComputedStyle(r).opacity===`0`&&scrollY<40,C=0,w=0,T=0,E=``,D=S?0:ie-.35,O=0,k=null,A=new I,j=new L(A),N=!S,F=new P,R=new P(0,.002,.7),z=new P(0,.002,.85),B=new P(0,.001),V=new P(0,.001),H=new P(0,.001,.62),G=new P(0,.001,.62);function te(){let r=e.getBoundingClientRect(),i=n.getBoundingClientRect(),a=t.getBoundingClientRect(),o=Math.max(2,Math.min(3,Math.sqrt(X/(r.width*r.height))));p={width:r.width,height:r.height,ratio:Math.min(devicePixelRatio||1,o),x:i.left-r.left,y:i.top-r.top,unit:i.width/256,grid:s.matches?U:W,calm:{left:a.left-r.left-400,top:a.top-r.top,right:a.right-r.left,bottom:a.bottom-r.top}},d.lay(p,t,parseFloat(getComputedStyle(e).paddingTop)),E=``,m=!1}function ne(e,t){let{x:n,y:r,unit:i,width:a,height:s}=p;if(k&&e-k.at<J){let e=u?.getBoundingClientRect(),{x:o,y:c}=k;if(e&&o>e.left-12&&o<e.right+12&&c>e.top&&c<e.bottom)return null;let l=c-t-(k.touch?44:0);return o<0||o>a||l<0||l>s-30?null:[(o-n)/i,(l-r)/i]}return!o.matches&&O>.004&&O<.36?[140+104*g(0,.15,O),40]:null}function K(e){e>.25||(T=e>.026?T+1:Math.max(0,T-.5))<12||w===Y.length-1||(w++,T=0)}function q(t){if(_=0,!d||!h)return void(C=0);m&&te();let{top:n}=e.getBoundingClientRect(),r=C?Math.min(.25,(t-C)/1e3):1/60,{width:i,height:a,unit:s,y:u,ratio:f}=p,v=D<ae;D+=r;let b=D>1.7?ne(t,n):null,x=v,T=b?[Z((b[0]-128)/260),Z((b[1]-100)/220)]:[0,0],P=o.matches?0:g(0,.16,O),I=[oe*T[0]+.24*P,se*T[1]-.1*P];S&&D<1.8&&(I[0]-=.3*(1-g(1.05,l,D))),!N&&D>.72&&(N=!0,A.add([127,190],3));let L=M(D-ie),U=Math.ceil(r/.008);for(let e=0;e<U;e++){let t=r/U,n=[j.step(b,O<.08,t),A.step(t),B.step(I[0],5.5,t),V.step(I[1],5.5,t),H.step(B.value,11,t),G.step(V.value,11,t),F.step(.13*T[1]+.05*T[0],5,t),R.step(F.value*.5+L*.9,13,t),z.step(.12*T[0]-.2*L,6,t)];e===U-1&&(x||=n.some(Boolean))}let W=ee({time:S?D:9,arm:F.value+L,hand:R.value,nod:z.value,turn:[B.value,V.value],tips:[H.value,G.value],gone:O,floor:(a-u)/s-12,travel:a/s}),q=f*(x?Y[w]:1);if(E!==(E=`${i},${a},${q}`)&&d.size(i,a,q),!d.draw(W,j.bead,{written:S?Math.min(1,D/.55):1,pull:S&&D<1.7?8*Math.sin(Math.PI*D/1.7):0,ripples:A.list}))return et();S||(e.dataset.live=`land`),x||c(),x&&C&&K(r),C=x?t:0,clearTimeout(y),x?Q():b&&k&&(y=window.setTimeout(Q,Math.max(0,k.at+J-t)+16))}function Q(){!_&&d&&h&&!document.hidden&&(_=requestAnimationFrame(q))}let ce=()=>{m=!0,Q()},$=()=>{C=0,cancelAnimationFrame(_),_=0,Q()},le=e=>{let t=e.pointerType===`touch`;(!t||n.contains(e.target))&&(k={x:e.clientX,y:e.clientY,at:performance.now(),touch:t},Q())};function ue(){f=document.createElement(`canvas`);try{d=re(f)}catch{e.dataset.live=`lost`,c();return}f.addEventListener(`webglcontextlost`,et),i.append(f),m=!0,Q()}function de(){cancelAnimationFrame(_),clearTimeout(y),_=C=0,e.dataset.live=`lost`,f?.removeEventListener(`webglcontextlost`,et),f?.remove(),d?.dispose(),d=null}function et(){de(),b||(b=!0,S=!1,D=ae,A=new I,j=new L(A),v=window.setTimeout(ue,1200))}let tt=new IntersectionObserver(([{isIntersecting:e}])=>{h=e,$()});tt.observe(e);let nt=new ResizeObserver(()=>{m=!0,f?.isConnected&&(cancelAnimationFrame(_),q(performance.now()))});for(let r of[e,n,t])nt.observe(r);Promise.allSettled(t.getAnimations({subtree:!0}).map(e=>e.finished)).then(ce);let rt=a(e,e=>{O=e,Q()},{from:0,to:0,lag:.1});if(document.addEventListener(`visibilitychange`,$),addEventListener(`pageshow`,$),addEventListener(`pointermove`,le,{passive:!0}),S)e.dataset.live=`form`,ue();else{let e=r.getAnimations()[0];e?e.finished.then(()=>!x&&ue(),()=>{}):ue()}return()=>{x=!0,clearTimeout(v),tt.disconnect(),nt.disconnect(),rt(),document.removeEventListener(`visibilitychange`,$),removeEventListener(`pageshow`,$),removeEventListener(`pointermove`,le),d&&de(),delete e.dataset.live}}export{Q as mountLive};