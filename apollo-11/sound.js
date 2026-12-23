(function(){
'use strict';
var root=document.getElementById('sound-study');
if(!root||root.dataset.sndReady)return;
root.dataset.sndReady='1';

var FPS=24,NS='http://www.w3.org/2000/svg';
var scenes=[
 {key:'part',name:'Undocking',first:2741,last:2827,solo:'Fan through collar',
  title:'Listen for the missing fan',
  text:'Eagle\u2019s cabin fan reaches Columbia as vibration through the docking collar. At release, the gap breaks that connection. Columbia’s own fan keeps running.',
  events:[{f:2759,label:'Collar releases',k4:1},{f:2804,label:'Collars apart',k4:1,quiet:1}]},
 {key:'press',name:'Houston',first:3637,last:3674,solo:'Switch mechanism',
  title:'The click before the glow',
  text:'The AIR GND key travels 4.2 mm to its stop. Four frames later the filament reaches full glow. The solo layer carries the moving mechanism alone.',
  events:[{f:3654,label:'Key reaches the stop',k4:1},{f:3658,label:'Full brightness',k4:1}]},
 {key:'land',name:'Touchdown',first:4798,last:4946,solo:'Probes and pads',
  title:'Five contacts and a silent lamp',
  text:'Three probe hinges click as they fold. The blue contact lamp lights without a sound. Two pads take the load and the engine stops.',
  events:[{f:4813,label:'Probe hinge 1',k4:1},{f:4819,label:'Probe hinge 2'},{f:4821,label:'Probe hinge 3'},{f:4883,label:'Right pad',k4:1},{f:4885,label:'Front pad'},{f:4919,label:'Engine stops'}]}
];
var PRESS_START=3649;

var icon=function(id){return '<svg aria-hidden="true"><use href="#i-'+id+'"/></svg>'};
var clamp=function(v,a,b){return v<a?a:v>b?b:v};
var pad2=function(n){return (n<10?'0':'')+n};
var tc=function(frame){var s=(frame-1)/FPS,m=Math.floor(s/60),r=s-m*60,w=Math.floor(r),c=Math.floor((r-w)*100+.0001);return pad2(m)+':'+pad2(w)+'.'+pad2(c)};
var tcShort=function(frame){var s=Math.floor((frame-1)/FPS);return pad2(Math.floor(s/60))+':'+pad2(s%60)};

root.innerHTML=
'<div class="snd-tabs" role="group" aria-label="Sound scenes">'+scenes.map(function(s,i){return '<button type="button" data-scene="'+i+'" aria-pressed="false"><small>'+tcShort(s.first)+'</small><span>'+s.name+'</span></button>'}).join('')+'</div>'+
'<div class="snd-card">'+
 '<div class="snd-main">'+
  '<div class="snd-stage"><video playsinline preload="none" tabindex="-1" aria-label="Film clip"></video>'+
   '<span class="snd-tag" aria-live="polite"></span>'+
   '<button type="button" class="snd-big">'+icon('play')+'<span>Listen</span></button></div>'+
  '<div class="snd-wave" role="slider" tabindex="0" aria-label="Scrub sound and picture" aria-valuemin="0"><canvas aria-hidden="true"></canvas><i class="snd-lf">Film</i><i class="snd-ls">Solo</i></div>'+
  '<div class="snd-tools"><button type="button" class="snd-play" aria-label="Play">'+icon('play')+'</button>'+
   '<span class="snd-time mono"><b></b><em></em></span>'+
   '<div class="seg snd-seg" role="group" aria-label="Sound layer"><button type="button" data-layer="mix" aria-pressed="true">Film mix</button><button type="button" data-layer="solo" aria-pressed="false">Solo</button></div></div>'+
 '</div>'+
 '<div class="snd-side">'+
  '<div class="snd-copy"><h4></h4><p></p></div>'+
  '<div class="snd-fig"></div>'+
  '<div class="snd-events"></div>'+
  '<div class="snd-foot"><button type="button" class="text-action snd-film" data-time="0">'+icon('play')+'<span></span></button><span class="snd-note">Isolated effects boosted for listening</span></div>'+
 '</div>'+
'</div>';

var q=function(s){return root.querySelector(s)};
var video=q('video'),wave=q('.snd-wave'),canvas=q('canvas'),ctx=canvas.getContext('2d');
var big=q('.snd-big'),playBtn=q('.snd-play'),tag=q('.snd-tag'),fig=q('.snd-fig'),evBox=q('.snd-events');
var timeB=q('.snd-time b'),timeE=q('.snd-time em'),filmBtn=q('.snd-film');
var tabs=[].slice.call(root.querySelectorAll('.snd-tabs button'));
var segs=[].slice.call(root.querySelectorAll('.snd-seg button'));
var solo=new Audio();solo.preload='none';
var noVol=false;
try{solo.volume=.5;noVol=solo.volume!==.5;solo.volume=1}catch(e){noVol=true}

var version=0;var sc=scenes[0],layer='mix',playing=false,ended=false,started=false,armed=false;
var pos=0,gain=1,raf=0,lastTs=0,lastSync=0,drag=null,lastFrame=-1;
var W=0,H=0,bars=null,barsKey='',figApi=null,evEls=[];
var dur=function(){return (sc.last-sc.first+1)/FPS};
var tOf=function(f){return (f-sc.first)/FPS};

/* media */
function arm(){
 if(armed)return;armed=true;
 video.poster='assets/listen/'+sc.key+'.webp';
 video.src='assets/listen/'+sc.key+'.mp4';
 solo.src='assets/listen/'+sc.key+'-solo.wav';
 video.preload='auto';solo.preload='auto';
 if(pos>0){try{video.currentTime=pos;solo.currentTime=pos}catch(e){}}
}
function applyGain(){
 if(noVol){video.muted=layer!=='mix';solo.muted=layer!=='solo';return}
 video.muted=false;solo.muted=false;
 video.volume=clamp(Math.sin(gain*Math.PI/2),0,1);
 solo.volume=clamp(Math.cos(gain*Math.PI/2),0,1);
}
function seek(t){
 pos=clamp(t,0,dur()-.002);ended=false;
 try{video.currentTime=pos}catch(e){}
 try{solo.currentTime=pos}catch(e){}
 ui();render();
}
function play(){
 arm();
 if(ended||pos>=dur()-.03)seek(0);
 if(!playing)gain=layer==='mix'?1:0;
 applyGain();
 playing=true;ended=false;started=true;
 var seq=++version;var p=video.play();
 if(p&&p.catch)p.catch(function(){if(seq===version){playing=false;solo.pause();ui()}});
 try{solo.currentTime=video.currentTime||pos}catch(e){}
 var s=solo.play();if(s&&s.catch)s.catch(function(){});
 ui();kick();
}
function pause(){
 if(!playing&&video.paused&&solo.paused)return;
 playing=false;video.pause();solo.pause();
 if(!ended)pos=clamp(video.currentTime||pos,0,dur());
 ui();render();
}
function toggle(){playing?pause():play()}
function setLayer(l){
 if(l===layer)return;layer=l;
 if(!playing){gain=l==='mix'?1:0}
 applyGain();ui();render();kick();
}
video.addEventListener('ended',function(){playing=false;ended=true;pos=dur();solo.pause();ui();render()});
video.addEventListener('pause',function(){if(playing&&!video.ended&&!video.seeking){playing=false;solo.pause();ui()}});
video.addEventListener('waiting',function(){if(!solo.paused)solo.pause()});
video.addEventListener('playing',function(){
 if(!playing)return;
 if(Math.abs(solo.currentTime-video.currentTime)>.04){try{solo.currentTime=video.currentTime}catch(e){}}
 if(solo.paused){var s=solo.play();if(s&&s.catch)s.catch(function(){})}
});
video.addEventListener('seeked',function(){if(!playing){render()}});

function kick(){if(!raf){lastTs=0;raf=requestAnimationFrame(loop)}}
function loop(ts){
 raf=0;
 var dt=lastTs?Math.min(.1,(ts-lastTs)/1000):.016;lastTs=ts;
 var target=layer==='mix'?1:0,fading=gain!==target;
 if(fading){
  var step=dt/.16;
  gain=Math.abs(target-gain)<=step?target:gain+(target>gain?step:-step);
  applyGain();
 }
 if(playing){
  if(!drag||!video.seeking)pos=clamp(video.currentTime,0,dur());
  if(!video.paused&&!video.seeking&&!solo.paused&&solo.readyState>1&&ts-lastSync>450&&Math.abs(solo.currentTime-video.currentTime)>.07){
   lastSync=ts;try{solo.currentTime=video.currentTime}catch(e){}
  }
 }
 render();
 if(playing||gain!==target)raf=requestAnimationFrame(loop);
}

/* interface state */
function setIcon(btn,id){var u=btn.querySelector('use');if(u)u.setAttribute('href','#i-'+id)}
function ui(){
 root.classList.toggle('is-playing',playing);
 root.dataset.layer=layer;
 setIcon(playBtn,playing?'pause':'play');
 playBtn.setAttribute('aria-label',playing?'Pause':ended?'Play again':'Play');
 big.querySelector('span').textContent=ended?'Play again':started&&pos>.02?'Resume':'Listen';
 big.tabIndex=playing?-1:0;
 segs.forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.layer===layer))});
 tag.textContent=layer==='mix'?'Film mix':'Solo \u00b7 '+sc.solo;
}
function frameNow(){return Math.min(sc.last,sc.first+Math.floor(pos*FPS+.02))}
function render(){
 var f=frameNow();
 if(f!==lastFrame){
  lastFrame=f;
  timeB.textContent=tc(f);timeE.textContent='f'+f;
  wave.setAttribute('aria-valuenow',String(f-sc.first));
  wave.setAttribute('aria-valuetext','Frame '+f+' at '+tc(f));
  var now=-1;
  sc.events.forEach(function(e,i){var on=f>=e.f;evEls[i].classList.toggle('is-on',on);if(on)now=i});
  evEls.forEach(function(el,i){el.classList.toggle('is-now',i===now)});
 }
 draw();
 if(figApi)figApi(pos,f);
}

