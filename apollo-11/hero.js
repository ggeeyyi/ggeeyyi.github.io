(function(){
'use strict';
var HOLD=5600,FADE=950;
var hero=[
 ['pad','Pad 39A',0,60,'Saturn V on the launch pad across the water'],
 ['lift','Liftoff',37,919,'Saturn V rising between two clouds of exhaust'],
 ['staging','Separation',66.58,1634,'The first stage falling away'],
 ['eagle','Lunar orbit',128.79,3127,'Eagle above the lunar surface'],
 ['land','Tranquility Base',213.67,5223,'The lunar module at rest under a black sky']
];
var q=function(s){return document.querySelector(s)};
var stage=q('#film .stage')||q('.stage'),pic=q('.stage-picture'),img=q('#hero-still'),reel=q('#hero-shots'),play=q('#hero-play');
if(!stage||!pic||!img||!reel||!play)return;
var pad=function(n){return String(n).padStart(2,'0')};
var time=function(s){return pad(Math.floor(s/60))+':'+pad(Math.floor(s)%60)};
var path=function(dir,key){return 'assets/'+dir+'/'+key+'.webp'};
var reduce=matchMedia('(prefers-reduced-motion:reduce)');
var icon=function(id){return '<svg aria-hidden="true"><use href="#i-'+id+'"/></svg>'};

reel.innerHTML=hero.map(function(h){
 return '<button type="button" aria-label="Show '+h[1]+'"><img src="'+path('thumb',h[0])+'" width="96" height="54" alt=""><span><small>'+time(h[2])+'</small>'+h[1]+'</span></button>';
}).join('');
var buttons=[].slice.call(reel.children);

var toggle=document.createElement('button');
toggle.type='button';toggle.className='hx-toggle';
play.parentNode.insertBefore(toggle,play);

var cur=-1,shown=-1,token=0,cache={};
var paused=reduce.matches,inView=true,touching=false,elapsed=0,last=0,raf=0,ready=false;

function warm(i){
 var key=hero[(i+hero.length)%hero.length][0],im=cache[key];
 if(!im){im=cache[key]=new Image();im.decoding='async';im.src=path('key',key);if(im.decode)im.decode().catch(function(){})}
 return im;
}
function settle(im){return im.decode?im.decode().catch(function(){}):Promise.resolve()}
function ghost(){
 var s=stage.getBoundingClientRect(),p=pic.getBoundingClientRect();
 if(!p.width||!p.height)return null;
 var g=document.createElement('div'),gi=new Image(),veil=document.createElement('i'),after=getComputedStyle(pic,'::after');
 g.className='hx-ghost';g.setAttribute('aria-hidden','true');
 g.style.cssText='left:'+(p.left-s.left)+'px;top:'+(p.top-s.top)+'px;width:'+p.width+'px;height:'+p.height+'px';
 gi.alt='';gi.src=img.currentSrc||img.src;
 veil.style.backgroundImage=after.backgroundImage;veil.style.boxShadow=after.boxShadow;
 g.appendChild(gi);g.appendChild(veil);
 pic.parentNode.insertBefore(g,pic.nextSibling);
 g.hxImg=gi;
 return g;
}
function apply(i){
 var h=hero[i];
 img.alt=h[4];
 if(img.getAttribute('src')!==path('key',h[0]))img.src=path('key',h[0]);
 stage.dataset.scene=h[0];shown=i;
}
function swap(i){
 var tok=++token,first=shown<0;
 if(first||reduce.matches){apply(i);warm(i+1);return}
 settle(warm(i)).then(function(){
  if(tok!==token||shown===i)return;
  if(!warm(i).naturalWidth){delete cache[hero[i][0]];select(shown,false);warm(i+1);return;}
  var g=ghost();
  if(!g){apply(i);warm(i+1);return}
  settle(g.hxImg).then(function(){
   if(tok!==token){g.remove();return}
   apply(i);
   settle(img).then(function(){
    requestAnimationFrame(function(){requestAnimationFrame(function(){g.style.opacity='0'})});
    setTimeout(function(){g.remove()},FADE+300);
   });
   warm(i+1);
  });
 });
}
function select(i,manual){
 i=(i%hero.length+hero.length)%hero.length;
 if(manual||i!==cur){elapsed=0;last=0;reel.style.setProperty('--hx-p','0')}
 if(i===cur)return;
 cur=i;var h=hero[i];
 buttons.forEach(function(b,j){b.setAttribute('aria-pressed',String(j===i))});
 play.dataset.time=h[2];
 play.querySelector('span').textContent=time(h[2]);
 play.querySelector('b').textContent=h[1];
 play.setAttribute('aria-label','Watch '+h[1]+' in the film');
 swap(i);
}
function active(){return ready&&!paused&&inView&&!touching&&!document.hidden&&!document.querySelector('dialog[open]')}
function tick(now){
 raf=0;if(!active())return;
 if(last)elapsed+=Math.min(now-last,120);
 last=now;
 if(elapsed>=HOLD){
  if(shown===cur){select(cur+1,false)}
  else elapsed=HOLD;
 }
 reel.style.setProperty('--hx-p',Math.min(1,elapsed/HOLD).toFixed(4));
 raf=requestAnimationFrame(tick);
}
function sync(){
 reel.classList.toggle('hx-auto',!paused);
 toggle.dataset.state=paused?'paused':'playing';
 toggle.innerHTML=icon(paused?'play':'pause');
 toggle.setAttribute('aria-label',paused?'Resume the slideshow':'Pause the slideshow');
 if(active()){if(!raf){last=0;raf=requestAnimationFrame(tick)}}
 else if(raf){cancelAnimationFrame(raf);raf=0}
}

buttons.forEach(function(b,i){b.addEventListener('click',function(){select(i,true);sync()})});
reel.addEventListener('keydown',function(e){
 var i=buttons.indexOf(e.target.closest('button'));
 if(i<0||['ArrowRight','ArrowLeft','Home','End'].indexOf(e.key)<0)return;
 e.preventDefault();
 var j=e.key==='Home'?0:e.key==='End'?hero.length-1:(i+(e.key==='ArrowLeft'?-1:1)+hero.length)%hero.length;
 buttons[j].focus({preventScroll:true});select(j,true);sync();
});
toggle.addEventListener('click',function(){paused=!paused;if(!paused){elapsed=0;last=0}sync()});

var sx=0,sy=0,sid=null;
stage.addEventListener('pointerdown',function(e){
 if(e.pointerType==='mouse'||e.target.closest('button,a'))return;
 sid=e.pointerId;sx=e.clientX;sy=e.clientY;touching=true;sync();
});
function endSwipe(e,cancel){
 if(e.pointerId!==sid)return;
 sid=null;touching=false;
 var dx=e.clientX-sx,dy=e.clientY-sy;
 if(!cancel&&Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.4)select(cur+(dx<0?1:-1),true);
 sync();
}
addEventListener('pointerup',function(e){endSwipe(e,false)});
addEventListener('pointercancel',function(e){endSwipe(e,true)});

if('IntersectionObserver' in window)new IntersectionObserver(function(en){inView=en[en.length-1].intersectionRatio>=.2;sync()},{threshold:.2}).observe(stage);
document.addEventListener('visibilitychange',sync);
[].forEach.call(document.querySelectorAll('dialog'),function(d){
 new MutationObserver(sync).observe(d,{attributes:true,attributeFilter:['open']});
});

if(reduce.addEventListener)reduce.addEventListener('change',function(e){if(e.matches){paused=true;sync()}});
function openCover(){
 ready=false;
 select(0,true);sync();
 // Give Pad 39A its full display time even on a slow connection.
 settle(img).then(function(){ready=true;sync()});
}
window.addEventListener('pageshow',function(e){
 if(e.persisted&&window.scrollY===0){
  token++;cur=shown=-1;
  stage.querySelectorAll('.hx-ghost').forEach(function(g){g.remove()});
  openCover();
 }
});
openCover();
})();
