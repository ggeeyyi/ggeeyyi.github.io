
/* The prototype's opaque cruise visor hides a second windscreen.
   The radome pivots at fuselage station 5.5 m, 1.3 m below datum. */
function linkVisor(root){
 const raised=root.getObjectByName('VisorUp'),lowered=root.getObjectByName('VisorDown');
 if(!raised||!lowered)return ()=>{};
 const groups=[];
 lowered.traverse(part=>{
  if(!part.isMesh)return;
  const {position,normal}=part.geometry.attributes,ids=[];
  for(let i=0;i<position.count;i++)if(position.getX(i)<5.501)ids.push(i);
  if(!ids.length)return;
  groups.push({position,normal,p:position.array.slice(),n:normal.array.slice(),ids});
 });
 let previous=-1;
 return function setDroop(degrees){
  if(Math.abs(previous-degrees)<.002&&degrees!==0)return;
  if(degrees===previous)return;
  previous=degrees;
  raised.visible=degrees<.01;
  lowered.visible=!raised.visible;
  if(!lowered.visible)return;
  const a=(degrees-.001)*Math.PI/180,co=Math.cos(a),si=Math.sin(a);
  for(const {position,normal,p,n,ids} of groups){
   for(const i of ids){
     const x=p[3*i]-5.5,y=p[3*i+1]+1.3,dx=n[3*i],dy=n[3*i+1];
     position.setXY(i,5.5+co*x-si*y,-1.3+si*x+co*y);
     normal.setXY(i,co*dx-si*dy,si*dx+co*dy);
   }
   position.needsUpdate=normal.needsUpdate=true;
  }
 }
}


// Concorde 001 flight. Everything on screen is a function of T, so any moment can be scrubbed to.
const root = document.getElementById('flight');
const $ = (s) => root.querySelector(s);
const stage = $('[data-stage]'), canvas = $('[data-canvas]'), still = $('[data-still]'), seek = $('[data-seek]');
const calm = matchMedia('(prefers-reduced-motion: reduce)'), coarse = matchMedia('(pointer: coarse)').matches;
const END = 80, TOUCH = 71.2, RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const u = clamp((v - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };

// Monotone cubic through [time, value] keys. No overshoot, so wheels never dip through the runway.
function track(keys) {
  const n = keys.length, slope = [], m = [];
  for (let i = 0; i < n - 1; i++) slope[i] = (keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0]);
  for (let i = 0; i < n; i++) {
    const a = slope[i - 1], b = slope[i];
    m[i] = i && i < n - 1 && a * b > 0 ? 2 * a * b / (a + b) : 0;
  }
  return (t) => {
    let i = 0;
    while (i < n - 2 && t > keys[i + 1][0]) i++;
    const h = keys[i + 1][0] - keys[i][0], u = clamp((t - keys[i][0]) / h, 0, 1), v = 1 - u;
    return keys[i][1] * v * v * (1 + 2 * u) + keys[i + 1][1] * u * u * (3 - 2 * u) + h * u * v * (m[i] * v - m[i + 1] * u);
  };
}
const tr = Object.fromEntries(Object.entries({
  speed: [[0, 0], [1.4, 0], [9.4, 87.67], [14, 150], [25, 452], [38, 567], [54, 567], [61, 380], [67, 110], [TOUCH, 85.79], [77.5, 8], [END, 0]],
  climb: [[0, 0], [9.2, 0], [11, 9], [14, 130], [18, 1700], [21, 4200], [25, 8000], [32, 17000], [56, 17000], [61, 5000], [65, 900], [68, 130], [70, 20], [TOUCH, 0], [END, 0]],
  pitch: [[0, 0], [7.8, 0], [9.8, 12.5], [14, 11], [25, 4], [38, 3], [54, 3], [61, 1], [67, 8], [TOUCH, 10], [72.2, 9], [75, 0], [END, 0]],
  bank: [[0, 0], [14, 0], [19, -10], [25, 0], [38, 7], [46, 15], [54, 8], [60, -6], [66, 0], [END, 0]],
  nose: [[0, 5], [13, 5], [17, 0], [63, 0], [67, 17.5], [76, 17.5], [END, 5]],
  gear: [[0, 1], [11.2, 1], [13.6, 0], [65, 0], [67.5, 1], [END, 1]],
  heat: [[0, .25], [2, 1], [14, 1], [20, .6], [30, .4], [38, .25], [54, .25], [60, 0], [END, 0]],
  az: [[0, 36], [8, 29], [11, 18], [17, 8], [25, 24], [33, 35], [38.5, 20], [46, 26], [54, 18], [60, 32], [66, 22], [71, 30], [END, 40]],
  el: [[0, -2], [8, -1.2], [11, -3], [17, 7], [25, 13], [32, 4], [38.5, -60], [42, -69], [46, -77], [48, -78], [54, -68], [60, -16], [66, 7], [71, 1], [END, -1.5]],
  dist: [[0, 70], [8, 65], [11, 74], [17, 74], [25, 78], [33, 80], [38.5, 95], [46, 98], [54, 94], [60, 78], [66, 75], [71, 74], [END, 69]],
  sunAz: [[0, 78], [11, 74], [17, 66], [25, 50], [33, 44], [38.5, 35], [46, 51], [48, 54], [54, 33], [60, 40], [66, 62], [END, 78]],
  sunEl: [[0, 50], [14, 53], [25, 58], [38.5, 65], [42, 74], [46, 83], [48, 85], [54, 74], [62, 67], [71, 61], [END, 61]],
  sunI: [[0, 3.4], [25, 4.4], [60, 4.2], [END, 3.6]],
  umbra: [[0, -600e3], [25, -240e3], [38, -56e3], [46, 0], [54, 56e3], [62, 240e3], [END, 600e3]],
  expo: [[0, 1.1], [14, 1], [25, .9], [38, 1.3], [54, 1.3], [60, .95], [END, 1]],
  vis: [[0, 3400], [9.4, 3800], [14, 14000], [21, 50000], [32, 95000], [56, 95000], [63, 40000], [68, 9000], [TOUCH, 5200], [END, 4600]],
  sea: [[0, 0], [10, 0], [14, .9], [22, 1], [30, 0], [END, 0]],
  cloud: [[0, 0], [12, 0], [16, .9], [34, .95], [56, .9], [64, .35], [68, 0], [END, 0]],
  cirrus: [[0, 1], [14, .8], [25, .25], [38, 0], [56, .1], [66, .5], [END, .7]],
  ridge: [[0, 1], [12, 1], [16, 0], [64, 0], [69, .35], [END, .35]],
  route: [[0, 0], [9, 0], [14, .04], [25, .2], [38, .34], [54, .8], [64, .94], [TOUCH, 1], [END, 1]],
}).map(([k, v]) => [k, track(v)]));