/* waveform */
function sizeCanvas(){
 var r=wave.getBoundingClientRect();if(!r.width)return;
 var d=Math.min(2,window.devicePixelRatio||1);
 W=r.width;H=r.height;canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);
 ctx.setTransform(d,0,0,d,0,0);barsKey='';draw();
}
function getBars(){
 var pk=(window.apolloPeaks||{})[sc.key],n=clamp(Math.floor(W/3),40,480),key=sc.key+n+(pk?1:0);
 if(key===barsKey)return bars;
 barsKey=key;
 var make=function(a){
  var out=[],len=a&&a.length;
  for(var i=0;i<n;i++){
   var v=.03;
   if(len){var a0=Math.floor(i*len/n),a1=Math.max(a0+1,Math.floor((i+1)*len/n));v=0;for(var j=a0;j<a1&&j<len;j++){var x=+a[j]||0;if(x>v)v=x}}
   out.push(clamp(v,0,1));
  }
  return out;
 };
 bars={n:n,mix:make(pk&&pk.mix),solo:make(pk&&pk.solo)};
 return bars;
}
function draw(){
 if(!W)return;
 var b=getBars(),n=b.n,step=W/n,bw=Math.max(1,step-1),half=H/2,amp=half-9,p=pos/dur(),i,x,h;
 ctx.clearRect(0,0,W,H);
 var mixOn=layer==='mix';
 for(i=0;i<n;i++){
  x=i*step;var done=(i+.5)/n<=p;
  h=Math.max(1,b.mix[i]*amp);
  ctx.fillStyle=mixOn?(done?'#c3eb76':'#c9cfd6'):(done?'#5f7040':'#3a3f46');
  ctx.fillRect(x,half-1-h,bw,h);
  h=Math.max(1,b.solo[i]*amp);
  ctx.fillStyle=!mixOn?(done?'#c3eb76':'#c9cfd6'):(done?'#5f7040':'#3a3f46');
  ctx.fillRect(x,half+1,bw,h);
 }
 var N=sc.last-sc.first+1,f=frameNow();
 sc.events.forEach(function(e){
  var ex=Math.round((e.f-sc.first)/N*W)+.5,on=f>=e.f;
  ctx.fillStyle=on?'#c3eb76':'#ffffff55';
  ctx.fillRect(ex-.5,0,1,H);
  ctx.beginPath();ctx.moveTo(ex-4,0);ctx.lineTo(ex+4,0);ctx.lineTo(ex,6);ctx.closePath();ctx.fill();
 });
 x=clamp(p*W,1,W-1);
 ctx.fillStyle='#fff';ctx.fillRect(x-1,0,2,H);
}
function seekX(clientX){var r=wave.getBoundingClientRect();seek(clamp((clientX-r.left)/r.width,0,1)*dur())}
wave.addEventListener('pointerdown',function(e){
 if(e.button)return;
 arm();drag={x:e.clientX,was:playing,moved:false};
 try{wave.setPointerCapture(e.pointerId)}catch(_){}
 seekX(e.clientX);
 if(!playing)play();
 wave.classList.add('is-drag');
});
wave.addEventListener('pointermove',function(e){
 if(!drag)return;
 if(Math.abs(e.clientX-drag.x)>4)drag.moved=true;
 if(drag.moved)seekX(e.clientX);
});
function endDrag(){
 if(!drag)return;
 var d=drag;drag=null;wave.classList.remove('is-drag');
 if(d.moved&&!d.was)pause();
}
wave.addEventListener('pointerup',endDrag);
wave.addEventListener('pointercancel',endDrag);
wave.addEventListener('lostpointercapture',endDrag);
wave.addEventListener('keydown',function(e){
 var k=e.key,st=(e.shiftKey?12:1)/FPS,base=tOf(frameNow());
 if(k==='ArrowRight'||k==='ArrowUp')seek(base+st+.004);
 else if(k==='ArrowLeft'||k==='ArrowDown')seek(base-st+.004);
 else if(k==='Home')seek(0);
 else if(k==='End')seek(dur()-.01);
 else if(k===' '||k==='Enter')toggle();
 else return;
 arm();e.preventDefault();
});

