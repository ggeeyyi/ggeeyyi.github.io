'use strict';
/* The film reader. Each .story-sequence is plain HTML that already reads in order.
   This turns its three articles into one picture, one caption and three beats. */
(() => {
const reduce=matchMedia('(prefers-reduced-motion:reduce)');
const pad=n=>String(n).padStart(2,'0');
const time=s=>pad(Math.floor(s/60))+':'+pad(Math.floor(s)%60);
const play='<svg aria-hidden="true"><use href="#i-play"/></svg>';
const make=(tag,name)=>{const el=document.createElement(tag);el.className=name;return el};

function build(root,n){
 const articles=[...root.querySelectorAll(':scope>article[data-shot]')];
 if(!articles.length||root.classList.contains('is-ready'))return;
 const rail=make('div','sq-beats'),copy=make('div','sq-copy');
 const film=make('button','sq-film'),frames=make('span','sq-frames'),mark=make('span','sq-play');
 film.type='button';mark.innerHTML=play;film.append(frames,mark);

 const shots=articles.map((article,i)=>{
  const at=Number(article.dataset.at)||0,beat=make('button','sq-beat');
  const clock=make('span','sq-time'),name=make('span','sq-name');
  article.id=article.id||'story-'+(n+1)+'-'+(i+1);
  clock.textContent=time(at);name.textContent=article.querySelector('h3').textContent.trim();
  beat.type='button';beat.setAttribute('aria-controls',article.id);beat.append(clock,' ',name);
  beat.onclick=()=>select(i);
  const action=article.querySelector('.text-action');
  if(action){action.type='button';if(!action.querySelector('svg'))action.insertAdjacentHTML('afterbegin',play)}
  rail.append(beat);copy.append(article);
  return {article,beat,at,src:'assets/key/'+article.dataset.shot+'.webp',alt:article.dataset.alt||name.textContent};
 });

 const picture=shot=>{const img=new Image(1280,720);img.alt=shot.alt;img.draggable=false;return img};

 /* Later stills are requested only once a reader reaches for the beats. */
 const jobs=new Map();
 function load(i){
  if(!jobs.has(i)){
   const img=picture(shots[i]);img.src=shots[i].src;
   const job=img.decode().catch(e=>{if(!img.naturalWidth)throw e}).then(()=>img);
   jobs.set(i,job);job.catch(()=>jobs.delete(i));
  }
  return jobs.get(i);
 }
 const warm=()=>shots.forEach((_,i)=>load(i).catch(()=>{}));

 let active=-1,shown=0;
 function describe(i){
  active=i;
  shots.forEach((s,j)=>{
   s.beat.setAttribute('aria-pressed',String(i===j));
   s.article.classList.toggle('is-on',i===j);
  });
  film.dataset.time=shots[i].at;
  film.setAttribute('aria-label','Play from '+time(shots[i].at)+'. '+shots[i].alt);
 }

 /* A decoded still always fades in above the last one, which stays opaque until
    it is covered. Any number of quick changes can stack without a gap. */
 async function select(i){
  if(i===active)return;
  describe(i);
  if(i===shown)return;
  try{
   const layer=(await load(i)).cloneNode();
   await layer.decode().catch(()=>{});
   if(active!==i||shown===i)return;
   shown=i;frames.append(layer);
   const settle=()=>{while(layer.previousElementSibling)layer.previousElementSibling.remove()};
   if(reduce.matches)settle();
   else layer.animate({opacity:[0,1]},{duration:420,easing:'ease-in-out'}).onfinish=settle;
  }catch{/* Keep the last good frame on screen. */}
 }

 rail.addEventListener('pointerover',warm,{once:true});
 rail.addEventListener('focusin',warm,{once:true});
 rail.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
  const i=shots.findIndex(s=>s.beat===e.target),last=shots.length-1;
  const to={ArrowRight:i+1,ArrowDown:i+1,ArrowLeft:i-1,ArrowUp:i-1,Home:0,End:last}[e.key];
  if(i<0||to===undefined)return;
  e.preventDefault();
  const j=(to+shots.length)%shots.length;
  shots[j].beat.focus({preventScroll:true});select(j);
 });

 const first=picture(shots[0]);
 first.loading='lazy';first.src=shots[0].src;frames.append(first);
 describe(0);
 if(!root.hasAttribute('role'))root.setAttribute('role','group');
 root.append(rail,copy,film);root.classList.add('is-ready');
}

const start=()=>document.querySelectorAll('.story-sequence').forEach(build);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});
else start();
})();
