'use strict';
// Schwarzschild 光线,Rs=1,u=1/r。光从 +x 远处沿 y=b 入射,黑洞在原点。
function traceRay(b, opts = {}) {
  const h = opts.h ?? 0.005;                 // φ 步长(弧度)
  const phiMax = opts.phiMax ?? 8 * Math.PI; // 最多绕 4 圈
  const rView = opts.rView ?? 30;            // 只记录视野内的点
  const acc = u => -u + 1.5 * u * u;
  let u = 0, v = 1 / b, phi = 0;             // 无穷远处:u=0,du/dφ=1/b
  let uMax = 0, phiTurn = null, drift = 0, state = 'unresolved';
  const points = [];
  const push = () => { if (u >= 1 / rView)
    points.push(Math.cos(phi) / u, Math.sin(phi) / u); };
  while (phi < phiMax) {
    const k1u = v,                k1v = acc(u);
    const k2u = v + 0.5*h*k1v,    k2v = acc(u + 0.5*h*k1u);
    const k3u = v + 0.5*h*k2v,    k3v = acc(u + 0.5*h*k2u);
    const k4u = v + h*k3v,        k4v = acc(u + h*k3u);
    const un = u + h/6 * (k1u + 2*k2u + 2*k3u + k4u);
    const vn = v + h/6 * (k1v + 2*k2v + 2*k3v + k4v);
    if (un >= 1) {                           // 线性插值到视界
      phi += h * (1 - u) / (un - u); u = 1; uMax = 1;
      state = 'capture'; push(); break;
    }
    if (un <= 0) {                           // 线性插值回无穷远
      phi += h * u / (u - un); u = 0;
      state = 'escape'; break;
    }
    if (v > 0 && vn <= 0) phiTurn = phi + h * v / (v - vn); // 近心点
    u = un; v = vn; phi += h;
    if (u > uMax) uMax = u;
    drift = Math.max(drift, Math.abs((v*v + u*u - u*u*u) * b*b - 1));
    push();
  }
  return {
    state,                                   // 'escape' | 'capture' | 'unresolved'
    points,                                  // [x0,y0,x1,y1,...],单位 Rs
    turns: phi / (2 * Math.PI),              // ≥1 时页面标注"绕行"
    deflection: state === 'escape' ? phi - Math.PI : null,
    halfExtra: phiTurn !== null ? phiTurn - Math.PI / 2 : null,
    rMin: 1 / uMax,
    drift                                    // 守恒量相对漂移
  };
}

const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const strings=$$('[data-en]').map(el=>[el,el.textContent]);
let en=new URLSearchParams(location.search).get('lang')==='en';
const tr=(cn,eng)=>en?eng:cn;
const put=(id,value)=>$(id).textContent=value;
const press=(buttons,current)=>$$(buttons).forEach((b,i)=>b.setAttribute('aria-pressed',i===current));
const track=input=>input.style.setProperty('--pos',(input.value-input.min)/(input.max-input.min)*100+'%');
const prefersStill=matchMedia('(prefers-reduced-motion: reduce)');
function menu(open){
  $('#nav').classList.toggle('open',open);
  $('#menu').setAttribute('aria-expanded',open);
}
$('#menu').onclick=()=>menu(!$('#nav').classList.contains('open'));
const sections=$$('nav a').map(a=>[a,$(a.hash)]);
function navState(){
  const current=sections.filter(([a,s])=>s.getBoundingClientRect().top<innerHeight*.36).at(-1);
  for(const [a] of sections) a.classList.toggle('active',a===current?.[0]);
}
addEventListener('scroll',navState,{passive:true});
navState();
const annotations=[
  ['远侧气体发出的光向内偏折，在黑洞阴影上方形成拱形。','Light from gas on the far side curves toward the hole. It reaches the camera above the shadow, forming an arch.'],
  ['勘测船横穿吸积盘最亮的部分。为了让这道剪影可见，最终镜头把飞船拉近了近五公里。','The ship crosses the brightest strip of gas. To make the silhouette legible, the final shot brought it almost five kilometres closer.'],
  ['紧贴阴影的细线是盘面的高阶像。光线在光子球附近绕行，远处的气体就沿着这道窄环再次成像。','The fine line near the shadow is a higher-order image. Light winds near the photon sphere, mapping the gas into a very narrow ring.']
];
const note=$('#annotation');
function clearPin(){
  $$('.pin').forEach(p=>p.setAttribute('aria-expanded','false'));
  note.hidden=true;
}
$$('.pin').forEach((pin,i)=>pin.onclick=()=>{
  const opening=pin.getAttribute('aria-expanded')==='false';
  clearPin();if(!opening)return;
  pin.setAttribute('aria-expanded',true);
  note.textContent=pin.textContent.trim()+' · '+tr(...annotations[i]);
  note.hidden=false;
  const frame=$('.sky').getBoundingClientRect(), half=note.offsetWidth/2;
  const x=Math.min(frame.width-half-8,innerWidth-frame.left-half-12,
    Math.max(pin.offsetLeft,half+12-frame.left,half+12));
  note.style.left=(x-half)+'px';
  note.style.top=(pin.offsetTop>note.offsetHeight+28?pin.offsetTop-note.offsetHeight-21:pin.offsetTop+21)+'px';
});
document.addEventListener('click',e=>{
  if(!e.target.closest('.pin'))clearPin();
  if(!e.target.closest('#menu'))menu(false);
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){clearPin();menu(false)}});
addEventListener('resize',clearPin);