/* figures */
function svg(vb,inner,label){return '<svg class="snd-svg" viewBox="'+vb+'" role="img" aria-label="'+label+'" preserveAspectRatio="xMidYMid meet">'+inner+'</svg>'}
function figPart(){
 fig.innerHTML=svg('0 0 320 132',
  '<text class="snd-t" x="14" y="24">EAGLE</text>'+
  '<rect class="snd-h" x="14" y="34" width="92" height="62" rx="10"/>'+
  '<circle class="snd-h" cx="46" cy="65" r="13"/><g class="snd-fan"><path class="snd-l" d="M46 54V76M36.5 59.5L55.5 70.5M36.5 70.5L55.5 59.5"/></g>'+
  '<rect class="snd-h snd-ring" x="106" y="48" width="12" height="34" rx="2"/>'+
  '<polyline class="snd-sig snd-w1" points=""/>'+
  '<g class="snd-col"><text class="snd-t" x="132" y="24">COLUMBIA</text>'+
  '<rect class="snd-h snd-ring" x="120" y="48" width="12" height="34" rx="2"/>'+
  '<path class="snd-h" d="M132 34H218L256 50V80L218 96H132Z"/>'+
  '<polyline class="snd-sig snd-w2" points=""/></g>'+
  '<text class="snd-t" x="14" y="124">FAN HUM IN COLUMBIA</text><text class="snd-t snd-v" x="306" y="124" text-anchor="end">100%</text>',
  'Vibration path from Eagle through the docking collar into Columbia');
 var fan=fig.querySelector('.snd-fan'),w1=fig.querySelector('.snd-w1'),w2=fig.querySelector('.snd-w2'),col=fig.querySelector('.snd-col'),val=fig.querySelector('.snd-v');
 var tH=tOf(2759),pre=0,pk=null;
 return function(t){
  var c;
  if(!pk){pk=(window.apolloPeaks||{}).part;pk=pk&&pk.solo&&pk.solo.length?pk.solo:null;
   if(pk){var hi=Math.floor(tH/dur()*pk.length);pre=0;for(var i=0;i<hi;i++)if(pk[i]>pre)pre=pk[i];if(!pre)pk=null}}
  if(pk){
   var a=clamp(t/dur(),0,1)*(pk.length-1),i0=Math.floor(a),i1=Math.min(pk.length-1,i0+1),v=pk[i0]+(pk[i1]-pk[i0])*(a-i0);
   c=t<tH?1:clamp(v/pre,0,1);
  }else c=t<tH?1:clamp(1-(t-tH)/.3,0,1);
  var gap=clamp((t-tH)/(dur()-tH),0,1)*42,ph=t*34,p1='',p2='',x;
  for(x=59;x<=118;x+=3)p1+=x+','+(65+6*Math.sin(x*.42-ph)).toFixed(1)+' ';
  for(x=120;x<=246;x+=3)p2+=x+','+(65+6*c*Math.sin(x*.42-ph)).toFixed(1)+' ';
  w1.setAttribute('points',p1);w2.setAttribute('points',p2);
  w2.style.opacity=String(.25+.75*c);
  col.setAttribute('transform','translate('+gap.toFixed(1)+' 0)');
  fan.setAttribute('transform','rotate('+((t*540)%360).toFixed(1)+' 46 65)');
  val.textContent=Math.round(c*100)+'%';
  val.classList.toggle('snd-lit',c>.02);
 };
}
function figLand(){
 var rows=[['PROBE 1',4813],['PROBE 2',4819],['PROBE 3',4821],['LAMP',4813,'lamp'],['RIGHT PAD',4883],['FRONT PAD',4885],['ENGINE',4919,'eng']];
 var x0=74,x1=308,N=sc.last-sc.first+1,fx=function(f){return x0+(f-sc.first)/N*(x1-x0)},s='';
 rows.forEach(function(r,i){
  var y=13+i*20,x=fx(r[1]).toFixed(1);
  s+='<text class="snd-t" x="2" y="'+(y+3)+'">'+r[0]+'</text>';
  if(r[2]==='eng')s+='<line class="snd-l" x1="'+x0+'" x2="'+x1+'" y1="'+y+'" y2="'+y+'"/><line class="snd-burn" x1="'+x0+'" x2="'+x+'" y1="'+y+'" y2="'+y+'"/><line class="snd-dotl" data-f="'+r[1]+'" x1="'+x+'" x2="'+x+'" y1="'+(y-6)+'" y2="'+(y+6)+'"/>';
  else if(r[2]==='lamp')s+='<line class="snd-l" x1="'+x0+'" x2="'+x1+'" y1="'+y+'" y2="'+y+'"/><circle class="snd-lamp" data-f="'+r[1]+'" cx="'+x+'" cy="'+y+'" r="5"/><text class="snd-t snd-dim" x="'+(+x+11)+'" y="'+(y-5)+'">NO SOUND</text>';
  else s+='<line class="snd-l" x1="'+x0+'" x2="'+x1+'" y1="'+y+'" y2="'+y+'"/><circle class="snd-pulse" data-f="'+r[1]+'" cx="'+x+'" cy="'+y+'" r="3"/><circle class="snd-dot" data-f="'+r[1]+'" cx="'+x+'" cy="'+y+'" r="3"/>';
 });
 s+='<line class="snd-head" x1="'+x0+'" x2="'+x0+'" y1="2" y2="144"/>';
 fig.innerHTML=svg('0 0 320 146',s,'Order of the touchdown contacts along the clip');
 var marks=[].slice.call(fig.querySelectorAll('[data-f]')),head=fig.querySelector('.snd-head'),burn=fig.querySelector('.snd-burn'),xe=fx(4919);
 return function(t,f){
  var x=(x0+clamp(t/dur(),0,1)*(x1-x0)).toFixed(1);
  head.setAttribute('x1',x);head.setAttribute('x2',x);
  burn.setAttribute('x2',String(Math.min(+x,xe)));
  marks.forEach(function(m){
   var mf=+m.dataset.f,on=f>=mf;
   if(m.classList.contains('snd-pulse')){
    var k=clamp((t-tOf(mf))/.4,0,1);
    m.setAttribute('r',(3+9*k).toFixed(1));m.style.opacity=on?String(.8*(1-k)):'0';
   }else m.classList.toggle('snd-lit',on);
  });
 };
}
function figPress(){
 fig.innerHTML='<button type="button" class="snd-keybtn" aria-label="Press the AIR GND key and play the switch">'+svg('0 0 320 172',
  '<defs><filter id="snd-blur" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="7"/></filter></defs>'+
  '<text class="snd-t snd-hint" x="20" y="16">PRESS THE KEY</text>'+
  '<ellipse class="snd-glow" cx="160" cy="88" rx="74" ry="12" filter="url(#snd-blur)"/>'+
  '<rect class="snd-slab" x="20" y="92" width="84" height="8"/><rect class="snd-slab" x="216" y="92" width="84" height="8"/>'+
  '<path class="snd-h" d="M104 100V150H216V100"/>'+
  '<path class="snd-l snd-spring" data-x="126" d=""/><path class="snd-l snd-spring" data-x="194" d=""/>'+
  '<path class="snd-l" d="M118 138H134M186 138H202"/>'+
  '<rect class="snd-fixed" x="138" y="135" width="44" height="3" rx="1"/>'+
  '<g class="snd-key">'+
   '<rect class="snd-cap" x="112" y="44" width="96" height="40" rx="5"/>'+
   '<rect class="snd-capglow" x="112" y="44" width="96" height="40" rx="5"/>'+
   '<text class="snd-leg" x="160" y="61" text-anchor="middle">AIR GND</text>'+
   '<path class="snd-l" d="M146 84V74M174 84V74"/><path class="snd-fil" d="M146 74l4-5 4 5 4-5 4 5 4-5 4 5 4-5"/>'+
   '<rect class="snd-stem" x="154" y="84" width="12" height="34"/>'+
   '<rect class="snd-move" x="142" y="118" width="36" height="3" rx="1"/>'+
  '</g>'+
  '<path class="snd-l" d="M222 44H244M222 58H244M238 44V58"/><path class="snd-mark" d="M212 44H230"/>'+
  '<text class="snd-t" x="250" y="54">4.2 mm</text>'+
  '<text class="snd-t" x="20" y="166">TRAVEL</text><text class="snd-t snd-v snd-vt" x="72" y="166">0.0 mm</text>'+
  '<text class="snd-t" x="232" y="166">LAMP</text><text class="snd-t snd-v snd-vl" x="300" y="166" text-anchor="end">0%</text>',
  'Side cutaway of the AIR GND key showing travel, contact and lamp')+'</button>';
 var btn=fig.querySelector('.snd-keybtn'),key=fig.querySelector('.snd-key'),glow=fig.querySelector('.snd-glow'),cg=fig.querySelector('.snd-capglow'),fil=fig.querySelector('.snd-fil'),
  fixed=fig.querySelector('.snd-fixed'),move=fig.querySelector('.snd-move'),mark=fig.querySelector('.snd-mark'),vt=fig.querySelector('.snd-vt'),vl=fig.querySelector('.snd-vl'),
  springs=[].slice.call(fig.querySelectorAll('.snd-spring'));
 var tA=tOf(PRESS_START),tB=tOf(3654),tC=tOf(3658);
 var go=function(){arm();seek(tA);play()};
 var downAt=0;
 btn.addEventListener('pointerdown',function(e){if(e.button)return;downAt=Date.now();go()});
 btn.addEventListener('click',function(){if(Date.now()-downAt<900)return;go()});
 return function(t){
  // Match the travel and light curves in the released shot, including the slight rebound.
  var f=clamp((t-tA)*24,0,9);
  function sample(p){var i=Math.floor(f);return p[i]+((p[i+1]??p[i])-p[i])*(f-i)}
  var e=sample([0,.039,.205,.46,.819,1,.953,1,.9935,1]),d=14*e,l=sample([0,0,0,0,0,.563,.826,.945,.985,1]);
  key.setAttribute('transform','translate(0 '+d.toFixed(2)+')');
  mark.setAttribute('transform','translate(0 '+d.toFixed(2)+')');
  springs.forEach(function(s){
   var x=+s.dataset.x,y0=84+d,seg=(132-y0)/8,p='M'+x+' '+y0.toFixed(1);
   for(var i=1;i<=8;i++)p+='L'+(x+(i===8?0:i%2?6:-6))+' '+(y0+seg*i).toFixed(1);
   s.setAttribute('d',p);
  });
  var shut=f>=5;
  fixed.classList.toggle('snd-lit',shut);move.classList.toggle('snd-lit',shut);
  glow.style.opacity=(l*.55).toFixed(3);cg.style.opacity=(l*.9).toFixed(3);
  fil.style.stroke=l?'rgb('+Math.round(110+145*l)+','+Math.round(118+137*l)+','+Math.round(128+60*l)+')':'';
  key.classList.toggle('snd-lit',l>.5);
  vt.textContent=(4.2*e).toFixed(1)+' mm';vl.textContent=Math.round(l*100)+'%';
  vt.classList.toggle('snd-lit',e>0);vl.classList.toggle('snd-lit',l>0);
 };
}
var figs={part:figPart,land:figLand,press:figPress};

