(function(){
'use strict';
var root=document.getElementById('sight-study');
if(!root)return;
var A=3988,Z=4034,MERGE=4000,HIT=4005,FULL=[3988,4005,4022];
var RX=.7065,RY=.4801;
var SOURCE='https://apollojournals.org/alsj/apollo.glossary.html#LPD';
var pad=function(n,l){return String(n).padStart(l||2,'0')};
var sec=function(f){return (f-1)/24};
var clock=function(f){var t=sec(f),m=Math.floor(t/60),s=t-m*60;return pad(m)+':'+pad(Math.floor(s))+'.'+pad(Math.round((s-Math.floor(s))*1000),3)};
var icon=function(id){return '<svg aria-hidden="true"><use href="#i-'+id+'"/></svg>'};
var PHASES=[
 ['Two 30s','One scale sits on each pane of glass. From beside the sight line the red and green numerals drift apart.'],
 ['Nearly aligned','The two numbers now look like one. Watch the short mark halfway down to 40 as the ground comes into focus.'],
 ['Rock at 35°','Look halfway between 30 and 40. As the ground comes into focus, a rock near West Crater sits on the 35° tick.'],
 ['The rock clears','Eagle keeps flying and the rock slips away from the tick. The scales stay merged while the ground moves on.']
];

root.classList.add('sx');
root.innerHTML=
'<div class="sx-film" aria-label="Film frames through the commander’s window" role="img">'+
 '<canvas width="1280" height="720"></canvas>'+
 '<span class="tag sx-tag"></span>'+
 '<span class="sx-hint">'+icon('next')+'Drag the film'+icon('next')+'</span>'+
 '<div class="sx-mark" aria-hidden="true"><i></i><b><span>35° · rock</span></b></div>'+
 '<div class="sx-lens" aria-hidden="true"><canvas width="360" height="360"></canvas><span></span></div>'+
'</div>'+
'<div class="sx-bar">'+
 '<button type="button" class="circle sx-play"></button>'+
 '<button type="button" class="circle prev sx-back" aria-label="Back one frame">'+icon('next')+'</button>'+
 '<div class="sx-range"><input type="range" min="'+A+'" max="'+Z+'" step="1" value="'+A+'" aria-label="Viewpoint, by film frame"></div>'+
 '<button type="button" class="circle sx-fwd" aria-label="Forward one frame">'+icon('next')+'</button>'+
 '<button type="button" class="sx-jump" aria-label="Go to frame 4005 where the rock meets the 35 degree tick">35°</button>'+
'</div>'+
'<div class="sx-foot">'+
 '<svg class="sx-plan" viewBox="0 0 320 150" role="img" aria-label="Plan view. Rays from the eye pass through one mark on each window pane. They meet on the surface only when the eye sits on the sight line.">'+
  '<line class="sx-axis" x1="10" y1="78" x2="300" y2="78"/>'+
  '<line class="sx-pane" x1="120" y1="22" x2="120" y2="130"/><line class="sx-pane" x1="152" y1="22" x2="152" y2="130"/>'+
  '<line class="sx-ground" x1="302" y1="14" x2="302" y2="140"/>'+
  '<line class="sx-ray sx-g"/><line class="sx-ray sx-r"/>'+
  '<circle class="sx-dr" cx="120" cy="78" r="3.2"/><circle class="sx-dg" cx="152" cy="78" r="3.2"/>'+
  '<path class="sx-rock" d="M302 71l-7 3-2 5 3 5 6 1z"/>'+
  '<g class="sx-eyeg"><path class="sx-eye" d="M14 0q10-9 20 0q-10 9-20 0z"/><circle class="sx-pupil" cx="25" cy="0" r="2.6"/></g>'+
  '<text x="24" y="144" text-anchor="middle">EYE</text><text x="136" y="14" text-anchor="middle">TWO PANES</text><text x="296" y="148" text-anchor="end">SURFACE</text>'+
 '</svg>'+
 '<div class="sx-text">'+
  '<div aria-live="polite"><h4><span class="sx-title"></span><small class="sx-time"></small></h4><p class="sx-copy"></p></div>'+
  '<p class="sx-note">In flight Aldrin read an angle from the computer and Armstrong looked along that mark to see where Eagle was heading. This rock belongs to the visual reconstruction.</p>'+
  '<div class="sx-links">'+
   '<button type="button" class="text-action" data-time="'+sec(A)+'">'+icon('play')+'<span>'+clock(A).slice(0,5)+' · Play scene</span></button>'+
   '<button type="button" class="text-action sx-zoom"><span></span>'+icon('expand')+'</button>'+
   '<a class="text-action" href="'+SOURCE+'" target="_blank" rel="noopener">LPD · Apollo Lunar Surface Journal'+icon('go')+'</a>'+
  '</div>'+
 '</div>'+
'</div>';

var $=function(s){return root.querySelector(s)};
var film=$('.sx-film'),canvas=film.querySelector('canvas'),lens=$('.sx-lens canvas'),lctx=lens.getContext('2d');
var range=$('.sx-range input'),playBtn=$('.sx-play'),mark=$('.sx-mark'),plan=$('.sx-plan');
var rayR=$('.sx-r'),rayG=$('.sx-g'),eye=$('.sx-eyeg'),zoomBtn=$('.sx-zoom');
var cur=A,phase=-1,helper=null,playing=false,raf=0,last=0,acc=0,hold=0,inView=false;

function nearest(f){return FULL.reduce(function(a,b){return Math.abs(b-f)<Math.abs(a-f)?b:a})}
function fallback(){
 var imgs={},shown=0,ctx=canvas.getContext('2d');
 canvas.width=1280;canvas.height=720;
 function get(n){if(!imgs[n]){imgs[n]=new Image();imgs[n].src='assets/detail/'+n+'.webp'}return imgs[n]}
 return {
  preload:function(f){get(nearest(f))},
  ready:function(f){var im=get(nearest(f));return im.complete&&im.naturalWidth>0},
  show:function(f){
   var n=nearest(f),im=get(n),id=++shown;
   return (im.decode?im.decode():Promise.resolve()).then(function(){
    if(id!==shown)return false;
    ctx.drawImage(im,0,0,1280,720);return true;
   },function(){return false});
  }
 };
}
function lensAt(f){
 var t;
 if(f>=HIT)return [RX-.055*Math.min(1,(f-HIT)/29),RY+.016*Math.min(1,(f-HIT)/29)];
 if(f<=MERGE){t=(f-A)/(MERGE-A);return [.52+.255*t,.25-.02*t]}
 t=(f-MERGE)/(HIT-MERGE);t=t*t*(3-2*t);
 return [.775+(RX-.775)*t,.23+(RY-.23)*t];
}
function drawLens(){
 var c=lensAt(cur),w=canvas.width||1280,h=canvas.height||720,s=Math.round(w*.135);
 var x=Math.max(0,Math.min(w-s,Math.round(c[0]*w-s/2))),y=Math.max(0,Math.min(h-s,Math.round(c[1]*h-s/2)));
 try{lctx.imageSmoothingQuality='high';lctx.drawImage(canvas,x,y,s,s,0,0,lens.width,lens.height)}catch(e){}
}
function plot(f){
 var off=f>=HIT?0:34*Math.pow((HIT-f)/(HIT-A),1.48),ex=30,ey=78+off;
 var end=function(px){return ey+(78-ey)*(302-ex)/(px-ex)};
 [[rayR,120],[rayG,152]].forEach(function(p){
  p[0].setAttribute('x1',ex);p[0].setAttribute('y1',ey);
  p[0].setAttribute('x2',302);p[0].setAttribute('y2',end(p[1]).toFixed(2));
 });
 eye.setAttribute('transform','translate(0 '+ey.toFixed(2)+')');
 plan.classList.toggle('sx-true',off===0);
}
function paint(){
 if(!helper)return;
 helper.show(cur).then(function(ok){if(ok)drawLens()},function(){});
 if(cur<Z)helper.preload(cur+1);
 if(cur>A)helper.preload(cur-1);
}
function set(f){
 f=Math.max(A,Math.min(Z,Math.round(f)));
 cur=f;
 range.value=f;range.style.setProperty('--sx-p',100*(f-A)/(Z-A)+'%');
 range.setAttribute('aria-valuetext','Frame '+f+', '+clock(f));
 $('.sx-tag').textContent='F'+f+' · '+clock(f);
 $('.sx-time').textContent=clock(f);
 var p=f<MERGE?0:f<HIT?1:f===HIT?2:3;
 if(p!==phase){
  phase=p;
  $('.sx-title').textContent=PHASES[p][0];$('.sx-copy').textContent=PHASES[p][1];
  $('.sx-lens span').textContent=['Split numerals','Focus pulls out','35° tick','35° tick'][p];
 }
 mark.classList.toggle('sx-on',f>=HIT&&f<=HIT+3);
 mark.classList.toggle('sx-late',f>HIT&&f<=HIT+3);
 var n=nearest(f);
 zoomBtn.dataset.frame=n;zoomBtn.querySelector('span').textContent='Inspect F'+n+' in 4K';
 plot(f);paint();
}
function used(){root.classList.add('sx-used')}
function ui(){
 playBtn.innerHTML=icon(playing?'pause':'play');
 playBtn.setAttribute('aria-label',playing?'Pause':cur>=Z?'Replay from the first frame':'Play the frames');
}
function stop(){
 playing=false;if(raf){cancelAnimationFrame(raf);raf=0}
 ui();
}
function tick(now){
 raf=0;if(!playing)return;
 var dt=last?Math.min(now-last,120):0;last=now;
 if(hold>0)hold-=dt;
 else{
  acc+=dt;
  if(acc>=1000/12){
   var next=cur+1;
   if(!helper||helper.ready(next)){
    acc=0;set(next);
    if(next===HIT)hold=1300;
    if(next>=Z){stop();return}
   }else helper.preload(next);
  }
 }
 raf=requestAnimationFrame(tick);
}
function start(){
 used();
 if(cur>=Z)set(A);
 playing=true;last=0;acc=0;hold=cur===HIT?600:0;ui();
 raf=requestAnimationFrame(tick);
}

playBtn.addEventListener('click',function(){playing?stop():start()});
$('.sx-back').addEventListener('click',function(){stop();used();set(cur-1);ui()});
$('.sx-fwd').addEventListener('click',function(){stop();used();set(cur+1);ui()});
$('.sx-jump').addEventListener('click',function(){stop();used();set(HIT)});
range.addEventListener('input',function(){stop();used();set(+range.value)});
zoomBtn.addEventListener('click',function(){
 stop();var n=zoomBtn.dataset.frame||HIT;
 window.dispatchEvent(new CustomEvent('apollo:inspect',{detail:{src:'assets/detail/'+n+'.webp',label:'Commander’s window · F'+n+' · 4K'}}));
});

var drag=null;
film.addEventListener('pointerdown',function(e){
 if(e.button)return;
 stop();
 drag={id:e.pointerId,x:e.clientX,f:cur,w:film.clientWidth||1,moved:false};
 try{film.setPointerCapture(e.pointerId)}catch(err){}
});
film.addEventListener('pointermove',function(e){
 if(!drag||e.pointerId!==drag.id)return;
 var dx=e.clientX-drag.x;
 if(!drag.moved&&Math.abs(dx)<4)return;
 drag.moved=true;used();film.classList.add('sx-drag');
 var f=Math.max(A,Math.min(Z,drag.f+Math.round(dx/(drag.w*.72)*(Z-A))));
 if(f!==cur)set(f);
});
function release(e){
 if(!drag||e.pointerId!==drag.id)return;
 if(drag.moved&&Math.abs(cur-HIT)===1)set(HIT);
 drag=null;film.classList.remove('sx-drag');
}
film.addEventListener('pointerup',release);
film.addEventListener('pointercancel',release);
film.addEventListener('lostpointercapture',release);

function boot(){
 if(helper)return;
 var api=window.ApolloFrames;
 try{helper=api&&api.create?api.create('sight',canvas):null}catch(e){helper=null}
 if(!helper)helper=fallback();
 set(cur);
 helper.preload(HIT);
}
set(A);ui();
window.addEventListener('apollo:sight',function(e){
 var f=+(e.detail||{}).frame;if(!f)return;
 stop();used();boot();set(f);ui();
});
if('IntersectionObserver' in window){
 new IntersectionObserver(function(en){if(en[en.length-1].isIntersecting)boot()},{rootMargin:'700px 0px'}).observe(root);
 new IntersectionObserver(function(en){inView=en[en.length-1].isIntersecting;if(!inView)stop()},{threshold:.1}).observe(film);
}else boot();
document.addEventListener('visibilitychange',function(){if(document.hidden)stop()});
[].forEach.call(document.querySelectorAll('dialog'),function(d){
 new MutationObserver(function(){if(d.open)stop()}).observe(d,{attributes:true,attributeFilter:['open']});
});
})();