// Keep expensive lookups off the main thread. Drop stale drag events.
const disk=$('#disk'),angle=$('#angle');
let worker,mode=2,busy=false,queued=null,settle;
function schedule(width=1152){
  const job={width,angle:Number(angle.value),mode};
  if(!worker||busy){queued=job;return}
  busy=true;queued=null;worker.postMessage(job);
}
function handleFailure(){
  worker?.terminate();worker=null;busy=false;
  $('#lab-load').hidden=false;
  $('#lab-load').innerHTML='<button class="under">'+tr('光路表加载失败，点击重试','Unable to load tables. Retry')+'</button>';
  $('#lab-load button').onclick=()=>{$('#lab-load').hidden=true;startDisk()};
}
function startDisk(){
  worker=new Worker('optics.js');
  worker.onerror=handleFailure;
  worker.onmessage=({data})=>{
    if(data.error){handleFailure();return}
    const {width,pixels}=data;
    disk.width=width;disk.height=width*9/16;
    disk.getContext('2d').putImageData(new ImageData(pixels,width),0,0);
    $('#lab-load').hidden=true;
    busy=false;
    if(queued)schedule(queued.width);
  };
  schedule();
}
new IntersectionObserver(([entry],o)=>{
  if(!entry.isIntersecting)return;
  o.disconnect();startDisk();
},{rootMargin:'650px'}).observe(disk);
angle.oninput=()=>{
  track(angle);put('#angle-out',angle.value+'°');schedule(448);
  clearTimeout(settle);settle=setTimeout(()=>schedule(),150);
};
track(angle);
$$('[data-mode]').forEach((btn,i)=>btn.onclick=()=>{
  mode=i;press('[data-mode]',i);schedule();
});