/* scenes */
function setScene(i){
 var next=scenes[i];if(!next)return;
 if(playing||!video.paused)pause();
 solo.pause();
 version++;sc=next;pos=0;ended=false;started=false;lastFrame=-1;barsKey='';
 tabs.forEach(function(b,j){b.setAttribute('aria-pressed',String(j===i))});
 root.dataset.scene=sc.key;
 video.poster='assets/listen/'+sc.key+'.webp';if(armed){armed=false;arm()}
 q('.snd-copy h4').textContent=sc.title;
 q('.snd-copy p').textContent=sc.text;
 segs[1].textContent='Solo';segs[1].title=sc.solo;
 wave.setAttribute('aria-valuemax',String(sc.last-sc.first));
 evBox.innerHTML=sc.events.map(function(e,j){
  return '<span class="snd-ev"><button type="button" class="snd-go" data-ev="'+j+'"'+(e.quiet?'':' title="Hear this moment"')+'><i></i><small>'+tc(e.f)+'</small>'+e.label+'</button>'+
   (e.k4?'<button type="button" class="snd-4k" data-k4="'+j+'" aria-label="Inspect frame '+e.f+' in 4K">4K'+icon('expand')+'</button>':'')+'</span>';
 }).join('');
 evEls=[].slice.call(evBox.querySelectorAll('.snd-ev'));
 var t0=(sc.first-1)/FPS;
 filmBtn.dataset.time=String(Math.round(t0*10000)/10000);
 filmBtn.querySelector('span').textContent='Watch in film '+tcShort(sc.first);
 figApi=figs[sc.key]();
 ui();render();
}

