'use strict';
/* Moves the flight-plan cursor to the chapter app.js marks with aria-current, or to the link being explored.
   Link positions are read only when the nav changes size, so following the page costs no layout. */
(() => {
const nav=document.getElementById('nav');
if(!nav||!window.ResizeObserver)return;
const links=[...nav.querySelectorAll('a')],wide=matchMedia('(min-width:921px)'),spots=new Map();
const cursor=document.createElement('span');
cursor.className='fn-cursor';
cursor.hidden=true;
cursor.setAttribute('aria-hidden','true');
nav.append(cursor);
let hovered=null,focused=null,at=null,open=nav.classList.contains('open');

function place(glide){
 const here=nav.querySelector('a[aria-current]'),to=hovered||focused||here;
 cursor.toggleAttribute('data-glide',glide);
 cursor.toggleAttribute('data-explore',to!==here);
 if(glide&&to===at)return;
 at?.removeAttribute('data-fn-at');
 to?.setAttribute('data-fn-at','');
 at=to;
 const spot=spots.get(to);
 cursor.hidden=!spot;
 if(!spot)return;
 cursor.style.setProperty('--fn-x',spot.x+'px');
 cursor.style.setProperty('--fn-w',spot.w);
}

/* Whole pixels, and an odd width, keep the needle sharp and centred on its rule. */
new ResizeObserver(()=>{
 spots.clear();
 if(wide.matches)for(const a of links){
  const w=a.offsetWidth;
  spots.set(a,{x:Math.round(a.offsetLeft+(w-1)/2),w:2*Math.round((w-1)/2)+1});
 }
 place(false);
}).observe(nav);

new MutationObserver(()=>{
 const now=nav.classList.contains('open');
 if(now!==open){open=now;nav.toggleAttribute('data-fn-closing',!now)}
 place(true);
}).observe(nav,{subtree:true,attributes:true,attributeFilter:['aria-current','class']});
/* The closing state ends with its fade, so turning a tablet never replays it. */
for(const type of ['transitionend','transitioncancel'])
 nav.addEventListener(type,e=>{if(e.target===nav&&!open)nav.removeAttribute('data-fn-closing')});

nav.addEventListener('pointerover',e=>{
 const a=e.pointerType!=='touch'&&e.target.closest('a');
 if(a){hovered=a;place(true)}
});
nav.addEventListener('pointerleave',()=>{hovered=null;place(true)});
nav.addEventListener('focusin',e=>{focused=e.target.matches('a:focus-visible')?e.target:null;place(true)});
nav.addEventListener('focusout',()=>{focused=null;place(true)});
})();