// Integrate a single ray independently from the shader tables.
const ray=$('#ray'),ctx=ray.getContext('2d'),impact=$('#impact');
const plot=document.createElement('canvas');plot.width=ray.width;plot.height=ray.height;
const pen=plot.getContext('2d');
let path=[],dist=[],visible=false,request=0,startTime=0;
function orbit(){
  track(impact);
  const s=Number(impact.value),bc=1.5*Math.sqrt(3);
  const b=bc+(s<0?-.55:1)*(10**(Math.abs(s)*.0056)-1)*1e-5;
  const result=traceRay(b,{phiMax:s===0?13:8*Math.PI,rView:24});
  const captured=result.state==='capture', critical=s===0;
  put('#b-val',b.toFixed(6));
  impact.setAttribute('aria-valuetext',b.toFixed(7)+' Rₛ');
  put('#ray-status',critical?tr('临界轨道','Critical orbit'):captured?tr('落入视界','Captured'):
      tr('偏折 ','Bend ')+(result.deflection*180/Math.PI).toFixed(1)+'°');
  press('[data-b]',critical?-1:captured?0:result.turns>=1?1:2);
  const w=plot.width,h=plot.height,unit=Math.min(46,202/b),cx=w/2,cy=h/2;
  pen.clearRect(0,0,w,h);pen.lineWidth=1;pen.strokeStyle='#ffffff0e';
  pen.beginPath();
  for(let i=-12;i<=12;i++){
    pen.moveTo(cx+i*unit,0);pen.lineTo(cx+i*unit,h);
    pen.moveTo(0,cy+i*unit);pen.lineTo(w,cy+i*unit);
  }
  pen.stroke();
  const circle=(r,color,fill)=>{
    pen.beginPath();pen.arc(cx,cy,r*unit,0,2*Math.PI);
    if(fill){pen.fillStyle=fill;pen.fill()}
    pen.strokeStyle=color;pen.stroke();
  };
  pen.lineWidth=2;
  circle(1,'#edb07e','#000');
  pen.setLineDash([6,7]);
  circle(1.5,'#c094706e');
  pen.strokeStyle='#9099a686';pen.beginPath();
  pen.moveTo(0,cy-b*unit);pen.lineTo(w,cy-b*unit);pen.stroke();
  pen.setLineDash([]);
  pen.fillStyle='#b5bfca';pen.font='22px "Geist Mono", monospace';
  pen.fillText('b',w-98,cy-b*unit/2+7);
  pen.strokeStyle='#737d89';pen.lineWidth=1.6;pen.beginPath();
  pen.moveTo(w-67,cy);pen.lineTo(w-67,cy-b*unit);
  for(const y of [cy,cy-b*unit]){pen.moveTo(w-76,y);pen.lineTo(w-58,y)}
  pen.stroke();pen.beginPath();
  path=[];dist=[];
  const p=result.points;
  for(let i=0;i<p.length;i+=2){
    const x=cx+unit*p[i],y=cy-unit*p[i+1];
    pen.lineTo(x,y);
    if(x < -60 || x>w+60 || y < -60 || y>h+60)continue;
    const prev=path.at(-1);
    dist.push(prev?dist.at(-1)+Math.hypot(x-prev[0],y-prev[1]):0);path.push([x,y]);
  }
  pen.lineWidth=3;pen.strokeStyle='#b9e769';pen.stroke();
  startTime=performance.now();drawRay(startTime);
}
function drawRay(t){
  cancelAnimationFrame(request);
  ctx.clearRect(0,0,ray.width,ray.height);ctx.drawImage(plot,0,0);
  const d=dist.at(-1)*(prefersStill.matches ? .33 : ((t-startTime)%4400)/4400);
  let i=1;while(i<dist.length-1&&dist[i]<d)i++;
  const f=(d-dist[i-1])/(dist[i]-dist[i-1]||1);
  const [x,y]=path[i-1].map((v,j)=>v+(path[i][j]-v)*f);
  ctx.save();ctx.beginPath();ctx.arc(x,y,6,0,2*Math.PI);
  ctx.shadowColor='#e5ff88';ctx.shadowBlur=23;ctx.fillStyle='#f2ffbe';ctx.fill();ctx.restore();
  if(visible&&!prefersStill.matches)request=requestAnimationFrame(drawRay);
}
new IntersectionObserver(([e])=>{visible=e.isIntersecting;drawRay(performance.now())}).observe(ray);
impact.oninput=orbit;
$$('[data-b]').forEach(btn=>btn.onclick=()=>{impact.value=btn.dataset.b;orbit()});