// Time, zenith, middle sky, horizon, ground, sunlight.
const LOOK = [
  [0, '0e3164', '4885c0', 'e0d4b9', '67594e', 'fff0dc'], [14, '123473', '659dd9', 'd8e4ed', '475865', 'fff4df'],
  [25, '071f55', '2f6aaf', 'cfe0ee', '9a7048', 'fff0dc'], [54, '071f55', '2f6aaf', 'dcdcd8', '9a7048', 'fff0dc'],
  [61, '0a2a66', '4a86c4', 'f0dcc0', 'a87848', 'ffe6c4'], [68, '2a5a94', '93a9b8', 'e9d8bb', '9c7450', 'fff0da'],
  [END, '325998', '8aa8c4', 'e4caa1', '8a6446', 'ffedc9'],
];
const linear = (hex, c) => ((parseInt(hex.slice(c * 2, c * 2 + 2), 16) / 255 + .055) / 1.055) ** 2.4;
const look = [1, 2, 3, 4, 5].map((col) => [0, 1, 2].map((c) => track(LOOK.map((row) => [row[0], linear(row[col], c)]))));

const travelled = [0], STEP = .025;
for (let t = STEP; t < END + STEP; t += STEP) travelled.push(travelled.at(-1) + tr.speed(t - STEP / 2) * STEP);
const travel = (t) => { const i = Math.min(t / STEP, travelled.length - 1.001), j = i | 0; return travelled[j] + (travelled[j + 1] - travelled[j]) * (i - j); };

