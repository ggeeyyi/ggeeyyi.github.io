/* Flight book. Links the drawings to the studies around them and inks each
   drawing once, over its own pencil lines, as it comes into view.
   Without this script every drawing is simply finished. */
(function(){
'use strict';
var NS='http://www.w3.org/2000/svg';
var all=function(s,el){return [].slice.call((el||document).querySelectorAll(s))};
var calm=matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- rows and balloons ---------- */
all('.fb-sheet').forEach(function(sheet){
 var rows=all('[data-key]',sheet),marks=all('[data-pin]',sheet);
 if(!rows.length||!marks.length)return;
 var fly=craft(sheet);
 function light(key){
  marks.forEach(function(m){m.classList.toggle('is-on',m.getAttribute('data-pin')===key)});
  if(key&&fly)fly(key);
 }
 function rest(){
  var held=rows.filter(function(r){return r.getAttribute('aria-pressed')==='true'})[0];
  light(held?held.dataset.key:'');
 }
 rows.forEach(function(r){
  var on=function(){light(r.dataset.key)};
  r.addEventListener('pointerenter',on);r.addEventListener('focus',on);
  r.addEventListener('pointerleave',rest);r.addEventListener('blur',rest);
 });
 marks.forEach(function(m){
  var row=rows.filter(function(r){return r.dataset.key===m.getAttribute('data-pin')})[0];
  if(!row||!m.classList.contains('fb-pin'))return;
  // Give a finger a little more room than the printed number.
  var ring=m.querySelector('.fb-ring');
  if(ring){
   var hit=ring.cloneNode(false);
   hit.removeAttribute('class');
   hit.classList.add('fb-hit');
   hit.setAttribute('aria-hidden','true');
   m.insertBefore(hit,ring);
  }
  m.addEventListener('pointerenter',function(){row.classList.add('is-on');light(row.dataset.key)});
  m.addEventListener('pointerleave',function(){row.classList.remove('is-on');rest()});
  m.addEventListener('click',function(){row.click()});
 });
 sheet.fbRest=rest;
});

/* A small marker that flies the drawn route between numbered points. */
function craft(sheet){
 var route=sheet.querySelector('.fb-route');
 if(!route||!route.getTotalLength)return null;
 var svg=route.ownerSVGElement,stops=null,dot=null,at=0,raf=0;
 function survey(){
  var L=route.getTotalLength(),n=360,pts=[];
  for(var i=0;i<=n;i++)pts.push(route.getPointAtLength(L*i/n));
  stops={};
  all('.fb-pin[data-x]',svg).forEach(function(p){
   var x=+p.dataset.x,y=+p.dataset.y,best=0,miss=Infinity;
   pts.forEach(function(q,k){var d=(q.x-x)*(q.x-x)+(q.y-y)*(q.y-y);if(d<miss){miss=d;best=k}});
   stops[p.dataset.pin]=L*best/n;
  });
  dot=document.createElementNS(NS,'circle');
  dot.setAttribute('r','5.6');dot.setAttribute('class','fb-craft');
  svg.appendChild(dot);
 }
 function put(s){at=s;var p=route.getPointAtLength(s);dot.setAttribute('cx',p.x.toFixed(2));dot.setAttribute('cy',p.y.toFixed(2))}
 return function(key){
  if(!stops)survey();
  var to=stops[key];if(to==null)return;
  cancelAnimationFrame(raf);
  if(calm.matches||!dot.classList.contains('is-out')){put(to);dot.classList.add('is-out');return}
  var from=at,t0=0,time=Math.min(1100,380+Math.abs(to-from)*1.5);
  (function step(now){
   if(now){
    if(!t0)t0=now;
    var k=Math.min(1,(now-t0)/time);
    put(from+(to-from)*(k<.5?2*k*k:1-2*(1-k)*(1-k)));
    if(k===1)return;
   }
   raf=requestAnimationFrame(step);
  })(0);
 };
}

function visit(dest,focus){
 if(!dest)return;
 dest.scrollIntoView({block:innerHeight>dest.offsetHeight+130?'center':'start'});
 var f=dest.querySelector(focus);if(f)f.focus({preventScroll:true});
}

/* ---------- pad elevation: each number opens its effect below ---------- */
var tabs=document.getElementById('lab-tabs'),padRows=all('[data-lab]');
if(tabs&&padRows.length){
 var follow=function(){
  [].forEach.call(tabs.children,function(b,i){
   padRows.forEach(function(r){if(+r.dataset.lab===i)r.setAttribute('aria-pressed',b.getAttribute('aria-pressed')==='true'?'true':'false')});
  });
  var sheet=padRows[0].closest('.fb-sheet');if(sheet.fbRest)sheet.fbRest();
 };
 tabs.addEventListener('click',follow);
 padRows.forEach(function(r){
  r.addEventListener('click',function(){
   var b=tabs.children[+r.dataset.lab];if(!b)return;
   b.click();
   visit(document.querySelector('.lab'),'#lab-tabs button[aria-pressed=true]');
  });
 });
 follow();
}

/* ---------- contact sketch: each letter opens its film frame above ---------- */
all('[data-landing]').forEach(function(r){
 r.addEventListener('click',function(){
  var d={frame:+r.dataset.landing};if(r.dataset.study)d.key=r.dataset.study;
  window.dispatchEvent(new CustomEvent('apollo:landing',{detail:d}));
  visit(document.getElementById('landing-study'),'[aria-selected=true]');
 });
});

/* ---------- pencil, then ink ---------- */
if(calm.matches||!('IntersectionObserver' in window))return;
var armed=[];
function arm(svg){
 var ink=svg.querySelector('.fb-ink');if(!ink)return;
 var ghost=ink.cloneNode(true),lines=all('path',ink).filter(function(p){return !p.classList.contains('fb-dash')&&!p.classList.contains('fb-axis')});
 ghost.setAttribute('class','fb-ghost');
 ink.parentNode.insertBefore(ghost,ink);
 lines.forEach(function(p,i){p.setAttribute('pathLength','1');p.style.setProperty('--fb-d',Math.round(i/lines.length*1000)+'ms')});
 svg.classList.add('fb-armed');
 armed.push({svg:svg,ghost:ghost,lines:lines});
 pen.observe(svg);
}
function finish(a){
 if(!a.ghost)return;
 a.ghost.remove();a.ghost=null;
 a.svg.classList.remove('fb-armed','fb-inking');
 a.lines.forEach(function(p){p.removeAttribute('pathLength');p.style.removeProperty('--fb-d')});
}
var pen=new IntersectionObserver(function(entries){
 entries.forEach(function(e){
  if(!e.isIntersecting)return;
  pen.unobserve(e.target);
  var a=armed.filter(function(x){return x.svg===e.target})[0];if(!a)return;
  a.svg.classList.add('fb-inking');
  setTimeout(function(){finish(a)},2350);
 });
},{rootMargin:'0px 0px -10% 0px',threshold:.22});
all('.fb-svg').forEach(function(svg){if(svg.closest("details:not([open])")||svg.getBoundingClientRect().top>innerHeight)arm(svg)});
if(calm.addEventListener)calm.addEventListener('change',function(e){if(e.matches)armed.forEach(finish)});
addEventListener('beforeprint',function(){armed.forEach(finish)});
})();