// The lensing tool was built and bench-tested before the film run.
const lensSource='https://github.com/NVlabs/nanolize/blob/code2video-black-hole/kit/lensing.py';
const dev=[
  ['18:54',['把黑洞放进天空','Put the hole in the sky'],
    ['目标是让任意机位都能看见弯曲的星空。Fable 把相机位置和每个像素的方向送进 Cycles 世界着色器，前景模型仍可照常投影和反射。',
     'Every camera needs a consistent lensed sky. Fable passed the camera position and each pixel’s direction into a Cycles world shader, leaving foreground modeling and reflections intact.'],
    'beauty_f097.jpg',['工具开发时的动态测试，第 97 帧。','Frame 97 from the moving-disk test.'],'303-L337'],
  ['19:06',['把积分移到渲染前','Move integration out of the render'],
    ['光线经过最近点时，积分式的分母趋于零。Fable 令 u = u<sub>t</sub>(1 − w²) 消去奇点，分别制作逃逸和捕获光线的表，再在临界值两侧加密采样。渲染时只需插值。',
     'The integrand diverges at closest approach. Fable used u = u<sub>t</sub>(1 − w²) to remove the singularity, tabulated escaping and captured rays separately, and concentrated samples near the critical orbit. Rendering only needs interpolation.'],
    '<pre><strong>def</strong> make_tables(nx=NX, npsi=NPSI, nu=NU, na=NA):\n    ue, g, _, _ = _escape(nx, npsi)\n    uc, _ = _capture(nx, npsi)\n    <strong>return</strong> dict(\n        D=_camera(nu, na).astype(np.float32),\n        U=np.concatenate([uc, ue], axis=1)\n            .astype(np.float32),\n        G=g.astype(np.float32))</pre>',
    ['NumPy 预计算。U 表左半存捕获光线，右半存逃逸光线。','NumPy precomputation. The two halves of U hold captured and escaping rays.'],'44-L106'],
  ['19:07',['另写一个逐光线追迹器','Build a second tracer'],
    ['Fable 另写 reference.py，从相机位置直接积分光路，不读光路表。先用简单的白色盘面排除纹理干扰，再逐像素和 GPU 输出相减。',
     'Fable wrote reference.py to integrate from the camera without the tables. A white disk isolates geometry from texture. A pixelwise subtraction then reveals where the GPU render differs.'],
    '<pre><strong>u</strong>       = 1 / r\n<strong>u″</strong>      = −u + 1.5 u²\n\n480 × 270 × 4  =  <strong>518,400</strong> rays\n\n465,240  escaped\n 53,160  captured\n      0  unfinished</pre>',
    ['机位 A 的直接积分结果。每像素独立采四条光线。','Direct integration for A, with four independent samples per pixel.']],
  ['19:13',['重开文件，三张表全黑','The tables came back black'],
    ['首次 H100 测试先暴露了重复传入的温度参数。修好后又发现，内存里生成的图像直接打包，重开场景后像素全为零。改用 32 位 EXR 中转，再禁用脚本重开验证，三张表的读回误差均为零。',
     'The first H100 job caught a duplicate temperature argument. Then all three generated images reopened as zeros. Fable saved 32-bit EXRs, loaded and packed them, then reopened the file with scripts disabled. Every table came back unchanged.'],
    '<pre>gen.filepath_raw, gen.file_format = path, <em>\'OPEN_EXR\'</em>\ngen.save()\nbpy.data.images.remove(gen)\nimg = bpy.data.images.load(path)\nimg.name = name\nimg.colorspace_settings.name = <em>\'Non-Color\'</em>\nimg.use_half_precision = <strong>False</strong>\n<strong>img.pack()</strong></pre>',
    ['重新读回的最大绝对误差为 D = G = U = 0。','Maximum absolute readback error, D = G = U = 0.'],'212-L241'],
  ['19:20',['让气体流动，让星空保持稳定','Move the gas, keep the sky still'],
    ['对照第 1 帧和第 97 帧，盘面平均变化为 7.7/255，星空只变化 0.9/255。试光后，Fable 把默认发光强度从 20 降到 8，保留亮侧的层次。',
     'Between frames 1 and 97, the average change was 7.7/255 on the disk and 0.9/255 in the sky. After the light test, Fable lowered the default emission strength from 20 to 8 to keep detail on the bright side.'],
    'light_world_64.jpg',['同一机位，64 次采样，曝光 +2。切换光源，观察船身的反光。','Same camera, 64 samples, +2 exposure. Switch lights to compare reflections on the hull.'],'415-L458'],
  ['19:23',['在 H100 上计时','Time a 4K render on H100'],
    ['H100 80 GB 上，这个 4K 测试场景每像素采样 128 次，关闭降噪用时 6.2 秒，开启降噪用时 18.2 秒。19:25 交付工具。成片还有舱体、玻璃和复杂灯光，耗时另计。',
    'At 128 samples per pixel on an H100 80 GB, this 4K test took 6.2 seconds without denoising and 18.2 seconds with it. Handoff was at 19:25. The final shots include extra geometry, glass and lighting and were timed separately.'],
    'cost_256_crop.jpg',['4K 压力测试的局部，256 次采样，用时 18.7 秒。','Crop from the 256-sample 4K stress test, rendered in 18.7 s.']],
  ['19:25',['把工具交给制片组','Hand off the tool'],
    ['原计划是把黑洞贴在球壳上。最终，Fable 交付了含 391 个节点的世界着色器。机位改变时，着色器按新视线查表。渲染节点只需打开场景，禁用 Python 脚本也能播放吸积盘动画。',
    'The initial brief proposed a shell around the scene. Fable delivered a 391-node world shader that uses the current camera for each lookup. A render worker can open the scene and animate the disk with Python scripts disabled.'],
    '<pre><strong>CLAUDE FABLE 5.2</strong>   /   19:25 UTC\n\n“The shader takes the camera position from a Vector Transform node (camera to world, point), so nothing has to be baked.”\n\n<strong>black_hole()</strong>      1.5 s\n<strong>world</strong>             391 nodes\n<strong>packed tables</strong>     ~3 MB</pre>',
    ['交付记录摘录。1.5 秒是创建着色器的时间。','Handoff excerpt. The 1.5 seconds measure shader construction.'],'303-L345']
];
let devIndex=3;
function developerSteps(){
  const box=$('#dev-entries');
  box.innerHTML=dev.map(([time,title,body],i)=>'<button aria-expanded="'+(i===devIndex)+'" aria-controls="dev-media"><span class="mono">'+time+'</span><b>'+tr(...title)+'</b><span>'+tr(...body)+'</span></button>').join('');
  $$('#dev-entries button').forEach((b,i)=>b.onclick=()=>{
    devIndex=i;$$('#dev-entries button').forEach((el,k)=>el.setAttribute('aria-expanded',k===i));
    devMedia();
  });
  devMedia();
}
function devMedia(){
  const [time,title,body,source,description,lines]=dev[devIndex];
  const visual=source.startsWith('<')?source:'<img src="assets/'+source+'" alt="'+tr(...title)+'" loading="lazy">';
  const link=lines?'<a target="_blank" rel="noopener" class="under" href="'+lensSource+'#L'+lines+'">lensing.py ↗</a>':'';
  const lights=devIndex===4?'<div class="segments" id="lights"><button aria-pressed="true">'+tr('盘面照明','Disk light')+'</button><button aria-pressed="false">'+tr('独立主光','Key light')+'</button></div>':'';
  $('#dev-media').innerHTML=visual+'<figcaption>'+tr(...description)+link+lights+'</figcaption>';
  $$('#lights button').forEach((b,i)=>b.onclick=()=>{
    press('#lights button',i);
    $('#dev-media img').src='assets/'+(i?'light_key_64.jpg':'light_world_64.jpg');
    $('#dev-media img').alt=b.textContent;
  });
}
let tests,view='A';
const cases=Array.from('ABCDE');
$('#case-tabs').innerHTML=cases.map(v=>'<button>'+v+'</button>').join('');
$$('#case-tabs button').forEach((b,i)=>b.onclick=()=>{view=cases[i];showTest()});
function showTest(){
  press('#case-tabs button',cases.indexOf(view));
  $('#case-img').src='assets/compare_'+view+'.jpg';
  if(!tests)return;
  const row=tests[view],c=row.case;
  const direction={hole:tr('朝向黑洞','Toward the hole'),side:tr('侧向','Sideways'),away:tr('背向黑洞','Away from the hole')};
  $('#case-name').innerHTML=direction[c.looks]+'  ·  '+c.r+' R<sub>s</sub>  ·  '+c.inclination_deg+'°  ·  FOV '+c.fov_deg+'°';
  put('#case-mean',(100*row.mean_abs_error_rel).toFixed(4)+'%');
  put('#case-p99',(100*row.p99_abs_error_rel).toFixed(3)+'%');
}
fetch('assets/validation.json').then(r=>r.json()).then(d=>{tests=d.compare;showTest()}).catch(()=>put('#case-name',tr('请下载测试数据','See the test data download')));
$('.case-display').onclick=()=>{$('.case-display').classList.toggle('expanded')};