tabs.forEach(function(b,i){
 b.addEventListener('click',function(){if(scenes[i]!==sc)setScene(i);arm()});
 b.addEventListener('keydown',function(e){
  var n=tabs.length,j={ArrowRight:(i+1)%n,ArrowLeft:(i+n-1)%n,Home:0,End:n-1}[e.key];
  if(j==null||e.ctrlKey||e.metaKey||e.altKey)return;
  e.preventDefault();tabs[j].focus({preventScroll:true});tabs[j].click();
 });
});
// Other chapters ask for a scene by name and may add a film frame. Nothing plays.
window.addEventListener('apollo:sound',function(e){
 var d=e.detail||{},i=scenes.findIndex(function(s){return s.key===d.key});
 if(i<0)return;
 if(scenes[i]!==sc)setScene(i);else pause();
 arm();
 if(d.frame!=null)seek(tOf(clamp(+d.frame,sc.first,sc.last))+.004);
});
segs.forEach(function(b){b.addEventListener('click',function(){setLayer(b.dataset.layer)})});
big.addEventListener('click',function(e){e.stopPropagation();play()});
q('.snd-stage').addEventListener('click',toggle);
playBtn.addEventListener('click',toggle);
evBox.addEventListener('click',function(e){
 var k=e.target.closest('[data-k4]'),g=e.target.closest('[data-ev]');
 if(k){
  var ev=sc.events[+k.dataset.k4];pause();
  window.dispatchEvent(new CustomEvent('apollo:inspect',{detail:{src:'assets/detail/'+ev.f+'.webp',label:ev.label+' \u00b7 4K'}}));
 }else if(g){
  arm();var ev=sc.events[+g.dataset.ev];if(ev.quiet){pause();seek(tOf(ev.f)+.004)}else{seek(Math.max(0,tOf(ev.f)-.18));play()}
 }
});
root.addEventListener('keydown',function(e){
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 var k=e.key.toLowerCase();
 if(k==='s'){setLayer(layer==='mix'?'solo':'mix');e.preventDefault()}
 else if(k==='k'){toggle();e.preventDefault()}
});

/* stop conditions */
document.addEventListener('visibilitychange',function(){if(document.hidden)pause()});
window.addEventListener('pagehide',pause);
document.addEventListener('play',function(e){if(e.target!==video&&e.target!==solo)pause()},true);
[].forEach.call(document.querySelectorAll('dialog'),function(d){
 new MutationObserver(function(){if(d.open)pause()}).observe(d,{attributes:true,attributeFilter:['open']});
});
document.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('[data-time]');if(t)pause()},true);
if('IntersectionObserver' in window){
 new IntersectionObserver(function(en){if(en[0].isIntersecting)arm()},{rootMargin:'500px 0px'}).observe(root);
 new IntersectionObserver(function(en){if(!en[0].isIntersecting)pause()},{threshold:0}).observe(root);
}else arm();
root.addEventListener('pointerenter',arm,{once:true});
root.addEventListener('focusin',arm,{once:true});
if('ResizeObserver' in window)new ResizeObserver(sizeCanvas).observe(wave);
else window.addEventListener('resize',sizeCanvas);
window.addEventListener('load',function(){barsKey='';render()});

setScene(0);
sizeCanvas();
})();
