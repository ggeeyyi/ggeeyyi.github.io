/* Apollo detail viewer. The nine indexed meshes come from the same launch
   geometry as the build. The other five fields are sampled in 3D at a
   single instant. No model is fetched until its thumbnail is opened. */
window.launchInspector=function(stage,options){
 'use strict';
 const {lang,reduced,close,step,play,onMode}=options;
 const ranges={"1":[["water",0,20,0,24],["land",20,45966,24,29367],["pad",45986,39796,29391,23020]],"2":[["deck",0,139431,0,96674]],"3":[["steel",0,136888,0,119975]],"4":[["crane",0,65000,0,46041],["support",65000,9343,46041,8665]],"5":[["arms",0,114975,0,96664],["support",114975,33000,96664,24663]],"6":[["rocket",0,123886,0,111142],["bands",123886,6976,111142,8872]],"7":[["fin",0,33206,0,12230]],"8":[["engines",0,175999,0,108706]],"14":[["ice",0,73497,0,32933],["skirt",73497,44999,32933,31299]]};
 const dir='assets/lift/',rad=Math.PI/180,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const positions=[null,[-14,63],[-46,30],[-63,14],[-108,16],[-55,17],[-18,5],[51,7],[35,-48],[23,-16],[18,23],[-77,9],[-16,9],[7,8],[15,-4]];
 const colors={water:[.15,.58,.77],field:[.31,.6,.47],land:[.43,.73,.66],pad:[.8,.95,1],support:[.29,.45,.6],bands:[1,.69,.33],ice:[.83,.96,1],skirt:[.23,.36,.48]};
 const dom=document.createElement('div');dom.className='part-inspector';dom.tabIndex=0;dom.setAttribute('role','group');dom.hidden=true;
 const paths={back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',out:'M5 12h14',in:'M5 12h14M12 5v14',home:'M4 10a8.1 8.1 0 1 1 1.4 7M4 4v6h6',exit:'M5 5l14 14M19 5L5 19'};
 const button=id=>'<button type="button" data-act="'+id+'">'+(paths[id]?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[id]+'"/></svg>':'')+'</button>';
 dom.innerHTML='<canvas aria-hidden="true"></canvas><img alt="" hidden><header><strong><b></b><span></span></strong><div>'+button('mode')+button('exit')+
 '</div></header><output hidden></output><footer><div>'+button('back')+'<small></small>'+button('next')+'</div><small class="part-tip"><svg viewBox="0 0 34 20" aria-hidden="true"><path d="M5 13C-4 6 10 4 17 4s21 2 12 9c-4 3-11 3-16 3m5-4-5 4 5 3"/></svg><span></span></small><div>'+button('out')+button('home')+button('in')+'</div></footer>';
 stage.append(dom);
 const el=s=>dom.querySelector(s),screen=el('canvas'),image=el('img'),message=el('output'),tip=el('.part-tip');
 const buttons=Object.fromEntries([...dom.querySelectorAll('button')].map(b=>[b.dataset.act,b]));
 const gl=screen.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true,powerPreference:'low-power'});
 const cache=new Map();
 let active=0,name='',mode2d=false,loading=false,error=false,az=0,elv=0,zoom=1,dx=0,dy=0;
 let model=null,gpu=null,pipeline=null,anim=0,arrival=0,request=null;
 const vertex=`#version 300 es
 layout(location=0) in vec3 pos;
 layout(location=1) in vec4 rgba;
 layout(location=2) in float diameter;
 uniform mat3 basis;
 uniform vec2 scale,offset;
 uniform float pixels;
 out vec3 viewPos;
 out vec4 tint;
 void main(){
  vec3 p=basis*pos;
  float w=4.9-p.z;
  viewPos=p-vec3(0.,0.,4.9);
  gl_Position=vec4(p.xy*scale+offset*w,-p.z,w);
  float size=diameter*pixels*4.9/w;
  gl_PointSize=max(size,1.);
  tint=vec4(rgba.rgb,rgba.a*min(1.,size*size));
 }`;
 const fragment=`#version 300 es
 precision highp float;
 in vec3 viewPos;
 in vec4 tint;
 uniform vec3 accent;
 uniform int pass;
 uniform float opacity;
 out vec4 frag;
 void main(){
  if(pass==2){
   vec2 q=gl_PointCoord*2.-1.;
   float d=dot(q,q);
   if(d>1.)discard;
   float a=tint.a*exp(-4.*d);
   frag=vec4(tint.rgb*a,a);
   return;
  }
  float fog=smoothstep(3.9,6.2,-viewPos.z);
  if(pass==1){
   float a=opacity*mix(1.,.58,fog);
   frag=vec4(accent*a,a);return;
  }
  vec3 n=normalize(cross(dFdx(viewPos),dFdy(viewPos)));
  vec3 v=normalize(-viewPos),l=normalize(vec3(-.5,.7,.8));
  float h=max(dot(n,normalize(l+v)),0.);
  float spec=.12*pow(h,10.)+.25*pow(h,60.);
  float rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
  vec3 c=mix(vec3(.2,.31,.43),accent,.32)*(.19+.13*n.y+.55*max(dot(n,l),0.));
  c+=accent*rim*.31+vec3(.8,.93,1.)*spec;
  frag=vec4(mix(vec3(.025,.056,.09),1.-exp(-1.25*c),mix(.95,.64,fog)),1.);
 }`;
 function program(){
  const p=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(p,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  gl.useProgram(p);
  return Object.fromEntries(['scale','offset','pixels','basis','pass','opacity','accent'].map(k=>[k,gl.getUniformLocation(p,k)]))
 }
 function release(){
  if(gpu){for(const buf of gpu)gl.deleteBuffer(buf);gpu=null}
 }
 function loadGPU(){
  if(!pipeline)pipeline=program();
  release();gpu=[];
  const buf=(target,view)=>{
   const b=gl.createBuffer();gpu.push(b);gl.bindBuffer(target,b);gl.bufferData(target,view,gl.STATIC_DRAW)
  };
  const attr=(idx,count,type,stride,off)=>{
   gl.vertexAttribPointer(idx,count,type,true,stride,off);gl.enableVertexAttribArray(idx)
  };
  const points=model.points;
  buf(gl.ARRAY_BUFFER,model.vertices);
  attr(0,3,gl.SHORT,points?12:6,0);
  if(points){
   attr(1,4,gl.UNSIGNED_BYTE,12,6);attr(2,1,gl.SHORT,12,10)
  }else{
   gl.disableVertexAttribArray(1);gl.disableVertexAttribArray(2);
   buf(gl.ELEMENT_ARRAY_BUFFER,model.indices)
  }
 }
 function drawGL(u,pixels,w,h){
  const a=pipeline;
  gl.viewport(0,0,w,h);
  gl.depthMask(true);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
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
   for(const [name,f,n,e,m] of ranges[active]){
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
 // Software projection keeps the actual 3D controls usable without WebGL.
 const soft=gl?null:screen.getContext('2d');
 function software(u,pixels,w,h){
  const v=model.xyz,step=model.points?6:3;
  const ctx=soft,xy=model.xy||(model.xy=new Float32Array(model.count*2));
  ctx.clearRect(0,0,w,h);
  for(let i=0,j=0;i<v.length;i+=step,j+=2){
   const x=v[i],y=v[i+1],z=v[i+2],p=pixels*4.9/(4.9*32767-u[2]*x-u[5]*y-u[8]*z);
   xy[j]=w*(1+dx)*.5+p*(u[0]*x+u[3]*y+u[6]*z);
   xy[j+1]=h*(1+dy)*.5-p*(u[1]*x+u[4]*y+u[7]*z)
  }
  if(model.points){
   const data=model.vertices;
   ctx.globalCompositeOperation='lighter';
   for(let i=0;i<model.count;i+=3){
    const o=i*12+6,r=Math.max(.7,.51*v[i*6+5]*pixels/32767);
    ctx.fillStyle='rgba('+data[o]+','+data[o+1]+','+data[o+2]+','+(data[o+3]*.54/255)+')';
    ctx.fillRect(xy[i*2]-r/2,xy[i*2+1]-r/2,r,r)
   }
   ctx.globalCompositeOperation='source-over';return
  }
  ctx.strokeStyle=[1,4,6,8,14].includes(active)?'#89dcff9e':'#c8eb8399';ctx.lineWidth=.75;
  const ix=model.indices;
  for(let i=3*model.faces;i<ix.length;){
   ctx.beginPath();const end=Math.min(ix.length,i+6000);
   for(;i<end;i+=2){
    const a=2*ix[i],b=2*ix[i+1];ctx.moveTo(xy[a],xy[a+1]);ctx.lineTo(xy[b],xy[b+1])
   }
   ctx.stroke()
  }
 }
 function queue(){if(!anim&&!dom.hidden&&!mode2d&&model)anim=requestAnimationFrame(draw)}
 function draw(now){
  anim=0;if(dom.hidden||mode2d||!model)return;
  const ds=Math.min(2,devicePixelRatio||1,1920/dom.clientWidth);
  const w=Math.round(dom.clientWidth*ds),h=Math.round(dom.clientHeight*ds);
  if(!w||!h)return;
  if(screen.width!==w||screen.height!==h){screen.width=w;screen.height=h}
  const p=arrival?clamp((now-arrival)/1300,0,1):1;
  const a=az+.21*Math.sin(p*Math.PI)**2,e=elv;
  const c=Math.cos(a),s=Math.sin(a),d=Math.cos(e),b=Math.sin(e);
  const u=[-s,-c*b,c*d, c,-s*b,s*d, 0,d,b];
  const pixels=model.fit(w,h)*zoom;
  if(gl)drawGL(u,pixels,w,h);else software(u,pixels,w,h);
  if(p<1)queue()
 }
 function unpack(i,buffer){
  const points=!ranges[i],header=new Uint32Array(buffer,0,points?1:3);
  const [count,faces,edges]=header,off=points?4:12,bytes=count*(points?12:6);
  if(!count||buffer.byteLength!==off+bytes+(bytes%4)+ (points?0:12*faces+8*edges))throw Error('Invalid model');
  const xyz=new Int16Array(buffer,off,bytes/2);
  const vertices=new Uint8Array(buffer,off,bytes);
  const indices=points?null:new Uint32Array(buffer,off+bytes+(bytes%4));
  // Fit the resting pose once. Orbiting never changes the zoom.
  const a=positions[i][0]*rad,e=positions[i][1]*rad,c=Math.cos(a),s=Math.sin(a),d=Math.cos(e),b=Math.sin(e);
  let xMax=0,yMax=0;
  for(let j=0;j<xyz.length;j+=points?6:3){
   const x=xyz[j],y=xyz[j+1],z=xyz[j+2],t=c*x+s*y,k=4.9/(4.9*32767-d*t-b*z);
   xMax=Math.max(xMax,Math.abs(k*(c*y-s*x)));yMax=Math.max(yMax,Math.abs(k*(d*z-b*t)))
  }
  return {vertices,xyz,indices,count,points,faces,fit:(w,h)=>Math.min(w*.435/xMax,h*(w>900?.396:.349)/yMax)}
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
  el('.part-tip span').textContent=lang('Drag to rotate','拖动旋转');
  tip.hidden=flat||loading;
  screen.hidden=flat||loading;image.hidden=!flat;
  message.hidden=!error&&(!loading||mode2d);
  message.textContent=error?lang('Preview only · Select 3D to retry','模型未载入，点 3D 重试'):lang('Loading 3D…','正在加载三维模型…')
 }
 function reset(){
  az=positions[active][0]*rad;elv=positions[active][1]*rad;zoom=1;dx=dy=arrival=0;
  tip.style.opacity='1';queue()
 }
 function cancelMove(){
  if(arrival){
   az+=.21*Math.sin(Math.PI*clamp((performance.now()-arrival)/1300,0,1))**2;
   arrival=0
  }
  tip.style.opacity='0'
 }
 async function load(i){
  request?.abort();
  const job=request=new AbortController();
  release();model=null;loading=true;error=false;ui();
  try{
   if(!cache.has(i)){
    const response=await fetch(dir+'models/'+String(i).padStart(2,'0')+'.bin?v=3',{signal:job.signal});
    if(!response.ok)throw Error('Missing part');
    let bytes=await response.arrayBuffer();
    if(new Uint8Array(bytes)[0]===31&&new Uint8Array(bytes)[1]===139){
     bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    }
    if(job.signal.aborted)return;
    cache.set(i,unpack(i,bytes));
    if(cache.size>3)cache.delete(cache.keys().next().value)
   }
   model=cache.get(i);
   if(gl)loadGPU();
   loading=false;arrival=reduced()?0:performance.now();ui();queue()
  }catch(e){
   if(job.signal.aborted)return;
   console.warn('Unable to display 3D part',e);error=true;loading=false;mode2d=true;ui();onMode()
  }
 }
 function scaleAt(f,x=0,y=0){
  cancelMove();const before=zoom;zoom=clamp(zoom*f,.55,6);dx=x+(dx-x)*zoom/before;dy=y+(dy-y)*zoom/before;
  const limit=Math.max(0,zoom-.7);dx=clamp(dx,-limit,limit);dy=clamp(dy,-limit,limit);queue()
 }
 function rotate(x,y){
  cancelMove();az+=x;elv=clamp(elv+y,active===1?.2:-1.553,1.553);queue()
 }
 const pointers=new Map();
 const distance=()=>{const [a,b]=pointers.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
 screen.onpointerdown=e=>{
  if(e.button!==0||!model)return;
  dom.focus({preventScroll:true});screen.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});cancelMove()
 };
 screen.onpointermove=e=>{
  const last=pointers.get(e.pointerId);if(!last)return;
  const r=screen.getBoundingClientRect(),s=pointers.size>1?distance():0;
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
 screen.onpointerup=screen.onlostpointercapture=screen.onpointercancel=e=>{pointers.delete(e.pointerId)};
 screen.onwheel=e=>{
  e.preventDefault();const r=screen.getBoundingClientRect();
  scaleAt(Math.exp(-clamp(e.deltaY*(e.deltaMode?15:1),-135,135)*.0025),
    2*(e.clientX-r.left)/r.width-1,2*(e.clientY-r.top)/r.height-1)
 };
 screen.ondblclick=reset;image.onerror=()=>{if(!image.dataset.fallback){image.dataset.fallback='1';image.src=dir+'w'+String(active).padStart(2,'0')+'.webp'}};
 const acts={back:()=>step(-1),next:()=>step(1),in:()=>scaleAt(1.28),out:()=>scaleAt(1/1.28),exit:close,home:reset,
  mode:()=>{
   mode2d=!mode2d;onMode();
   if(error)load(active);
   else{ui();if(!mode2d)queue()}
  }
 };
 Object.entries(buttons).forEach(([key,b])=>b.onclick=acts[key]);
 dom.onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  const fn=({Escape:close,ArrowLeft:acts.back,ArrowRight:acts.next,ArrowUp:()=>rotate(0,.18),ArrowDown:()=>rotate(0,-.18),
   a:()=>rotate(-.25,0),d:()=>rotate(.25,0),'+':acts.in,'=':acts.in,'-':acts.out,0:reset,' ':e.target===dom?play:null})[e.key];
  if(fn){e.preventDefault();e.stopPropagation();fn()}
 };
 new ResizeObserver(queue).observe(dom);
 screen.addEventListener('webglcontextlost',e=>{e.preventDefault();gpu=null;pipeline=null;if(active){error=true;mode2d=true;ui();onMode()}});
 screen.addEventListener('webglcontextrestored',()=>{if(active){mode2d=false;load(active)}});
 return {
  flat:()=>mode2d,
  show(i,title,from){
   name=title;
   if(active===i){ui();return}
   const first=!active;
   active=i;mode2d=false;dom.hidden=false;pointers.clear();reset();
   dom.style.setProperty('--part',[1,4,6,8,10,13].includes(i)?'#79dbff':'#b9e769');
   delete image.dataset.fallback;image.src=dir+'detail/w'+String(i).padStart(2,'0')+'.webp?v=crew1';
   load(i);
   if(first){
    dom.focus({preventScroll:true});
    if(!reduced()&&from){
     const [x,y,w,h]=from;
     dom.animate([{clipPath:'inset('+[y,1-x-w,1-y-h,x].map(v=>100*Math.max(v,0)+'%').join(' ')+')',opacity:.62},
      {clipPath:'inset(0% 0% 0% 0%)',opacity:1}],{duration:420,easing:'cubic-bezier(.21,.76,.26,1)'})
    }
   }
  },
  hide(){
   if(!active)return;
   active=0;request?.abort();release();model=null;dom.hidden=true;
   pointers.clear();cancelAnimationFrame(anim);anim=0
  }
 }
};