// Curated production events, relative to the start of the film run.
const steps=[
  [['分镜','Previs'],'LEAD · 12–27 MIN','draft3.webp',
    ['先拍一遍五镜预演','Block all five shots'],
    ['四路调研收集了 70 条参考。主创把故事定为一次放缆测深，先用简单模型跑通五个镜头，交接机位、尺寸和每件道具的运动范围。图中是第三镜的探针与绞盘。',
     'Four research tasks collected 70 references. The director built a five-shot previs of a tethered sounding, then handed off cameras, dimensions and motion limits. This is the probe and winch in the third shot.'],
    'The full five-shot preview passed.'],
  [['建模','Build'],'W04 · 27–53 MIN','radiator.webp',
    ['把散热环拆成 128 块板','Build a ring of 128 panels'],
    ['14 个建模任务同时推进。负责散热环的 w04 按主创留出的空间装入 16 组散热翼，逐一接好铰链和软管，再让其中七组独立偏转。画面来自它提交的部件测试。',
     'Fourteen builders worked in parallel. Within the allocated volume, w04 fitted 16 radiator banks with hinges and hoses. Seven banks can pivot independently. This is the builder’s own test render.'],
    'Completed the RING package with all 16 radiator banks, 128 hinged slabs, animated hoses, and seven independently feathering banks.'],
  [['选机位','Assemble'],'INTEG · 53–61 MIN','s4.webp',
    ['给每一镜选机位','Choose cameras shot by shot'],
    ['调度器汇合模型、两套灯光和三套运镜。最终沿用主创的开场，第二、三、五镜采用 c2，第四镜采用 c1。这里能同时看到第四镜中的舱内实物与玻璃上的黑洞倒影。',
     'The harness brought the models, two lighting passes and three camera passes together. The director’s opening stayed. Camera c2 supplied shots 2, 3 and 5, and c1 supplied shot 4, shown here with the hole reflected in the glass.'],
    'LIGHT  L2   /   CAMERA  lead · c2 · c2 · c1 · c2'],
  [['选片','Takes'],'S1 A / B / C · 68–90 MIN','candidate-c.webp',
    ['同一镜头，三种拍法','Three takes of the opening'],
    ['每个镜头都有三个版本。切换 A、B、C，观察第 108 帧里飞船的位置。开场两两对比，C 赢下两场，成为返修的起点。',
    'Each shot had three versions. Switch between A, B and C to locate the ship at frame 108. Take C won both head-to-head comparisons and went forward for revision.'],
    'A  0/2    ·    B  1/2    ·    C  2/2'],
  [['返修','Revise'],'S1FIX · 105–114 MIN','s1.webp',
    ['让观众看见那艘船','Make the ship readable'],
    ['飞船距离从 8.3 km 缩到 3.4 km，4K 画面里的船长从 125 像素增到 310 像素，闪光也延长到约 8 帧。评审以 9 比 0 选中新版，自动检查仍提示运动与可见性风险。',
    'The ship came closer, from 8.3 to 3.4 km. Its span grew from 125 to 310 pixels at 4K and its flash lasted about eight frames. Judges chose the revision 9–0, while automated motion and visibility checks still raised flags.'],
    'S1c → S1fix   /   125 → 310 px   /   3.52 → 8.4 f'],
  [['渲染','Render'],'FARM · 124–138 MIN','s5.webp',
    ['720 帧合成 30 秒','Assemble 720 frames'],
    ['渲染调度器把五个镜头分成 324 个任务块，交给 19 个节点上的 63 个渲染进程。每像素采样设为 2,048 次，共使用 8.41 GPU 小时。最后按每秒 24 帧合并画面和声音。',
    'The scheduler split five shots into 324 chunks for 63 workers on 19 nodes. With a 2,048-sample setting, the renders consumed 8.41 GPU-hours. The frames were then joined with sound at 24 fps.'],
    '3840 × 2160   /   24 FPS   /   00:30']
];
let chosen=3,take=2;
function setStep(i){
  chosen=i;
  press('#task-line button',i);
  const [,tag,img,name,desc,quote]=steps[i];
  const options=i===3?'<div class="segments">'+['A','B','C'].map(a=>'<button>'+a+'</button>').join('')+'</div>':'';
  $('#crew-image').innerHTML='<img loading="lazy" width="960" height="540" alt="'+tr(...name)+'" src="assets/'+img+'">'+options;
  $('#crew-copy').innerHTML='<div class="trace-tag">'+tag+'</div><h3>'+tr(...name)+'</h3><p>'+tr(...desc)+'</p><blockquote>'+quote+'</blockquote>';
  if(i===3){
    $$('#crew-image button').forEach((b,k)=>b.onclick=()=>selectTake(k));
    selectTake(take);
  }
}
function selectTake(k){
  take=k;press('#crew-image button',k);
  $('#crew-image img').src='assets/candidate-'+'abc'[k]+'.webp';
  $('#crew-image img').alt='S1'+'abc'[k]+' · F108';
}
function production(){
  $('#task-line').innerHTML=steps.map(([label])=>'<button>'+tr(...label)+'</button>').join('');
  $$('#task-line button').forEach((b,i)=>b.onclick=()=>{
    setStep(i);
    $('#task-line').scrollLeft=b.offsetLeft-$('#task-line').offsetLeft-($('#task-line').clientWidth-b.offsetWidth)/2;
  });
  setStep(chosen);
}
let tasks;
function chart(){
  if(!tasks)return;
  $('#gantt').innerHTML='<div class="lane key"><span>'+tr('任务','Task')+'</span><span>0 — 137.9 min</span><span>'+tr('起止时间 / 分','Start–end / min')+'</span></div>'+
    tasks.map(([key,role,kind,start,end])=>'<div class="lane '+kind+'" title="'+role+'"><span>'+key+'</span><div><i style="margin-left:'+start/1.379+'%;width:'+(end-start)/1.379+'%"></i></div><span>'+start.toFixed(1)+'–'+end.toFixed(1)+'</span></div>').join('');
}
$('#timeline').ontoggle=async()=>{
  if(!tasks&&$('#timeline').open){
    try{tasks=await fetch('assets/crew.json').then(r=>r.json());chart()}
    catch(e){put('#gantt',tr('请重新展开时间线','Reopen to load the timeline'))}
  }
};