// Sky, terrain, runway, clouds and the Moon's shadow in one pass, evaluated along each view ray.
const SKY = /* glsl */`
precision highp float; varying vec3 vD;
uniform vec3 uZen,uMid,uHor,uGnd,uSunC,uSun; uniform vec4 uAir,uEcl,uMix; uniform vec2 uCam; uniform float uVis,uPx;
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<OCT;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s/(1.-2.*a);}
float bar(float x,float w,float px){return clamp((w-abs(x))/px+.5,0.,1.)*min(1.,2.*w/px);}
float night(vec3 d){return clamp(uEcl.y*1.6-.6*(.5-.5*d.x*sign(-uEcl.x)),0.,1.);}
float umbra(vec2 x){return 1.-smoothstep(52e3,84e3,length(vec2(-x.x-uEcl.x,x.y)));}
vec3 sky(vec3 d){
  float y=max(d.y,0.),a=.5+.5*dot(normalize(d.xz+1e-5),normalize(uSun.xz));
  vec3 c=mix(uMid,uZen,smoothstep(.03,.46,y));
  c=mix(c,uHor*(.42+.75*a*a),exp(-y*8.5))+uHor*pow(a,5.)*exp(-y*20.)*.55;
  vec3 e=mix(vec3(.012,.042,.15),vec3(.012,.035,.105),smoothstep(0.,.5,y));
  e+=vec3(.02,.075,.17)*exp(-y*9.)+vec3(1.,.36,.09)*exp(-y*42.)*.6;
  return mix(c,e,night(d));
}
vec3 star(vec3 c,vec3 d){
  if(dot(d,uSun)<.2)return c;
  float R=.0155,w=uPx/R*1.1+.01,k=smoothstep(.8,1.,uEcl.y); vec3 tx=normalize(cross(uSun,vec3(0,1,0)));
  vec2 q=vec2(dot(d,tx),dot(d,cross(tx,uSun)))/R+1e-4,u=normalize(q);
  float r=length(q),open=smoothstep(1.05-w,1.05+w,length(q-vec2(uEcl.z,uEcl.z*.35))),s=n(u*2.6+4.)*.6+n(u*8.+9.)*.4;
  c*=mix(1.,open,k);
  c+=uSunC*(1.-uEcl.y)*(exp(-r*.16)*.9+exp(-r*.045)*.16);
  c+=vec3(.86,.93,1.)*k*open*(exp(-max(r-1.,0.)*1.5)*1.7+s*s*exp(-max(r-1.,0.)*mix(1.2,.22,s))*1.5+exp(-r*.11)*.05);
  return c+uSunC*24.*uEcl.w*open*(1.-smoothstep(1.-w,1.+w,r));
}
float plan(vec2 q,float s){
  float x=q.x+31.,u=clamp((x-17.)/33.,0.,1.),wing=12.8*(.18*smoothstep(0.,.45,u)+.82*smoothstep(.25,1.,u))*smoothstep(51.+s,51.-s,x);
  return smoothstep(s,-s,abs(q.y)-max(wing,1.45*smoothstep(0.,9.,x)))*smoothstep(-s,s,x)*smoothstep(56.+s,56.-s,x);
}
vec3 ground(vec3 d,float t){
  vec2 x=uCam+d.xz*t,g=vec2(uAir.x-x.x,x.y),v=abs(normalize(d.xz+1e-5));
  float s=uAir.y-x.x,px=t*uPx,iy=1./max(-d.y,2e-4),fz=px*(v.y*iy+v.x)+.01,fs=px*(v.x*iy+v.y)+.01,z=abs(x.y);
  float big=fbm(g*.00028),mid=mix(.5,fbm(g*.011),exp(-t/1400.)),fine=mix(.5,n(g*1.7),exp(-t/70.));
  vec3 c=uGnd*(.35+.75*big+.35*mid+.2*fine); c=mix(c,c*vec3(1.3,.9,.66),smoothstep(.45,.75,fbm(g*.00007+3.)));
  vec3 sea=vec3(.006,.03,.075)*(.8+.4*big)+uSunC*pow(max(dot(vec3(d.x,-d.y,d.z),uSun),0.),24.)*.35; c=mix(c,sea,uMix.x);
  if(uAir.w<900.){
    float rw=bar(x.y,22.5,fz)*step(-90.,s)*step(s,3200.);
    vec3 a=vec3(.05,.052,.058)*(.65+.5*mid+.4*fine);
    a*=1.-.4*bar(z-4.,1.6,fz+1.)*(.4+.6*n(vec2(s*.02,x.y))); a*=1.-.3*bar(mod(s,7.5)-3.75,.04,fs);
    float p=bar(x.y,.45,fz)*bar(mod(s,50.)-25.,15.,fs)+bar(z-21.,.45,fz)+bar(s-420.,22.,fs)*bar(z-9.,3.,fz);
    p+=bar(s-25.,15.,fs)*bar(mod(z,3.6)-1.8,.9,fz)*step(z,18.);
    a=mix(a,vec3(.5,.49,.46)*(.7+.45*fine),min(p,1.)*.85);
    c=mix(c,mix(a,sky(vec3(d.x,-d.y,d.z)),.32*pow(1.+d.y,10.)),rw);
    vec2 e=vec2(mod(s,60.)-30.,x.y-sign(x.y)*23.6),h=normalize(vec2(-d.x,d.z));
    float l=length(vec2(dot(e,h)/iy,dot(e,vec2(-h.y,h.x)))),m=.16+px*1.1;
    c+=vec3(1.,.66,.34)*(smoothstep(m,0.,l)*3.+exp(-l*2.2)*.22)*step(-90.,s)*step(s,3200.);
    vec2 projectedShadow=uSun.xz/max(uSun.y,.06)*uAir.z;
    c*=1.-.78*plan(x,1.6+uAir.z*.45)*exp(-uAir.z*.05); c*=1.-.5*plan(x+projectedShadow,.5+uAir.z*.05);
  }
  return c*mix(vec3(1.),vec3(.02,.035,.08),umbra(x));
}
void main(){
  vec3 d=normalize(vD),c=sky(d); float H=uAir.w,day=1.-uEcl.y;
  if(d.y>0.){
    vec2 q=d.xz/(d.y+.16),w=normalize(d.xz);
    c+=(uHor*.55+uMid*.5)*smoothstep(.45,.85,fbm(q*vec2(1.1,3.4)+uAir.x*2e-5))*smoothstep(.015,.16,d.y)*uMix.z*.5*day;
    q=d.xz/(1.+d.y)*70.; float id=hash(floor(q));
    c+=step(.988,id)*smoothstep(.1,.0,length(fract(q)-.5))*uEcl.y*uEcl.w*smoothstep(.12,.4,d.y)*.5;
    c=star(c,d);
    float r=(.008+.022*n(w*6.+2.)+.005*n(w*46.))*uMix.w;
    c=mix(c,mix(sky(vec3(d.x,.004,d.z)),uZen*.6+uGnd*.2,.62),smoothstep(r+uPx,r-uPx,d.y)*step(.01,uMix.w));
  }else{
    float t=H/max(-d.y,2e-4);
    c=mix(ground(d,t),sky(normalize(vec3(d.x,.004,d.z))),1.-exp(-t/uVis));
  }
  float dh=2600.-H,tc=abs(d.y)>1e-4?dh/d.y:-1.;
  if(tc>0.&&uMix.y>.01){
    vec2 x=uCam+d.xz*tc,g=vec2(uAir.x-x.x,x.y)*.00032; float f=fbm(g),lit=clamp(.55+(f-fbm(g+vec2(-uSun.x,uSun.z)*.16))*2.8,0.,1.);
    vec3 k=mix(uMid*.55+uHor*.08,uSunC*.95+.08,lit)*mix(vec3(1.),vec3(.03,.05,.12),umbra(x));
    c=mix(c,k,smoothstep(.47,.7,f)*uMix.y*smoothstep(0.,420.,abs(dh))*exp(-tc/(uVis*.9))*.94);
  }
  c=mix(c,(uMid+uHor)*.45,exp(-dh*dh/9e4)*uMix.y*.7);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

async function createScene() {
  const [THREE, { GLTFLoader }, { OrbitControls }] = await Promise.all([
    import('./vendor/three.module.js'), import('./vendor/GLTFLoader.js'), import('./vendor/OrbitControls.js')]);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const ctx=renderer.getContext(), info=ctx.getExtension('WEBGL_debug_renderer_info');
  const software=info && /swiftshader|llvmpipe|software rasterizer/i.test(ctx.getParameter(info.UNMASKED_RENDERER_WEBGL));
  const lightMode=software || coarse || (navigator.hardwareConcurrency && navigator.hardwareConcurrency<5);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = !lightMode;
  const loader = new GLTFLoader();
  const [plane, gear] = await Promise.all([loader.loadAsync('assets/flight/plane.glb'), loader.loadAsync('assets/flight/gear.glb').catch(() => null)]);

  const scene = new THREE.Scene(), envScene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .5, 1200);
  const u = {};
  for (const k of ['uZen', 'uMid', 'uHor', 'uGnd', 'uSunC', 'uSun']) u[k] = { value: new THREE.Vector3() };
  for (const k of ['uAir', 'uEcl', 'uMix']) u[k] = { value: new THREE.Vector4() };
  Object.assign(u, { uCam: { value: new THREE.Vector2() }, uVis: { value: 1 }, uPx: { value: .001 } });
  const skyMat = new THREE.ShaderMaterial({ uniforms: u, defines: { OCT: software ? 2 : lightMode ? 3 : 5 }, side: THREE.DoubleSide, depthTest: false, depthWrite: false, fragmentShader: SKY,
    vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);}' });
  for (const s of [scene, envScene]) {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), skyMat);
    dome.frustumCulled = false; dome.renderOrder = -1; s.add(dome);
  }
  const pmrem = lightMode ? null : new THREE.PMREMGenerator(renderer);
  const skyFill = new THREE.HemisphereLight(0xffffff,0xaab3c7,1.0);
  if(lightMode) scene.add(skyFill);
  let env = null, envT = -9, envAt = 0;

  // Nose station 0 sits at x = -31 so the aircraft turns about its pivot.
  const craft = new THREE.Group(), legs = new THREE.Group();
  craft.rotation.order = 'ZYX';
  const shift = -31 - new THREE.Box3().setFromObject(plane.scene).min.x;
  plane.scene.position.x += shift; craft.add(plane.scene, legs); scene.add(craft);
  let hip = 0;
  if (gear) { gear.scene.position.x += shift; legs.add(gear.scene); hip = new THREE.Box3().setFromObject(gear.scene).max.y; }
  craft.updateMatrixWorld(true);

  // The lowest vertex per half metre gives true ground clearance at any pitch. Nozzle meshes place the reheat.
  const low = new Map(), nozzles = [], p = new THREE.Vector3();
  craft.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = !lightMode;
    const mats = [].concat(o.material), pos = o.geometry.attributes.position;
    const hot = /nozzle|exhaust|reheat|afterburn/i.test(o.name + mats.map((m) => m.name));
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      const b = Math.round(p.x * 2);
      if (!low.has(b) || low.get(b)[1] > p.y) low.set(b, [p.x, p.y]);
      if (hot) nozzles.push(p.toArray());
    }
  });
  const feet = [...low.values()]; if (!gear) feet.push([4, -5]);
  const standing = (a) => feet.reduce((h, [x, y]) => Math.max(h, x * Math.sin(a) - y * Math.cos(a)), 0);
  const flame = new THREE.ShaderMaterial({ uniforms: { uP: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying float h,f;void main(){h=uv.y;vec4 q=modelViewMatrix*vec4(position,1.);f=abs(dot(normalize(normalMatrix*normal),normalize(-q.xyz)));gl_Position=projectionMatrix*q;}',
    fragmentShader: 'varying float h,f;uniform float uP;void main(){gl_FragColor=vec4(mix(vec3(.22,.2,1.),vec3(1.,.6,.3),h*h)*pow(h,2.2)*f*uP*1.7,1.);}' });
  const cone = new THREE.CylinderGeometry(.46, .12, 9, 18, 1, true).rotateZ(Math.PI / 2).translate(4.5, 0, 0);
  for (const side of [-1, 1]) {
    const own = nozzles.filter((v) => v[2] * side > 1), zs = own.map((v) => Math.abs(v[2]));
    const split = (zs.reduce((a, b) => Math.min(a, b), 99) + zs.reduce((a, b) => Math.max(a, b), 0)) / 2;
    for (const half of [own.filter((v) => Math.abs(v[2]) < split), own.filter((v) => Math.abs(v[2]) >= split)]) {
      if (!half.length) continue;
      const tail = half.reduce((m, v) => Math.max(m, v[0]), -99), rim = half.filter((v) => v[0] > tail - .4);
      const jet = new THREE.Mesh(cone, flame);
      jet.position.set(tail - .3, rim.reduce((s, v) => s + v[1], 0) / rim.length, rim.reduce((s, v) => s + v[2], 0) / rim.length);
      craft.add(jet);
    }
  }
  const visor = linkVisor(plane.scene);
  const inspection=inspectionCamera(THREE,renderer,plane,gear);

  const sun = new THREE.DirectionalLight(), fill = new THREE.DirectionalLight();
  sun.castShadow = !lightMode; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = .08; sun.shadow.bias = -.0004;
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 20, far: 200 });
  scene.add(sun, sun.target, fill, fill.target);

  const target = new THREE.Vector3(0, 1, 0), key = new THREE.Vector3(), from = new THREE.Vector3();
  const controls = new OrbitControls(camera, canvas);
  controls.addEventListener('change',()=>{dirty=true});
  Object.assign(controls, { enabled: false, enableZoom: false, enablePan: false, enableDamping: !calm.matches, rotateSpeed: .55 });
  controls.target.copy(target); canvas.style.touchAction = 'pan-y';
  let mode = 'track', blend = 1, wide = 1, fit = 1, narrow = 0, height = 1, scale = software ? .68 : Math.min(devicePixelRatio, lightMode ? 1.15 : 1.5), slow = 0;
  const size = () => {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    camera.aspect = w / h; camera.updateProjectionMatrix();
    fit = Math.max(.93, 1.57 / camera.aspect); narrow = 1 - Math.min(1, Math.atan(.2867 * camera.aspect) / (27 * RAD));
    renderer.setPixelRatio(scale); renderer.setSize(w, h, false); height = h * scale; dirty = true;
  };
  new ResizeObserver(size).observe(stage); size();
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fallback(); });

  return {
    software,
    eye: () => Math.atan2(-camera.position.z, -camera.position.x) / RAD,
    setMode(next) {
      if (next === 'orbit') blend = 1; else if (mode === 'orbit') { from.copy(camera.position); blend = calm.matches ? 1 : 0; }
      mode = next; controls.enabled = mode === 'orbit'; canvas.style.touchAction=controls.enabled?'none':'pan-y';
    },
    turn(dx, dy) {
      const s = new THREE.Spherical().setFromVector3(key.copy(camera.position).sub(target));
      s.theta += dx; s.phi = clamp(s.phi + dy, .15, controls.maxPolarAngle); camera.position.setFromSpherical(s).add(target);
    },
    busy(dt) { // true while the camera is still settling
      const goalWide = mode === 'wide' ? 1.8 : 1, moving = Math.abs(goalWide - wide) > .002 || blend < 1;
      wide = calm.matches ? goalWide : wide + (goalWide - wide) * (1 - Math.exp(-dt * 3.5)); blend = Math.min(1, blend + dt / 1.1);
      return (mode === 'orbit' && controls.update()) || moving;
    },
    draw(dt) {
      if(software){
        const density=inspecting?Math.min(1.55,Math.max(1,devicePixelRatio)):.68;
        if(Math.abs(scale-density)>.05){scale=density;size()}
      }
      if(inspecting)return inspection(dt);
      if (dt > .024) slow++; else slow = Math.max(0, slow - .5);
      if (!software && slow > 40 && scale > .7) { scale = Math.max(.7, scale * .82); slow = 0; size(); }
      const pitch = tr.pitch(T) * RAD, air = standing(pitch) + tr.climb(T), um = tr.umbra(T), dark = 1 - smooth(52e3, 84e3, Math.abs(um));
      const overhead=smooth(31,38,T)*(1-smooth(54,61,T));
      const az = (tr.az(T)+overhead*38*narrow) * RAD, el = tr.el(T) * RAD, off = tr.sunAz(T), sa = az + (off - Math.min(off,16)*narrow - overhead*Math.max(0,off*.87-16)*narrow) * RAD, se = tr.sunEl(T) * RAD;
      const g = tr.gear(T), S = travel(T);
      craft.rotation.set(tr.bank(T) * RAD, 0, -pitch);
      legs.visible = g > .03; legs.scale.y = Math.max(g, .03); legs.position.y = hip * (1 - legs.scale.y);
      visor?.(tr.nose(T)); flame.uniforms.uP.value = tr.heat(T);

      if (mode !== 'orbit') {
        key.set(-Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).multiplyScalar(tr.dist(T) * fit * wide * (1-.39*narrow*overhead));
        const b = smooth(0, 1, blend), r = from.length() * (1 - b) + key.length() * b;
        camera.position.copy(b < 1 ? from.clone().lerp(key, b).setLength(r) : key);
        camera.position.y = Math.max(camera.position.y, 1.7 - air); camera.lookAt(target);
      } else controls.maxPolarAngle = Math.acos(clamp((.7 - air) / camera.position.distanceTo(target), -1, 1));

      ['uZen', 'uMid', 'uHor', 'uGnd', 'uSunC'].forEach((k, i) => u[k].value.fromArray(look[i].map((c) => c(T))));
      u.uSun.value.set(Math.sin(sa) * Math.cos(se), Math.sin(se), Math.cos(sa) * Math.cos(se));
      u.uAir.value.set(S, T < 45 ? S + 60 : S - travel(TOUCH) + 330, air, air);
      u.uEcl.value.set(um, dark, Math.sign(um) * Math.max(0, Math.abs(um) - 50e3) / 90e3, 0);
      u.uMix.value.set(tr.sea(T), tr.cloud(T), tr.cirrus(T), tr.ridge(T));
      u.uVis.value = tr.vis(T); u.uPx.value = .5735 / height; u.uCam.value.set(0, 0);

      const now = performance.now(), stale = !lightMode && Math.abs(T - envT) > 2.6;
      if(lightMode){
        skyFill.color.setRGB(...u.uMid.value).lerp(new THREE.Color(0xf5f8ff), .57-dark*.37);
        skyFill.groundColor.setRGB(...u.uGnd.value).lerp(new THREE.Color(0x8899ab), .68);
        skyFill.intensity=1.65-dark*.46;
      }
      if (stale && now - envAt > 460) { // reflections follow the sky
        const next = pmrem.fromScene(envScene, .02, .1, 40); env?.dispose(); env = next; scene.environment = env.texture; envT = T; envAt = now;
      }
      u.uAir.value.w = air + camera.position.y; u.uCam.value.set(camera.position.x, camera.position.z); u.uEcl.value.w = 1;
      sun.position.copy(u.uSun.value).multiplyScalar(110); sun.intensity = tr.sunI(T) * (1 - dark) + dark * .7;
      sun.color.setRGB(...u.uSunC.value).lerp(new THREE.Color(.62, .76, 1), dark);
      fill.position.copy(camera.position).setY(camera.position.y + 24); fill.intensity = .75 + dark * .32;
      fill.color.setRGB(...u.uMid.value).lerp(new THREE.Color(1, 1, 1), .44);
      renderer.toneMappingExposure = tr.expo(T);
      renderer.render(scene, camera);
      return stale && envT !== T; // ask for one more frame if reflections were held back
    },
  };
}

// Page controls. These work with the 3D view or with the film stills.
let inspecting=false;
let T = 0, goal = 0, playing = false, started = false, ready = false, visible = false, dirty = true, gl = null, raf = 0, last = 0, phase = -1, mode = 'track';
const phases = [...root.querySelectorAll('[data-phases] button')];
const cams = [...root.querySelectorAll('[data-cam]')], play = $('[data-play]');
const route = $('[data-route]'), routeLen = route.getTotalLength(), nameOf = (b) => b.querySelector('b').textContent;
const filmAt = () => { const b = phases[phase].dataset, end = +(phases[phase + 1]?.dataset.t ?? END); return +b.f + (b.e - b.f) * clamp((T - b.t) / (end - b.t), 0, 1); };
const clock = (s) => `${String(s / 60 | 0).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function paint() {
  const i = Math.max(0, phases.findLastIndex((b) => T >= b.dataset.t - .02));
  if (i !== phase) {
    phase = i; const b = phases[i];
    phases.forEach((x) => (x === b ? x.setAttribute('aria-current', 'step') : x.removeAttribute('aria-current')));
    $('[data-name]').textContent = nameOf(b); $('[data-note]').textContent = b.dataset.text;
    seek.setAttribute('aria-valuetext', nameOf(b));
    const strip = $('[data-phases]'); if (strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: b.parentElement.offsetLeft - strip.offsetLeft - 20, behavior: calm.matches ? 'auto' : 'smooth' });
  }
  const src = `assets/stills/${phases[i].dataset.key}.webp`;
  if (!gl && still.getAttribute('src') !== src) { still.src = src; still.alt = `${nameOf(phases[i])}, film still`; }
  seek.value = goal; seek.style.setProperty('--p', `${goal / END * 100}%`); $('[data-time]').textContent = clock(filmAt());
  const at = tr.route(T), pt = (f) => route.getPointAtLength(clamp(f, 0, 1) * routeLen), a = pt(at), b0 = pt(at - .01), b1 = pt(at + .01);
  const dir = Math.atan2(b1.y - b0.y, b1.x - b0.x) / RAD, um = tr.umbra(T), m = pt(at + um / 900e3);
  $('[data-plane]').setAttribute('transform', `translate(${a.x} ${a.y}) rotate(${dir})`);
  $('[data-eye]').setAttribute('transform', `translate(${a.x} ${a.y}) rotate(${dir + (gl ? gl.eye() : 90 - tr.az(T))})`);
  $('[data-umbra]').setAttribute('transform', `translate(${m.x} ${m.y})`); $('[data-done]').style.strokeDasharray = `${at} 1`;
}
function frame(now) {
  raf = requestAnimationFrame(frame);
  if(gl?.software && now-last < 55) return;
  const dt = clamp((now - last) / 1000, .001, .19);
  last=now;
  if(document.hidden || document.querySelector('dialog[open]'))return;
  if (playing && (goal = Math.min(END, goal + dt)) >= END) setPlay(false);
  if (goal !== T) { T = calm.matches || Math.abs(goal - T) < .004 ? goal : T + (goal - T) * (1 - Math.exp(-dt * 10)); dirty = true; }
  if (gl?.busy(dt)) dirty = true;
  if (!dirty) return;
  dirty = false; if (gl?.draw(dt)) dirty = true;
  paint();
}
function setPlay(on) {
  if (on && goal >= END) jump(0);
  playing = on; if (on) started = true;
  play.classList.toggle('is-on', on); play.setAttribute('aria-label', on ? 'Pause the flight' : 'Play the flight');
}
function jump(t) {
  started = true; const cut = () => { goal = T = t; dirty = true; stage.classList.remove('is-cut'); };
  if (!gl || calm.matches) return cut();
  goal = T; stage.classList.add('is-cut'); clearTimeout(jump.timer); jump.timer = setTimeout(cut, 210);
}
function setMode(next) {
  mode = next; gl?.setMode(next); dirty = true; stage.classList.toggle('is-orbit', next === 'orbit');
  cams.forEach((b) => b.setAttribute('aria-pressed', b.dataset.cam === next));
  $('[data-hint]').hidden = next !== 'orbit'; next === 'orbit' ? canvas.setAttribute('tabindex', '0') : canvas.removeAttribute('tabindex');
}
function fallback() {
  gl = null; ready = dirty = true; stage.classList.remove('is-live', 'is-cut', 'is-orbit');
  $('[data-cams]').hidden = true; $('[data-status]').textContent = 'Showing film stills. 3D is unavailable in this browser.'; begin();
}
function begin() { if (visible && ready && !started && !calm.matches) setPlay(true); }

