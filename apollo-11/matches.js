'use strict';
/* Paired details for the archive. This table is the only place to edit them.

   Key    film still / archival still, as named in archive.js.
   film   [x, y, rx, ry, tilt] on the film frame.
   record [x, y, rx, ry, tilt] on the archival picture.

   x and rx are fractions of that picture's own width, y and ry of its height,
   measured from the top left. x, y is the centre and rx, ry are the radii.
   Tilt is optional, in degrees clockwise. Letterboxing is handled below.
   A pair with no entry shows no rings. Never add one for the moving roll. */
window.apolloMatches = {
 'engine/cinema_e8_engine': [
  {name:'First glow',note:'Look under the bell in the second exposure, just before the flare fills the frame.',
   film:[.72,.49,.098,.116,-25],record:[.50,.392,.057,.065]}
 ],
 'engine/look_05': [
  {name:'F-1 bell',note:'The close-up fills the frame with one bell. The photograph puts it back among the other four.',
   film:[.536,.438,.374,.284],record:[.622,.68,.070,.044]}
 ],
 'pad/facts_pad_tower': [
  {name:'Swing arms',note:'The horizontal bridges span the gap between the tower and the rocket.',
   film:[.634,.361,.026,.130],record:[.541,.424,.041,.144]}
 ],
 'lift/look_04': [
  {name:'Escape tower',note:'Follow the slender white tower above the capsule in both views.',
   film:[.497,.294,.014,.058],record:[.531,.243,.034,.142]}
 ],
 'climb/look_06': [
  {name:'Exhaust plume',note:'Trace the widening plume back to the base of the first stage.',
   film:[.436,.526,.088,.076,-22],record:[.554,.453,.089,.120,31]}
 ],
 'climb/facts_saturn_stack': [
  {name:'Stage taper',note:'The stack narrows here, where the second stage meets the smaller third stage.',
   film:[.711,.317,.028,.048,-22],record:[.516,.336,.052,.035]}
 ],
 'ring/look_08': [
  {name:'Interstage rim',note:'Compare the sunlit rim in the film with the smaller ring in the Apollo 6 photograph.',
   film:[.541,.296,.111,.052],record:[.58,.337,.098,.128]}
 ],
 'dock/look_09': [
  {name:'Eagle',note:'Eagle sits inside the adapter in the photograph. In the film it has already been pulled free.',
   film:[.352,.456,.176,.239,-12],record:[.474,.442,.195,.192]}
 ],
 'dock/look_10': [
  {name:'Earth',note:'The much wider view from outside the spacecraft brings Earth into the lower right.',
   film:[.713,.746,.145,.17],record:[.476,.536,.034,.038]}
 ],
 'dsky/alarm': [
  {name:'PROG lamp',note:'The lamp stays on as the display switches from the command to the alarm code.',
   film:[.4256,.2489,.0425,.045],record:[.301,.398,.086,.075]}
 ],
 'houston/look_30': [
  {name:'Console display',note:'A pool of blue light marks each working position in the darkened room.',
   film:[.418,.682,.036,.044],record:[.609,.835,.064,.088]}
 ],
 'lift/look_03': [
  {name:'Access arm',note:'The crew boarded along this arm. It has already swung clear.',
   film:[.545,.470,.023,.024],record:[.614,.2993,.050,.026]},
  {name:'Black panels',note:'The painted band marks the joint between the first two stages.',
   film:[.497,.438,.0165,.0275],record:[.463,.4807,.052,.039]},
  {name:'Tower crane',note:'A yellow hood caps the crane at the crown of the tower.',
   film:[.533,.410,.0275,.030],record:[.489,.1966,.136,.034,-13]}
 ],
 'pad/launch_07': [
  {name:'Tower crane',note:'The same crane crowns the red service tower.',
   film:[.650,.129,.0425,.036],record:[.730,.230,.0566,.026]},
  {name:'Black panels',note:'The painted band marks the joint between the first two stages.',
   film:[.6125,.467,.021,.035],record:[.6934,.470,.024,.029]}
 ],
 'orbit/look_14': [
  {name:'Contact probe',note:'Three of the four feet trail a long, thin probe.',
   film:[.259,.86,.027,.093,-5],record:[.181,.858,.025,.093,-12]},
  {name:'Ladder foot',note:'The foot below the ladder is the only one without a probe.',
   film:[.3838,.400,.043,.061],record:[.398,.6145,.058,.034]},
  {name:'Nameplate',note:'The plate sits on the same panel, right of the ladder.',
   film:[.4806,.3456,.026,.036],record:[.5986,.5117,.041,.030]}
 ],
 'orbit/facts_eagle_in_orbit': [
  {name:'Engine bell',note:'The photograph shows Eagle upside down, so the bell points up.',
   film:[.4469,.5533,.0488,.078],record:[.490,.4828,.060,.039]},
  {name:'Ladder',note:'Follow the rungs down to the one foot without a probe.',
   film:[.3675,.2856,.031,.069],record:[.492,.6255,.036,.057]}
 ],
 'dsky/look_28': [
  {name:'PROG light',note:'Unlit in the photograph. Yellow in the film once the alarm trips.',
   film:[.4256,.2489,.0425,.045],record:[.5725,.2995,.027,.019,20]},
  {name:'VERB key',note:'The first key of the query, at the left edge of the pad.',
   film:[.341,.6767,.035,.060],record:[.4363,.429,.030,.030]},
  {name:'Panel 4',note:'The panel number sits at the lower left in both cabins.',
   film:[.2175,.7578,.0213,.0467],record:[.388,.4317,.023,.0234]}
 ],
 'houston/look_29': [
  {name:'Mission clock',note:'Ground elapsed time. The photograph shows it reset to zero.',
   film:[.4363,.2122,.036,.028],record:[.156,.2068,.068,.036]},
  {name:'Descent plot',note:'Height against sink rate, on the same ruled grid.',
   film:[.451,.311,.055,.098],record:[.1926,.417,.165,.208]}
 ],
 'foot/facts_footpad_probe': [
  {name:'Probe tip',note:'The foil-wrapped end of the probe, folded out beside the pad.',
   film:[.628,.8056,.046,.049,22],record:[.762,.563,.043,.029,-25]},
  {name:'Footpad',note:'A shallow dish lined with gold foil.',
   film:[.413,.5856,.164,.091],record:[.5536,.645,.209,.097,12]},
  {name:'Gold strut',note:'Gold insulation wraps the landing strut just above the footpad.',
   film:[.374,.326,.044,.146,-12],record:[.513,.456,.049,.130,-14]}
 ]
};