// Draft / wireframe wipe and full-resolution frame viewer.
const shots=[
  [0,9,108,'S1c',['消失的星空','The missing sky'],['主创预演稿与最终画面。飞船移到亮带前方，借逆光交代黑洞的尺度。','The director’s previs and the final opening. The ship crosses the bright band in silhouette, giving the hole a sense of scale.']],
  [9,15,288,'S2b',['散热翼','Heat rejection'],['16 组散热翼围绕船体展开。返修时让热量从轴环传到翼板内侧约三分之一的位置，外侧的机械结构仍清晰可见。','Sixteen radiator banks surround the hull. The revision let heat spread from the collars into the inner third of each panel, leaving the outer machinery legible.']],
  [15,19.5,414,'S3b',['放出探针','Sounding'],['机位降到 2.25 米。在 1,920 像素宽的预览里，导缆器与探针间距的增量从 157 像素提高到 204 像素。','The camera dropped to 2.25 m. In the 1,920-pixel preview, the gap between guide and probe grew by 204 pixels, up from 157.']],
  [19.5,23.5,516,'S4b',['第二片天空','The second sky'],['焦距从 72 mm 调至 69 mm，横滚角从 22° 减至 12°，让倒影避开日志本。线框隐藏了玻璃，便于看清舱内布景。','The lens changed from 72 to 69 mm and roll from 22° to 12°, clearing the notebook in the reflection. Glass is hidden in the wireframe to reveal the cabin.']],
  [23.5,30,642,'S5a',['松弛的缆绳','Slack'],['光圈从 f/8 收到 f/11。日志本在 960 像素宽的预览中由 229 像素放大到 294 像素。线框隐藏了舷窗玻璃。','The aperture stopped down from f/8 to f/11. The notebook grew from 229 to 294 pixels in a 960-pixel preview. The window glass is hidden in the wireframe.']]
];
let shot=1,preferred='wire';
const split=$('#split');
split.oninput=()=>{
  $('#wipe').style.setProperty('--cut',split.value+'%');
  $('#before-name').style.opacity=Number(split.value)>12?1:0;
  $('.side-label.right').style.opacity=Number(split.value)<90?1:0;
};
function selectShot(i){
  shot=i;
  const n=i+1,[start,end,frame,version,name,changes]=shots[i];
  const layer=i===0?'draft':preferred;
  $('[data-view="wire"]').hidden=i===0;
  press('#filmstrip button',i);press('[data-view]',layer==='wire'?1:0);
  $('#before').src='assets/'+layer+n+'.webp';$('#after').src='assets/s'+n+'.webp';
  put('#before-name',layer==='wire'?tr('线框','Wireframe'):tr('分镜稿','Draft'));
  $('#before').alt=$('#before-name').textContent+' · S'+n;
  put('#shot-title',tr(...name));put('#shot-change',tr(...changes));
  put('#shot-meta',version+' → S'+n+'fix  ·  '+start+'–'+end+' s  ·  F'+frame);
  split.value=46;split.oninput();
}
$('#filmstrip').innerHTML=shots.map((_,i)=>'<button><img loading="lazy" src="assets/t'+(i+1)+'.webp" width="320" height="180" alt=""><span>S'+(i+1)+'</span></button>').join('');
$$('#filmstrip button').forEach((b,i)=>b.onclick=()=>selectShot(i));
$$('[data-view]').forEach(b=>b.onclick=()=>{preferred=b.dataset.view;selectShot(shot)});
const zoom=$('#zoom'),viewer=$('.zoom-scroll'),full=$('#zoom-img');
function magnify(actual,x=.5,y=.5){
  viewer.classList.toggle('actual',actual);
  put('#zoom-toggle',actual?tr('适应','Fit'):'1:1');
  viewer.scrollLeft=actual?3840*x-viewer.clientWidth/2:0;
  viewer.scrollTop=actual?2160*y-viewer.clientHeight/2:0;
}
$('#full-frame').onclick=()=>{
  const src='assets/s'+(shot+1)+'-4k.webp';
  full.src=src;$('#download').href=src;
  $('#download').download='Sounding-S'+(shot+1)+'-F'+shots[shot][2]+'.webp';
  put('#zoom-title','S'+(shot+1)+' · F'+shots[shot][2]+' · 3840 × 2160');
  zoom.showModal();magnify(false);
};
$('#zoom-toggle').onclick=()=>magnify(!viewer.classList.contains('actual'));
let drag,moved;
full.draggable=false;
viewer.onpointerdown=e=>{
  moved=false;
  if(e.pointerType==='mouse'&&viewer.classList.contains('actual')){
    drag=[e.clientX,e.clientY,viewer.scrollLeft,viewer.scrollTop];
    viewer.setPointerCapture(e.pointerId);
  }
};
viewer.onpointermove=e=>{
  if(!drag)return;
  const dx=drag[0]-e.clientX,dy=drag[1]-e.clientY;
  if(Math.abs(dx)+Math.abs(dy)>4)moved=true;
  viewer.scrollLeft=drag[2]+dx;viewer.scrollTop=drag[3]+dy;
};
viewer.onpointerup=viewer.onpointercancel=()=>drag=null;
viewer.onclick=e=>{
  if(moved)return;
  const r=full.getBoundingClientRect();
  magnify(!viewer.classList.contains('actual'),(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
};
const theater=$('#theater'),movie=$('video');
let clipStart=0,clipEnd=30;
function play(start=0,end=30){
  clipStart=start;clipEnd=end;
  put('#film-title','SOUNDING   /   '+(end-start===30?'00:30':'S'+(shot+1)+' · '+start+'–'+end+' s'));
  theater.showModal();
  movie.currentTime=start;
  movie.play().catch(()=>{});
}
movie.onerror=()=>{$('#film-fallback').hidden=false};
movie.ontimeupdate=()=>{
  if(movie.currentTime>=clipEnd&&clipEnd<30&&!movie.paused){
    movie.pause();movie.currentTime=clipEnd-1/24;
  }
};
movie.onplay=()=>{if(movie.currentTime>=clipEnd-.05||movie.currentTime<clipStart)movie.currentTime=clipStart};
theater.onclose=()=>movie.pause();
$('[data-play]').onclick=()=>play();
$('#play-shot').onclick=()=>play(shots[shot][0],shots[shot][1]);
$$('dialog').forEach(d=>{
  d.querySelector('.close').onclick=()=>d.close();
  d.onclick=e=>{if(e.target===d)d.close()};
});
function translate(){
  document.documentElement.lang=en?'en':'zh-CN';
  document.title=tr('Sounding · 黑洞与吸积盘 — nanolize','Sounding · The making of a black hole — nanolize');
  for(const [el,zh] of strings){
    const text=tr(zh,el.dataset.en);
    if(text.includes('Rₛ'))el.innerHTML=text.replaceAll('Rₛ','R<sub>s</sub>');
    else el.textContent=text;
  }
  put('#language',tr('EN','中文'));$('#language').setAttribute('aria-label',tr('English','中文'));
  if(!en)$('#light h2').innerHTML='一张吸积盘，<span class="phrase">为什么有两道弧？</span>';
  $$('.pin').forEach(b=>b.setAttribute('aria-label',b.textContent.trim()));
  $$('#filmstrip button').forEach((b,i)=>b.setAttribute('aria-label','S'+(i+1)+' · '+tr(...shots[i][4])));
  developerSteps();showTest();production();chart();selectShot(shot);orbit();
}
$('#language').onclick=()=>{
  en=!en;const url=new URL(location.href);
  if(en)url.searchParams.set('lang','en');else url.searchParams.delete('lang');
  history.replaceState(null,'',url);translate();
};
translate();
