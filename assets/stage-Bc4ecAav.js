var e=e=>Math.min(20,e*.35),t=`attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`,n=`precision highp float;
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
  return 3. * width * (1. - sqrt(1. - k * k));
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
}`,r=`precision mediump float;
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
}`,i=1.35,a=[`size`,`light`,`ratio`,`radius`,`join`,`bevel`,`over`,`raised`,`lift`,`alpha`,`a`,`b`,`drop`,`touch`];function o(){let e=document.createElement(`canvas`),o=e.getContext(`webgl`,{antialias:!1,depth:!1,premultipliedAlpha:!0,powerPreference:`low-power`});if(!o)return null;let s=new Map,c,l,u=[],d,f,p,m=e=>{let n=o.createProgram();for(let[r,i]of[[o.VERTEX_SHADER,t],[o.FRAGMENT_SHADER,e]]){let e=o.createShader(r);o.shaderSource(e,i),o.compileShader(e),o.attachShader(n,e)}if(o.bindAttribLocation(n,0,`p`),o.linkProgram(n),o.getProgramParameter(n,o.LINK_STATUS))return n;throw Error(o.getProgramInfoLog(n)||`The lens did not link`)},h=()=>{try{c=m(n),l=m(r)}catch{return!1}return o.bindBuffer(o.ARRAY_BUFFER,o.createBuffer()),o.bufferData(o.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),o.STATIC_DRAW),o.enableVertexAttribArray(0),o.vertexAttribPointer(0,2,o.FLOAT,!1,0,0),o.pixelStorei(o.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),u=[0,1,2,3].map(e=>{let t=o.createTexture();o.activeTexture(o.TEXTURE0+e),o.bindTexture(o.TEXTURE_2D,t);for(let e of[o.TEXTURE_WRAP_S,o.TEXTURE_WRAP_T])o.texParameteri(o.TEXTURE_2D,e,o.CLAMP_TO_EDGE);for(let e of[o.TEXTURE_MIN_FILTER,o.TEXTURE_MAG_FILTER])o.texParameteri(o.TEXTURE_2D,e,o.LINEAR);return o.texImage2D(o.TEXTURE_2D,0,o.RGBA,1,1,0,o.RGBA,o.UNSIGNED_BYTE,null),t}),d=o.createFramebuffer(),f=o.getUniformLocation(l,`pace`),p=o.getUniformLocation(l,`full`),s=new Map(a.map(e=>[e,o.getUniformLocation(c,e)])),o.useProgram(c),o.uniform1i(o.getUniformLocation(c,`own`),1),o.uniform1i(o.getUniformLocation(c,`hazy`),2),g=``,!0},g=``;if(!h())return null;let _=(e,t)=>{o.activeTexture(o.TEXTURE0+e),o.texImage2D(o.TEXTURE_2D,0,o.RGBA,o.RGBA,o.UNSIGNED_BYTE,t)};return{canvas:e,make:h,lost:()=>o.isContextLost(),labels:e=>_(1,e),page(e,t){_(0,e);let{width:n,height:r}=e;if(g!==(g=`${n} ${r}`))for(let e of[2,3])o.activeTexture(o.TEXTURE0+e),o.texImage2D(o.TEXTURE_2D,0,o.RGBA,n,r,0,o.RGBA,o.UNSIGNED_BYTE,null);let a=i*t/2;o.useProgram(l),o.bindFramebuffer(o.FRAMEBUFFER,d),o.viewport(0,0,n,r),o.uniform2f(p,n,r);for(let[e,t,i,s]of[[0,3,a/n,0],[3,2,0,a/r]])o.framebufferTexture2D(o.FRAMEBUFFER,o.COLOR_ATTACHMENT0,o.TEXTURE_2D,u[t],0),o.uniform1i(o.getUniformLocation(l,`page`),e),o.uniform2f(f,i,s),o.drawArrays(o.TRIANGLES,0,3);o.bindFramebuffer(o.FRAMEBUFFER,null),o.useProgram(c)},draw(t,n,r){let{width:i,height:c}=t,l=n.ratio[0];e.width<i&&(e.width=i),e.height<c&&(e.height=c),o.viewport(0,0,i,c);for(let e of a){let t=n[e];t.length===1?o.uniform1f(s.get(e),t[0]):t.length===2?o.uniform2f(s.get(e),t[0],t[1]):o.uniform4f(s.get(e),t[0],t[1],t[2],t[3])}let u=t.getContext(`2d`),d=r.map(([e,t,n,r])=>{let a=Math.max(0,Math.floor(e*l)),o=Math.max(0,Math.floor(t*l));return[a,o,Math.min(i,Math.ceil((e+n)*l))-a,Math.min(c,Math.ceil((t+r)*l))-o]}).filter(([,,e,t])=>e>0&&t>0);o.enable(o.SCISSOR_TEST);for(let[e,t,n,r]of d)o.scissor(e,c-t-r,n,r),o.drawArrays(o.TRIANGLES,0,3);o.disable(o.SCISSOR_TEST),u.clearRect(0,0,i,c);for(let[t,n,r,i]of d)u.drawImage(e,t,e.height-c+n,r,i,t,n,r,i)},free:()=>o.getExtension(`WEBGL_lose_context`)?.loseContext()}}var s=20,c=54,l=6,u=matchMedia(`(prefers-reduced-motion: reduce)`),d=(e=0)=>({at:e,speed:0}),f=e=>Math.min(1,Math.max(0,e)),p=e=>f(e)**2*(3-2*f(e)),m=(e,t,n)=>e+(t-e)*n;function h(e,t,n,r,i){if(u.matches)return e.at=t,e.speed=0,!1;for(let a=i;a>0;a-=1/240){let i=Math.min(a,1/240);e.speed+=(n*(t-e.at)-2*r*Math.sqrt(n)*e.speed)*i,e.at+=e.speed*i}return Math.abs(t-e.at)>.002||Math.abs(e.speed)>.02||(e.at=t,e.speed=0,!1)}function g(t,n){let r=t.matches(`.glass`)?[t]:[...t.querySelectorAll(`.glass`)],i=r.find(e=>e.matches(`.glass-group`)),a=i?[...i.querySelectorAll(`a, button`)]:[],o=t.closest(`header`),u=[],g=[],_={w:0,h:0},v=d(+!o?.hasAttribute(`data-away`)),y=d(),b=d(),x=d(),S=d(),C=d(),w=d(),T={x:0,y:0,part:0,down:!1},E=null,D=!1,O=e=>{let n=e.offsetWidth/2,r=e.offsetHeight/2;for(let i=e;i&&i!==t;i=i.offsetParent)n+=i.offsetLeft,r+=i.offsetTop;return{x:n,y:r,w:e.offsetWidth/2,h:e.offsetHeight/2}},k=()=>{u=r.map(O),g=a.filter(e=>e.offsetWidth).map(O),_={w:t.offsetWidth,h:t.offsetHeight}},A=()=>g[a.filter(e=>e.offsetWidth).findIndex(e=>e.hasAttribute(`aria-current`))],j=e=>g.reduce((t,n,r)=>Math.abs(n.x-e)<Math.abs(g[t].x-e)?r:t,0);function M(){if(!o||v.at===1)return{shapes:u.map(e=>({...e})),alpha:1,apart:1};let e=v.at,t=p(e/.52),n=Math.max(0,(e-.38)/.62);return{shapes:u.map(r=>{let i=r.h*m(.35,1,p(e/.45))-c/4*Math.max(0,1-2*n);return{x:m(_.w/2,r.x,n),y:r.y-(1-t)*(_.h+20),w:Math.max(i,m(i,r.w,n)),h:i}}),alpha:p(e/.2),apart:n}}function N({shapes:e,apart:t}){if(!o)return;let n=v.at===1;r.forEach((r,i)=>{let[a,o]=[e[i],u[i]];r.style.transform=n?``:`translate(${(a.x-o.x).toFixed(2)}px, ${(a.y-o.y).toFixed(2)}px)`,r.style.opacity=n?``:`${p((t-.84)/.16).toFixed(3)}`})}return{parts:r,measure:k,group:i,move(e){let t=!1,n=e=>t||=e,r=+!o?.hasAttribute(`data-away`);n(h(v,r,r?150:260,r?.84:1,e)),n(h(C,+T.down,T.down?520:170,T.down?.8:.62,e)),n(h(w,T.down||C.at>.02?1:0,60,1,e));let a=A();if(E!==null&&i){let t=g[j(E)].w+3,r=g[0],i=g[g.length-1],a=Math.min(i.x+6,Math.max(r.x-6,E));n(h(y,a-t,700,.82,e)),n(h(b,a+t,700,.82,e))}else if(a){S.at<.02&&(y.at=a.x-a.w,b.at=a.x+a.w,y.speed=b.speed=0);let t=a.x>(y.at+b.at)/2;n(h(y,a.x-a.w,t?170:330,t?.92:.84,e)),n(h(b,a.x+a.w,t?330:170,t?.84:.92,e))}let s=Math.max(Math.abs(y.speed),Math.abs(b.speed));return n(h(x,+(E!==null||s>90),210,1,e)),n(h(S,a||E!==null?1:0,200,1,e)),t},gone:()=>!!o&&v.at<.01,raised:()=>x.at>.01&&v.at>.9,look(){let t=M();N(t);let{shapes:n}=t;n[T.part]&&(n[T.part].w+=2.4*C.at,n[T.part].h+=1.6*C.at);let[a,o]=n,l=e=>e?[e.x+28,e.y+28,e.w,e.h]:[0,0,0,0],d=(b.at-y.at)/2,p=i?n[r.indexOf(i)]:null,h=i?u[r.indexOf(i)]:null,_=g[0]?.h??0,D=E===null?A()?.w??d:d,O=f(d/Math.max(1,D)-1),k=p&&h&&S.at>.01&&v.at>.9?{x:(y.at+b.at)/2+p.x-h.x,y:p.y,w:d+2*x.at,h:_*(1-.14*O)+7*x.at}:void 0,j=n.map(e=>[e.x-e.w,e.y-e.h,2*(e.w+28),2*(e.h+28)]);if(o&&Math.abs(a.x-o.x)<a.w+o.w+56){let[e,t]=[0,1].map(e=>Math.min(j[0][e],j[1][e])),[n,r]=[0,1].map(e=>Math.max(...j.map(t=>t[e]+t[e+2])));j.splice(0,2,[e,t,n-e,r-t])}return{spots:j,a:l(a),b:l(o),join:[m(c,s,f(t.apart))],bevel:[e(2*Math.min(...n.map(e=>Math.min(e.w,e.h))))],drop:l(k),lift:[f(x.at),f(S.at)],touch:[T.x+28,T.y+28,m(900,26e3,f(w.at)),C.at],alpha:[t.alpha]}},press(e,i){let a=t.getBoundingClientRect();T={x:e.clientX-a.left,y:e.clientY-a.top,part:Math.max(0,r.findIndex(e=>e.contains(i)||i.contains(e))),down:!0},n()},release(){T.down=!1,n()},slide(){if(!i)return()=>{};let e=null,r=t=>{D=!1,t.button===0&&t.isPrimary&&(e={id:t.pointerId,x:t.clientX})},o=r=>{if(r.pointerId!==e?.id)return;let a=t.getBoundingClientRect();if(E===null){if(Math.abs(r.clientX-e.x)<l)return;if(D=!0,i.setPointerCapture(r.pointerId),!A()){let t=g[j(e.x-a.left)];y.at=t.x-t.w,b.at=t.x+t.w}}E=r.clientX-a.left,T.x=E,T.down=!0,n()},s=t=>{if(t.pointerId!==e?.id||(e=null,E===null))return;let{top:r,bottom:o}=i.getBoundingClientRect(),s=a.filter(e=>e.offsetWidth)[j(E)];E=null,T.down=!1,t.type===`pointerup`&&t.clientY>r-48&&t.clientY<o+48&&(D=!1,s.click()),D=!0,setTimeout(()=>D=!1),n()},c=e=>{D&&e.isTrusted&&(e.preventDefault(),e.stopPropagation())},u=e=>e.preventDefault();return i.addEventListener(`pointerdown`,r),i.addEventListener(`pointermove`,o),i.addEventListener(`pointerup`,s),i.addEventListener(`pointercancel`,s),i.addEventListener(`click`,c,!0),i.addEventListener(`dragstart`,u),()=>{i.removeEventListener(`pointerdown`,r),i.removeEventListener(`pointermove`,o),i.removeEventListener(`pointerup`,s),i.removeEventListener(`pointercancel`,s),i.removeEventListener(`click`,c,!0),i.removeEventListener(`dragstart`,u)}},settle(){for(let e of r)e.style.transform=e.style.opacity=``}}}var _=`.glass-body`,v=`path, ellipse, circle, line, rect, polyline, polygon`,y=28,b=e=>e===`transparent`||/(,|\/)\s*0\)$/.test(e),x=(e,t)=>e.right>t.left&&e.left<t.right&&e.bottom>t.top&&e.top<t.bottom;function S(e,t,n){let r=Math.min(n,t.width/2,t.height/2);e.beginPath(),e.moveTo(t.left+r,t.top),e.arcTo(t.right,t.top,t.right,t.bottom,r),e.arcTo(t.right,t.bottom,t.left,t.bottom,r),e.arcTo(t.left,t.bottom,t.left,t.top,r),e.arcTo(t.left,t.top,t.right,t.top,r),e.closePath()}function C(e,t){let n=e=>Number(t.getAttribute(e))||0,r=new Path2D(t.getAttribute(`d`)??void 0);if(t.matches(`ellipse, circle`))r.ellipse(n(`cx`),n(`cy`),n(`rx`)||n(`r`),n(`ry`)||n(`r`),0,0,7);else if(t.matches(`rect`))r.rect(n(`x`),n(`y`),n(`width`),n(`height`));else if(t.matches(`line`))r.moveTo(n(`x1`),n(`y1`)),r.lineTo(n(`x2`),n(`y2`));else if(t.matches(`polyline, polygon`)){let e=(t.getAttribute(`points`)?.match(/-?[\d.]+/g)??[]).map(Number);for(let t=0;t<e.length;t+=2)r.lineTo(e[t],e[t+1])}let i=getComputedStyle(t);i.fill!==`none`&&(e.fillStyle=i.fill,e.fill(r)),i.stroke!==`none`&&(e.strokeStyle=i.stroke,e.lineWidth=parseFloat(i.strokeWidth),e.lineCap=i.strokeLinecap,e.stroke(r))}function w(e){let t=new Map,n=document.createRange(),r=new Map,i=[],a=!0,o=new IntersectionObserver(n=>{for(let{target:e,isIntersecting:r}of n){let n=t.get(e);n&&(n.seen=r)}e()},{rootMargin:`80px`});function s(e,t){let n=getComputedStyle(e),r=e instanceof SVGSVGElement,i=!r&&[...e.childNodes].some(e=>e.nodeType===3&&/\S/.test(e.nodeValue)),a=!b(n.backgroundColor)||parseFloat(n.borderTopWidth)>0&&!b(n.borderTopColor);return!i&&!a&&!r&&!(e instanceof HTMLImageElement||e instanceof HTMLCanvasElement)?null:{el:e,box:a,text:i,shapes:r?[...e.querySelectorAll(v)].filter(e=>!e.closest(`defs, clipPath, mask`)):void 0,clip:t,seen:!1}}function c(){a=!1,i=[];let e=(n,r)=>{for(let a of n.children){if(a.matches(`script, style, .sr, .glass-body`)||a instanceof SVGSVGElement&&!a.clientWidth)continue;let n=t.get(a)??null;n||(n=s(a,r))&&(t.set(a,n),o.observe(a)),n&&i.push(n),a instanceof SVGSVGElement||e(a,a.childElementCount&&getComputedStyle(a).overflowY!==`visible`?a:r)}};e(document.body,null);let n=new Set(i);for(let[e,i]of t)n.has(i)||(t.delete(e),r.delete(e),o.unobserve(e))}function l(e,t,r){let i=t.getBoundingClientRect(),a=e.measureText(`Hg`),o=a.fontBoundingBoxAscent??r*.95,s=a.fontBoundingBoxDescent??r*.24,c=[];for(let e of t.childNodes)if(e.nodeType===3)for(let{0:t,index:a}of e.nodeValue.matchAll(r>y?/\S/gu:/\S+/g)){n.setStart(e,a),n.setEnd(e,a+t.length);let r=n.getClientRects()[0];r?.width&&c.push({text:t,x:r.left-i.left,y:r.top-i.top+(r.height+o-s)/2,w:r.width})}return c}function u(e,t,n,i){let{el:a}=t,o=getComputedStyle(a);if(o.visibility===`hidden`)return;let s=parseFloat(o.borderTopLeftRadius)||0;if(t.box){let t=parseFloat(o.borderTopWidth);b(o.backgroundColor)||(S(e,n,s),e.fillStyle=o.backgroundColor,e.fill()),t>0&&!b(o.borderTopColor)&&(e.fillStyle=e.strokeStyle=o.borderTopColor,e.lineWidth=t,parseFloat(o.borderLeftWidth)>0?(S(e,n,s),e.stroke()):e.fillRect(n.left,n.top,n.width,t))}if(a instanceof HTMLImageElement||a instanceof HTMLCanvasElement){let t=r.get(a)??a,[o,c]=t instanceof HTMLImageElement?[t.naturalWidth,t.naturalHeight]:[t.width,t.height],l=Math.max(n.left,i.left),u=Math.max(n.top,i.top),d=Math.min(n.right,i.right),f=Math.min(n.bottom,i.bottom),p=o/n.width,m=c/n.height;if(!o||!c||d-l<1||f-u<1)return;e.save(),s&&(S(e,n,s),e.clip()),e.drawImage(t,(l-n.left)*p,(u-n.top)*m,(d-l)*p,(f-u)*m,l,u,d-l,f-u),e.restore()}for(let n of t.shapes??[]){let t=n.getScreenCTM();t&&(e.save(),e.transform(t.a,t.b,t.c,t.d,t.e,t.f),C(e,n),e.restore())}if(t.text&&!b(o.color)){let r=parseFloat(o.fontSize);e.font=`${o.fontStyle} ${o.fontWeight} ${o.fontSize} ${o.fontFamily}`,e.fillStyle=o.color,t.runs??=l(e,a,r);for(let{text:a,x:o,y:s,w:c}of t.runs){let t=n.top+s;t>i.top-r&&t<i.bottom+r&&e.fillText(a,n.left+o,t,c+1)}}}let d=new MutationObserver(n=>{let r=!1;for(let{target:e,type:i,addedNodes:o,removedNodes:s}of n){let n=e instanceof Element?e:e.parentElement;if(n&&!n.closest(_)){i===`childList`&&(a=!0,[...o,...s].some(e=>e.nodeType===3)&&t.delete(n));for(let e=n;e;e=e.parentElement){let n=t.get(e);n&&(n.runs=void 0)}r=!0}}r&&e()});return d.observe(document.body,{subtree:!0,childList:!0,characterData:!0}),{keep(e){let t=e.getContext(`webgl2`)??e.getContext(`webgl`);if(!t||t.getContextAttributes()?.preserveDrawingBuffer!==!1)return;let n=r.get(e);n||r.set(e,n=document.createElement(`canvas`));let i=Math.min(1,e.clientWidth/e.width),[a,o]=[Math.round(e.width*i),Math.round(e.height*i)];n.width!==a&&(n.width=a),n.height!==o&&(n.height=o);let s=n.getContext(`2d`);s.clearRect(0,0,a,o),s.drawImage(e,0,0,a,o)},relayout(){for(let e of t.values())e.runs=void 0},paint(e,t,n,r,o){a&&c();let s=new Map,l=e=>{if(!e||e===document.body)return 1;let t=s.get(e);return t===void 0&&s.set(e,t=Number(getComputedStyle(e).opacity)*l(e.parentElement)),t};e.setTransform(n,0,0,n,-t.left*n,-t.top*n);for(let n of i){if(!n.seen||!o(n.el))continue;let i=n.el.getBoundingClientRect();if(!r.some(e=>x(i,e)))continue;let a=l(n.el);if(!(a<.02)){if(e.save(),e.globalAlpha=a,n.clip){let t=n.clip.getBoundingClientRect();e.beginPath(),e.rect(t.left,t.top,t.width,t.height),e.clip()}u(e,n,i,t),e.restore()}}},stop(){o.disconnect(),d.disconnect()}}}var T=()=>{let e=document.createElement(`canvas`);return{canvas:e,pen:e.getContext(`2d`)}},E=(e,t,n)=>{let[r,i]=[Math.max(1,Math.round(t)),Math.max(1,Math.round(n))];e.width!==r&&(e.width=r),e.height!==i&&(e.height=i)};function D(){let e=o();if(!e)return null;let t=new Set,n=T(),r=T();r.canvas.hidden=!0,document.body.append(r.canvas);let i=0,a=0,s=0,c=0,l=null,u=null,d={x:0,y:-180},f=document.createElement(`span`);f.style.cssText=`position:fixed;top:0;left:0;height:1px;visibility:hidden;pointer-events:none`,document.body.append(f);let p=0,m=new ResizeObserver(()=>{p&&x(),p=0});m.observe(f);let h=()=>{p||(f.style.width=f.style.width===`1px`?`2px`:`1px`),p=1},g=(e=0)=>{a=Math.max(a,performance.now()+e),i||=requestAnimationFrame(e=>{i=0,c=e,h()})},_=(e=0)=>{for(let e of t)e.fresh=!1;g(e)},v=w(()=>_(60));function y(e){let t=-2.36+.7*Math.sin(scrollY/460),n=u??{x:innerWidth*.4+340*Math.cos(t),y:60+340*Math.sin(t)},r=1-Math.exp(-e/.09);return d.x+=(n.x-d.x)*r,d.y+=(n.y-d.y)*r,Math.abs(n.x-d.x)+Math.abs(n.y-d.y)>1}function b(t){let{host:i,view:a,over:o,scope:s}=t,c=i.getBoundingClientRect();if(!c.width)return;let u={left:c.left-28,top:c.top-28,right:c.right+28,bottom:c.bottom+28},f=c.width+56,p=c.height+56,m=Math.min(devicePixelRatio,o?2:3),h=o?m:Math.min(1.5,m),g=t.body.look(),_=g.spots.map(([e,t,n,r])=>({left:u.left+e,top:u.top+t,right:u.left+e+n,bottom:u.top+t+r}));E(a,f*m,p*m),l===t&&t.fresh||(E(n.canvas,f*h,p*h),n.pen.setTransform(1,0,0,1,0,0),n.pen.fillStyle=getComputedStyle(document.documentElement).backgroundColor,n.pen.fillRect(0,0,n.canvas.width,n.canvas.height),v.paint(n.pen,u,h,_,e=>!s.contains(e)&&!e.closest(`.site-header, .skip-link, .sitter`)),e.page(n.canvas,h),l=t,t.fresh=!0);let y=t.body.raised();y&&(E(r.canvas,f*m,p*m),r.pen.setTransform(1,0,0,1,0,0),r.pen.clearRect(0,0,r.canvas.width,r.canvas.height),v.paint(r.pen,u,m,_,e=>i.contains(e)),e.labels(r.canvas)),i.toggleAttribute(`data-raised`,y),e.draw(a,{...g,size:[f,p],ratio:[m],light:[d.x-u.left,d.y-u.top],radius:[parseFloat(getComputedStyle(t.body.parts[0]).borderTopLeftRadius)||0],over:[+o],raised:[+y]},g.spots),i.dataset.glass=``}function x(){let n=c;if(e.lost()||document.hidden)return;let r=s?Math.min(.05,Math.max(0,n-s)/1e3):1/60,i=n<a;if(i)for(let e of t)e.fresh=!1;i=y(r)||i;for(let e of t){if(!e.seen)continue;let t=e.body.move(r);i||=t,e.body.gone()&&!t?e.body.look():getComputedStyle(e.host).visibility!==`hidden`&&b(e)}s=i?n:0,i&&g()}let S=e=>{e.target instanceof HTMLCanvasElement&&v.keep(e.target);for(let e of t)e.fresh=!1;h()},C=()=>_(500),D=()=>{v.relayout();for(let e of t)e.body.measure();_(60)},O=e=>{e.preventDefault();for(let e of t)e.body.settle(),delete e.host.dataset.glass},k=()=>{l=null,e.make()&&D()},A=e=>{e.target instanceof HTMLImageElement&&D()},j=e=>{e.pointerType!==`touch`&&(u={x:e.clientX,y:e.clientY},g())},M=()=>{u=null,g()},N=new IntersectionObserver(e=>{for(let{target:n,isIntersecting:r}of e)for(let e of t)e.host===n&&(e.seen=r);_()}),P=new ResizeObserver(D);P.observe(document.body);let F=new MutationObserver(()=>g());return addEventListener(`scroll`,C,{passive:!0}),addEventListener(`pointermove`,j,{passive:!0}),document.documentElement.addEventListener(`pointerleave`,M),document.addEventListener(`drawn`,S,!0),document.addEventListener(`load`,A,!0),document.addEventListener(`visibilitychange`,D),document.fonts.addEventListener(`loadingdone`,D),e.canvas.addEventListener(`webglcontextlost`,O),e.canvas.addEventListener(`webglcontextrestored`,k),{wake:g,add(e){e.body.measure(),t.add(e),N.observe(e.host),P.observe(e.host);let{group:n}=e.body;n&&(P.observe(n),F.observe(n,{subtree:!0,attributeFilter:[`aria-current`]}));let r=e.host.closest(`header`);r&&F.observe(r,{attributeFilter:[`data-away`]})},remove(e){return t.delete(e),N.unobserve(e.host),P.unobserve(e.host),l===e&&(l=null),!t.size},stop(){cancelAnimationFrame(i),m.disconnect(),f.remove(),v.stop(),r.canvas.remove(),N.disconnect(),P.disconnect(),F.disconnect(),removeEventListener(`scroll`,C),removeEventListener(`pointermove`,j),document.documentElement.removeEventListener(`pointerleave`,M),document.removeEventListener(`drawn`,S,!0),document.removeEventListener(`load`,A,!0),document.removeEventListener(`visibilitychange`,D),document.fonts.removeEventListener(`loadingdone`,D),e.canvas.removeEventListener(`webglcontextlost`,O),e.free()}}}var O;function k(e){if(!(O??=D()))return null;let{wake:t}=O,n=e.querySelector(`:scope > .glass-body`).appendChild(document.createElement(`canvas`));n.style.cssText=`inset:-28px;width:calc(100% + 56px);height:calc(100% + 56px)`;let r=g(e,t),i={host:e,view:n,body:r,over:e.hasAttribute(`data-over`),scope:e.closest(`header`)??e,seen:!1,fresh:!1};O.add(i);let a=r.slide();return{press:r.press,release:r.release,stop(){a(),r.settle(),n.remove(),delete e.dataset.glass,e.removeAttribute(`data-raised`),O?.remove(i)&&(O.stop(),O=void 0)}}}export{k as mount};