/* Rings are drawn in screen pixels over each picture's contained area, as one
   grease-pencil loop: the hand lands just outside the line, goes round once
   counterclockwise and crosses its own start. The film loop draws first, the
   archival one follows. Each loop is seeded by its pair, so a resize moves and
   scales the same hand-drawn line and never redraws it. */
window.apolloMarks = (() => {
 const row = document.getElementById('matches');
 if (!row) return {pair() {}};
 const NS = 'http://www.w3.org/2000/svg', SMALLEST = 11, FOLLOW = 420, TAU = Math.PI*2;
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 const sides = [['film','#still'],['record','#ref-image']].map(([key,selector]) => {
  const img = document.querySelector(selector), box = img.closest('.photo');
  const svg = document.createElementNS(NS,'svg');
  svg.setAttribute('class','match-layer');svg.setAttribute('aria-hidden','true');
  box.insertBefore(svg,box.querySelector('.tag'));
  return {key,img,box,svg};
 });
 row.innerHTML = '<span class="match-lead" aria-hidden="true">Same detail</span>'+
  '<div class="match-keys" role="group" aria-label="Circle the same detail in both pictures"></div>'+
  '<button type="button" class="match-clear">Clear</button><p class="match-note"></p>';
 const keys = row.querySelector('.match-keys'), clear = row.querySelector('.match-clear'), note = row.querySelector('.match-note');
 const lead = row.querySelector('.match-lead');
 let list = [], active = -1, wanted = true, seen = false, moving = false, name = '', began = 0;

 // The same text always gives the same run of numbers from 0 to 1.
 function seeded(text) {
  let h = 2166136261;
  for (let i = 0; i<text.length; i++) h = Math.imul(h^text.charCodeAt(i),16777619);
  return () => {
   h = h+0x6D2B79F5|0;
   let t = Math.imul(h^h>>>15,1|h);
   t = t+Math.imul(t^t>>>7,61|t)^t;
   return ((t^t>>>14)>>>0)/4294967296;
  };
 }
 // A smooth curve through every point.
 function curve(p) {
  const f = n => n.toFixed(2);
  let d = 'M'+f(p[0][0])+' '+f(p[0][1]);
  for (let i = 0; i<p.length-1; i++) {
   const a = p[i-1]||p[i], b = p[i], c = p[i+1], e = p[i+2]||c;
   d += 'C'+[b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(e[0]-b[0])/6,c[1]-(e[1]-b[1])/6,c[0],c[1]].map(f).join(' ');
  }
  return d;
 }
 /* Follows the true ellipse, straying a few percent from it. Only the two loose
    ends reach further, always outward. The ring and press lines part and rejoin, and that reads as pencil pressure:
    one thin line at both ends, up to twice as heavy along the way. */
 function loop(rx,ry,random) {
  const small = Math.min(rx,ry), between = (lo,n,hi) => Math.min(hi,Math.max(lo,n));
  const sway = between(.6,small*.035,3.2), tail = between(2.6,small*.1,6);
  const start = -.56-random()*.3, lap = Math.max(.42,8/small)+random()*.2, reach = lap*1.4;
  const a = random()*TAU, b = random()*TAU, c = random()*TAU, steps = 40;
  const lines = {halo:[],press:[],ring:[]};
  for (let i = 0; i<=steps; i++) {
   const t = i/steps, turn = (TAU+lap)*t, left = TAU+lap-turn;
   const cos = Math.cos(start-turn), sin = Math.sin(start-turn), n = Math.hypot(ry*cos,rx*sin);
   const off = sway*(.62*Math.sin(2*turn+a)+.38*Math.sin(2.9*turn+b))
    +tail*(Math.max(0,1-turn/reach)**2+Math.max(0,1-left/reach)**2);
   const weight = 1.15*Math.min(1,t/.12,(1-t)/.16)*(.66+.34*Math.sin(turn+c));
   const at = o => [rx*cos+ry*cos/n*o,ry*sin+rx*sin/n*o];
   lines.ring.push(at(off));lines.press.push(at(off-weight));lines.halo.push(at(off-weight/2));
  }
  return lines;
 }

 function place(side,fresh) {
  const {key,img,box,svg} = side, spot = seen && list[active]?.[key];
  if (fresh || !spot) svg.replaceChildren();
  if (!spot || !img.complete || !img.naturalWidth) return;
  const W = box.clientWidth, H = box.clientHeight;
  const fit = Math.min(W/img.naturalWidth,H/img.naturalHeight);
  if (!fit) return;
  const w = img.naturalWidth*fit, h = img.naturalHeight*fit;
  let rx = spot[2]*w, ry = spot[3]*h;
  const grow = Math.min(1.35,Math.max(1,SMALLEST/Math.min(rx,ry)));
  rx = Math.max(SMALLEST,rx*grow);ry = Math.max(SMALLEST,ry*grow);
  if (!svg.firstChild) {
   // A picture that loads late has already waited its turn.
   const wait = key==='record' ? Math.max(0,FOLLOW-(performance.now()-began)) : 0;
   svg.style.setProperty('--wait',Math.round(wait)+'ms');
   for (const part of ['halo','press','ring']) {
    const path = document.createElementNS(NS,'path');
    path.setAttribute('class',part);path.setAttribute('pathLength','1');svg.append(path);
   }
  }
  const lines = loop(rx,ry,seeded(name+'/'+active+'/'+key));
  svg.setAttribute('viewBox','0 0 '+W+' '+H);
  const at = 'translate('+((W-w)/2+spot[0]*w).toFixed(1)+' '+((H-h)/2+spot[1]*h).toFixed(1)+') rotate('+(spot[4]||0)+')';
  for (const path of svg.children) {
   path.setAttribute('transform',at);
   path.setAttribute('d',curve(lines[path.getAttribute('class')]));
  }
 }
 // On a narrow screen the details scroll sideways. The cut edge fades, and a
 // chosen detail moves clear of it with its neighbor still showing.
 function edges() {
  const rest = keys.scrollWidth-keys.clientWidth-keys.scrollLeft;
  keys.classList.toggle('more-left',keys.scrollLeft>2);
  keys.classList.toggle('more-right',rest>2);
 }
 function reveal(i) {
  const k = keys.getBoundingClientRect(), b = keys.children[i].getBoundingClientRect(), room = 34;
  const by = b.left<k.left+room ? b.left-k.left-room : b.right>k.right-room ? b.right-k.right+room : 0;
  if (by) keys.scrollBy({left:by,behavior:reduced.matches?'auto':'smooth'});
 }
 function sync(announce) {
  [...keys.children].forEach((b,i) => b.setAttribute('aria-pressed',String(i===active)));
  row.classList.toggle('is-on',active>=0);
  clear.disabled = active<0;
  lead.textContent = list.length ? 'Same detail' : moving ? 'Moving roll' : 'Unmarked pair';
  note.setAttribute('aria-live',announce?'polite':'off');
  note.textContent = active>=0 ? list[active].note
   : list.length ? 'Choose a detail to circle it in both pictures.'
   : moving ? 'Moving footage carries no marks. Scrub the roll to compare.'
   : 'No shared detail is circled here. Compare the two pictures as a whole.';
 }
 function choose(i) {
  active = i===active ? -1 : i;wanted = active>=0;seen = true;began = performance.now();
  sync(true);sides.forEach(side => place(side,true));
  if (active>=0) reveal(active);
 }
 function wipe() {
  if (active<0) return;
  if (document.activeElement===clear) keys.children[active]?.focus({preventScroll:true});
  choose(active);
 }
 keys.addEventListener('click',e => {const b = e.target.closest('button');if (b) choose(+b.dataset.match)});
 keys.addEventListener('keydown',e => {
  const i = +e.target.dataset.match, last = list.length-1;
  const j = {ArrowRight:i===last?0:i+1,ArrowLeft:i?i-1:last,Home:0,End:last}[e.key];
  if (e.key==='Escape') return wipe();
  if (j==null) return;
  e.preventDefault();keys.children[j].focus({preventScroll:true});
  if (j!==active) choose(j); else reveal(j);
 });
 clear.addEventListener('click',wipe);
 keys.addEventListener('scroll',edges,{passive:true});
 new ResizeObserver(edges).observe(keys);
 document.fonts?.ready.then(edges);
 const resized = new ResizeObserver(() => sides.forEach(side => place(side,false)));
 sides.forEach(side => {
  resized.observe(side.box);
  side.img.addEventListener('load',() => place(side,false));
 });
 // The first pair waits until it is on screen before drawing its rings.
 const arrival = new IntersectionObserver(entries => {
  if (!entries.some(e => e.isIntersecting)) return;
  arrival.disconnect();
  if (!seen) {seen = true;began = performance.now();sides.forEach(side => place(side,true))}
 },{threshold:.3});
 arrival.observe(document.querySelector('.pair'));

 // Called by app.js whenever the scene or its reference changes. Once a
 // visitor clears the rings, later pairs stay clean until one is chosen.
 function pair(still,source) {
  moving = source==='roll';name = still+'/'+source;began = performance.now();
  list = window.apolloMatches[name] || [];
  active = wanted && list.length ? 0 : -1;
  row.classList.toggle('is-empty',!list.length);
  keys.innerHTML = list.map((m,i) => '<button type="button" data-match="'+i+'"><i></i>'+m.name+'</button>').join('');
  keys.scrollLeft = 0;
  sync(false);
  sides.forEach(side => side.svg.replaceChildren());
  // Let the new image source take effect before reading its natural size.
  queueMicrotask(() => {sides.forEach(side => place(side,true));edges()});
 }
 return {pair};
})();
