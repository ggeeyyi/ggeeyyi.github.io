'use strict';
(() => {
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const path=(dir,key)=>'assets/'+dir+'/'+key+'.webp';
const pad=n=>String(n).padStart(2,'0');
const time=s=>pad(Math.floor(s/60))+':'+pad(Math.floor(s)%60);
const sec=f=>(f-1)/24;
const icon=id=>'<svg aria-hidden="true"><use href="#i-'+id+'"/></svg>';
const set=(el,txt)=>$(el).textContent=txt;
const reduce=matchMedia('(prefers-reduced-motion:reduce)');
const mark=(sel,idx)=>all(sel).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===idx)));
const cycle=(n,len)=>(n%len+len)%len;
function slideIntoView(el) {
 const parent=el.parentElement;
 const pos=el.getBoundingClientRect().left-parent.getBoundingClientRect().left+parent.scrollLeft;
 if(pos<parent.scrollLeft||pos+el.offsetWidth>parent.scrollLeft+parent.clientWidth)
   parent.scrollTo({left:Math.max(0,pos-(parent.clientWidth-el.offsetWidth)/2),behavior:'instant'});
}
function makeRail(parent,list,select) {
 const el=$(parent);
 el.innerHTML=list.map((item,i)=>'<button type="button" data-i="'+i+'"><img width="160" height="90" loading="lazy" alt="" src="'+path('thumb',item.img)+'"><span>'+item.name+'</span></button>').join('');
 for(const b of el.children)b.onclick=()=>select(+b.dataset.i);
 el.addEventListener('keydown',e=>{
  if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
  e.preventDefault();const i=+e.target.dataset.i;
  const j=e.key==='Home'?0:e.key==='End'?list.length-1:cycle(i+(e.key==='ArrowLeft'?-1:1),list.length);
  el.children[j].focus({preventScroll:true});select(j);
 });
}
const menu=$('#menu'),nav=$('#nav');
function showNav(on){if(nav.classList.contains('open')===on)return;menu.setAttribute('aria-expanded',String(on));nav.classList.toggle('open',on)}
menu.onclick=()=>showNav(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))showNav(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')showNav(false)});
const links=all('#nav a').map(a=>[a,$(a.hash)]);
let currentChapter;
function position(){
 let here=links.filter(([,el])=>el.getBoundingClientRect().top<Math.min(225,innerHeight*.38)).pop();
 if(currentChapter!==here?.[0]){
  currentChapter?.removeAttribute('aria-current');
  currentChapter=here?.[0];
  currentChapter?.setAttribute('aria-current','location');
 }
 $('#top').classList.toggle('scrolled',scrollY>250);
}
let scrollTick=0;
addEventListener('scroll',()=>{if(!scrollTick)scrollTick=requestAnimationFrame(()=>{scrollTick=0;position()})},{passive:true});
position();
const theater=$('#theater'),movie=$('#theater video'),zoom=$('#zoom');
const playAt=t=>{
 t=Number(t)||0;
 if(zoom.open)zoom.close();
 if(!theater.open){theater.showModal();movie.focus({preventScroll:true})}
 movie.currentTime=t;
 movie.play().catch(()=>{});
};
const movieChapters=[['Launch',0],['Staging',58.54],['Docking',76.125],['Eagle',114.17],['Guidance',137.58],['Houston',146.375],['Window',166.125],['Landing',190.25],['Contact',200.5]];
$('#seeks').innerHTML=movieChapters.map(([name,t])=>'<button data-time="'+t+'">'+name+'</button>').join('');
let playingChapter=-1;
movie.ontimeupdate=()=>{
 const i=movieChapters.filter(([,t])=>t<=movie.currentTime+.001).length-1;
 if(playingChapter!==i){playingChapter=i;mark('#seeks button',i);if(i>=0&&theater.open)slideIntoView($('#seeks').children[i])}
};
window.addEventListener('apollo:play',e=>playAt(e.detail.time));
document.addEventListener('click',e=>{const trigger=e.target.closest('[data-time]');if(trigger)playAt(trigger.dataset.time)});
all('dialog').forEach(d=>{
 d.querySelector('.close').onclick=()=>d.close();
 d.addEventListener('click',e=>{
   if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}
 });
});
theater.addEventListener('close',()=>movie.pause());
const viewer=$('.zoomspace'),viewImg=$('#zoom-img'),finder=$('#locate');
const centers={
 3988:[.51,.25],4005:[.7065,.4801],4022:[.68,.48],
 4337:[.662,.248],4338:[.57,.15],4347:[.756,.351],4813:[.37,.54],
 4883:[.385,.715],4885:[.737,.48],4919:[.6,.66],4975:[.646,.662],
 4983:[.594,.723],4991:[.583,.706],2759:[.5,.5],2804:[.5,.49],
 3654:[.525,.535],3658:[.525,.535]
};
const details={
 3988:['Two sets of numerals','The red 30 sits above the green 30. The two panes line up as the eye moves.'],
 4005:['West Crater','Look halfway between 30 and 40. The fine line crosses a rock on the near rim.'],
 4022:['The view moves on','The rock has cleared the etched mark as the lunar surface moves through the field of view.'],
 4337:['Before the warning','The DES QTY tile is dark. Both propellant displays on the right still read 06.'],
 4338:['A separate switch','The level sensor lights DES QTY while the lower green counter still reads 06.'],
 4347:['Two readings','The lower FUEL display now reads 05. The upper OXIDIZER display remains at 06.'],
 4813:['Contact light','A probe under the lander has reached the ground. The feet are still above it.'],
 4883:['The near pad','The gold rim meets the ground. Look for the probe folding back across the soil.'],
 4885:['The second pad','The far pad takes weight two frames after the nearer one.'],
 4919:['Engine cutoff','Thin streaks continue across the rock as the last grains travel outward.'],
 4975:['Across the dark gap','Follow the bright flake traveling down and left between the two halves of the rock.'],
 4983:['A second bounce','The flake reaches the soil. Its next hop will be shorter.'],
 4991:['At rest','The flake has settled in the shadow between the two halves.'],
 2759:['The joint opens','The metal collar stops conducting vibration from one spacecraft to the other.'],
 2804:['Two separate cabins','The camera sees both ships, but we hear the scene from Columbia.'],
 3654:['The switch seats','The key reaches the end of its 4.2 mm travel. The filament is still warming.'],
 3658:['Four frames later','The AIR GND lamp has reached full brightness.']
};
const zoomCaption=document.createElement('div');zoomCaption.className='inspect-caption';zoomCaption.hidden=true;zoom.append(zoomCaption);
let center=null,request=0;
function centerOn([x,y]){
 const box=viewer.getBoundingClientRect();
 sizeImage(true,true);
 viewer.scrollTo({left:viewImg.naturalWidth*x-box.width/2,top:viewImg.naturalHeight*y-box.height/2,behavior:'instant'});
}
finder.onclick=()=>{if(center)centerOn(center)};
window.addEventListener('apollo:inspect',e=>{
 const {src,label}=e.detail;
 if(/^assets\/detail\/[0-9]{4}\.webp$/.test(src))inspect(src,label);
});
let native=false, drag=null, frameView=false;
function sizeImage(on,reuse){
 const x=viewer.scrollLeft,y=viewer.scrollTop;
 native=on;viewer.classList.toggle('native',on);set('#actual',on?'Fit':'1:1');
 if(on)viewer.scrollTo(reuse?x:(viewer.scrollWidth-viewer.clientWidth)/2,reuse?y:(viewer.scrollHeight-viewer.clientHeight)/2);
}
function inspect(img,label,viewFrames=false,keep=false){
 const reuse=keep&&native, current=++request;
 center=centers[Number(img.split('/').pop().split('.')[0])]||null;
 finder.hidden=!center;finder.disabled=true;
 const caption=details[Number(img.split('/').pop().split('.')[0])];
 zoomCaption.hidden=!caption;
 if(caption)zoomCaption.innerHTML='<strong>'+caption[0]+'</strong> '+caption[1];
 zoom.classList.toggle('has-caption',Boolean(caption));
 viewImg.style.visibility='hidden';
 frameView=viewFrames;$('#zoom-reel').hidden=!viewFrames;
 if(!zoom.open)zoom.showModal();
 set('#zoom-label',label);viewImg.alt=label;
 const x=viewer.scrollLeft,y=viewer.scrollTop;
 viewImg.src=img;$('#save').href=img;
 $('#save').download='Apollo-11-'+img.split('/').at(-1);
 if(!reuse)sizeImage(false);
 viewImg.decode().then(()=>{
   if(current!==request)return;
   viewImg.style.visibility='visible';finder.disabled=false;
   if(reuse){sizeImage(true,true);viewer.scrollTo(x,y)}
 }).catch(()=>{if(current===request)viewImg.style.visibility='visible'});
}
$('#actual').onclick=()=>sizeImage(!native);
viewer.ondblclick=e=>{
 if(native){sizeImage(false);return}
 const box=viewImg.getBoundingClientRect(),factor=Math.min(box.width/viewImg.naturalWidth,box.height/viewImg.naturalHeight);
 if(!factor)return;
 centerOn([.5+(e.clientX-box.left-box.width*.5)/(viewImg.naturalWidth*factor),.5+(e.clientY-box.top-box.height*.5)/(viewImg.naturalHeight*factor)]);
};
viewImg.ondragstart=e=>e.preventDefault();
viewer.onpointerdown=e=>{
 if(!native||e.pointerType==='touch')return;
 viewer.setPointerCapture(e.pointerId);
 drag=[e.clientX+viewer.scrollLeft,e.clientY+viewer.scrollTop];
};
viewer.onpointermove=e=>{if(drag)viewer.scrollTo(drag[0]-e.clientX,drag[1]-e.clientY)};
viewer.onlostpointercapture=viewer.onpointercancel=viewer.onpointerup=()=>drag=null;
const scenes=window.apolloArchive;
let si=2,ri=0,transferTimer=null,stillPath='',cur;
const sourceButtons=$('#details'),roll=$('#roll'),tile=$('#transfer'),toggleRoll=$('#roll-play');
function setTransfer(t){
 roll.value=t;roll.style.setProperty('--p',100*t/59+'%');
 const x=t%3,y=Math.floor(t%6/3);
 const jpg='assets/media/ksc-'+(Math.floor(t/6)+1)+'.jpg';
 tile.style.backgroundImage='url("'+jpg+'")';
 tile.style.backgroundPosition=(x*50)+'% '+(y*100)+'%';
 set('#roll-time',time(t));roll.setAttribute('aria-valuetext',t+' seconds');
}
function stopRoll(){
 clearInterval(transferTimer);transferTimer=null;
 toggleRoll.innerHTML=icon('play');toggleRoll.setAttribute('aria-label','Play sampled NASA film');
}
roll.oninput=()=>{stopRoll();setTransfer(+roll.value)};
toggleRoll.onclick=()=>{
 if(transferTimer)return stopRoll();
 if(+roll.value===59)setTransfer(0);
 toggleRoll.innerHTML=icon('pause');toggleRoll.setAttribute('aria-label','Pause sampled NASA film');
 transferTimer=setInterval(()=>{if(+roll.value===59)stopRoll();else setTransfer(+roll.value+1)},650);
};
function selectRef(j){
 stopRoll();ri=j;cur=scenes[si].sources[j];
 mark('#details button',j);
 const isRoll=cur.src==='roll',im=$('#ref-image');
 im.hidden=isRoll;tile.hidden=!isRoll;$('#transfer-controls').hidden=!isRoll;
 $('#record-picture').classList.toggle('is-roll',isRoll);
 if(isRoll)setTransfer(cur.t);
 else{im.src=path(cur.src==='alarm'?'key':'ref',cur.src);im.alt=cur.id+' — '+cur.title}
 set('#record-kind',cur.kind);set('#source-type',cur.credit);
 set('#archive-source span',cur.id);$('#archive-source').href=cur.url;
 set('#detail-title',cur.title);set('#detail-copy',cur.copy);
 $('#record-picture').setAttribute('aria-label',isRoll?'Open this set of six archival exposures':'Enlarge '+cur.id);
 window.apolloMarks?.pair(scenes[si].img,cur.src);
}
function selectScene(i){
 si=cycle(i,scenes.length);const s=scenes[si];
 mark('#archive-rail button',si);slideIntoView($('#archive-rail').children[si]);
 $('#still').src=path('key',s.img);$('#still').alt=s.title;
 stillPath=path('full',s.img);set('#archive-title',s.title);
 set('#archive-count',pad(si+1)+' / '+pad(scenes.length));
 set('#archive-play span',time(sec(s.frame))+' · Play scene');
 $('#archive-play').dataset.time=sec(s.frame);set('#archive-frame','F'+String(s.frame).padStart(4,'0'));
 const study=$('#detail-study');
 const visit={
   dock:['Listen as the collar releases','#sound-study','part'],
   orbit:['Trace the three probes','#sound-study','land'],
   dsky:['Look through the commander’s window','#sight-study'],
   houston:['Press the AIR GND key','#sound-study','press'],
   foot:['Follow the first footpad','#landing-study',4883]
 }[s.img];
 study.hidden=!visit;
 if(visit){
   study.innerHTML=visit[0]+icon('down');
   study.onclick=()=>{
     const dest=$(visit[1]);
     const box=dest.closest("details.replay");if(box)box.open=true;
     if(visit[1]==='#sound-study')window.dispatchEvent(new CustomEvent('apollo:sound',{detail:{key:visit[2]}}));
     if(visit[1]==='#landing-study')window.dispatchEvent(new CustomEvent('apollo:landing',{detail:{frame:visit[2]}}));
     dest.scrollIntoView({block:innerHeight>dest.offsetHeight+130?'center':'start'});
     dest.querySelector('button[aria-pressed=true],button[aria-selected=true],.sx-play')?.focus({preventScroll:true});
   };
 }
 const extra=$('#archive-more');
 const flight=s.frame<=1827;
 const keypad=s.img==='dsky';
 const match={pad:0,engine:2,orbit:3,houston:5,foot:6}[s.img];
 extra.hidden=!flight&&!keypad&&match==null;
 extra.innerHTML=(flight?'Camera in 3D':keypad?'Try the keypad':match===6?'Lander wireframe':'See wireframe')+icon('down');
 extra.onclick=()=>{
   if(flight)window.dispatchEvent(new CustomEvent('apollo:camera',{detail:{frame:s.frame}}));
   if(!flight&&!keypad)moveFrame(match);
   if(keypad){
     const box=$('#dsky').closest('details.replay');if(box)box.open=true;
     $('#dsky .dk-tabs button').click();
   }
   const end=flight?'#launch-viewer':keypad?'#dsky':'#wipe';
   $(end).scrollIntoView({block:innerHeight>$(end).offsetHeight+120?'center':'start'});
 };
 sourceButtons.innerHTML=s.sources.map((v,j)=>'<button><i>'+pad(j+1)+'</i>'+v.label+'</button>').join('');
 [...sourceButtons.children].forEach((b,j)=>b.onclick=()=>selectRef(j));
 selectRef(0);
}
makeRail('#archive-rail',scenes,selectScene);selectScene(si);
$('#archive-prev').onclick=()=>selectScene(si-1);$('#archive-next').onclick=()=>selectScene(si+1);
window.addEventListener('apollo:archive',e=>{
 const i=scenes.findIndex(s=>s.img===e.detail.img);if(i>=0)selectScene(i);
});
$('#film-picture').onclick=()=>inspect(stillPath,scenes[si].name+'  /  4K');
$('#record-picture').onclick=()=>{
 stopRoll();const t=Math.floor(+roll.value/6);
 if(cur.src==='roll')inspect('assets/media/ksc-'+(t+1)+'.jpg','NASA 70 mm  /  '+time(t*6)+' – '+time(t*6+5));
 else inspect($('#ref-image').getAttribute('src'),cur.id);
};
const physics=[
 ['Ignition','flare',389,'30 m','A flare above the deck','At 00:17.58 the simulated fire spans about 30 metres. Hot gas rises along the skirt, then folds down as the jet draws air in. A gas simulation supplies the rolling edges. Added currents pull the flame back under the deck.'],
 ['Release','masts',616,'19 mm','The connections travel with the rocket','The floating connectors follow the first 19 millimetres of rise before pulling free. Fifteen flexible hose runs bend as the masts swing back. Watch the loops tighten just before they disappear.'],
 ['Water','water',704,'330,078','Paths through the spray','Water leaves 29 ports. Droplets hit the sloping mast cover and scatter into a second fan. The count includes the paths across this whole shot. A separate gas simulation carries the fine mist.'],
 ['Ice','ice',827,'48 Hz','How a sheet of ice breaks away','A flake starts with the upward speed of the tank. Gravity pulls it back as drag changes with the square of its speed through the air. The film computes these paths twice per frame and checks where the ice strikes the structure.'],
 ['Clearance','clear',950,'124.1 m','One frame at the crane roof','At 00:41 the center engine has risen 124.1 metres. Its exit plane crosses the crane roof. Step one frame either way to see the change. This is a timing check on the reconstructed flight path.']
];
const labVideo=$('#sim-video'),labStill=$('#alignment'),rates=$('#lab-options'),slow=$('#slowplay');
let effect=0,labInView=false,wantsPlay=!reduce.matches,rate=.5;
function updateLab(){
 if(wantsPlay&&labInView&&!document.hidden&&!theater.open&&!zoom.open&&labStill.hidden)labVideo.play().catch(()=>{});
 else labVideo.pause();
 slow.innerHTML=icon(wantsPlay?'pause':'play');slow.setAttribute('aria-label',wantsPlay?'Pause excerpt':'Play excerpt');
}
new IntersectionObserver(([e])=>{labInView=e.isIntersecting;updateLab()},{threshold:.15}).observe($('.lab-screen'));
new IntersectionObserver(([e])=>{if(!e.isIntersecting)stopRoll()}).observe(tile);
document.addEventListener('visibilitychange',updateLab);
all('dialog').forEach(el=>new MutationObserver(updateLab).observe(el,{attributes:true,attributeFilter:['open']}));
function rateAt(i){
 const step=effect===4&&i>0;
 labStill.hidden=!step;labVideo.hidden=slow.hidden=step;
 if(step){
   const f=983+i;labStill.src=path('key',f);set('#lab-tag','Frame '+f+'  /  '+(i===2?'00:41.000':i===1?'00:40.958':'00:41.042'));
 }else{
   set('#lab-tag','Film excerpt');rate=effect===4 ? .5 : [.25,.5,1][i];labVideo.defaultPlaybackRate=labVideo.playbackRate=rate;
 }
 mark('#lab-options button',i);updateLab();
}
function choosePhysics(i){
 effect=i;mark('#lab-tabs button',i);
 const [title,name,start,stat,heading,copy]=physics[i];
 set('#lab-stat',stat);set('#lab-title',heading);set('#lab-copy',copy);
 labVideo.poster=path('key',name==='ice'?'858':name);
 labVideo.src='assets/media/'+name+'.mp4';labVideo.muted=true;
 set('#lab-play span',time(sec(start))+' · Play scene');$('#lab-play').dataset.time=sec(start);
 rates.innerHTML=(i===4?['Clip','−1 f','0','+1 f']:['¼×','½×','1×']).map(t=>'<button>'+t+'</button>').join('');
 [...rates.children].forEach((b,j)=>b.onclick=()=>{if(effect!==4||j===0)wantsPlay=true;rateAt(j)});
 rateAt(i===4?2:1);
}
slow.onclick=()=>{wantsPlay=!wantsPlay;updateLab()};
$('#lab-tabs').innerHTML=physics.map(([title])=>'<button>'+title+'</button>').join('');
all('#lab-tabs button').forEach((b,i)=>b.onclick=()=>choosePhysics(i));choosePhysics(0);
const frames=[
 ['Launch pad','pad','la-s1',60,'The truss, service arms and the stack meet the sky. The water, vapor and air take their color from the final lighting.'],
 ['Umbilicals','arm','la-s2',161,'Follow the bend in the service lines and the narrow rails along the arm. Frost and reflections separate the materials.'],
 ['F-1 bell','engine','lb-s1',242,'The bright lines around the nozzle are real ridges in the mesh. Sparks catch the copper-colored interior.'],
 ['Eagle','orbit','f-s3',2942,'The long probes end below the feet. Against the gray Moon the thin tubes are easiest to follow in the wireframe.'],
 ['Keyboard','dsky','g-s4',3364,'The clear covers are omitted from the linework so you can see the digits and the edge of the glove.'],
 ['Houston','houston','h-s2',3548,'The gallery and rows of desks form the room’s structure. The illuminated plots appear in the final render.'],
 ['On the Moon','land','j-s6',5223,'A wide lens holds both the spacecraft and the distant Earth. The wireframe follows the same curved projection.']
].map(([name,img,mesh,n,note])=>({name,img,mesh,n,note}));
let fi=3;
const split=$('#split'),wipe=$('#wipe');
function setSplit(){wipe.style.setProperty('--split',split.value+'%');$('.left-tag').style.opacity=+split.value>17?1:0;$('.right-tag').style.opacity=+split.value<83?1:0;split.setAttribute('aria-valuetext',split.value+' percent wireframe')}
split.oninput=setSplit;setSplit();
function moveFrame(i){
 fi=cycle(i,frames.length);const f=frames[fi];
 mark('#frame-rail button',fi);mark('#zoom-reel button',fi);
 slideIntoView($('#frame-rail').children[fi]);
 $('#beauty').src=path('key',f.img);$('#wire').src=path('wire',f.mesh);
 $('#beauty').alt=f.name+' final frame';$('#wire').alt=f.name+' linework';
 set('#frame-title',f.name);set('#frame-note',f.note);
 set('#frame-count',pad(fi+1)+' / '+pad(frames.length));
 set('#frame-play span',time(sec(f.n))+' · Play scene');$('#frame-play').dataset.time=sec(f.n);
 set('#frame-id','FRAME '+String(f.n).padStart(4,'0')+'  /  3840 × 2160');
 if(zoom.open&&frameView)showFull(true);
}
function showFull(keep=false){const f=frames[fi];inspect(path('full',f.img),f.name+' / 4K',true,keep)}
$('#zoom-reel').innerHTML=frames.map((v,i)=>'<button aria-label="'+v.name+'">'+pad(i+1)+'</button>').join('');
all('#zoom-reel button').forEach((b,i)=>b.onclick=()=>moveFrame(i));
makeRail('#frame-rail',frames,moveFrame);moveFrame(fi);
$('#frame-zoom').onclick=()=>showFull();
$('#frame-prev').onclick=()=>moveFrame(fi-1);$('#frame-next').onclick=()=>moveFrame(fi+1);
window.addEventListener('apollo:frame',e=>{
 const i=frames.findIndex(f=>f.img===e.detail.img);if(i>=0)moveFrame(i);
});
zoom.addEventListener('keydown',e=>{if(frameView&&['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();moveFrame(fi+(e.key==='ArrowRight'?1:-1))}});
})();
