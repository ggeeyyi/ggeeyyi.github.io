/* Apollo detail viewer. The nine indexed meshes come from the same launch
   geometry as the build. The other five fields are sampled in 3D at a
   single instant. Animation and camera controls always use the original data. */
(()=>{
 'use strict';
 const rad=Math.PI/180,pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const models=new Map(),pending=new Map();
 const ranges={"1":[["water",0,20,0,24],["land",20,45966,24,29367],["pad",45986,39796,29391,23020]],"2":[["deck",0,139431,0,96674]],"3":[["steel",0,136888,0,119975]],"4":[["crane",0,65000,0,46041],["support",65000,9343,46041,8665]],"5":[["arms",0,114975,0,96664],["support",114975,33000,96664,24663]],"6":[["rocket",0,123886,0,111142],["bands",123886,6976,111142,8872]],"7":[["fin",0,33206,0,12230]],"8":[["engines",0,175999,0,108706]],"14":[["ice",0,73497,0,32933],["skirt",73497,44999,32933,31299]]};
 const positions=[null,[-14,63],[-46,30],[-63,14],[-108,16],[-55,17],[-18,5],[51,7],[35,-48],[23,-16],[18,23],[-77,9],[-16,9],[7,8],[15,-4]];
 // For some minutes after an update, a cache can still hand out the player
 // from before it, without the helpers that this file needs. Then get them.
 let helpers=null;
 function ensureHelpers(){
  if(!window.launchTheater.work&&!helpers)helpers=new Promise((resolve,reject)=>{
   const tag=document.createElement('script');tag.src='assets/theater.js?v=flow1';
   tag.onload=resolve;tag.onerror=()=>{helpers=null;tag.remove();reject(Error('Player unavailable'))};
   document.head.append(tag)
  });
  return helpers
 }
 // Each part is one immutable pair of geometry and per-vertex motion.
 // Both players retain all 14 pairs (~35 MiB decoded) and only upload the
 // selected one. A click claims pending work even if playback then stops.
 async function modelFor(i,signal,background=false){
  if(models.has(i))return models.get(i);
  const prev=pending.get(i);
  if(prev){
   if(background)return prev.ready;
   prev.user=signal;
   try{return await prev.ready}catch{signal.throwIfAborted()}
  }
  const controller=new AbortController(),task={user:background?null:signal};
  const cancel=()=>{if(!task.user||task.user.aborted)controller.abort()};
  signal?.throwIfAborted();
  signal?.addEventListener('abort',cancel,{once:true});
  const timer=setTimeout(()=>controller.abort(),background?12000:30000);
  const key=String(i).padStart(2,'0')+'.bin';
  const read=path=>window.launchTheater.bytes(path,controller.signal,background?'low':'high');
  task.ready=(async()=>{
   await ensureHelpers();
   const [geometry,motion]=await Promise.all([
    read('models/'+key+'?v=3'),read('motion/'+key+'?v=assembly1')
   ]);
   // Only mechanical assemblies have discrete sub-meshes. Keep
   // continuous terrain, ice and particle fields on their original path.
   const part=await window.launchTheater.work('part',!ranges[i],i>=2&&i<=8,positions[i],geometry,motion);
   part.fit=(w,h)=>Math.min(w*.435/part.xMax,h*(w>900?.396:.349)/part.yMax);
   models.set(i,part);
   return part
  })();
  pending.set(i,task);
  try{return await task.ready}
  catch(e){controller.abort();throw e}
  finally{
   clearTimeout(timer);signal?.removeEventListener('abort',cancel);
   if(pending.get(i)===task)pending.delete(i)
  }
 }

// The two views are mutually exclusive. Move one inspector with its WebGL
// context between them so that opening 4K never recompiles the same program.
let inspector;
window.launchInspector=(stage,options)=>({
 flat:()=>inspector?.host()===stage&&inspector.flat(),
 show(...args){
  inspector??=createInspector(stage);
  inspector.attach(stage,options);
  inspector.show(...args)
 },
 hide(){if(inspector?.host()===stage)inspector.hide()}
});
function createInspector(stage){
 let lang,reduced,close,step,play,onMode,preview;
 const dir='assets/lift/',clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const colors={water:[.15,.58,.77],field:[.31,.6,.47],land:[.43,.73,.66],pad:[.8,.95,1],support:[.29,.45,.6],bands:[1,.69,.33],ice:[.83,.96,1],skirt:[.23,.36,.48]};
 const dom=document.createElement('div');dom.className='part-inspector';dom.tabIndex=0;dom.setAttribute('role','group');dom.hidden=true;
 const paths={run:'M8 6v12M16 6v12',back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',out:'M5 12h14',in:'M5 12h14M12 5v14',home:'M5 12a7 7 0 1 1 14 0a7 7 0 1 1-14 0M12 2v5M12 17v5M2 12h5M17 12h5M11 12h2',exit:'M5 5l14 14M19 5L5 19'};
 const button=id=>'<button type="button" data-act="'+id+'">'+(paths[id]?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[id]+'"/></svg>':'')+'</button>';
 dom.innerHTML='<canvas aria-hidden="true"></canvas><img alt="" hidden><header><strong><b></b><span></span></strong><div>'+button('mode')+button('exit')+
 '</div></header><output hidden></output><footer><div>'+button('back')+'<small></small>'+button('next')+'</div><div class="part-play">'+button('run')+'<div class="part-timing"><div class="part-action"><i></i><span></span></div><div class="part-rail"><div></div><input type="range" min="0" max="1000" step="1" value="0"></div></div></div><div>'+button('out')+button('home')+button('in')+'</div></footer>';
 stage.append(dom);
 const el=s=>dom.querySelector(s),screen=el('canvas'),message=el('output'),transport=el('.part-play');
 const buttons=Object.fromEntries([...dom.querySelectorAll('button')].map(b=>[b.dataset.act,b]));
 // veiled: the first frame of a model is sent, but not yet known to be drawn.
 let image=el('img'),tile,drawn=false,veiled=false;
 const gl=screen.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true,powerPreference:'high-performance'});
 let active=0,name='',mode2d=false,loading=false,error=false,az=0,elv=0,zoom=1,dx=0,dy=0;
 let model=null,gpu=null,pipeline=null,anim=0,request=null;
 // Each scene runs on a private clock. Revolving the model or resetting its
 // camera never touches this clock. The steps illustrate the source geometry.
 const seconds=[0,8,8,10,8,9,10,7,9,7,7,8,8,8,7];
 const actions=[null,
  [[0,"Fill the lagoon","铺开潟湖水面"],[0.12,"Trace the shore","勾勒岸线"],[0.42,"Lay out roads","铺设道路"],[0.65,"Raise the pad","升起发射台"]],
  [[0,"Set the pedestals","立起支座"],[0.18,"Join the frame","拼合框架"],[0.41,"Lay the deck","铺设平台"],[0.64,"Fit the hold-downs","安装固定装置"]],
  [[0,"Set the footings","立起塔脚"],[0.16,"Raise the trusses","搭起桁架"],[0.45,"Add the platforms","加装平台"],[0.73,"Cap the tower","塔顶合拢"]],
  [[0,"Build the support","搭起支架"],[0.17,"Seat the turntable","装上转台"],[0.32,"Extend the boom","拼接吊臂"],[0.71,"Lower the hook","放下吊钩"]],
  [[0,"Raise the support","搭起支架"],[0.14,"Fit the lower arms","安装下层摆臂"],[0.47,"Fit the upper arms","安装上层摆臂"],[0.78,"Add the crew walkway","接上登舱通道"]],
  [[0,"Build the first stage","组装第一级"],[0.28,"Stack the second stage","吊装第二级"],[0.51,"Add the third stage","吊装第三级"],[0.68,"Mount the spacecraft","安装飞船"]],
  [[0,"Set the fin root","定位翼根"],[0.16,"Form the panel","拼合翼面"],[0.43,"Fit the fairings","装上整流罩"],[0.65,"Fasten the skin","铆接蒙皮"]],
  [[0,"Fit the shield","装上隔热板"],[0.11,"Seat the center engine","安装中央发动机"],[0.28,"Fit the outer engines","安装外围发动机"],[0.69,"Connect the lines","连接管路"]],
  [[0,"Fit the engine bells","装上喷管"],[0.17,"Ignite five jets","五台发动机点火"],[0.42,"Merge the jets","尾焰汇合"],[0.66,"Shape the flame edges","勾勒火焰边缘"]],
  [[0,"Build the deck","搭起平台"],[0.15,"Open four jets","四路喷水"],[0.4,"Cross the streams","水流交汇"],[0.58,"Spread the mist","水雾散开"]],
  [[0,"Extend the arms","伸出摆臂"],[0.18,"Vent the upper arm","上层摆臂排气"],[0.34,"Vent the middle arm","中层摆臂排气"],[0.51,"Release the lower cloud","下层蒸汽散开"]],
  [[0,"Vent to the south","蒸汽从南侧喷出"],[0.2,"Spread the steam","蒸汽铺开"],[0.45,"Lift the plume","烟云升腾"],[0.68,"Curl the crest","云顶翻卷"]],
  [[0,"Light the north outlet","点亮北侧出口"],[0.2,"Drive steam outward","蒸汽向外喷出"],[0.42,"Raise the warm plume","暖色烟云升腾"],[0.66,"Roll the far edge","烟云边缘翻卷"]],
  [[0,"Reveal the skirt","显出箭尾"],[0.16,"Break the ice loose","冰片剥落"],[0.38,"Scatter the shards","冰片散开"],[0.66,"Let the ice fall","冰片下落"]]
 ];
 const run=buttons.run,slider=el('.part-rail input'),bar=el('.part-rail'),action=el('.part-action');
 const icons={
  pause:'M8 6v12M16 6v12',
  play:'M7 5l11 7-11 7z',
  again:'M4 10a8.1 8.1 0 1 1 2 8M4 4v6h6M11 9l4 3-4 3z'
 };
 let fraction=0,running=false,last=0,cue=-1,shown=-1,said='';
 function readout(force=false){
  if(!active)return;
  const mode=running?'pause':fraction===1?'again':'play';
  if(force||mode!==run.dataset.state){
   run.dataset.state=mode;
   run.querySelector('path').setAttribute('d',icons[mode]);
   run.title=mode==='pause'?lang('Pause assembly','暂停搭建'):mode==='again'?lang('Replay assembly','重新搭建'):lang('Play assembly','播放搭建过程');
   run.setAttribute('aria-label',run.title)
  }
  const value=Math.round(fraction*1000);
  if(force||value!==shown){
   shown=value;slider.value=String(value);
   bar.style.setProperty('--built',value/10+'%')
  }
  const list=actions[active];
  let k=0;
  while(k<list.length&&fraction>=list[k][0])k++;
  if(fraction===1)k++;
  if(force||k!==cue){
   cue=k;
   const done=k>list.length;
   const words=done?lang('Complete','搭建完成'):lang(...list[k-1].slice(1));
   el('.part-action span').textContent=words;
   el('.part-action i').textContent=done?'✓':k+' / '+list.length;
   action.classList.toggle('ready',done);
   if(!force&&!reduced())action.animate([{opacity:.45,transform:'translateY(2px)'},{opacity:1,transform:'none'}],{duration:220,easing:'ease-out'});
  }
  const spoken=el('.part-action span').textContent+' · '+Math.round(fraction*100)+'%';
  if(force||spoken!==said){said=spoken;slider.setAttribute('aria-valuetext',spoken)}
 }
 function playPart(){
  if(!model||mode2d||loading||!model.motion)return;
  if(fraction===1)fraction=0;
  running=!running;last=0;readout();queue()
 }
 function advance(now){
  if(!running||document.hidden)return;
  // Drop time spent off tab or blocked compiling a shader, never a whole step.
  // The build waits for its first frame to be on screen.
  if(last&&!veiled)fraction=clamp(fraction+Math.min(100,now-last)/(seconds[active]*1000),0,1);
  last=now;
  if(fraction===1)running=false;
  readout()
 }
 slider.oninput=()=>{
  running=false;last=0;fraction=slider.valueAsNumber/1000;readout();queue()
 };
 document.addEventListener('visibilitychange',()=>{last=0;if(!document.hidden&&(running||veiled))queue()});
 const vertex=`#version 300 es
 // The fourth component is a particle's diameter, or the moment a mesh
 // vertex is first needed.
 layout(location=0) in vec4 pos;
 layout(location=1) in vec4 rgba;
 // Attributes use two unorm8 vectors per vertex. Crucially, motion is in
 // model coordinates, so the view can move independently on every frame.
 layout(location=3) in vec4 timing;
 layout(location=4) in vec4 path;
 uniform bool dots;
 uniform float built;
 out float age;
 uniform mat3 basis;
 uniform vec2 scale,offset;
 uniform float pixels;
 out vec3 viewPos;
 out vec4 tint;
 void main(){
  float diameter=dots?pos.w:0.;
  if(!dots&&built+0.00001<pos.w){
   gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;
   age=-1.;viewPos=vec3(0.);tint=vec4(0.);
   return;
  }
  age=(built-timing.x)/max(timing.y,1./255.);
  float t=clamp(age,0.,1.);
  float f=t*t*(3.-2.*t);
  vec3 delta=(vec3(timing.zw,path.x)*255.-128.)/128.;
  vec3 arc=(path.yzw*255.-128.)/128.;
  vec3 p=basis*(pos.xyz+delta*(1.-f)+arc*(4.*t*(1.-t)));
  float w=4.9-p.z;
  viewPos=p-vec3(0.,0.,4.9);
  gl_Position=vec4(p.xy*scale+offset*w,-p.z,w);
  float size=diameter*pixels*4.9/w*mix(.53,1.,f);
  gl_PointSize=clamp(size,1.,168.);
  if(diameter>0.&&age<=0.)gl_Position=vec4(2.,2.,2.,1.);
  tint=vec4(rgba.rgb,rgba.a*min(1.,size*size)*f);
 }`;
 const fragment=`#version 300 es
 precision highp float;
 in float age;
 in vec3 viewPos;
 in vec4 tint;
 uniform vec3 accent;
 uniform int pass;
 uniform float opacity;
 out vec4 frag;
 void main(){
  if(pass==2){
   if(age<=0.)discard;
   vec2 q=gl_PointCoord*2.-1.;
   float d=dot(q,q);
   if(d>1.)discard;
   float a=tint.a*exp(-4.*d);
   frag=vec4(tint.rgb*a,a);
   return;
  }
  float fog=smoothstep(3.9,6.2,-viewPos.z);
  if(pass==1){
   if(age<=0.)discard;
   float lead=smoothstep(.0,.18,age)*(1.-smoothstep(.38,1.,age));
   float a=opacity*mix(1.,.58,fog)*smoothstep(0.,.21,age);
   vec3 edge=mix(accent,vec3(.87,.99,1.),lead*.62);
   a=min(1.,a*(1.+lead*.8));
   frag=vec4(edge*a,a);return;
  }
  vec3 n=normalize(cross(dFdx(viewPos),dFdy(viewPos)));
  float fill=smoothstep(.36,.81,age);
  // Dither only as the faces arrive, so no invisible surface occludes a wire.
  if(fill<1.&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>=fill)discard;
  vec3 v=normalize(-viewPos),l=normalize(vec3(-.5,.7,.8));
  float h=max(dot(n,normalize(l+v)),0.);
  float spec=.12*pow(h,10.)+.25*pow(h,60.);
  float rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
  vec3 c=mix(vec3(.2,.31,.43),accent,.32)*(.19+.13*n.y+.55*max(dot(n,l),0.));
  c+=accent*rim*.31+vec3(.8,.93,1.)*spec;
  vec3 shade=mix(vec3(.025,.056,.09),1.-exp(-1.25*c),mix(.95,.64,fog));
  frag=vec4(mix(vec3(.035,.078,.125),shade,smoothstep(.32,.94,age)),1.);
 }`;
 let linking=null;
 function link(){
  if(linking)return linking;
  const p=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
   gl.attachShader(p,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(p);linking=p;
  return p
 }
 function program(){
  const p=link();linking=null;
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  gl.useProgram(p);
  return Object.fromEntries(['built','scale','offset','pixels','basis','dots','pass','opacity','accent'].map(k=>[k,gl.getUniformLocation(p,k)]))
 }
 const frames=[];
 function release(){
  for(const f of frames.splice(0))gl.deleteSync(f.sync);
  if(gpu){
   gl.deleteVertexArray(gpu.vao);
   for(const buf of gpu.buffers)gl.deleteBuffer(buf);
   gpu=null
  }
 }
 function loadGPU(){
  if(gpu){gl.bindVertexArray(gpu.vao);return}
  const entry=gpu={vao:gl.createVertexArray(),buffers:[]};
  gl.bindVertexArray(entry.vao);
  const buf=(target,view)=>{
   const b=gl.createBuffer();entry.buffers.push(b);gl.bindBuffer(target,b);gl.bufferData(target,view,gl.STATIC_DRAW)
  };
  const attr=(idx,count,type,stride,off)=>{
   gl.vertexAttribPointer(idx,count,type,true,stride,off);gl.enableVertexAttribArray(idx)
  };
  const points=model.points;
  buf(gl.ARRAY_BUFFER,model.vertices);
  attr(0,4,gl.SHORT,points?12:8,0);
  if(points)attr(1,4,gl.UNSIGNED_BYTE,12,8);
  else{gl.disableVertexAttribArray(1);buf(gl.ELEMENT_ARRAY_BUFFER,model.indices)}
  buf(gl.ARRAY_BUFFER,model.motion);
  attr(3,4,gl.UNSIGNED_BYTE,8,0);attr(4,4,gl.UNSIGNED_BYTE,8,4);
 }
 function drawGL(u,pixels,w,h,list=ranges[active]){
  loadGPU();
  const a=pipeline;
  gl.viewport(0,0,w,h);
  gl.depthMask(true);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform1f(a.built,fraction);gl.uniform1i(a.dots,+model.points);
  gl.uniformMatrix3fv(a.basis,false,u);
  gl.uniform2f(a.scale,9.8*pixels/w,9.8*pixels/h);
  gl.uniform2f(a.offset,dx,-dy);gl.uniform1f(a.pixels,pixels);
  if(model.points){
   gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
   gl.uniform1i(a.pass,2);gl.drawArrays(gl.POINTS,0,model.count);
   return
  }
  const accent=[1,4,6,8,14].includes(active)?[.45,.84,1]:[.75,.93,.46];
  function paint(edges,opacity){
   gl.uniform1i(a.pass,+edges);gl.uniform1f(a.opacity,opacity);
   for(const [name,f,n,e,m] of list){
    gl.uniform3fv(a.accent,colors[name]||accent);
    if(edges)gl.drawElements(gl.LINES,2*m,gl.UNSIGNED_INT,4*(3*model.faces+2*e));
    else gl.drawElements(gl.TRIANGLES,3*n,gl.UNSIGNED_INT,12*f)
   }
  }
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);
  gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1);
  paint(false,1);
  gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  if([4,7,8].includes(active)){gl.depthFunc(gl.GREATER);paint(true,.048)}
  gl.depthFunc(gl.LEQUAL);paint(true,active===1?.31:.47)
 }
 // Some drivers finish compiling only when a kind of primitive is first
 // drawn. Draw one of each, a pixel wide, before anybody opens a part.
 function rehearse(){
  const flat=new Float32Array([1,0,0,0,1,0,0,0,1]);
  for(const points of [true,false]){
   model={points,count:3,faces:1,vertices:new Int16Array(points?18:12),
    indices:new Uint32Array([0,1,2,0,1]),motion:new Uint8Array(24)};
   drawGL(flat,1,1,1,[['',0,1,0,1]]);release()
  }
  model=null;gl.flush()
 }
 // Software projection keeps the actual 3D controls usable without WebGL.
 const soft=gl?null:screen.getContext('2d');
 function software(u,pixels,w,h){
  const v=model.vertices,step=model.points?6:4;
  const ctx=soft,xy=model.xy||(model.xy=new Float32Array(model.count*2));
  const progress=model.progress||(model.progress=new Float32Array(model.count)),m=model.motion;
  ctx.clearRect(0,0,w,h);
  for(let i=0,j=0;i<v.length;i+=step,j+=2){
   let x=v[i],y=v[i+1],z=v[i+2];
   const k=4*j,t=m?clamp((255*fraction-m[k])/Math.max(1,m[k+1]),0,1):1;
   const f=progress[j/2]=t*t*(3-2*t);
   if(!f)continue;
   if(f<1){
    const a=(1-f)*(32767/128),b=4*t*(1-t)*(32767/128);
    x+=(m[k+2]-128)*a+(m[k+5]-128)*b;
    y+=(m[k+3]-128)*a+(m[k+6]-128)*b;
    z+=(m[k+4]-128)*a+(m[k+7]-128)*b
   }
   const p=pixels*4.9/(4.9*32767-u[2]*x-u[5]*y-u[8]*z);
   xy[j]=w*(1+dx)*.5+p*(u[0]*x+u[3]*y+u[6]*z);
   xy[j+1]=h*(1+dy)*.5-p*(u[1]*x+u[4]*y+u[7]*z)
  }
  if(model.points){
   const data=new Uint8Array(v.buffer,v.byteOffset);
   ctx.globalCompositeOperation='lighter';
   for(let i=0;i<model.count;i++){
    const f=progress[i];if(!f)continue;
    const o=i*12+8,r=Math.max(.7,.51*v[i*6+3]*pixels/32767*(.42+.58*f));
    ctx.fillStyle='rgba('+data[o]+','+data[o+1]+','+data[o+2]+','+(data[o+3]*.54*f/255)+')';
    ctx.fillRect(xy[i*2]-r/2,xy[i*2+1]-r/2,r,r)
   }
   ctx.globalCompositeOperation='source-over';return
  }
  ctx.strokeStyle=[1,4,6,8,14].includes(active)?'#89dcff9e':'#c8eb8399';ctx.lineWidth=.75;
  const ix=model.indices;
  for(let i=3*model.faces;i<ix.length;){
   ctx.beginPath();const end=Math.min(ix.length,i+6000);
   for(;i<end;i+=2){
    const a=2*ix[i],b=2*ix[i+1];
    const f=Math.min(progress[a/2],progress[b/2]);
    if(f<=0)continue;
    const s=Math.min(1,3*f);
    ctx.moveTo(xy[a],xy[a+1]);ctx.lineTo(xy[a]+s*(xy[b]-xy[a]),xy[a+1]+s*(xy[b+1]-xy[a+1]))
   }
   ctx.stroke()
  }
 }
 function queue(){if(!anim&&!dom.hidden&&!mode2d&&model)anim=requestAnimationFrame(draw)}
 function draw(now){
  anim=0;if(dom.hidden||mode2d||error||!model)return;
  // A frame that is a little late must not halve the frame rate. Let one
  // more follow it, never a queue of stale camera positions.
  while(frames.length){
   const {sync,sent,opens}=frames[0];
   if(sync&&gl.clientWaitSync(sync,0,0)===gl.TIMEOUT_EXPIRED){
    if(frames.length===1&&now-sent<27)break;
    queue();return
   }
   gl.deleteSync(sync);frames.shift();
   // The model is on screen. Now its thumbnail can go.
   if(opens){veiled=false;reveal()}
  }
  // Only a viewport resize or a display change can alter pixel density.
  const ds=Math.min(2,devicePixelRatio||1,1920/Math.max(dom.clientWidth,dom.clientHeight));
  const w=Math.round(dom.clientWidth*ds),h=Math.round(dom.clientHeight*ds);
  if(!w||!h)return;
  if(screen.width!==w||screen.height!==h){dom.style.setProperty('--panel-h',dom.clientHeight+'px');screen.width=w;screen.height=h}
  advance(now);
  const a=az,e=elv;
  const c=Math.cos(a),s=Math.sin(a),d=Math.cos(e),b=Math.sin(e);
  const u=[-s,-c*b,c*d, c,-s*b,s*d, 0,d,b];
  const pixels=model.fit(dom.clientWidth,dom.clientHeight)*ds*zoom;
  if(gl){
   drawGL(u,pixels,w,h);
   frames.push({sync:gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0),sent:now,opens:!drawn});gl.flush()
  }else software(u,pixels,w,h);
  if(!drawn){drawn=true;screen.hidden=false;if(gl)veiled=true;else reveal()}
  if((running||veiled)&&!document.hidden)queue()
 }
 function reveal(){
  if(!tile||tile.hidden||tile.getAnimations().length)return;
  if(reduced()){tile.hidden=true;return}
  const current=tile;
  const fade=current.animate([{opacity:1},{opacity:0}],{duration:190,easing:'ease-out',fill:'forwards'});
  fade.onfinish=()=>{current.hidden=true;fade.cancel()}
 }
 // The full-scene render is only for an explicit 2D request.
 function original(id){
  const img=image;
  img.onload=async()=>{
   try{await img.decode()}catch{if(!img.naturalWidth)return img.onerror?.()}
   if(active&&img===image){img.dataset.ready='1';ui()}
  };
  img.onerror=()=>{
   if(!active||img!==image)return;
   if(!img.dataset.fallback){img.dataset.fallback='1';img.src=dir+'w'+id+'.webp?v=crew1'}
   else{img.dataset.failed='1';ui()}
  };
  img.src=dir+'detail/w'+id+'.webp?v=crew1';
  // See launchTheater.bytes: this one may be held up as well.
  setTimeout(()=>{
   if(img===image&&!img.complete)window.launchTheater.bytes('detail/w'+id+'.webp?v=crew1',null,'high').then(b=>{
    if(img===image&&!img.complete)img.src=URL.createObjectURL(new Blob([b],{type:'image/webp'}))
   }).catch(()=>{})
  },2000)
 }
 function ui(){
  const id=String(active).padStart(2,'0'),flat=mode2d||error;
  dom.setAttribute('aria-label',name+lang(' · part viewer',' · 部件查看器'));
  el('b').textContent=id;el('strong span').textContent=name;
  el('footer small').textContent=id+' / 14';
  const controls={back:['Previous part','上一个部件'],next:['Next part','下一个部件'],out:['Zoom out','缩小'],in:['Zoom in','放大'],home:['Reset view','重置视角'],exit:['Back to the paused frame','回到暂停的画面'],mode:flat?['Explore in 3D','查看三维模型']:['Original 2D preview','原始二维预览']};
  for(const [key,words] of Object.entries(controls)){
   const b=buttons[key];b.title=lang(...words);b.setAttribute('aria-label',b.title);
   b.disabled=(flat||loading)&&['home','in','out'].includes(key)
  }
  buttons.mode.textContent=flat?'3D':'2D';
  transport.hidden=flat||loading||!model?.motion;
  if(!transport.hidden){
   slider.setAttribute('aria-label',name+lang(' assembly progress','搭建进度'));
   readout(true)
  }
  if(mode2d&&!image.src)original(id);
  image.hidden=!mode2d||!image.dataset.ready;
  screen.hidden=flat||!drawn;
  if(!screen.hidden||!image.hidden)reveal();
  else{
   for(const a of tile.getAnimations())a.cancel();
   tile.hidden=false
  }
  message.hidden=!error&&(mode2d?!image.hidden:!loading);
  message.textContent=error?lang('Preview only · Select 3D to retry','模型未载入，点 3D 重试'):
   mode2d?(image.dataset.failed?lang('Preview only','仅显示预览'):lang('Loading 2D…','正在加载二维图…')):lang('Loading 3D…','正在加载三维模型…')
 }
 function reset(){
  az=positions[active][0]*rad;elv=positions[active][1]*rad;zoom=1;dx=dy=0;queue()
 }
 async function load(i){
  request?.abort();
  const job=request=new AbortController(),signal=job.signal;
  running=false;last=0;cue=-1;
  release();model=null;drawn=veiled=false;loading=!models.has(i);error=false;
  if(loading)ui();
  try{
   if(gl&&!pipeline)pipeline=program();
   const part=models.get(i)||await modelFor(i,signal);
   if(signal.aborted)return;
   model=part;loading=false;running=!reduced();
   // First visible sample at half a film frame. The zero pose is transparent.
   fraction=running?1/(48*seconds[i]):1;
   bar.firstChild.innerHTML=actions[i].slice(1).map(([t])=>'<i style="left:'+t*100+'%"></i>').join('');
   ui();queue()
  }catch(e){
   if(signal.aborted)return;
   console.warn('Unable to display 3D part',e);error=true;loading=false;ui();onMode()
  }
 }
 function scaleAt(f,x=0,y=0){
  const before=zoom;zoom=clamp(zoom*f,.55,6);dx=x+(dx-x)*zoom/before;dy=y+(dy-y)*zoom/before;
  const limit=Math.max(0,zoom-.7);dx=clamp(dx,-limit,limit);dy=clamp(dy,-limit,limit);queue()
 }
 function rotate(x,y){
  az+=x;elv=clamp(elv+y,active===1?.2:-1.553,1.553);queue()
 }
 const pointers=new Map();
 let bounds=null;
 const distance=()=>{const [a,b]=pointers.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
 screen.onpointerdown=e=>{
  if(e.button!==0||!model)return;
  dom.focus({preventScroll:true});screen.setPointerCapture(e.pointerId);
  bounds=screen.getBoundingClientRect();
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 };
 screen.onpointermove=e=>{
  const last=pointers.get(e.pointerId);if(!last)return;
  const r=bounds,s=pointers.size>1?distance():0;
  const x=e.clientX-last.x,y=e.clientY-last.y;
  last.x=e.clientX;last.y=e.clientY;
  if(s||e.shiftKey){
   if(s){
    const [a,b]=pointers.values();
    scaleAt(distance()/s,(a.x+b.x-2*r.left)/r.width-1,(a.y+b.y-2*r.top)/r.height-1)
   }
   dx+=x/r.width*(s?1:2);dy+=y/r.height*(s?1:2);
   const lim=Math.max(.65,zoom-.4);
   dx=clamp(dx,-lim,lim);dy=clamp(dy,-lim,lim);queue()
  }else if((active===3||active===6||active===5)&&zoom>1.35){
   dy=clamp(dy+2*y/r.height,-zoom+.65,zoom-.65);rotate(-x*3.7/r.width,0)
  }else rotate(-x*3.7/r.width/Math.max(1,zoom*.65),y*2.65/r.height/Math.max(1,zoom*.65))
 };
 screen.onpointerup=screen.onlostpointercapture=screen.onpointercancel=e=>{
  pointers.delete(e.pointerId)
 };
 screen.onwheel=e=>{
  e.preventDefault();const r=screen.getBoundingClientRect();
  scaleAt(Math.exp(-clamp(e.deltaY*(e.deltaMode?15:1),-135,135)*.0025),
    2*(e.clientX-r.left)/r.width-1,2*(e.clientY-r.top)/r.height-1)
 };
 screen.ondblclick=reset;
 const acts={run:playPart,back:()=>step(-1),next:()=>step(1),in:()=>scaleAt(1.28),out:()=>scaleAt(1/1.28),exit:()=>close(),home:reset,
  mode:()=>{
   last=0;mode2d=!error&&!mode2d;onMode();
   if(error)load(active);
   else{ui();if(!mode2d)queue()}
  }
 };
 Object.entries(buttons).forEach(([key,b])=>b.onclick=acts[key]);
 dom.onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.target===slider&&e.key!=='Escape'){
   if(e.key===' '){e.preventDefault();playPart()}
   return
  }
  const fn=({Escape:close,2:acts.mode,r:()=>{if(!mode2d&&model?.motion){fraction=1;running=false;playPart()}},ArrowLeft:acts.back,ArrowRight:acts.next,ArrowUp:()=>rotate(0,.18),ArrowDown:()=>rotate(0,-.18),
   a:()=>rotate(-.25,0),d:()=>rotate(.25,0),'+':acts.in,'=':acts.in,'-':acts.out,0:reset,' ':e.target===dom?(mode2d?play:playPart):null})[e.key];
  if(fn){e.preventDefault();e.stopPropagation();fn()}
 };
 new ResizeObserver(queue).observe(dom);
 screen.addEventListener('webglcontextlost',e=>{e.preventDefault();gpu=null;pipeline=null;linking=null;frames.length=0;if(active){request?.abort();error=true;drawn=false;ui();onMode()}});
 screen.addEventListener('webglcontextrestored',()=>{if(active){mode2d=false;load(active)}});
 return {
  host:()=>dom.parentElement,
  attach(target,options){
   if(dom.parentElement!==target){
    this.hide();
    delete buttons.exit.dataset.back;
    buttons.exit.querySelector('path').setAttribute('d',paths.exit);
    target.append(dom)
   }
   ({lang,reduced,close,step,play,onMode,preview}=options)
  },
  // Compile ahead of the first open. Ask for the result only once the
  // driver has it, or after a time in which it should. An open never waits.
  async prime(){
   if(!gl||pipeline||active)return;
   const parallel=gl.getExtension('KHR_parallel_shader_compile'),p=link();
   for(let i=0;parallel?!gl.getProgramParameter(p,parallel.COMPLETION_STATUS_KHR)&&i<80:i<12;i++){
    await pause(125);
    if(active||pipeline||linking!==p)return
   }
   await window.launchTheater.idle();
   if(active||pipeline||linking!==p)return;
   pipeline=program();rehearse()
  },
  flat:()=>mode2d,
  show(i,title){
   name=title;
   if(active===i){ui();return}
   const first=!active;
   active=i;mode2d=false;dom.hidden=false;pointers.clear();reset();
   dom.style.setProperty('--part',[1,4,6,8,10,13].includes(i)?'#79dbff':'#b9e769');
   // Never retarget a visible <img> or expose the previous WebGL buffer.
   const next=new Image();next.alt='';next.hidden=true;
   image.replaceWith(next);image=next;
   tile?.remove();
   tile=document.createElement('canvas');tile.className='part-preview';
   tile.width=432;tile.height=300;tile.setAttribute('aria-hidden','true');image.after(tile);
   preview(i-1,tile);
   load(i);
   if(first)dom.focus({preventScroll:true})
  },
  hide(){
   if(!active)return;
   running=false;last=0;active=0;request?.abort();release();model=null;dom.hidden=true;
   tile.remove();image.onload=image.onerror=null;
   pointers.clear();cancelAnimationFrame(anim);anim=0;
   screen.width=screen.height=1
  }
 }
};
// Work in the gaps between the scene reels and the assembly footage. A
// hover moves a part forward in the same queue, without adding a lane.
// An explicit click can always claim a pending download.
let target=0;
window.launchInspector.intent=i=>{target=i};
// A finger or button is down on a part: ask for its model before the click.
window.launchInspector.fetch=i=>{if(!models.has(i)&&!pending.has(i))modelFor(i).catch(()=>{})};
window.launchInspector.prepare=async(signal,slots,stage)=>{
 const order=[6,3,8,1,2,4,5,7,14,9,10,11,12,13];
 if(models.size===order.length&&inspector)return;
 const parts=order.length;
 let next=0;
 async function lane(n){
  while(!signal.aborted&&next<order.length){
   await window.launchTheater.idle();
   if(signal.aborted)return;
   const limit=slots();
   if(n>=limit){
    // Back off during seeks, buffering, or a foreground request.
    await new Promise(resolve=>setTimeout(resolve,450));
    continue
   }
   while(next<order.length&&models.has(order[next]))next++;
   if(next>=order.length)return;
   const ahead=target?order.indexOf(target,next):-1;
   if(ahead>next&&ahead<parts&&!models.has(target)){
    [order[next],order[ahead]]=[order[ahead],order[next]]
   }
   const retry=next<parts,id=order[next++];
   try{await modelFor(id,signal,true)}
   catch{
    // Defer a transient failure to the end, once. A click can still retry.
    if(!signal.aborted&&retry)order.push(id)
   }
  }
 }
 // Make the viewer itself ready once the first parts are in, in a gap
 // between two reels. A part may be opened before the last one has loaded.
 async function viewer(){
  while(!signal.aborted&&!inspector){
   await pause(300);await window.launchTheater.idle();
   if(signal.aborted||inspector||models.size<Math.min(3,parts)||!slots())continue;
   inspector=createInspector(stage);
   inspector.prime().catch(()=>{})
  }
 }
 await Promise.all([lane(0),lane(1),viewer()])
};

})();