play.addEventListener('click', () => setPlay(!playing));
seek.addEventListener('input', () => { setPlay(false); clearTimeout(jump.timer); stage.classList.remove('is-cut'); started = true; goal = +seek.value; dirty = true; });
phases.forEach((b) => b.addEventListener('click', () => jump(+b.dataset.t)));
cams.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.cam)));
$('[data-film]').addEventListener('click', () => { setPlay(false); window.playFilm?.(filmAt()); });
$('[data-open]').addEventListener('click', () => { const b = phases[phase]; setPlay(false); window.openStill?.(`assets/plates/${b.dataset.key}.webp`, `${nameOf(b)}. ${b.dataset.text}`); });
stage.addEventListener('pointerdown', (e) => { if (!inspecting && gl && e.target === canvas && e.pointerType === 'mouse' && mode !== 'orbit') setMode('orbit'); }, true);
canvas.addEventListener('keydown', (e) => {
  const step = { ArrowLeft: [-.09, 0], ArrowRight: [.09, 0], ArrowUp: [0, -.05], ArrowDown: [0, .05] }[e.key];
  if (step && gl && mode === 'orbit') { e.preventDefault(); gl.turn(...step); dirty = true; }
});

new IntersectionObserver(([e]) => {
  visible = e.isIntersecting && e.intersectionRatio >= .24; cancelAnimationFrame(raf);
  if (visible) { last = performance.now(); raf = requestAnimationFrame(frame); begin(); }
}, { threshold: .25 }).observe(stage);
const near = new IntersectionObserver(async ([e]) => {
  if (!e.isIntersecting) return;
  near.disconnect(); $('[data-status]').textContent = 'Loading the aircraft';
  try {
    gl = await createScene(); gl.setMode(mode); gl.busy(0); gl.draw(.016); paint();
    ready = true; stage.classList.add('is-live'); $('[data-status]').textContent = ''; begin();
  } catch (err) { console.warn('Flight view fell back to stills.', err); fallback(); }
}, { rootMargin: '360px' });
near.observe(stage);
paint();


// A separate inspection camera uses the production mesh at its own metre scale.
function inspectionCamera(THREE,renderer,plane,gear) {
  const shell=$('#airframe'), toggle=$('#open-airframe'), parts=[...shell.querySelectorAll('.ac-parts button')], angles=[...shell.querySelectorAll('.ac-angles button')], shot=shell.querySelector('.ac-shot');
  const features=[
    ['The droop nose','', 'a-s1',[8,-.52,0],[-.04,.085,1],19.5,5.4],
    ['The ogee delta','Follow the leading edge from the fuselage to the tips. The sweep changes continuously across a span of 25.56 metres.','g-s1',[28,0,0],[.07,1,.52],64,29],
    ['Four Olympus 593s','Two engines sit under each wing. The film cuts inside a round exhaust, where 20 linked petals change the shape of the nozzle.','b-s1',[40.5,-.24,0],[1,-.16,.128],28,9.6],
    ['A rocking bogie','Four tyres share each main leg. At touchdown the rear pair meets the runway four frames ahead of the front pair.','i-s2',[35,-3.35,0],[.32,-.14,1],10.5,5.15]
  ];
  const angleText=[
    'At cruise the nose is level. The raised visor smooths the airflow over the windscreen.',
    'At takeoff the visor retracts and the nose drops five degrees, opening a view of the runway.',
    'On approach the wing needs a high angle of attack. The prototype lowers its nose further so the pilots can see ahead.'
  ];
  const scene=new THREE.Scene(), camera=new THREE.OrthographicCamera(-20,20,10,-10,.05,400);
  const frame=plane.scene.clone(true);frame.position.set(0,0,0);
  frame.getObjectByName('VisorDown')?.traverse(obj=>{if(obj.isMesh)obj.geometry=obj.geometry.clone()});
  const droop=linkVisor(frame);
  const wheels=gear?.scene.clone(true);if(wheels){wheels.position.set(0,0,0);scene.add(wheels)}
  const card=document.createElement('canvas');card.width=1800;card.height=950;
  const g=card.getContext('2d'), sky=g.createRadialGradient(910,380,60,940,435,897);
  sky.addColorStop(0,'#294665');sky.addColorStop(.54,'#142942');sky.addColorStop(1,'#08111f');
  g.fillStyle=sky;g.fillRect(0,0,1800,950);
  for(let i=0;i<1800;i+=45){g.fillStyle=i%225?'#afdcff09':'#afdcff17';g.fillRect(i,0,1,950);g.fillRect(0,i,1800,1)}
  const tex=new THREE.CanvasTexture(card);tex.colorSpace=THREE.SRGBColorSpace;scene.background=tex;
  const sun=new THREE.DirectionalLight(0xfff0ce,2.75), rim=new THREE.DirectionalLight(0xaccfff,2.5);
  sun.position.set(-.74,1,.64);rim.position.set(1,.35,-.78);
  scene.add(frame,new THREE.HemisphereLight(0xf1f6ff,0x7d99c0,1.44),sun,rim);
  const base=new THREE.Vector3(), eye=new THREE.Vector3();
  let part=0,setting=1,angle=5,turn=0,tilt=0,down=null,wasPlaying=false;
  const refresh=()=>{
    parts.forEach((el,i)=>el.setAttribute('aria-pressed',String(part===i)));
    angles.forEach((el,i)=>el.setAttribute('aria-pressed',String(setting===i)));
    shell.querySelector('.ac-angles').hidden=part!==0;shot.hidden=part===0;
    shell.querySelector('h3').textContent=features[part][0];
    shell.querySelector('p').textContent=part===0?angleText[setting]:features[part][1];
    canvas.setAttribute('aria-label', features[part][0]+'. Drag to turn the aircraft.');
    dirty=true;
  };
  const show=(on,resume=false)=>{
    if(on===inspecting)return;
    inspecting=on;toggle.setAttribute('aria-expanded',String(on));
    toggle.querySelector('span').textContent=on?'Back to flight':'Inspect 001';
    shell.hidden=!on;stage.classList.toggle('reading',on);
    if(on){
      wasPlaying=playing;setPlay(false);setMode('track');turn=tilt=0;refresh();
      canvas.setAttribute('tabindex','0');
    }else{
      canvas.removeAttribute('tabindex');canvas.setAttribute('aria-label','3D view of Concorde 001 in flight');
      if(wasPlaying&&resume)setPlay(true);
    }
    dirty=true;
  };
  toggle.onclick=()=>show(!inspecting,true);
  parts.forEach((el,i)=>el.onclick=()=>{part=i;turn=tilt=0;refresh()});
  angles.forEach((el,i)=>el.onclick=()=>{setting=i;refresh()});
  shot.onclick=()=>window.openStill('assets/plates/'+features[part][2]+'.webp',features[part][0]+' · 4K film frame');
  stage.addEventListener('keydown',e=>{if(inspecting&&e.key==='Escape'){show(false,true);toggle.focus({preventScroll:true})}});
  canvas.addEventListener('keydown',e=>{
    if(!inspecting||!e.key.startsWith('Arrow'))return;
    e.preventDefault();
    if(e.key==='ArrowLeft')turn-=.12;if(e.key==='ArrowRight')turn+=.12;
    if(e.key==='ArrowUp')tilt-=.1;if(e.key==='ArrowDown')tilt+=.1;
    tilt=clamp(tilt,-1.1,1.1);dirty=true;
  });
  canvas.addEventListener('pointerdown',e=>{if(!inspecting)return;down=[e.clientX,e.clientY,turn,tilt];canvas.setPointerCapture(e.pointerId)});
  canvas.addEventListener('pointermove',e=>{
    if(!down||!inspecting)return;
    turn=down[2]+(e.clientX-down[0])/stage.clientWidth*3;
    tilt=clamp(down[3]+(e.clientY-down[1])/stage.clientHeight*2,-1.1,1.1);dirty=true;
  });
  for(const ev of ['lostpointercapture','pointerup','pointercancel'])canvas.addEventListener(ev,()=>down=null);
  play.addEventListener('click',()=>show(false),true);seek.addEventListener('input',()=>show(false),true);
  phases.forEach(el=>el.addEventListener('click',()=>show(false),true));
  return dt=>{
    const conf=features[part],to=part===0?[0,5,17.5][setting]:0;
    angle=calm.matches||Math.abs(angle-to)<.015?to:angle+(to-angle)*(1-Math.exp(-dt*5.5));
    droop(angle);if(wheels)wheels.visible=part===3;
    const w=stage.clientWidth,h=stage.clientHeight,a=w/h;
    const top=shell.querySelector('.ac-parts').offsetTop+54,bottom=shell.querySelector('.ac-facts').offsetTop-8;
    const cy=(top+bottom)*.5,wh=Math.max(conf[6]*h/Math.max(bottom-top,110),conf[5]/a);
    Object.assign(camera,{left:-wh*a/2,right:wh*a/2,top:wh*cy/h,bottom:wh*(cy/h-1)});
    const dir=new THREE.Spherical().setFromVector3(eye.fromArray(conf[4]));
    dir.theta+=turn;dir.phi=clamp(dir.phi+tilt,.045,Math.PI-.045);dir.radius=90;
    base.fromArray(conf[3]);camera.position.setFromSpherical(dir).add(base);camera.lookAt(base);camera.updateProjectionMatrix();
    renderer.toneMappingExposure=1.08;renderer.render(scene,camera);
    return angle!==to;
  };
}

