/* Apollo 11 / Between the two clouds.
   One continuous scene clock. The farm advances by recorded completion rank.
   All media are derived from the same launch rebuild, with no network APIs. */
(()=>{
 'use strict';
 const root=document.getElementById('hero-fig');
 const $=s=>root.querySelector(s), stage=$('.stage'), canvas=$('canvas'), c=canvas.getContext('2d',{alpha:false});
 if(!c || !window.launchRun)return;
 const rail=$('.lift-rail'), play=$('.lift-play'), seek=$('.lift-seek'), choices=$('.lift-steps'),
  thumb=$('.lift-track'), story=$('.lift-story span'), stamp=$('.lift-time'), compare=$('#compare-lift'),
  film=$('video'), poster=$('.lift-poster'), {zh,redraws}=window.langUI, run=window.launchRun;
 const rm=matchMedia('(prefers-reduced-motion: reduce)');
 const lime='#b9e769', muted='#b9c5d1', ink='#f6f8f9', bg='#06080b', blue='#69b6e6';
 const lang=(a,b)=>zh()?b:a, clamp=v=>Math.max(0,Math.min(1,v)), mix=(a,b,t)=>a+(b-a)*t;
 const smooth=x=>{x=clamp(x);return x*x*x*(10+x*(-15+6*x))};
 const ease=(time,a,b)=>smooth((time-a)/(b-a));
 const overlay=(a,fn)=>{if(a<=0)return;c.save();c.globalAlpha*=Math.min(1,a);fn();c.restore()};
 const width16=16/9, startFilm=29.35, freeze=30/24, filmEnd=startFilm+166/24-freeze, END=104, DIR='assets/lift/';
 const marks=[
 [0,1.62,'Brief','简报'],[6.35,22.55,'Scenes','分场'],[29.5,36.97,'Build','搭建'],[49.25,51.28,'Select','盲选'],[56.5,58.42,'Revise','修片'],[75.75,78.69,'Render','渲染'],[80.35,80.35,'Film','成片']
 ];
 const extra=END-88, scaleStart=marks[1][0], scaleEnd=9.35+extra;
 marks.slice(2).forEach(m=>{m[0]+=extra;m[1]+=extra});
 let elapsed=0;
 const scaling=()=>!lab&&elapsed>=scaleStart&&elapsed<scaleEnd;
 const taskEN=['Lagoon','Launch deck','Tower steel','Tower crown','Swing arms','Saturn V','Fin B','F-1 engines','Exhaust','Water spray','Cold vapor','South plume','North plume','Falling ice'];
 const taskZH=['潟湖','发射平台','塔架钢构','塔顶','摆臂','土星五号','尾翼 B','F-1 发动机','尾焰','喷水','冷凝蒸汽','南侧烟云','北侧烟云','落冰'];
 const parts=taskEN.map((_,i)=>'w'+String(i+1).padStart(2,'0'));
 const reelNames=['Pad 39A','Ignition','Liftoff','Ascent','Separation'];
 const reelZh=['发射台','点火','升空','爬升','级间分离'];
 const frameCounts=[61,62,62,61,105];
 const slideFrames=Array.from({length:15},(_,i)=>'s'+(i%5+1)+Math.floor(i/5));
 let detail=null, detailTime=0;
 let t=0,W,H,sm,full,scale=1,playing=false,raf=0,prior=0,autoResume=false,inView=false,ready=false;
 let override=null, lastText='',lastActive=-1,drawQueued=false,started=false;
 const images={},awaited=[];
 const still=(key,url)=>{
  const image=new Image();images[key]=image;image.decoding='async';
  const pending=new Promise(done=>{image.onload=()=>{done();if(ready&&!playing)queueDraw()};image.onerror=()=>done()});
  image.src=url||DIR+key+'.webp'+(/^(block|task\d|w\d\d)$/.test(key)?'?v=crew1':'');return pending;
 };
 images.poster=poster;
 const shots=[2,6,5,5,4], featured=[2,3,4,3,4];
 const boards=shots.map((n,i)=>Array.from({length:n},(_,j)=>'board'+(i+1)+(j+1)));
 const all=['hero61',...boards.flat(),'built','detailed','southern','revised','southern61','revised61','gradeasis','gradedim','gradedimmer','gradeshallow',...['plan','task','take'].flatMap(s=>[1,2,3,4,5].map(i=>s+i)),'hero31','s41','block','w12','w13','set','cam0','cam1','cam2','cam3','a','b','c','fix',
  ...Array.from({length:5},(_,i)=>'early'+(i+1)),...parts,...slideFrames,
  'r109','r110','r202','r210','r408','r403','r505','r510','joint1','joint2','joint3','joint4','joint5',...Array.from({length:6},(_,i)=>'assembly'+i)];
 for(const key of new Set(all))awaited.push(still(key));
 const mediaReady=Promise.all(awaited);
 function queueDraw(){if(!drawQueued){drawQueued=true;requestAnimationFrame(()=>{drawQueued=false;draw()})}}
 // Only the selected frame gets a full-resolution download. Keep it with
 // the open view, so a late response cannot replace another selection.
 function inspectStill(view){
  if(!view.requested){
   view.requested=true;
   const image=new Image();
   image.decoding='async';
   image.fetchPriority='high';
   image.onload=()=>{
    view.image=image;
    if(detail===view)queueDraw()
   };
   image.onerror=()=>{
    view.failed=true;
    if(detail===view)queueDraw()
   };
   image.src=DIR+'detail/'+view.key+'.webp'+(/^(board34|task\d|w\d\d)$/.test(view.key)?'?v=crew1':'')
  }
  return view.image||view.preview||view.key
 }
 let stageWidth=0,detailScale=false;
 function resolution(){
  detailScale=!!detail;
  const density=window.devicePixelRatio||1;
  // The paused image can use a larger buffer without increasing playback cost.
  const zoom=window.visualViewport?.scale||1;
  const px=detailScale?Math.max(2,density*zoom):Math.min(2.3*zoom,Math.max(1.25,density*zoom));
  const w=Math.min(detailScale?3840:2100,Math.round(stageWidth*px));
  scale=w/W;
  const h=Math.round(H*scale);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  c.setTransform(scale,0,0,scale,0,0);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
 }
 function size(){
  const b=stage.getBoundingClientRect(); if(!b.width)return;
  sm=b.width<570;W=sm?784:1200;H=W*b.height/b.width;full=[0,0,W,H];
  stageWidth=b.width;resolution();
  if(ready)draw()
 }
 function fill(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function clip(r,paint){c.save();c.beginPath();c.rect(...r);c.clip();paint();c.restore()}
 function box(r,col=lime,lw=2){c.lineWidth=lw;c.strokeStyle=col;c.strokeRect(r[0]+lw/2,r[1]+lw/2,r[2]-lw,r[3]-lw)}
 function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
 function font(sz,face='sans',wt=510){
  const serif=face==='serif', f=serif?'"Source Serif"':face==='mono'?'"Geist Mono"':'"DM Sans"';
  c.font=(serif&&!zh()?'italic ':'')+wt+' '+sz+'px '+f+', "Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif';
 }
 function label(str,x,y,sz=21,col=ink,align='left',face='sans',wt=500,maxWidth=W){
  font(sz,face,wt);c.textAlign=align;c.fillStyle=col;c.textBaseline='middle';c.fillText(str,x,y,maxWidth)
 }
 function tint(r,top,bottom,h=.34){
  const [x,y,w,k]=r,g=c.createLinearGradient(0,y,0,y+k);
  g.addColorStop(0,'rgba(0,4,10,'+top+')');g.addColorStop(h,'rgba(0,4,10,0)');g.addColorStop(1-h,'rgba(0,4,10,0)');g.addColorStop(1,'rgba(0,4,10,'+bottom+')');fill(x,y,w,k,g)
 }
 function fit(src,r=full,mag=1,ax=.5,ay=.5){
  let img=typeof src==='string'?images[src]:src;
  if(!img||!(img.videoWidth||img.naturalWidth)||img===film&&film.readyState<2)img=images.s41?.naturalWidth?images.s41:poster;
  const iw=img.videoWidth||img.naturalWidth,ih=img.videoHeight||img.naturalHeight;if(!iw||!ih)return;
  const [x,y,w,h]=r;if(w<.1||h<.1)return;
  const u=Math.min(iw/w,ih/h)/mag,sw=w*u,sh=h*u;
  c.drawImage(img,(iw-sw)*ax,(ih-sh)*ay,sw,sh,x,y,w,h)
 }
 // A constant scale ratio at equal time intervals keeps a fivefold zoom from snapping.
 const rect=(a,b,p)=>{
  const q=Math.max(b[2],b[3]*width16)/Math.max(a[2],a[3]*width16);
  const u=a[2]<=5||Math.abs(q-1)<.001?p:(q**p-1)/(q-1);
  return a.map((v,i)=>mix(v,b[i],u))
 };

 function idTag(str,x,y,col=lime,align='left',fs=sm?21:17){
  const pad=12; font(fs,'mono',530);const w=c.measureText(str).width+2*pad,h=fs+16;
  if(align==='right')x-=w; if(align==='center')x-=w/2;
  fill(x,y,w,h,'rgba(4,9,14,.81)');label(str,x+pad,y+h/2+1,fs,col,'left','mono',530);
 }
 function title(main,sub,color=lime){
  label(main,22,37,sm?28:29,ink,'left','sans',555,W*.66);
  label(sub,W-22,38,sm?21:18,color,'right','mono',520,W*.32);
 }
 const range=(a,b)=>ease(t,a,b);
 function brief(){
  const intro=range(1.25,1.87),exit=range(3.66,4.58);
  pass(0,1+.027*intro,true);
  overlay(intro,()=>{
   fill(0,0,W,H,'rgba(3,9,15,.57)');
   const center=H*.49-exit*32;
   label(lang('APOLLO 11   /   LAUNCH BRIEF','阿波罗 11 号   /   发射简报'),W/2,center-101,sm?21:18,lime,'center','mono',520);
   label(lang('“the slow first seconds of the rise,','“升空最初的几秒，'),W/2,center-11,zh()?50:sm?49:59,ink,'center','serif',445,W*.94);
   label(lang('the arms of the tower swinging back”','塔架的摆臂向后收起。”'),W/2,center+55,zh()?50:sm?47:59,ink,'center','serif',445,W*.94);
  });
 }
 function scenes(){
  const open=range(3.77,4.8),collapse=range(6.42,7.72),g=sm?5:8,tw=(W-g*4)/5,hh=H*.65,y=H*.139;
  overlay(open*(1-collapse),()=>{
   fill(0,0,W,H,bg);title(lang('Five scenes in parallel','五场戏同时开工'),lang('62 BUILDERS','62 位搭建智能体'));
  });
  for(const i of [0,4,1,3,2]){
   let r=[i*(tw+g),y,tw,hh],u=range(3.8+.052*Math.abs(i-2),4.91+.052*Math.abs(i-2));
   r=rect([W/2+(i-2)*10, H*.22,4,H*.55],r,u);
   if(i===2)r=rect(r,full,collapse);
   overlay(u*(i===2?1:1-range(6.35,7.1)),()=>{
    fit(i===2?'block':'plan'+(i+1),r,1.035-.035*range(4.45,6.6));
    overlay(1-collapse,()=>{
     const x=r[0]+r[2]/2;
     tint(r,.4,.86);
     label('0'+(i+1),r[0]+13,r[1]+29,sm?20:17,ink,'left','mono');
     label(lang(reelNames[i],reelZh[i]),x,r[1]+hh-35,sm?23:25,ink,'center','sans',540,tw*.9);
     if(i===2)overlay(range(6.28,6.46),()=>box(r,lime,3));
     const n=run.builders[i],z=sm?15:19;
     for(let j=0;j<n;j++){
      const wave=range(4.37+.047*j+.033*i,4.92+.047*j+.033*i);
      if(i!==2)dot(x+(j%7-3)*z,y+hh+35+Math.floor(j/7)*z,(sm?5:5.6)*wave,blue);
     }
     label(String(n),x,H-25,sm?22:19,muted,'center','mono',500);
    })
   });
  }
 }

 const workTimes = [
     [0.20, 2.70, 4.52, 4.65, 1.08], // terrain
     [0.58, 2.82, 4.64, 4.75, 1.08], // deck
     [0.45, 2.76, 5.12, 5.28, 1.18], // tower structure
     [0.80, 3.30, 5.75, 8.03, 1.07], // tower top (last to land)
     [0.67, 3.06, 5.20, 5.85, 1.06], // arms
     [0.25, 2.72, 5.28, 5.74, 1.08], // rocket body
     [0.95, 3.38, 4.88, 6.12, 1.20], // fin
     [0.40, 2.88, 4.78, 4.90, 1.20], // engine bells
     [0.85, 3.02, 5.34, 6.50, 1.20], // exhaust
     [0.62, 3.44, 5.58, 7.42, 1.20], // water
     [0.30, 3.50, 5.70, 7.92, 1.06], // vapor
     [0.90, 3.12, 5.50, 6.83, 1.08], // left plume
     [0.52, 3.20, 5.46, 6.93, 1.08], // right plume
     [0.73, 3.34, 5.16, 7.74, 1.20], // ice
  ];
 function workMotion(seconds,index){
   const [launch, revealStart, revealEnd, tripStart, tripSpan]=workTimes[index];

   const progress = (start, span) => Math.min(1, Math.max(0, (seconds - start) / span));
   const swell = (p) => (1 - Math.cos(Math.PI * p)) / 2;

   const flight = progress(launch, 1.7);
   const arrival = progress(launch + 1.45, 0.5); // tile opens as its dot touches down

   return {
     fan: swell(1 - (1 - flight) ** 1.5), // quick launch, long glide
     enter: 1 - (1 - arrival) ** 3, // soft settle
     reveal: swell(progress(revealStart, revealEnd - revealStart)),
     transfer: (seconds - tripStart) / tripSpan, // unclamped: <0 waiting, >1 delivered
   };
 }
 function drawWorkTile(ctx, box, before, after, label, number, progress, handoff, focus, compact) {
   const [x, y, w, h] = box;
   if (!(w > 1 && h > 1)) return;
   const INK = [7, 11, 21], ICE = [226, 236, 250], SLATE = [139, 156, 184], LIME = [200, 246, 92];
   const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
   const ease = (a, b, t) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
   const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
   const tint = (c, a) => `rgba(${c.map(Math.round).join()},${clamp(a).toFixed(4)})`;
   const fill = (style, ...rect) => { ctx.fillStyle = style; ctx.fillRect(...rect); };
   const ramp = (x0, y0, x1, y1, stops) => stops.reduce(
     (g, [at, c, a]) => (g.addColorStop(at, tint(c, a)), g), ctx.createLinearGradient(x0, y0, x1, y1));
   // Timeline. Keep the identity visible until the tile leaves the frame. The caller's globalAlpha is respected.
   const p = clamp(+progress || 0), q = clamp(+handoff || 0);
   const wipe = ease(0, 1, p), edge = x - 1 + (w + 2) * wipe, lit = ease(0, .12, p) * (1 - ease(.86, 1, p));
   const words = 1 - .15 * ease(.08, .92, q), open = 0, glow = ease(0, .35, q), rim = 1 - ease(.55, 1, q);
   // Layout scales with the box, so type never reflows while the caller moves or resizes it.
   const u = Math.min(w / (compact ? 110 : 165), h / (compact ? 102 : 126)), hair = clamp(u, .5, 1);
   const bar = (compact ? 26 : 28) * u, ph = h - bar * (1 - open), r = 3 * u * (1 - open);
   // One normalised crop for both images: cover the picture, apply zoom, clamp inside the source.
   const ratio = (after.naturalWidth || after.width) / (after.naturalHeight || after.height) * ph / w;
   const zoom = Math.max(1, focus[2] || 1), cw = Math.min(1, 1 / ratio) / zoom, ch = Math.min(1, ratio) / zoom;
   const cx = clamp(focus[0] - cw / 2, 0, 1 - cw), cy = clamp(focus[1] - ch / 2, 0, 1 - ch);
   const plate = (img, from, to, overlay) => {
     const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
     ctx.save(); ctx.beginPath(); ctx.rect(from, y - 1, to - from, ph + 2); ctx.clip();
     ctx.drawImage(img, cx * iw, cy * ih, cw * iw, ch * ih, x, y, w, ph);
     if (overlay) overlay();
     ctx.restore();
   };
   const trace = ctx.roundRect || ctx.rect;
   const outline = i => { ctx.beginPath(); trace.call(ctx, x + i, y + i, w - 2 * i, h - 2 * i, Math.max(0, r - i)); };
   ctx.save();
   Object.assign(ctx, { globalCompositeOperation: 'source-over', shadowColor: 'transparent', lineWidth: hair,
     imageSmoothingEnabled: true, imageSmoothingQuality: 'high', textAlign: 'left', textBaseline: 'alphabetic',
     textRendering: 'geometricPrecision' });
   ctx.setLineDash([]); outline(0); ctx.clip();
   if (open < 1) fill(tint(INK, 1), x, y + ph - 1, w, h - ph + 1);
   // The blockout carries a navy veil and faint construction thirds; the finished work replaces both.
   if (wipe < 1) plate(before, edge - 1, x + w + 1, () => {
     fill(tint(INK, .3), x, y, w, ph);
     for (const t of [1 / 3, 2 / 3]) {
       fill(tint(ICE, .09), x + w * t - hair / 2, y, hair, ph);
       fill(tint(ICE, .09), x, y + ph * t - hair / 2, w, hair);
     }
   });
   if (wipe > 0) plate(after, x - 1, edge);
   // Light edge: shade ahead, lime falloff behind, and a hairline whose bright point climbs as it travels.
   if (lit > 0) {
     fill(ramp(edge, 0, edge + 10 * u, 0, [[0, INK, .4 * lit], [1, INK, 0]]), edge, y, 10 * u, ph);
     ctx.globalCompositeOperation = 'screen';
     fill(ramp(edge - 22 * u, 0, edge + 3 * u, 0, [[0, LIME, 0], [.55, LIME, .05 * lit], [.8, LIME, .13 * lit],
       [.88, ICE, .36 * lit], [1, ICE, 0]]), edge - 22 * u, y, 25 * u, ph);
     fill(ramp(0, y, 0, y + ph, [[0, LIME, .35 * lit], [.78 - .56 * wipe, ICE, lit], [1, LIME, .35 * lit]]),
       edge - hair * .4, y, hair * .8, ph);
     ctx.globalCompositeOperation = 'source-over';
   }
   if (words > 0) {
     const pad = (compact ? 8 : 10) * u, size = (compact ? 20 : 17) * u, base = y + h - bar / 2 + size * .35;
     const sans = k => `500 ${(size * k).toFixed(2)}px "DM Sans", "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif`;
     const width = s => ctx.measureText(s).width, digits = String(number).padStart(2, '0');
     const write = (s, at, color) => { ctx.fillStyle = color; ctx.fillText(s, at, base, x+w-pad-at); };
     ctx.font = `500 ${(size * .9).toFixed(2)}px "Geist Mono", ui-monospace, monospace`;
     write(digits, compact ? x+(w-width(digits))/2 : x + pad, tint(mix(SLATE, LIME, wipe), words));
     const tx = x + pad * 1.8 + width(digits), room = x + w - pad - tx;
     ctx.font = sans(1);
     let text = compact ? '' : String(label ?? ''), n = text.length;
     const fit = room / Math.max(1e-3, width(text));
     ctx.font = sans(clamp(fit, .9, 1));
     while (fit < .9 && n && width(text.slice(0, n) + '…') > room) n--;
     if (fit < .9) text = n ? text.slice(0, n).trimEnd() + '…' : ''; // too long: number only on mobile, ellipsis on desktop
     write(text, tx, tint(ICE, (.78 + .16 * wipe) * words));
     fill(tint(ICE, .12 * words), x, y + ph, w, hair);
     fill(ramp(edge - 18 * u, 0, edge + 18 * u, 0, [[0, LIME, 0], [.5, LIME, .6 * lit * words], [1, LIME, 0]]),
       edge - 18 * u, y + ph, 36 * u, hair);
   }
   ctx.strokeStyle = tint(mix(ICE, LIME, glow), (.15 + .4 * glow) * rim);
   outline(hair / 2); ctx.stroke();
   ctx.restore();
 }
 function drawTransfer(ctx, start, end, t, size = 1) {
   if (!(t > 0 && t < 1 && size > 0)) return;
   const [sx, sy] = start, [ex, ey] = end, dx = ex - sx, dy = ey - sy, dist = Math.hypot(dx, dy);
   if (!(dist < Infinity)) return; // ignore a destination that failed to project
   const SKY = [104, 196, 255], LIME = [214, 250, 158], LAND = 0.76, STEPS = 20, PI = Math.PI;
   const clamp = n => Math.min(1, Math.max(0, n));
   const ramp = (a, b, n) => { const x = clamp((n - a) / (b - a)); return x * x * (3 - 2 * x); };
   const travel = n => { const x = clamp(n); return x * x * (2.5 - 1.5 * x); }; // eased launch, soft contact
   const mix = (k, white) => SKY.map((c, i) => c + (LIME[i] - c) * k).map(c => Math.round(c + (255 - c) * white));
   const tint = (k, alpha, white = 0) => `rgba(${mix(k, white)},${alpha.toFixed(3)})`;

   // Path: leaves the tile edge almost squarely, then bends into the model. The bow passes smoothly
   // through zero, so a moving destination never flips the arc; skew keeps p proportional to distance.
   const bow = 0.09 * dx * dy / (Math.abs(dx * dy) + 0.02 * dist * dist + 1);
   const cx = sx + 0.24 * dx - dy * bow, cy = sy + 0.62 * dy + dx * bow;
   const a = Math.hypot(cx - sx, cy - sy), b = Math.hypot(ex - cx, ey - cy);
   const skew = (b - a) / (a + b || 1), length = (2 * dist + a + b) / 3;
   const at = p => {
     const s = p * (1 + skew * (1 - p)), r = 1 - s;
     const gx = r * (cx - sx) + s * (ex - cx), gy = r * (cy - sy) + s * (ey - cy), m = Math.hypot(gx, gy) || 1;
     return [r * r * sx + 2 * r * s * cx + s * s * ex, r * r * sy + 2 * r * s * cy + s * s * ey, gx / m, gy / m];
   };

   // Timeline: the trail is the last stretch travelled, so it draws out, shortens and is absorbed.
   const u = t / LAND, v = clamp((t - LAND) / (1 - LAND)), pulse = Math.sin(PI * clamp(v * 2.2));
   const p = travel(u), tail = travel(u - Math.min(0.2, 70 * size / length));
   const born = ramp(0, 0.11, t), fade = 1 - ramp(0.35, 1, v), body = ramp(0, 14 * size, (p - tail) * length);
   const bead = size * (0.45 + 0.55 * born) * (1.12 - 0.17 * p) * (0.5 + 0.5 * fade) * (1 + 0.35 * pulse);
   const pts = Array.from({ length: STEPS + 1 }, (_, i) => at(tail + (p - tail) * i / STEPS));
   const [hx, hy, tx, ty] = pts[STEPS], heading = Math.atan2(ty, tx);
   const shade = (g, colors) => (colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c)), g);
   const disc = (x, y, r, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * PI); ctx.fill(); };
   const glow = (x, y, r, alpha, color) => alpha > 0 && disc(x, y, r,
     shade(ctx.createRadialGradient(x, y, 0, x, y, r), [1, 0.57, 0.28, 0.1, 0.02, 0].map(n => color(n * alpha))));
   const ribbon = (half, alpha, white) => { // one tapered outline: no joints, no doubled alpha
     const edge = (i, side) => {
       const f = i / STEPS, w = side * half * (f + f ** 3) / 2, [x, y, gx, gy] = pts[i];
       ctx.lineTo(x - gy * w, y + gx * w);
     };
     ctx.fillStyle = shade(ctx.createLinearGradient(pts[0][0], pts[0][1], hx, hy),
       [tint(tail / 2, 0), tint(tail / 4 + p / 2, alpha * 0.45, white / 2), tint(p, alpha, white)]);
     ctx.beginPath();
     for (let i = 0; i <= STEPS; i++) edge(i, 1);
     ctx.arc(hx, hy, half, heading + PI / 2, heading - PI / 2, true);
     for (let i = STEPS; i >= 0; i--) edge(i, -1);
     ctx.fill();
   };

   ctx.save();
   ctx.globalAlpha *= born * fade;
   ctx.globalCompositeOperation = 'source-over'; ctx.shadowColor = 'transparent';
   glow(ex, ey, 19 * size, 0.45 * ramp(0.6, LAND, t), n => `rgba(4,9,17,${n.toFixed(3)})`); // contact shade, for pale hulls
   glow(sx, sy, 10 * size, 0.4 * (1 - ramp(0.08, 0.34, t)), n => tint(0, n)); // ember left on the source tile
   glow(hx, hy, (12 + 6 * v) * bead, 0.5, n => tint(p, n));
   if (body) for (const [half, alpha, white] of [[6.6, 0.04, 0], [5.2, 0.05, 0], [3.9, 0.08, 0], [2.6, 0.95, 0.25]])
     ribbon(half * bead, alpha * body, white);
   disc(hx, hy, 2.6 * bead, tint(p, 1, 0.25));
   disc(hx, hy, 1.6 * bead, tint(p, 1, 0.85));
   if (v > 0) { // confirmation: the arriving trail wraps the landing point, closes, then dissolves outward
     const r = size * (6.5 + 5 * ramp(0, 1, v)), wrap = PI * (1 - (1 - clamp(v / 0.48)) ** 2);
     ctx.strokeStyle = shade(ctx.createLinearGradient(ex - tx * r, ey - ty * r, ex + tx * r, ey + ty * r),
       [tint(0.2, 1), tint(1, 1, 0.2)]);
     ctx.lineWidth = size * (1.5 - 0.9 * v); ctx.lineCap = 'round'; ctx.setLineDash([]);
     ctx.beginPath();
     ctx.arc(ex, ey, r, heading + PI - wrap, heading + PI + wrap);
     ctx.stroke();
   }
   ctx.restore();
 }

 // A common timeline drives the fourteen independent package previews and the
 // reconstructed assembly. The camera track comes from the evaluated launch set.
 const buildBoards=[4,1,2,5,2,2,3,1,4,1,2,4,4,3].map(i=>'board3'+i);
 const buildFocus=[
  [.44,.901,2.46],[.143,.695,1.94],[.622,.594,2.70],[.626,.62,2.67],
  [.552,.32,3.02],[.43,.62,2.76],[.753,.668,2.26],[.485,.426,1.74],
  [.467,.612,3.12],[.70,.837,2.20],[.56,.56,2.46],[.142,.58,2.05],
  [.83,.65,2.17],[.222,.40,1.91]
 ];
 const buildAnchors=[
  [4382,6487,4577,6920,5048,5528,5118,3466,5006,5132,4894,2744,4984,4821,4898,4993,4898,5756,4802,6888,5158,5572,4384,6660,5773,8360,4892,4528],
  [4363,6514,4572,6940,5050,5531,5121,3452,5007,5133,4892,2729,4983,4821,4895,4995,4896,5764,4798,6906,5159,5576,4371,6685,5790,8374,4890,4525],
  [4340,6545,4568,6962,5053,5533,5125,3435,5008,5133,4889,2711,4981,4820,4893,4997,4894,5772,4793,6927,5160,5579,4356,6712,5809,8387,4889,4522],
  [4315,6580,4562,6986,5057,5534,5129,3415,5010,5131,4886,2690,4980,4818,4890,4998,4891,5781,4787,6949,5162,5582,4338,6743,5830,8400,4887,4518],
  [4287,6620,4557,7011,5061,5532,5134,3391,5011,5128,4883,2666,4977,4815,4887,4998,4888,5789,4781,6973,5163,5583,4319,6777,5854,8411,4885,4511],
  [4256,6663,4550,7037,5066,5530,5139,3363,5013,5123,4880,2639,4975,4810,4883,4996,4884,5796,4774,6998,5164,5583,4298,6813,5881,8420,4883,4503],
  [4221,6710,4544,7063,5071,5525,5145,3332,5016,5116,4876,2609,4973,4803,4880,4993,4881,5803,4767,7023,5165,5582,4275,6852,5910,8427,4881,4493],
  [4183,6761,4537,7091,5076,5518,5151,3297,5018,5107,4872,2576,4970,4796,4876,4990,4877,5810,4759,7050,5167,5579,4250,6894,5941,8431,4879,4481],
  [4142,6816,4530,7119,5082,5510,5158,3260,5020,5098,4867,2541,4967,4787,4871,4985,4872,5816,4750,7077,5168,5576,4223,6938,5974,8433,4877,4468],
  [4098,6874,4523,7148,5089,5502,5165,3221,5023,5087,4862,2505,4964,4778,4866,4980,4868,5822,4741,7106,5169,5572,4194,6985,6009,8433,4875,4454],
  [4051,6936,4516,7178,5096,5492,5172,3182,5026,5075,4858,2469,4960,4768,4862,4975,4863,5828,4731,7135,5170,5568,4164,7034,6046,8431,4872,4440],
  [4002,7002,4509,7208,5103,5482,5180,3142,5030,5064,4852,2433,4956,4760,4857,4971,4858,5835,4721,7166,5171,5564,4132,7086,6084,8427,4870,4426],
  [3950,7071,4502,7240,5111,5473,5188,3102,5033,5053,4847,2399,4952,4752,4851,4967,4853,5843,4711,7198,5171,5561,4100,7140,6123,8422,4868,4413],
  [3896,7144,4496,7273,5119,5464,5196,3065,5037,5044,4842,2366,4948,4745,4846,4965,4847,5852,4700,7231,5172,5559,4066,7196,6163,8416,4866,4402],
  [3840,7219,4490,7307,5128,5457,5205,3029,5041,5036,4836,2336,4944,4740,4841,4965,4842,5863,4690,7265,5172,5558,4031,7255,6203,8408,4863,4392],
  [3782,7296,4485,7342,5136,5451,5213,2997,5045,5029,4831,2309,4939,4737,4835,4966,4836,5875,4679,7300,5172,5559,3996,7314,6243,8400,4861,4384],
  [3724,7375,4480,7376,5145,5446,5222,2967,5049,5024,4826,2286,4935,4736,4830,4969,4831,5888,4668,7336,5171,5562,3961,7375,6282,8392,4860,4378],
  [3664,7454,4476,7410,5154,5443,5230,2941,5053,5021,4820,2266,4930,4737,4825,4973,4826,5902,4657,7372,5170,5565,3926,7436,6320,8382,4858,4374],
  [3605,7532,4473,7444,5163,5440,5238,2918,5057,5018,4815,2249,4925,4739,4819,4979,4821,5915,4647,7406,5169,5569,3892,7495,6357,8370,4856,4372],
  [3546,7608,4471,7474,5172,5437,5246,2897,5062,5016,4810,2234,4921,4741,4814,4984,4816,5929,4637,7439,5167,5574,3859,7552,6392,8357,4855,4370],
  [3487,7682,4471,7504,5181,5436,5254,2880,5066,5015,4806,2223,4916,4745,4810,4990,4811,5942,4627,7470,5165,5579,3827,7608,6424,8342,4854,4369],
  [3430,7755,4471,7533,5190,5436,5262,2867,5070,5017,4801,2217,4911,4751,4805,4999,4806,5957,4618,7501,5162,5586,3796,7662,6454,8328,4854,4372],
  [3375,7826,4473,7562,5198,5439,5269,2860,5074,5021,4797,2215,4907,4760,4801,5010,4802,5973,4610,7532,5159,5595,3768,7716,6481,8314,4853,4378],
  [3321,7896,4476,7592,5206,5446,5275,2859,5078,5029,4794,2220,4902,4772,4798,5024,4799,5992,4602,7563,5156,5607,3741,7769,6504,8302,4854,4387],
  [3270,7966,4480,7622,5214,5455,5281,2863,5082,5040,4790,2229,4898,4787,4794,5041,4795,6012,4595,7595,5152,5621,3717,7822,6525,8292,4854,4400],
  [3222,8036,4485,7652,5221,5467,5286,2871,5086,5054,4788,2243,4894,4805,4791,5060,4792,6034,4589,7627,5148,5638,3694,7875,6542,8284,4854,4416],
  [3176,8104,4492,7683,5228,5481,5291,2884,5090,5070,4785,2260,4890,4825,4789,5082,4790,6058,4583,7660,5144,5657,3675,7928,6556,8277,4855,4435],
  [3134,8173,4499,7714,5234,5498,5295,2899,5093,5089,4783,2280,4886,4847,4787,5105,4788,6083,4579,7693,5139,5678,3657,7980,6566,8272,4857,4455],
  [3092,8244,4507,7748,5241,5515,5299,2915,5096,5108,4781,2300,4883,4870,4785,5129,4786,6110,4574,7729,5134,5700,3640,8034,6576,8271,4858,4476],
  [3049,8320,4514,7786,5247,5535,5303,2927,5100,5128,4779,2314,4879,4893,4783,5154,4784,6139,4570,7769,5130,5724,3623,8094,6586,8278,4859,4497],
  [3004,8403,4521,7830,5254,5555,5308,2934,5103,5148,4777,2322,4876,4916,4780,5178,4781,6170,4565,7816,5125,5750,3604,8159,6598,8294,4860,4516],
  [2957,8492,4527,7880,5260,5576,5312,2935,5107,5168,4775,2321,4872,4937,4778,5202,4779,6203,4559,7869,5121,5777,3584,8231,6611,8319,4861,4532],
  [2908,8587,4533,7934,5268,5596,5317,2931,5111,5186,4772,2314,4868,4957,4775,5224,4776,6236,4554,7925,5117,5804,3562,8308,6626,8350,4862,4546],
  [2857,8685,4539,7990,5274,5616,5322,2921,5114,5202,4770,2299,4864,4974,4773,5244,4773,6269,4548,7984,5112,5830,3540,8386,6641,8386,4863,4556],
  [2807,8783,4545,8044,5281,5633,5327,2907,5118,5216,4767,2280,4860,4988,4770,5262,4770,6300,4542,8042,5108,5855,3518,8464,6655,8422,4864,4563]
 ];
 const workHits=[],plateHits=[];
 let centreHit=null;
 const hitAt=(list,x,y)=>list.findIndex(r=>r&&x>=r[0]&&x<r[0]+r[2]&&y>=r[1]&&y<r[1]+r[3]);
 function projectedAnchor(i,time,r){
  const q=Math.max(0,Math.min(buildAnchors.length-1,time*6)),k=Math.floor(q);
  const a=buildAnchors[k],b=buildAnchors[Math.min(k+1,buildAnchors.length-1)];
  return [0,1].map(d=>r[d]+r[2+d]*mix(a[2*i+d],b[2*i+d],q-k)/10000)
 }
 function reconstruction(a){
  const fade=ease(a,9.94,10.69)*(1-ease(a,13.27,14.32));
  if(fade<=0)return;
  overlay(fade,()=>{
   const margin=sm?10:22,g=sm?5:8,w=(W-2*margin-5*g)/6,h=sm?90:80;
   const y=H-h-(sm?10:16)+(1-fade)*15;
   const shade=c.createLinearGradient(0,y-54,0,H);
   shade.addColorStop(0,'#03091000');shade.addColorStop(.50,'#030910cc');shade.addColorStop(1,'#030910');
   fill(0,y-54,W,H-y+54,shade);
   label(lang('INSPECT IN 4K','点选查看 4K 大图'),margin,y-20,sm?21:16,lime,'left','mono',520);
   for(let i=0;i<6;i++){
    const r=[margin+(w+g)*i,y,w,h],x=r[0];
    if(fade>.4)plateHits[i]=r;
    fit('assembly'+i,r,1.24,.68,.53);
    tint(r,.39,.88,.49);
    box(r,'#adcce640',1);
    label('0'+(i+1),x+9,y+16,sm?19:15,blue,'left','mono',530);
    label(lang(stages[i][1],stages[i][2]),x+w/2,y+h-18,sm?21:19,ink,'center','sans',540,w-10)
   }
  })
 }
 function sharedBuild(a){
  const gap=sm?4:6,th=sm?101:129,tw=(W-gap*6)/7;
  const settle=ease(a,1.62,2.85),leave=ease(a,8.91,10.23),spread=settle*(1-leave);
  const fh=H-2*(th+gap),fw=Math.min(W,fh*width16);
  const mid=rect(full,[(W-fw)/2,(H-fw/width16)/2,fw,fw/width16],spread);
  const orbitTime=Math.max(0,a-4.5),blend=ease(a,4.26,5.43);
  const movieReady=orbit.readyState>=2&&Math.abs(orbit.currentTime-orbitTime)<.45;
  workHits.length=0;plateHits.length=0;centreHit=null;
  if(a<1.644)scenes();
  else{
   if(blend<1)fit('block',mid);
   if(blend>0)overlay(blend,()=>{
    const k=orbitTime<1.04?0:orbitTime<1.85?1:orbitTime<2.4?2:orbitTime<3.39?3:orbitTime<7?4:5;
    fit(movieReady?orbit:'assembly'+k,mid)
   });
   if(blend<.38)centreHit=mid;
   overlay(ease(a,1.64,1.98)*(1-ease(a,3.59,4.30)),()=>{
    idTag(lang('SCENE LEAD   /   BLOCKOUT','场景导演   /   共享粗模'),mid[0]+12,mid[1]+12,ink,'left',sm?20:16)
   });
  }
  if(!sm){
   overlay(spread,()=>{
    const side=mid[0]*.5,cy=H*.5;
    const lo=side,hi=W-side,cap=side*2-25;
    label('14',lo,cy-24,74,ink,'center','serif',440,cap);
    label(lang('BUILDERS','搭建智能体'),lo,cy+39,17,blue,'center','mono',540,cap);
    label('49:36',hi,cy-18,45,ink,'center','mono',440,cap);
    label(lang('IN PARALLEL','同时工作时长'),hi,cy+39,17,blue,'center','mono',530,cap)
   })
  }else{
   overlay(spread,()=>{
    const y=mid[1]+mid[3]-24;
    tint(mid,.06,.82,.19);
    label(lang('14 BUILDERS','14 位搭建智能体'),mid[0]+15,y,22,ink,'left','mono',530);
    label(lang('49:36 IN PARALLEL','同时工作 49 分 36 秒'),mid[0]+mid[2]-15,y,21,lime,'right','mono',530)
   })
  }
  const flights=[];
  if(a<10.24)for(let i=0;i<14;i++){
   const {fan,enter,reveal,transfer}=workMotion(a,i);
   const col=i%7,upper=i<7,x=col*(tw+gap);
   const y=upper?mix(-th-gap,0,enter*(1-leave)):mix(H+gap,H-th,enter*(1-leave));
   const r=[x,y,tw,th],done=ease(transfer,.03,.8);
   if(enter>.45&&leave<.63)workHits[i]=r;
   if(enter>0){
    const before=images[buildBoards[i]],after=images[parts[i]];
    if(before?.naturalWidth&&after?.naturalWidth)
     drawWorkTile(c,r,before,after,lang(taskEN[i],taskZH[i]),i+1,reveal,done,buildFocus[i],sm);
    else fit(after?.naturalWidth?after:before,r);
   }
   if(fan<1||a<3.08){
    const z=sm?15:19,u=fan,v=mix(H*.789+35+(upper?0:z),upper?15:H-th+15,u);
    const sx=W*.5+(col-3)*z,tx=x+15,q=Math.sin(u*Math.PI);
    const px=mix(sx,tx,u),py=v-q*(upper?54:16);
    overlay(1-ease(a,2.59,3.02),()=>{
     flare(px,py,16,blue,.49*q);dot(px,py,7,'#07101e99');dot(px,py,sm?5:5.6,blue)
    })
   }
   if(transfer>0&&transfer<1&&movieReady){
    const start=[x+tw*.5,y+(upper?th:0)],end=projectedAnchor(i,orbit.currentTime,mid);
    flights.push([start,end,transfer]);
   }
  }
  for(const [start,end,p] of flights)drawTransfer(c,start,end,p,sm?.88:1);
  overlay(ease(a,5.79,6.2)*(1-ease(a,8.83,9.22)),()=>{
   idTag(lang('INTEGRATOR','场景整合'),mid[0]+10,mid[1]+10,lime,'left',sm?20:16)
  });
  overlay(ease(a,9.91,10.63)*(1-ease(a,12.82,13.60)),()=>{
   idTag(lang('LIFTOFF   /   SHARED SET','升空   /   同一座发射台'),18,18,lime,'left',sm?21:17)
  });
  reconstruction(a)
 }
 // Four synchronized renders in one stream. The new volume pass is for this
 // article. The launch segment also includes a temporal cloud-edge pass.
 function volumePass(which,mag=1){
  if(steam.readyState<2||!steam.videoWidth){
   if(which===0||which===1)fit('s41',full,mag);
   else pass(which===3?1:0,mag,true);
   return
  }
  const iw=steam.videoWidth*.5,ih=steam.videoHeight*.5;
  const u=Math.min(iw/W,ih/H)/mag,sw=W*u,sh=H*u;
  c.drawImage(steam,iw*(which%2)+(iw-sw)/2,ih*Math.floor(which/2)+(ih-sh)/2,sw,sh,0,0,W,H);
 }
 function steamShot(){
  // Slots 12 and 13 use the same world-space camera. Reveal from the trench
  // mouths, then leave a clean, moving frame before returning to camera tests.
  const a=cu(44,44.92), south=cu(45.36,46.24),north=cu(45.51,46.39),
   labelling=cu(44.48,45.24)*(1-cu(47.25,47.87)),filmIn=cu(47.19,48.17),
   next=cu(48.57,49.24);
  if(a<1){
   if(orbit.readyState>=2)fit(orbit);else fit('assembly5')
  }
  overlay(a,()=>{
   volumePass(2);
   if(south>0){
    if(north===1)volumePass(1);
    else {
     for(let side=0;side<2;side++){
      const p=side?north:south;
      if(!p)continue;
      clip([side?W/2:0,0,W/2,H],()=>overlay(p,()=>volumePass(1)))
     }
    }
   }
   if(filmIn>0)overlay(filmIn,()=>volumePass(0));
   overlay(labelling,()=>{
    tint(full,.46,.38);
    const px=sm?14:24,sz=sm?22:18;
    for(let side=0;side<2;side++){
     const x=side?W-px:px,y=38,align=side?'right':'left';
     const text=side?lang('North plume','北侧蒸汽云'):lang('South plume','南侧蒸汽云');
     label(lang('BUILDER ','搭建智能体 ')+(side?'13':'12'),x,y,sz,blue,align,'mono',530);
     label(text,x,y+35,sm?25:29,ink,align,'sans',530);
     const f=cu(44.86+.14*side,45.55+.14*side)*(1-cu(45.9,46.45));
     const xx=W*(.5+(side?1:-1)*(sm?.159:.119)),yy=H*.807;
     overlay(f,()=>{
      dot(xx,yy,5.7,blue);outer(xx,yy,11+f*10,'#9ad7ffbb',1.5);
      const tx=xx+(side?1:-1)*W*.18;
      pathLine(xx,yy,mix(xx,tx,f),yy-H*.09*f,'#ace3ffd7',1.8)
     });
    }
    label(lang('Steam simulation','蒸汽模拟'),W/2,H-33,sm?25:26,ink,'center','sans',500);
   });
  });
  if(next>0){
   const area=rect([W*.5,H*.5,.1,.1],full,next);
   clip(area,()=>fit('cam3'));
   if(next<.995)box(area,'#eef7ffd6',1.9)
  }
 }

 function cameras(){
  const enter=range(14.12,15.04),pick=range(15.85,16.24),leave=range(16.42,17.43);
  const gap=6,ww=(W-gap)/2,hh=(H-gap)/2;
  // The integrated shot becomes one camera tile. Three alternatives slide in beside it.
  if(enter<1){
   const r=rect(full,[ww+gap,hh+gap,ww,hh],enter);
   for(let j=0;j<4;j++){
    const tile=[r[0]-(j%2?0:r[2]+gap*enter),r[1]-(j>1?0:r[3]+gap*enter),r[2],r[3]];
    fit('cam'+j,tile);
    overlay(range(14.68,15.04),()=>idTag(j===0?lang('ORIGINAL','初始机位'):lang('CAMERA 0','机位 0')+j,tile[0]+15,tile[1]+15,ink))
   }
   return
  }
  for(let i=0;i<4;i++){
   const r=[(i%2)*(ww+gap),Math.floor(i/2)*(hh+gap),ww,hh],won=i===3;
   const rr=won?rect(r,full,leave):r;
   overlay(enter*(won?1:1-leave),()=>{
    const view=rr;
    fit('cam'+i,view);
    if(!won)fill(...view,'rgba(0,4,10,'+(.53*pick)+')');
    overlay(1-leave,()=>{
     idTag(i===0?lang('ORIGINAL','初始机位'):lang('CAMERA 0','机位 0')+i,view[0]+15,view[1]+15,won&&pick>.5?lime:ink);
     if(won)overlay(pick,()=>{
      box(view,lime,3);
      idTag(lang('3 WINS','三场全胜'),view[0]+ww-14,view[1]+hh-54,lime,'right')
     })
    });
   });
  }
 }
 function variants(){
  const vote=range(19.09,19.63),focus=range(19.96,20.98),g=6,tw=(W-2*g)/3;
  const expand=range(17.34,18.21);
  if(expand<1){
   const mid=[(tw+g)*expand,0,mix(W,tw,expand),H];
   fit('a',[mid[0]-g-tw,0,tw,H]);fit('c',[mid[0]+mid[2]+g,0,tw,H]);
   fit('cam3',mid);
   const line=mid[0]+mid[2]*range(17.65,18.17);
   clip([mid[0],0,line-mid[0],H],()=>fit('b',mid));
   if(t>17.7&&t<18.14)fill(line-1,0,2,H,'#fff9');
   return
  }
  for(let i=0;i<3;i++){
   let r=[(tw+g)*i,0,tw,H],win=i===2;
   if(win)r=rect(r,full,focus);
   overlay(win?1:1-focus,()=>{
    const strip=r;
    fit(['a','b','c'][i],strip,1+.04*range(18.12,19.98)*(1-focus));
    if(!win)fill(...strip,'rgba(0,4,10,'+.56*vote+')');
    overlay((1-focus)*range(18.21,18.49),()=>{
     tint(strip,.45,.45);
     idTag(lang('TAKE ','方案 ')+['A','B','C'][i],strip[0]+18,strip[1]+20,win&&vote>.4?lime:ink);
     if(win)overlay(vote,()=>{
      box(strip,lime,3);
      idTag(lang('SELECTED','入选'),strip[0]+strip[2]/2,H-64,lime,'center');
     })
    })
   });
  }
 }
 // Five parallel jobs share a slate. Only the editorial focus moves in series.
 const reel=$('#story-scenes'),orbit=$('#story-build'),steam=$('#story-steam'), sources=[reel,orbit,steam];
 // Builder numbers are local to a scene. Each shot lists three examples from
 // its crew, including the three project files shown in the featured shot.
 const crews=[
  {
   1:['Lagoon','潟湖','Ripple the reflection','让倒影随水面起伏'],
   6:['Tower','塔架','Build the lattice','搭建钢架'],
   7:['Rocket','箭体','Paint the markings','绘制箭身标记'],
   9:['Service arm','摆臂','Swing the arm back','收回摆臂'],
   10:['Hoses','软管','Flex nine hoses','弯曲九根软管'],
   11:['Couplings','接头','Release three plugs','拔出三枚插头']
  },{
   2:['Launch deck','发射平台','Cut the deck opening','开出平台导流口'],
   4:['First stage','一级箭体','Lift the skirt','抬升箭体底裙'],
   5:['Nozzles','喷管','Shape five bells','塑造五只喷管'],
   6:['Clamps','固定钳','Release the shoe','松开固定钳'],
   7:['Masts','脐带塔','Pull the masts clear','撤回脐带塔'],
   8:['Igniters','点火器','Scatter sparks','迸出火花'],
   9:['Falling ice','落冰','Shed ice plates','让冰片脱落'],
   10:['Engine jets','发动机喷流','Draw the flame down','让喷流卷回火焰'],
   11:['Fireball','火球','Spread the fireball','让火球铺开'],
   12:['Trench','导流槽','Split the flow','分流高温气体'],
   13:['South plume','南侧烟云','Roll to the left','向左翻卷'],
   14:['North plume','北侧烟云','Fill the far side','铺开远侧烟云']
  },{
   3:['Tower steel','钢构','Brace the lattice','加固塔架'],
   4:['Tower crown','塔顶','Set the crane height','确定吊臂高度'],
   5:['Swing arms','摆臂','Retract the arms','收回摆臂'],
   6:['Saturn V','土星五号','Raise the stack','抬升箭体'],
   7:['Fin B','尾翼 B','Stencil the letter B','喷涂尾翼字母 B'],
   8:['F-1 engines','F-1 发动机','Model the bells','搭建喷管'],
   9:['Exhaust','尾焰','Shape the exhaust','塑造尾焰'],
   10:['Water spray','喷水','Fan out the spray','散开水花'],
   11:['Cold vapour','冷凝蒸汽','Vent cold vapour','排出冷凝蒸汽'],
   12:['South plume','南侧蒸汽','Roll steam left','蒸汽向左翻卷'],
   13:['North plume','北侧蒸汽','Roll steam right','蒸汽向右翻卷'],
   14:['Ice','冰片','Drop the ice','让冰片下落']
  },{
   1:['Jet rim','喷流边缘','Widen the hot edge','拓宽高温边缘'],
   2:['Wake','尾迹','Leave a soot trail','留下烟炱尾迹'],
   3:['Jets','喷流','Shape the hot jets','塑造高温喷流'],
   4:['Condensation','凝结环','Time the vapour ring','控制凝结环时机'],
   6:['Flame core','焰芯','Merge the flames','合并高亮焰芯'],
   7:['Exhaust fan','尾焰扩散','Spread the plume','让尾焰展开'],
   8:['Rocket','箭体','Guide the climb','控制爬升姿态'],
   9:['Low clouds','低云','Place the cumulus','铺设低空积云'],
   11:['High haze','高空薄云','Veil the horizon','铺设高空薄云']
  },{
   1:['Booster','一级助推器','Coast after cutoff','关机后惯性滑行'],
   2:['Second stage','二级箭体','Accelerate away','让二级加速远离'],
   3:['Interstage skin','级间外壳','Build the joint','搭建连接结构'],
   4:['Interstage','级间环','Spin the ring free','让级间环旋转脱落'],
   5:['J-2 engines','J-2 发动机','Frame with bells','用喷管框住视野'],
   6:['Outer jets','外侧喷流','Keep four jets lit','保留外侧四股喷流'],
   7:['Centre jet','中心喷流','Cut the centre jet','熄灭中心喷流'],
   8:['Separation','分离点火','Fire the motors','点燃分离发动机'],
   9:['Hydrogen flame','氢焰','Shade the blue flame','绘制淡蓝氢焰'],
   10:['Atlantic','大西洋','Reveal the ocean','铺设下方海面']
  }
 ];
 const shotTeams=[
  [[1,6,7],[9,10,11]],
  [[2,5,8],[5,8,10],[2,11,10],[13,12,14],[5,9,10],[6,4,7]],
  [[8,10,14],[4,5,11],[3,6,7],[12,9,13],[4,6,8]],
  [[8,9,3],[2,6,8],[8,4,3],[1,6,7],[7,8,11]],
  [[1,7,6],[3,8,6],[1,2,9],[5,4,10]]
 ];
 const samples=shotTeams.map((rows,i)=>rows[featured[i]-1]);
 const crewViews=[
  ['r109','r110','task1'],['r202','task2','r210'],['w12','w09','w13'],
  ['r408','task4','r403'],['r505','task5','r510']
 ];
 const collaborations=[
  ['Three builders share one motion rig. As the arm retracts, nine hoses flex and three plugs pull free.','三位智能体共用同一套转轴和时间线。摆臂收回，九根软管弯曲，三枚插头脱开。'],
  ['A fireball rolls through the opening in the deck. The engine jets draw it back down.','火球从平台开口翻上来，铺开近 30 米，又被发动机喷流卷回下方。'],
  ['Two builders send steam in opposite directions. A third shapes the exhaust between them.','两位智能体让蒸汽向两侧翻卷，第三位在中间塑造发动机尾焰。'],
  ['As the rocket climbs above its jets, a vapour ring forms at the shoulder, then vanishes.','火箭拖着喷流向上爬升。箭体肩部的凝结环在第 36 帧最明显，到第 59 帧消散。'],
  ['Two J-2 nozzles frame the falling ring, which in turn frames the Atlantic.','两只 J-2 喷管框住旋转脱落的级间环，透过环心能看见大西洋。']
 ];
 const roleLabel=(i,id,action=false)=>crews[i][id][(action?2:0)+(zh()?1:0)];
 const workerName=id=>lang('Builder ','智能体 ')+String(id).padStart(2,'0');
 // Aim each small crop at that builder’s work. Its inspection view keeps
 // the original shot framing so the contribution can be seen in context.
 const crewCrops=[
  [[.26,.61,1.85],[.54,.27,2.22],[.668,.60,3.1]],
  [[.36,.68,1.94],[.45,.365,1.80],[.50,.904,2.70]],
  [[.145,.55,2.32],[.474,.664,2.68],[.836,.65,2.31]],
  [[.457,.568,2.26],[.526,.373,2.94],[.346,.797,2.17]],
  [[.17,.911,2.57],[.414,.319,2.17],[.57,.69,2.42]]
 ];
 const crewRects=[];
 function crewRow(i,r,age,strength){
  const [x,y,w,h]=r,g=sm?6:8,space=sm?111:149;
  const top=y+h+(sm?13:16),ch=H-top-(sm?14:17),cw=(w-space-2*g)/3;
  if(cw<50||strength<.02)return;
  samples[i].forEach((id,k)=>{
   const q=ease(age,.07+k*.10,.51+k*.10)*strength,key=crewViews[i][k];
   const left=x+space+k*(cw+g),b=[left,top+8*(1-q),cw,ch];
   if(q>.55)crewRects.push({i,k,r:b});
   overlay(q,()=>{
    clip(b,()=>{
     const [cx,cy,zoom]=crewCrops[i][k];
     const sw=Math.min(1,cw/ch/width16)/zoom,sh=Math.min(1,width16*ch/cw)/zoom;
     fit(key,b,zoom,clamp((cx-sw/2)/(1-sw)),clamp((cy-sh/2)/(1-sh)));
     const grad=c.createLinearGradient(0,top,0,top+ch);
     grad.addColorStop(0,'rgba(5,10,15,.78)');grad.addColorStop(.46,'rgba(5,10,15,.16)');grad.addColorStop(1,'rgba(5,10,15,.95)');
     fill(...b,grad);
     const tx=left+10;
     label(sm?lang('AGENT ','智能体 ')+String(id).padStart(2,'0'):workerName(id).toUpperCase(),tx,top+21,sm?21:16,teamColors[k],'left','mono',560,cw-31);
     label(roleLabel(i,id,true),tx,top+ch-21,sm?22:20,ink,'left','sans',570,cw-18);
     const tx2=left+cw-11;
     pathLine(tx2-10,top+23,tx2,top+13,ink,1.5);
     pathLine(tx2-9,top+13,tx2,top+13,ink,1.5);
     pathLine(tx2,top+13,tx2,top+22,ink,1.5);
     fill(left,top,cw*ease(age,.18+.1*k,.83+.1*k),2.5,teamColors[k])
    })
   })
  })
 }
 function shotFooter(scene,shot){
  const group=shotTeams[scene][shot],w=W/group.length;
  const y=H-(sm?78:75);
  group.forEach((id,k)=>{
   const l=k*w+18;
   if(k)pathLine(k*w,y+3,k*w,H-15,'#ffffff55',1.4);
   label(workerName(id).toUpperCase(),l,y+9,sm?20:17,lime,'left','mono',540,w-34);
   label(roleLabel(scene,id,true),l,y+43,sm?24:25,ink,'left','sans',530,w-34)
  })
 }
 const sceneNo=()=>Math.max(0,Math.min(4,Math.floor((clock-9.5)/4)));
 const stepTime=()=>clock-9.5-sceneNo()*4;
 const cu=(a,b)=>ease(clock,a,b);
 function clipInfo(v){
  if(lab)return null;
  if(v===steam){
   if(clock<4.25)return [11,Math.min(60/24,clock),clock<60/24];
   if(clock>=43.5&&clock<49.26)return [12,Math.min(60/24,Math.max(0,clock-45.94)),clock>=45.94&&clock<48.44];
   return null
  }
  if(v===reel){
   if(clock<8.8||clock>=29.5)return null;
   const age=stepTime(),ix=sceneNo(),at=ix*2.5+Math.min(59/24,Math.max(0,age-1.50));
   return [ix,at,age>=1.50&&age<3.965];
  }
  return clock>=32.8&&clock<45.14?[10,Math.max(0,Math.min(239/24,clock-34)),clock>=34&&clock<43.96]:null
 }
 function syncCuts(force){
  // Give the orbit footage a head start, but leave the network free for the opening shots.
  if(!lab&&clock>=21&&clock<45.14&&orbit.preload!=='auto')orbit.preload='auto';
  for(const v of sources){
   const info=clipInfo(v);
   if(!info){if(!v.paused)v.pause();v._live=false;v._id=null;continue}
   const [id,at,move]=info,live=playing&&move;
   if(live&&v.ended&&v._id===id&&!force&&at>=v.duration-.22)continue;
   if(!live&&!v.paused)v.pause();
   if(v.readyState<1)continue;
   // The decoder already holds frame 61. A second seek into that same frame
   // briefly clears readyState in Chromium, exposing the fallback still.
   if(v===steam&&!force&&!live&&at>=2.5&&v._id===id&&v.currentTime>=2.5){
    v._live=false;continue
   }
   const target=live?at:(Math.floor(at*24+.00001)+.3)/24;
   if(force||v._live!==live||v._id!==id||(!v.seeking&&Math.abs(v.currentTime-target)>.11)){
    if(Math.abs(v.currentTime-target)>.003)v.currentTime=target
   }
   v._live=live;v._id=id;
   if(live&&v.paused&&!v.ended)v.play().catch(()=>{})
  }
 }
 for(const v of sources){
  v.muted=true;v.defaultMuted=true;
  v.addEventListener('loadedmetadata',()=>{if(ready)syncCuts(false)});
  v.addEventListener('seeked',()=>{if(!playing)queueDraw()});
  v.addEventListener('loadeddata',()=>{if(!playing)queueDraw()})
 }
 function plateBounds(){
  let w=0,r=[],gap=sm?5:8,simple=(W-4*gap)/5,major=W*(sm?.765:.685),delta=(major-simple)*1.25;
  const focus=cu(9.35,10.03)*(1-cu(28.74,29.5)),y=H*.139;
  for(let i=0;i<5;i++){
   const weight=(i===0?1:cu(9.5+4*i-.30,9.5+4*i+.32))*(i===4?1:1-cu(13.5+4*i-.30,13.5+4*i+.32));
   const width=simple+focus*delta*(weight-.2);
   r.push([w,y,width,H*.65]);w+=width+gap
  }return r
 }
 // Each joint preview loads the three original builder packages into the same
 // camera and frame. The film is a different pass. Coordinates are normalised
 // to the source, not the viewport, so a narrow cover crop cannot displace them.
 const teamColors=[lime,'#8fd8ff','#ffc68c'];
 const groupPins=[
  // Label centre, combined 3D preview target, and tracked targets in the 60-frame film.
  [
   [[.167,.80],[.247,.502],[[.32,.50],[.299,.51],[.262,.53],[.237,.54],[.203,.56],[.161,.55]]],
   [[.248,.184],[.507,.228],[[.762,.267],[.70,.257],[.635,.24],[.557,.209],[.466,.197],[.392,.198]]],
   [[.827,.80],[.666,.613],[[.845,.517],[.795,.534],[.721,.569],[.65,.60],[.57,.629],[.458,.64]]]
  ],[
   [[.174,.812],[.366,.555],[[.31,.56]]],
   [[.201,.206],[.362,.32],[[.367,.477],[.34,.436],[.338,.369],[.327,.315],[.30,.29],[.292,.33]]],
   [[.809,.808],[.547,.85],[[.529,.874]]]
  ],[
   [[.17,.215],[.191,.539],[[.214,.592],[.208,.56],[.19,.512],[.176,.482],[.167,.438],[.158,.409]]],
   [[.504,.86],[.47,.63],[[.493,.673],[.493,.656],[.493,.64],[.493,.628],[.493,.61],[.493,.58]]],
   [[.826,.214],[.821,.678],[[.8,.71],[.805,.683],[.812,.639],[.817,.622],[.825,.601],[.83,.58]]]
  ],[
   [[.216,.399],[.455,.548],[[.471,.549],[.485,.55],[.508,.536],[.528,.531],[.544,.524],[.567,.52]]],
   [[.809,.239],[.534,.372],[[.528,.37],[.542,.372],[.566,.372],[.583,.365],[.596,.364],[.612,.355]]],
   [[.676,.78],[.345,.832],[[.314,.867],[.336,.85],[.359,.839],[.38,.825],[.409,.805],[.431,.786]]]
  ],[
   [[.205,.578],[.16,.855],[[.164,.913],[.164,.913],[.165,.91],[.166,.911],[.165,.91],[.167,.91]]],
   [[.229,.202],[.411,.297],[[.463,.155],[.461,.167],[.461,.18],[.462,.198],[.455,.233],[.438,.285]]],
   [[.778,.495],[.575,.683],[[.57,.658]]]
  ]
 ];
 const pinShort=[
  [['Arm retracts','收回摆臂'],['9 hoses flex','软管弯曲'],['3 plugs release','插头脱离']],
  [['Deck opening','平台开口'],['Fire spreads','火球铺开'],['Jets pull down','喷流回卷']],
  [['South plume','南侧蒸汽'],['Exhaust','尾焰'],['North plume','北侧蒸汽']],
  [['Climb','箭体爬升'],['Vapour ring','凝结环'],['Hot jets','高温喷流']],
  [['J-2 bells','喷管取景'],['Ring drops','级间环脱落'],['Atlantic','大西洋']]
 ];
 function crewPoint(r,[u,v]){
  const w=Math.max(r[2],r[3]*width16),h=w/width16;
  return [r[0]+r[2]/2+(u-.5)*w,r[1]+r[3]/2+(v-.5)*h]
 }
 function shotTarget(i,k,filmMix,frame){
  const [,still,track]=groupPins[i][k],f=clamp(frame/59)*(track.length-1);
  const a=Math.floor(f),b=Math.min(track.length-1,a+1);
  return still.map((v,n)=>mix(v,mix(track[a][n],track[b][n],f-a),filmMix))
 }
 // Grow one shared render out from the three work sites. All three masks
 // sample the same plate, including at their boundaries and occlusions.
 function jointReveal(i,r,q){
  const key='joint'+(i+1);
  if(q<=0)return;
  if(!images[key]?.naturalWidth){overlay(q,()=>fit('take'+(i+1),r));return}
  if(q>=1){fit(key,r);return}
  c.save();c.beginPath();
  groupPins[i].forEach(([,anchor],k)=>{
   const [x,y]=crewPoint(r,anchor),d=Math.hypot(r[2],r[3])*ease(q,k*.04,1)*1.09;
   c.moveTo(x+d,y);c.arc(x,y,d,0,Math.PI*2)
  });
  c.clip();fit(key,r);c.restore()
 }
 const pinHits=[];
 function crewPins(i,r,age,filmMix=0,frame=0,detailMode=false){
  const [x,y,w,h]=r;
  const live=detailMode?1:1-ease(age,3.52,i===4?3.79:3.88);
  if(!live)return;
  const compact=sm&&!detailMode;
  const fs=compact?22:sm?23:detailMode?23:19.5,lh=fs+(sm?15:16),pad=sm?10:11;
  const g=sm?9:12,bullet=compact?6.5:detailMode?7.3:6.3;
  const pins=samples[i].map((id,k)=>{
   const [pos]=groupPins[i][k],col=teamColors[k],digits=String(id).padStart(2,'0');
   const text=sm?pinShort[i][k][zh()?1:0]:roleLabel(i,id,true);
   const show=detailMode?1:ease(age,.27+.087*k,.61+.087*k);
   const [px,py]=crewPoint(r,shotTarget(i,k,filmMix,frame));
   font(fs,'mono',560);const nw=c.measureText(digits).width;
   font(fs,'sans',550);
   const tw=Math.min(w*(compact?.316:.329),2*pad+nw+g+c.measureText(text).width);
   const tx=Math.min(x+w-tw-8,Math.max(x+8,x+w*pos[0]-tw/2)),ty=y+h*pos[1]-lh/2;
   const ax=Math.max(tx+pad,Math.min(tx+tw-pad,px)),ay=Math.max(ty,Math.min(ty+lh,py));
   const bx=ay>ty&&ay<ty+lh?(px<tx?tx:tx+tw):ax,by=ay>ty&&ay<ty+lh?ty+lh*.5:ay;
   return {k,col,digits,text,px,py,bx,by,tx,ty,tw,nw,show}
  });
  clip(r,()=>overlay(live,()=>{
   c.lineCap='round';
   for(const {k,col,px,py,bx,by,show} of pins)overlay(show,()=>{
    const u=1-(1-show)**2,ex=mix(px,bx,u),ey=mix(py,by,u);
    pathLine(px,py,ex,ey,'#04080bc9',4);pathLine(px,py,ex,ey,col,1.75);
    dot(px,py,bullet+1,'#081018e6');outer(px,py,bullet,col,2.1);dot(px,py,2.1,col);
    if(!detailMode){
     const q=ease(age,.37+.087*k,1.16+.087*k);
     overlay(.80*(1-q),()=>outer(px,py,bullet+17*q,col,1.6))
    }
   });
   for(const {k,col,digits,text,tx,ty,tw,nw,show} of pins)overlay(show,()=>{
    if(!detailMode&&show*live>.65)pinHits.push({i,k,r:[tx,ty,tw,lh]});
    c.beginPath();
    if(c.roundRect)c.roundRect(tx,ty,tw,lh,4);else c.rect(tx,ty,tw,lh);
    c.fillStyle='#050b11ec';c.fill();c.strokeStyle='#f6faff40';c.lineWidth=1;c.stroke();
    label(digits,tx+pad,ty+lh*.51,fs,col,'left','mono',560);
    label(text,tx+pad+nw+g,ty+lh*.51,fs,ink,'left','sans',550,tw-2*pad-nw-g)
   })
  }))
 }
 // What each of the fifteen selected packages adds to the shared base.
 const crewNotes=[
  [
   ['The steel truss and end platform turn on the pivot supplied by the scene lead.','在场景导演设定的转轴上装好钢桁架和端部平台，让整段摆臂一起转动。'],
   ['Nine hoses run from the fixed yoke to the moving plate. Each bends as the gap changes.','九根软管一端固定，另一端连着移动的接头板，随两端间距变化而弯曲。'],
   ['The builder modelled the faces and seals of the three plugs that travel with the coupling plate.','制作三枚插头的端面和密封圈，让它们随接头板一起从箭体脱开。']
  ],[
   ['The steel deck surrounds a lined opening that carries the exhaust down to the deflector.','搭建钢平台和导流口四周的衬板，为下方的发动机喷流留出通道。'],
   ['The ignition simulation spreads a fuel-rich fireball across the top of the deck.','模拟点火初期富燃料气体形成的火球，让它沿平台上方铺开。'],
   ['All five engine jets interact in one simulation from the nozzle exits down to the deflector.','把五股喷流放进同一次仿真，计算它们从喷口到导流板之间的相互作用。']
  ],[
   ['A low stream moves across the south ramp while four jets lift steam into the air.','一股蒸汽沿南侧坡道贴地铺开，另四股蒸汽错开向上翻卷。'],
   ['The builder shaped the white-hot exhaust of the five engines between the two plumes.','调整五台发动机尾焰的亮度和边缘，让高亮火柱从两侧蒸汽之间升起。'],
   ['The north plume has a low outflow and a warmer upper roll on the far side of the tower.','在塔架远侧模拟贴地扩散的气流和向上翻卷的暖色烟云。']
  ],[
   ['Hull details follow the rocket’s shared flight path and rotate with the vehicle.','把箭身细节固定在火箭上，让它们随同一条飞行轨迹和箭体姿态一起运动。'],
   ['Changes in pressure make droplets appear around the shoulder and disperse in the airflow.','用气压变化控制水滴的形成与消散，让凝结环短暂包住箭体肩部。'],
   ['The hot mixing layer follows the five engine outlets as the rocket changes attitude.','模拟五只发动机喷口后的高温气流，让喷流随火箭姿态一起转向。']
  ],[
   ['The two J-2 bells nearest the camera get extra detail on their rims and fittings.','细化离镜头最近的两只 J-2 喷管的边缘和紧固件，用它们框住画面。'],
   ['The ring and its internal ribs turn together as the interstage falls away.','搭建立体的级间环和内部肋条，让整圈结构在脱落时一起旋转。'],
   ['The builder mapped coastal features and currents onto the ocean visible through the ring.','把海岸线和洋流细节放到环心下方的大西洋表面。']
  ]
 ];
 // These are the original film ranges and the eight shared story marks from the
 // scene briefs. The five columns expand to equal working space after the handoff.
 const frames=[0,212,703,1054,1405,1827],pins=[6,423,634,985,1231,1477,1547,1687];
 const actionsEN=['Free the arm','Release the clamps','Clear the tower','Break Mach 1','Drop the ring'];
 const actionsZH=['收回摆臂','松开固定钳','飞越塔顶','突破音障','抛离级间环'];
 const boardRects=[];
 function openBoard(i,j){
  const match=boardRects.find(b=>b.i===i&&b.j===j)||boardRects.find(b=>b.i===i);
  if(!match)return false;
  const from=detail?.shot?full:match.r;
  pause();detailTime=performance.now();
  detail={key:boards[i][j],shot:true,scene:i,shotIndex:j,from:from.map((v,k)=>v/(k%2?H:W)),title:()=>lang(reelNames[i]+'   /   Shot ',reelZh[i]+'   /   镜头 ')+(j+1)+lang(' of ',' / ')+shots[i]};
  draw();return true
 }
 const atS=(a,b)=>ease(elapsed,a,b);
 function scalingText(){
  if(elapsed<9.28)return lang('One showrunner marks eight moments on a shared timeline and writes five scene briefs.','总导演在同一条时间线上标出八个关键时刻，写成五份分场简报。');
  if(elapsed<12.15)return lang('Each scene lead gets one brief. All five use the same rocket, launch pad and clock.','五位场景导演各接一份简报，共用同一套火箭和发射台模型，按同一条时间线设计。');
  if(elapsed<15.33)return lang('The leads plan 22 shots in parallel. Each frame here is an original 3D preview.','五位场景导演并行设计了 22 个镜头。每张图都来自当时的三维预演。');
  if(elapsed<18.04)return lang('A reviewer sees only the previews and suggests moving the tower top closer to the centre.','评审只看预演，建议把塔顶移到画面中部，让人看清火箭越过塔顶的瞬间。');
  if(elapsed<19.94)return lang('Each lead divides a scene into tasks. Each blue dot is one builder.','每位场景导演把一场戏拆成多项任务。每个蓝点代表一位搭建智能体。');
  if(elapsed<21.98)return lang('More builders join to model the hardware, animate moving parts and simulate the steam.','更多搭建智能体加入，制作模型、给部件加上动作、模拟蒸汽。');
  return lang('Of the 62 builders, 14 work on liftoff. Follow three builders in each scene.','62 位搭建智能体中，14 位负责升空。接下来，每场看三位智能体如何合作。')
 }
 function pathLine(x1,y1,x2,y2,color,w=1){
  c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.lineWidth=w;c.strokeStyle=color;c.stroke()
 }
 function outer(x,y,r,col,lw=1.6){
  c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.strokeStyle=col;c.lineWidth=lw;c.stroke()
 }
 function flare(x,y,r,col,power){
  if(power<=0||r<1)return;
  const s=c.createRadialGradient(x,y,0,x,y,r);
  s.addColorStop(0,col);s.addColorStop(1,col+'00');
  overlay(power,()=>fill(x-r,y-r,r*2,r*2,s))
 }
 // Draw the fan as an advancing stroke, not a row of crossfades.
 function branch(x0,y0,x1,y1,u,opacity){
  if(!u||!opacity)return;
  const point=t=>[mix(x0,x1,t*t*(3-2*t)),mix(y0,y1,t*(1.65+t*(-1.95+1.30*t)))];
  const part=(a,b,col,thick)=>{
   c.beginPath();c.moveTo(...point(a));
   for(let k=1;k<=32;k++)c.lineTo(...point(mix(a,b,k/32)));
   c.strokeStyle=col;c.lineWidth=thick;c.stroke()
  };
  overlay(opacity,()=>{
   part(0,u,'#a6cd7f84',1.55);
   overlay(1-ease(u,.77,1),()=>{
    part(Math.max(0,u-.09),u,'#daf9b4',2.4);
    const [hx,hy]=point(u);flare(hx,hy,18,lime,.3);dot(hx,hy,3.5,ink)
   })
  })
 }
 function hierarchy(x,y,value,words,accent,k=1,cap=W*.27){
  c.save();c.translate(x,y);c.scale(k,k);
  const num=sm?58:70,fs=sm?23:29,space=sm?10:15;
  font(num,'sans',550);
  const count=accent===blue,nw=c.measureText(count?'88':String(value)).width;
  font(fs,'sans',500);const ww=Math.min(cap-nw-space,c.measureText(words).width);
  const left=-(nw+ww+space)/2;
  label(String(value),left+nw,0,num,accent,'right','sans',550);
  label(words,left+nw+space,4,fs,ink,'left','sans',490,ww+.1);c.restore()
 }
 function needle(x0,x1,y,p){
  if(!p)return;
  const x=mix(x0,x1,p);
  pathLine(x0,y,x,y,'#9dacb8',1.8);
  for(let sign of [-1,1])pathLine(x-9*p,y+7*sign*p,x,y,'#9dacb8',1.8)
 }
 function drawScale(){
  boardRects.length=0;
  const e=elapsed,mid=W*.5,g=sm?5:8,col=(W-4*g)/5,
   fade=atS(6.35,7.22),rise=atS(7.92,9.68),read=atS(11.72,13.18),
   match=atS(15.04,15.95)*(1-atS(17.34,18.25)),fold=atS(17.79,18.94),
   team=atS(17.88,19.33),out=atS(23.62,25.29),exit=1-atS(23.73,24.76);
  const sheet=read*(1-fold);
  const cx=i=>col/2+(col+g)*i, filmX=f=>W*(.043+.914*f/1827);
  const xRoot=mid,yRoot=mix(.5,.215,rise)*H-(sm?35:43)*sheet;
  const startY=mix(.675,.388,rise)*H-50*sheet;

  const first=atS(6.68,7.6), bar=atS(6.98,8.08);
  if(fade<1)brief();
  overlay(fade,()=>{
   fill(...full,bg);
   overlay((.39-.275*rise)*(1-out),()=>pass(0,1.027+.04*rise,true));
   const wash=c.createLinearGradient(0,0,0,H);
   wash.addColorStop(0,'#04102132');wash.addColorStop(.53,'#010a110c');wash.addColorStop(1,'#05080de3');
   fill(...full,wash);
  });
  const separate=atS(8.48,10.14);
  const yTitle=H*.091;
  const Xs=run.builders.map((_,i)=>mix(filmX((frames[i]+frames[i+1])*.5),cx(i),separate));
  const leadY=startY-5;
  const head2=atS(8.8,9.84),head3=atS(19.04,19.62);

  const batch=atS(12.24,13.45)*(1-atS(14.92,15.43));
  const leads=run.builders.map((_,i)=>atS(8.2+.145*Math.abs(i-2)+i*.04,9.58+.145*Math.abs(i-2)+i*.04));
  // Highlight three assignments in each scene. Preserve each worker's
  // identity through the handoff to the moving shot and the 14 package images.
  const delays=[.054,.158,.218,.112,0],cue=i=>18.23+delays[i];
  const focus=atS(21.98,22.49)*(1-atS(23.18,23.7));
  const showTeam=atS(23.12,23.6)*(1-atS(24.32,24.98));
  const particleSets=run.builders.map((n,i)=>Array.from({length:n},(_,j)=>{
   const rank=samples[i].indexOf(j+1),chosen=rank>=0;
   const pass=j-samples[i].filter(id=>id<=j).length;
   const first=Math.ceil(n/2),row=Number(j>=first),cell=row?j-first:j;
   const lane=cell-((row?n-first:first)-1)/2;
   const begin=cue(i)+(chosen?.39+.19*rank:1.39+pass*.119);
   return {lane,row,j,chosen,p:clamp((e-begin)/(.68+.023*Math.abs(lane)+.04*row))};
  }));
  const counts=particleSets.map(group=>group.filter(b=>b.p>=.82).length);
  const sum=counts.reduce((a,b)=>a+b,0);
  overlay(exit,()=>{
   // The timeline starts in true screen time, then stretches into five work areas.
   overlay(bar*(1-atS(8.55,9.9)),()=>{
    const l=filmX(0),r=filmX(1827),y=startY;
    clip([mid-(mid-l)*bar,y-79,(r-l)*bar,160],()=>{
     for(let i=0;i<5;i++){
      const dx=filmX(frames[i]),dx1=filmX(frames[i+1]),off=i*2-4;
      pathLine(dx+3,y,dx1-3,y,'#b8c9dc9c',2);
      for(let f=frames[i]+8;f<frames[i+1]-2;f+=12){
       const big=(f-frames[i]-8)%48===0;
       pathLine(filmX(f),y+7,filmX(f),y+(big?17:10),'#8196a886')
      }
      overlay(atS(7.3,8.13)*(1-atS(8.55,9.13)),()=>{
       label('0'+(i+1),(dx+dx1)/2,y+40,sm?21:18,muted,'center','mono');
       pathLine(dx,y-13,dx,y+14,'#8597a4',1.4);
      })
     }
     pins.forEach((f,i)=>{
      const pulse=clamp((e-7.25-.12*i)/.52);
      const x=filmX(f),s=smooth(pulse);
      if(!s)return;
      pathLine(x,y-16*s,x,y,lime,1.4);dot(x,y-16*s,4*s,lime);
      outer(x,y-16*s,13*s,'rgba(185,231,105,'+(.65*(1-s))+')')
     })
    });
    overlay(atS(7.38,7.99)*(1-atS(8.56,9.1)),()=>label(lang('8 STORY BEATS    /    5 SCENE BRIEFS','8 个关键时刻    /    5 份分场简报'),mid,y+91,sm?23:18,lime,'center','mono',500))
   });
   overlay(first,()=>{
    const x=mix(mid,mix(.295,.174,team)*W,rise),y=mix(.367*H,yTitle,rise);
    hierarchy(x,y+12*(1-first),1,lang('Showrunner','总导演'),lime,mix(1.45,1,rise));
   });
   needle(mix(.448,.323,team)*W,mix(.557,.38,team)*W,yTitle,atS(8.61,9.52));
   overlay(head2,()=>hierarchy(mix(.705,.5,team)*W,yTitle+10*(1-head2),5,lang('Scene Leads','场景导演'),ink));
   needle(.643*W,.707*W,yTitle,atS(17.98,18.98));
   overlay(head3,()=>{
    hierarchy(.842*W,yTitle+12*(1-head3),sum,lang('Builders','搭建智能体'),blue);
   });
   for(let i=0;i<5;i++)branch(xRoot,yRoot,Xs[i],leadY,leads[i],1);
   overlay(first,()=>{
    flare(mid,yRoot,39,lime,.11+.13*(1-rise));outer(mid,yRoot,14,lime,1.5);dot(mid,yRoot,7,lime)
   })
  });
  const subframes=[],review=[];
  const look=atS(9.45,10.35),windowY=.139*H,windowH=.65*H,
        shift=atS(23.91,25.27);

  for(let i=0;i<5;i++){
   const offset=.105*Math.abs(i-2)+.035*i, bright=atS(9.26+offset,10.08+offset),
     f=featured[i]-1,center=Xs[i],nx=cx(i),n=run.builders[i],cy=leadY;
   if(!bright)continue;
   overlay(bright*exit,()=>{
    outer(center,cy,10+19*(1-bright),'rgba(250,255,255,'+(.78*(1-bright))+')',1.7);
    dot(center,cy,7.5,ink);
    label(lang(reelNames[i],reelZh[i]),center,cy+(sm?32:35),sm?24:26,ink,'center','sans',550,col*.94)
   });
   const x=nx-col*.5,half=(col-(sm?11:16))*.5,dy=sm?6:7,gw=half,gh=gw/width16;
   const heroH=col/width16+(sm?24:17),heroY=cy+(sm?58:64);
   const landing=[x,windowY,col,windowH],hero=[x+3,heroY,col-6,heroH];
   const start=[center-col*.12,cy+60,col*.24,3],mask=rect(start,hero,bright);
   const tile=j=>[x+5+(j%2)*(gw+col-2*gw-10),H*.465+Math.floor(j/2)*(gh+dy),gw,gh];
   const shrink=atS(11.63+offset,12.75+offset),returning=atS(17.73+offset*.5,18.92+offset*.5);
   const prime=rect(rect(rect(mask,tile(f),shrink),hero,returning),landing,shift);
   const appear=atS(9.96+offset,10.62+offset)*(1-atS(11.45,12.03));
   overlay(appear,()=>{
    label(lang(actionsEN[i],actionsZH[i]),nx,heroY+heroH+34,sm?20:22,muted,'center','sans',445,col*.95);
    label('F'+String(frames[i]+1).padStart(4,'0')+'–'+String(frames[i+1]).padStart(4,'0'),nx,heroY+heroH+68,sm?19:17,'#90a0ae','center','mono',450,col*.93)
   });
   const shotText=atS(11.85+offset,12.53+offset)*(1-atS(17.84,18.62));
   overlay(shotText,()=>{
    const no=shots[i];
    label(lang(no+' shots',no+' 个镜头'),nx,cy+(sm?64:70),sm?21:19,lime,'center','mono',510,col*.9)
   });
   for(let j=0;j<shots[i];j++){
    const delay=(j< f?j:j-1)*.125+offset;
    const fan=atS(11.85+delay,12.71+delay)*(1-atS(17.54+delay*.34,18.42+delay*.34));
    if(j!==f&&fan<=0)continue;
    const d=tile(j);
    const r=j===f?prime:rect([nx-gw/2,cy+71,gw,.1],d,fan);
    const src=j===f?'plan'+(i+1):boards[i][j];
    const a=j===f?bright:fan;
    let shot={i,j,r,a,src};
    if(i===2&&(j===1||j===4))review.push(shot);
    if(j===f)subframes.push(shot);else subframes.unshift(shot)
   }

  }
  for(const {i,j,r,a,src} of subframes){
   if(match===1&&i===2&&(j===1||j===4))continue;
   overlay(a,()=>{
    fit(src,r);
    if(i!==2)overlay(.39*focus,()=>fill(...r,bg));else overlay(focus,()=>box(r,lime,2.6));
    if(shift>0){
     const [x,y,w,h]=r;
     overlay(shift,()=>{
      tint(r,.43,.82);
      label('0'+(i+1),x+14,y+30,sm?20:17,ink,'left','mono',530,w*.74);
      label(lang(reelNames[i],reelZh[i]),x+w*.5,y+h-35,sm?23:25,ink,'center','sans',540,w*.9)
     })
    }
   });
   if(a>.56&&match<.18)boardRects.push({r,i,j})
  }
  overlay(batch,()=>{
   label(lang('22 original shot previews','22 个镜头的原始预演'),mid,H*.877,sm?31:36,ink,'center','serif',470);
   label(lang('SELECT A FRAME TO ENLARGE','点选分镜可放大查看'),mid,H*.951,sm?19:16,muted,'center','mono')
  });
  if(match>0){
   overlay(match,()=>fill(...full,'rgba(3,7,12,.89)'));
   const sz=W*(sm?.48:.461),w=sz,h=w/width16,by=H*.5-h*.5;
   for(const shot of review){
    const a=shot.j===1?0:1;
    const r=rect(shot.r,[mid+(a?6:-6-w),by,w,h],match),[x,y,rw,rh]=r;
    fit(shot.src,r);
    const cross=atS(15.75+.22*a,16.54+.22*a)*(1-atS(17.15,17.72));
    overlay(cross,()=>{
     const px=x+rw*.593,py=y+rh*(a?.655:.184);
     c.beginPath();c.arc(px,py,rw*.061,-1.57,Math.PI*2*cross-1.57);c.lineWidth=2.5;c.strokeStyle=lime;c.stroke();
     label(lang('SHOT 0','镜头 0')+(shot.j+1),x+rw*.5,y+rh+32,sm?21:18,muted,'center','mono',520);
    });
    if(match>=.18)boardRects.push({r,i:2,j:shot.j})
   }
   overlay(atS(15.36,16.08)*(1-atS(17.35,17.92)),()=>{
    label(lang('LIFTOFF    /    PREVIEWS ONLY','升空    /    只看预演，不读简报'),mid,by-55,sm?23:19,lime,'center','mono',535);
    label(lang('When do the engines clear the tower?','发动机何时越过塔顶？'),mid,by+h+(sm?101:94),sm?34:41,ink,'center','serif',445,W*.94)
   })
  }
  drawWorkers(particleSets,cx,leadY,shift,col,cue,focus,showTeam,counts);
  overlay(atS(24.47,25.24),()=>title(lang('Five scenes in parallel','五场戏同时开工'),lang('62 BUILDERS','62 位搭建智能体')));
 }
 function drawWorkers(teams,cx,leadY,shift,col,cue,focus,showTeam,counts){
  const pitch=mix(sm?18:24,sm?15:19,shift);
  const gate=leadY+(sm?58:64),floor=gate+col/width16+(sm?24:17);
  const baseline=mix(floor+(sm?67:63),H*.789+35,shift);
  for(let i=0;i<5;i++){
   const x=cx(i),when=cue(i),light=atS(when,when+.66),alive=1-atS(23.76,24.45);
   if(!light)continue;
   const partial=1-counts[i]/teams[i].length;
   const intensity=i===2?1:1-focus*.56;
   overlay(light*alive*intensity,()=>{
    const r=7.5+Math.sqrt(partial)*5;
    outer(x,leadY,r,blue,1.7);
    if(partial>0)flare(x,leadY,22,blue,.35*partial);
    const hw=col*.5-3,ht=floor-gate;
    const trace=atS(when,when+.55),run=(hw*2+ht),y=leadY+(sm?32:35);
    for(const sign of [1,-1]){
     c.save();c.strokeStyle='#8ad1f5';c.lineWidth=1.9;
     c.beginPath();c.moveTo(x,gate);c.lineTo(x+hw*sign,gate);c.lineTo(x+hw*sign,floor);c.lineTo(x,floor);
     c.setLineDash([run*trace,run+1]);c.globalAlpha*=.85-.72*atS(when+.52,when+.99);c.stroke();c.restore();
     if(trace>0&&trace<1){
      const l=run*trace;
      const xx=x+sign*Math.min(hw,l,run-l),yy=gate+Math.min(ht,Math.max(0,l-hw));
      flare(xx,yy,11,blue,.6);dot(xx,yy,2.4,ink);
     }
    }
    overlay(trace,()=>{
     const len=baseline-floor;
     pathLine(x,floor,x,floor+(len-14)*trace,'#78b9e377',1.7);
     dot(x,floor,3.5,blue);flare(x,floor,19,blue,.42*partial)
    })
   });
   for(const {lane,row,p,j,chosen} of teams[i]){
    if(p<=0)continue;
    const colx=mix(lane,j%7-3,shift)*pitch;
    const pos=(u)=>{
     const k=1-Math.pow(1-u,3)*(1+3*u),h=k+.029*Math.sin(Math.PI*u)*ease(u,.55,.9);
     return [x+colx*smooth(Math.pow(u,.64)),mix(floor,baseline+row*pitch,h)]
    };
    const [xx,yy]=pos(p);
    const flash=ease(p,.67,.89)*(1-ease(p,.89,1)),hi=chosen?showTeam:0;
    overlay(intensity,()=>{
     if(p<1){
      c.beginPath();
      for(let j=0;j<=14;j++){
       const q=pos(Math.max(0,p-.29+.29*j/14));
       if(!j)c.moveTo(...q);else c.lineTo(...q)
      }
      c.lineWidth=1.5;c.strokeStyle='rgba(145,210,248,'+.8*(1-ease(p,.7,1))+')';c.stroke();
      flare(xx,yy,17,blue,.43*Math.sin(p*Math.PI));
     }
     const size=mix(sm?6.5:7.6,sm?5:5.6,shift);
     dot(xx,yy,size*ease(p,0,.24)*(1+.12*flash),blue);
     overlay(flash,()=>dot(xx,yy,size,ink));
     overlay(hi,()=>{dot(xx,yy,size,lime);outer(xx,yy,size+4.4,lime,1.5)});
     if(i===2)overlay(focus*.5,()=>dot(xx,yy,size,'#b2e2ff'))
    })
   }
   const n=counts[i]; if(!n)continue;
   const textY=mix(baseline+pitch+(sm?46:42),H-25,shift);
   overlay(intensity*atS(when+1.02,when+1.28),()=>{
    const fs=sm?22:19;
    overlay(1-shift,()=>label(sm?String(n):lang(n+(n===1?' builder':' builders'),n+' 位'),x,textY,fs,blue,'center','mono',530,col*.96));
    overlay(shift,()=>label(String(n),x,textY,fs,muted,'center','mono',500))
   })
  }
 }

 function director(){
  crewRects.length=0;pinHits.length=0;
  const ix=sceneNo(),age=stepTime(),boxes=plateBounds(),inOut=cu(9.35,10)*(1-cu(28.86,29.5));
  const tail=cu(28.76,29.50);
  const initial=1-inOut;
  overlay(initial,()=>title(lang('Five scenes in parallel','五场戏同时开工'),lang('62 BUILDERS','62 位搭建智能体')));
  for(let i=0;i<5;i++){
   const r=boxes[i],[x,y,w,h]=r,focus=ease(w,W*.27,W*.55);
   const a=clock-9.5-i*4;
   const plan='plan'+(i+1),take='take'+(i+1);
   const aperture=clamp((a-.31)/.78),playback=ease(a,1.5,1.72);
   const movieOK=i===ix&&reel.readyState>=2&&Math.abs(reel.currentTime-i*2.5-Math.min(2.48,Math.max(0,age-1.5)))<.32;
   clip(r,()=>{
    fit(plan,r);
    if(aperture>0&&playback<1)jointReveal(i,r,aperture);
    if(playback>0)overlay(playback,()=>fit(movieOK?reel:take,r));
    if(tail>0)overlay(tail,()=>fit(plan,r));
    overlay(inOut*(1-focus),()=>fill(...r,'rgba(4,7,11,.46)'));
    if(focus>.8&&i===ix){
     const f=movieOK?Math.max(0,Math.min(59,(reel.currentTime-i*2.5)*24)):34;
     overlay(focus*(1-tail),()=>crewPins(i,r,a,playback,f))
    }
    overlay(1-focus,()=>{
     tint(r,.43,.82);
     label('0'+(i+1),x+Math.min(14,w*.2),y+30,sm?20:17,ink,'left','mono',530,w*.74);
     if(w>W*.135)overlay(ease(w,W*.135,W*.18),()=>label(lang(reelNames[i],reelZh[i]),x+w*.5,y+h-35,sm?23:25,ink,'center','sans',540,w*.9));
     if(i===2)overlay(tail,()=>box(r,lime,3))
    });
    overlay(focus,()=>{
     if(a>1.8&&a<3.98){
      const u=clamp((a-1.5)/2.46);
      fill(x,y+h-3,w*u,3,lime)
     }
    })
   });
   const n=run.builders[i],center=x+w/2,spread=inOut*focus,base=sm?15:19;
   const mini=Math.min(1,w/(7.5*base));
   const local=mix(center,x+base*3.74,spread),cy=y+h+35;
   for(let j=0;j<n;j++){
    const xx=local+(j%7-3)*base*mini,yy=cy+Math.floor(j/7)*base*mini;
    const rank=samples[i].indexOf(j+1),on=rank>=0&&spread>.82&&a>.1+rank*.1;
    dot(xx,yy,(sm?5:5.6)*mini,(on?teamColors[rank]:(i===ix||initial>.96)?blue:'#507493'));
    if(on){
     const u=clamp((a-.12-rank*.10)/1.12);
     c.beginPath();c.arc(xx,yy,(7.6+6*u)*mini,0,Math.PI*2);c.lineWidth=1.3;c.strokeStyle=teamColors[rank];overlay(.94*(1-u),()=>c.stroke())
    }
   }
   label(String(n),local,H-25,sm?22:19,focus>.5?ink:muted,'center','mono',500);
   if(i===ix)crewRow(i,r,a,spread);
  }
  overlay(inOut,()=>{
   const f=sm?24:27;
   label('0'+(ix+1),21,39,sm?23:21,lime,'left','mono');
   label(lang(reelNames[ix],reelZh[ix]),sm?65:70,38,sm?30:32,ink,'left','sans',550,W*.41);
   const mode=age<.43?lang('PREVIS','预演'):age<1.65?lang('TEAM PREVIEW','协作预览'):lang('FILM','成片');
   const left=sm?65:70; font(sm?30:32,'sans',550);
   const pos=left+c.measureText(lang(reelNames[ix],reelZh[ix])).width+21;
   const room=W*.535-pos;
   if(room>58){
    pathLine(pos,28,pos,49,'#56606a',1.2);
    label(mode,pos+16,40,sm?20:17,age<1.65?lime:ink,'left','mono',510,room-12)
   }
   const note=lang(run.builders[ix]+' BUILDERS  /  '+shots[ix]+' SHOTS',run.builders[ix]+' 位搭建智能体  /  '+shots[ix]+' 个镜头');
   label(note,W-21,40,sm?22:18,muted,'right','mono',490,W*.48)
  })
 }
 const stages=[
 [0,'Terrain','地形','Site the pad beside the lagoon.','定下潟湖、岸线与发射台的位置。'],
 [1.5,'Launch deck','发射平台','Fit the steel platform over the flame trench.','把钢制平台架在导流槽上方，给尾焰留出通道。'],
 [3.10,'Tower steel','塔架钢构','Raise the lattice tower beside the opening in the deck.','沿平台开口一侧立起钢柱，逐层接上交叉支撑。'],
 [5.10,'Swing arms','摆臂','Join the service arms to the tower at their pivots.','把摆臂装到塔架的转轴上，留出回收的行程。'],
 [6.52,'Saturn V','土星五号','Place the engines and the stack at their height in frame 31.','按第 31 帧的实际高度放入发动机和箭体。此时火箭已经离台。'],
 [8.64,'Wide shot','升空全景','Return to the film camera across the lagoon. The geometry is in place.','镜头回到潟湖对岸的成片机位。平台、塔架和箭体已就位。']
 ];
 function openGroup(scene){
  const r=plateBounds()[scene];
  pause();detailTime=performance.now();
  detail={group:scene,key:'joint'+(scene+1),from:r.map((v,i)=>v/(i%2?H:W)),
   title:()=>lang(reelNames[scene]+'   /   Three builders',reelZh[scene]+'   /   三位智能体的合成预览'),
   note:()=>collaborations[scene][zh()?1:0]+lang(' Select the picture to return.',' 点画面返回。')};
  draw();return true
 }
 function openCrew(scene,k,r=full){
  const id=samples[scene][k],key=crewViews[scene][k];
  pause();detailTime=performance.now();
  detail={key,scene,worker:k,from:r.map((v,i)=>v/(i%2?H:W)),
   title:()=>workerName(id)+'   /   '+roleLabel(scene,id),
   note:()=>crewNotes[scene][k][zh()?1:0]};
  draw();return true
 }
 function openStage(i){
  pause();detailTime=performance.now();
  detail={stage:i,key:'assembly'+i,from:[0,0,1,1],
   title:()=>lang('Assembly','搭建')+'   /   '+stages[i][zh()?2:1],
   note:()=>stages[i][zh()?4:3]};
  draw();return true
 }
 const checks=[
  ['South plume','南侧蒸汽','The folds look flat.','蒸汽的褶皱缺少明暗。',
   'Let sunlight fall off inside the cloud.','让阳光在云团内部逐渐衰减。',
   'The agent traced sunlight through 122 moving volume grids. Shadows now separate the folds.','修片智能体把日光衰减烘焙进 122 个动态体积网格，让褶皱深处落下阴影。'],
  ['North plume','北侧烟云','One colour fills the cloud.','整团烟云几乎是同一种颜色。',
   'Brighten the wisps. Keep the dense core warm.','提亮稀薄的边缘，浓处保留暖色。',
   'The agent tied the orange glow to density. Thin wisps catch the light while the thick folds stay warm.','智能体按烟雾密度分配橙色辉光。薄雾透出日光，浓密的卷云仍保留暖色。'],
  ['Exhaust','发动机尾焰','The jet has ruler-straight edges.','尾焰的边缘像直尺画出来的。',
   'Keep the core white. Widen the warm edges.','保留白芯，让暖色边缘向下展开。',
   'Across the first 46 metres, the jet’s mixing layer expands from a radius of 6.38 to 7.46 metres.','从喷口往下 46 米，喷流混合层的半径由 6.38 米扩到 7.46 米，边缘渐渐变暖。']
 ];
 const fixIndex=()=>Math.max(0,Math.min(2,Math.floor((clock-56.5)/4.15)));
 const fixAge=()=>clock-56.5-4.15*fixIndex();
 const inProof=()=>clock>=56.5&&clock<68.95&&fixAge()>.7&&fixAge()<3.93;
 function directorCaption(){
  const bi=zh()?1:0;
  if(clock>=9.35&&clock<29.5)return collaborations[sceneNo()][bi];
  if(clock>=29.5&&clock<32.03)return lang('The lead gives 14 builders the same blockout, camera positions and flight clock.','场景导演把同一份粗模、机位和飞行时间表交给 14 位搭建智能体。');
  if(clock>=32.03&&clock<35.28)return lang('All 14 worked in parallel for 49 min 36 s. These previews illustrate the process. Select one to inspect it.','14 位智能体同时工作了 49 分 36 秒。这里用真实预览图重现分工，点选可放大。');
  if(clock>=35.28&&clock<39.51)return lang('The integrator checks how the parts fit together on one set, from the swing arms to the engine nozzles.','整合智能体把各个部件放进同一场景，检查摆臂、发动机喷管等部件的空间关系。');
  if(clock>=39.51&&clock<44)return lang('Orbit the reconstructed set at frame 31 of shot 4, just after liftoff. Select a layer to inspect it in 4K.','镜头环绕升空后的发射台。模型定格在第 4 个镜头的第 31 帧，点选下方各层可查看 4K 大图。');
  if(clock>=44&&clock<46.02)return lang('Two builders simulate the steam on opposite sides of the launch pad.','两位搭建智能体分别模拟发射台南北两侧的蒸汽。');
  if(clock>=46.02&&clock<49.25)return lang('Low jets spread along the ground as the upper plumes curl and rise.','贴地的蒸汽沿地面向外铺开，上层的蒸汽翻卷着升起。');
  if(clock>=56.5&&clock<68.95)return checks[fixIndex()][6+bi];
  if(clock>=68.95&&clock<71.5)return lang('Six of nine judges kept the revision. All three changes came from this single pass.','这一轮同时修改了三处细节。九位评审中，六位选择保留修订版。');
  if(clock>=71.5&&clock<73.8)return lang('With the camera locked, the team compares three grades against the revised shot.','锁定机位和快门后，团队分别把三套调色方案和修片后的原图对比。');
  if(clock>=73.8&&clock<75.75)return lang('All nine preferred this grade to the ungraded revision. The deeper sky sets off the flame.','九位评审一致选择这版调色。天空压暗后，尾焰的暖光更突出。');
  return ''
 }
 // An optical move through matched frames. At each stop the new proof develops
 // from the reviewed location. Manual input cuts straight to the two source images.
 const mask=document.createElement('canvas'),mc=mask.getContext('2d');
 function cropMatch(key,r){
  const [cx,cy,mag]=r,im=images[key];
  if(!im?.naturalWidth){fit('c');return}
  const iw=im.naturalWidth,ih=im.naturalHeight,k=Math.min(iw/W,ih/H)/mag,w=W*k,h=H*k;
  c.drawImage(im,Math.max(0,Math.min(iw-w,cx*iw-w*.5)),Math.max(0,Math.min(ih-h,cy*ih-h*.5)),w,h,0,0,W,H)
 }
 function develop(key,r,f,vertical){
  if(f<=0)return;
  if(f>=1){cropMatch(key,r);return}
  if(mask.width!==canvas.width||mask.height!==canvas.height){mask.width=canvas.width;mask.height=canvas.height}
  const im=images[key];if(!im?.naturalWidth)return;
  const w=mask.width,h=mask.height,iw=im.naturalWidth,ih=im.naturalHeight,
   m=Math.min(iw/w,ih/h)/r[2],sw=w*m,sh=h*m;
  mc.globalCompositeOperation='source-over';mc.clearRect(0,0,w,h);
  mc.drawImage(im,Math.max(0,Math.min(iw-sw,r[0]*iw-sw/2)),Math.max(0,Math.min(ih-sh,r[1]*ih-sh/2)),sw,sh,0,0,w,h);
  mc.globalCompositeOperation='destination-in';
  let g;
  if(vertical){
   const a=(f*1.35-.34)*h;g=mc.createLinearGradient(0,a,0,a+h*.34);
   g.addColorStop(0,'#fff');g.addColorStop(1,'#fff0')
  }else{
   const rad=Math.hypot(w,h)*.54;
   g=mc.createRadialGradient(.5*w,.495*h,0,.5*w,.495*h,rad);
   g.addColorStop(clamp(1.42*f-.42),'rgba(255,255,255,'+clamp(6*f)+')');g.addColorStop(clamp(f*1.42),'#fff0')
  }
  mc.fillStyle=g;mc.fillRect(0,0,w,h);
  c.drawImage(mask,0,0,W,H)
 }
 function revision(k,age){
  const d=checks[k],focus=[[.223,.402,2.82],[.781,.615,2.83],[.499,.595,2.75]][k];
  const zoom=ease(age,.02,.92)*(1-ease(age,3.48,4.15));
  const r=[mix(.5,focus[0],zoom),mix(.5,focus[1],zoom),Math.pow(focus[2],zoom)];
  const before=k===2?'southern61':'southern',after=k===2?'revised61':'revised';
  const f=ease(age,1.45,2.44);
  cropMatch(before,r);
  if(override!==null){
   const splitAt=W*override;
   clip([splitAt,0,W-splitAt,H],()=>cropMatch(after,r));
   seam(splitAt,1);hand(splitAt,1);
  }else{
   // Preserve the preceding zone when returning to the wide view.
   if(k===1)overlay(1-ease(age,.0,.75),()=>clip([0,0,W*.48,H],()=>cropMatch('revised',r)));
   if(k===0&&age>3.46)clip([0,0,W*(1-.52*ease(age,3.46,4.15)),H],()=>cropMatch(after,r));
   else if(k===2)develop(after,r,f,true);
   else overlay(f,()=>cropMatch(after,r));
   if(k===2&&age<.45)overlay(1-ease(age,0,.45),()=>fit('revised'));
   compare.value=Math.round(1000*(1-f))
  }
  const a=ease(age,.12,.57)*(1-ease(age,3.69,4.14));
  overlay(a,()=>{
   tint(full,.55,.74,.26);
   const pad=sm?21:29,ty=sm?23:21,fontSize=sm?26:31;
   label('0'+(k+1)+' / 03',pad,43,ty,lime,'left','mono');
   label(d[zh()?1:0],pad+(sm?122:116),42,sm?25:28,ink,'left','sans',580,W*.48);
   label(lang('FRAME ','帧 ')+(k===2?'061':'031'),W-pad,43,ty,ink,'right','mono');
   if(!playing&&override===null&&!window.movie)idTag(lang('DRAG TO COMPARE','拖动对比'),W-pad,78,lime,'right',sm?20:16);
   if(override!==null){
    if(override>.16)idTag(lang('BEFORE','修片前'),pad,H-63,ink);
    if(override<.84)idTag(lang('REVISED','修片后'),W-pad,H-63,lime,'right');
   }else{
    const u=ease(age,1.55,2.03);
    for(const j of [0,1])overlay(j?u:1-u,()=>{
     const x=pad,y=H-48+(j?1-u:-u)*15;
     label(j?lang('FIX','改动'):lang('NOTE','问题'),x,y,sm?20:19,j?lime:ink,'left','mono');
     label(d[2+j*2+(zh()?1:0)],x+(sm?74:85),y,fontSize,ink,'left','sans',540,W-x*2-87)
    });
    const l=W*(1-f);if(f>.025&&f<.975)fill(l-1,H-3,Math.max(1,W-l),3,lime)
   }
  })
 }
 function verdict(a,num,desc){
  overlay(a,()=>{
   tint(full,.26,.79);
   const dx=sm?23:24,y=H-44,x=28;
   for(let i=0;i<9;i++){
    const amp=ease(a,.035*i,.46+.035*i);
    dot(x+i*dx,y,6.4*amp,i<num?lime:'#a4adb6')
   }
   label(num+'–'+(9-num),x+9*dx+6,y,sm?31:33,ink,'left','mono',550);
   label(desc,W-26,y,sm?24:28,ink,'right','sans',520,W*.51)
  })
 }
 function proofs(){
  if(clock<68.95){revision(fixIndex(),fixAge());return}
  if(clock<71.5){
   fit('revised');
   overlay(1-cu(68.95,69.55),()=>fit('revised61'));
   verdict(cu(69.28,70.33)*(1-cu(71.07,71.5)),6,lang('Revision kept','保留修订版'));return
  }
  const spread=cu(71.5,72.24),pick=cu(73.07,73.49),close=cu(73.62,74.54);
  fit('revised');
  const tw=(W-10)/3,urls=['gradedimmer','gradedim','gradeshallow'];
  for(const j of [0,2,1]){
   const slot=[j*(tw+5),0,tw,H],win=j===1;
   const r=win?rect(slot,full,close):slot;
   overlay(spread*(win?1:1-close),()=>{
    fit(urls[j],r);
    if(!win)fill(...r,'rgba(0,0,0,'+pick*.52+')');
    overlay(1-close,()=>{
     tint(r,.56,.08);
     idTag(lang('GRADE ','调色 ')+['A','B','C'][j],r[0]+17,18,win&&pick>.55?lime:ink);
     if(win)overlay(pick,()=>box(r,lime,3))
    });
   })
  }
  verdict(cu(74.09,74.91)*(1-cu(75.39,75.75)),9,lang('Grade selected','采用这版调色'))
 }

 function renderWall(){
  const entry=range(24.83,25.86),push=range(28.13,startFilm),g=5,margin=sm?12:16;
  const gridH=H-161,tw=(W-2*margin-g*4)/5,th=(gridH-g*2)/3;
  const target=i=>[margin+(i%5)*(tw+g),71+Math.floor(i/5)*(th+g),tw,th];
  const count=Math.floor(351*clamp((t-25.35)/2.65));
  const active=entry*(1-push);
  overlay(active,()=>{
   title(lang('Liftoff  /  5 shots','升空  /  5 个镜头'),lang('30 GPU WORKERS','30 个 GPU 渲染进程'));
   for(let k=0;k<5;k++){
    const x=target(k)[0];
    label(lang(['Engines','Tower','Fins','Wide shot','Clearance'][k],['发动机','发射塔','尾翼','升空全景','越过塔顶'][k]),x+tw/2,H-63,sm?19:18,muted,'center','sans',525)
   }
   for(let i=0;i<15;i++){
    const r=target(i),name=slideFrames[i],rank=run.reveal.find(a=>a[0]===name.substring(1))[1];
    const u=range(25.35+rank*2.65/351,25.71+rank*2.65/351);
    if(i===8)continue;
    fit(name,r);
    fill(...r,'rgba(4,8,15,'+(.94*(1-u))+')');
   }

   for(let k=0;k<5;k++){
    const x=target(k)[0];
    fill(x,H-42,tw,5,'#232b36');

   }
   for(let n=0;n<count;n++){
    const f=run.order[n],col=Math.floor(f/1000)-1,u=tw/frameCounts[col];
    fill(target(col)[0]+(f%1000-1)*u,H-42,u+.4,5,lime)
   }
   label(String(count)+lang(' / 351   4K FRAMES',' / 351 帧  4K'),W/2,37,sm?19:18,muted,'center','mono',500);
  });
  let r=rect(full,target(8),active);
  fit('gradedim',r);
  const proofRank=run.reveal.find(([id])=>id==='41')[1];
  const progress=range(25.35+proofRank*2.65/351,25.71+proofRank*2.65/351);
  overlay(progress,()=>fit('s41',r));
  overlay(active,()=>box(r,lime,2.6));
 }
 const captions=[
  [0,'How did the agents make this shot? Follow the launch of Saturn V.','土星五号升空的这个镜头，是智能体如何协作完成的？'],
  [1.35,'A line in the brief sets the pace for liftoff.','简报里的这句话，定下了火箭离台的节奏。'],
  [4.1,'62 builders worked across five scenes at once. Each blue dot marks one builder.','五场戏同时开工。每个蓝点代表一位搭建智能体，共 62 位。'],
  [7.38,'14 of the 62 builders took on liftoff, joined by six agents on cameras, lighting and sound.','62 位搭建智能体中，14 位负责升空，另有 6 位负责摄影、灯光和声音。'],
  [10.9,'Two of the 14 builders each simulated one cloud, replacing the placeholder spheres.','14 位搭建智能体中的 2 位各负责一侧烟云，用模拟结果替换占位球体。'],
  [13.24,'The two simulations meet in the same scene.','两侧的模拟结果合进同一场景。'],
  [14.35,'Judges compare four camera setups. The wide view keeps both clouds in frame.','四组机位进入盲评。宽景把两侧烟云都留在画面里。'],
  [17.23,'Three agents refine the shot. Judges see the images without the authors’ names.','三位智能体独立打磨同一镜头。评审只看画面，看不到作者。'],
  [19.3,'Take C wins both of its head-to-head comparisons.','方案 C 在两次一对一比较中都胜出。'],
  [20.9,'Look closely at the folds in the steam. Drag the divider to compare.','看左侧蒸汽里的明暗层次。拖动分隔线，对比修片前后。'],
  [23.1,'Six judges preferred the finer steam. Three preferred the original.','六位评审选择保留细节更丰富的烟云，三位更喜欢原版。'],
  [24.95,'The GPU farm renders all five liftoff shots. Each bar fills in the order frames finished.','GPU 农场并行渲染升空这场戏的五个镜头。进度条按各帧实际完成的顺序点亮。'],
  [29.35,'The same frame returns. This time, watch Saturn V clear the tower.','回到开头定格的那一帧。这一次，看土星五号飞越发射塔。'],
  [35.12,'Drag to compare, or open 3D to switch between the wireframe and clay model.','拖动分隔线对比。打开「3D 对比」，可以切换线稿和白模。']
 ];
  // One decoded frame contains wire, clay and beauty at the same lens and instant.
 // Sample each full gate before clipping so the divider can never move the camera.
 const split=$('.lift-split'),switcher=$('.lift-lab'),modes=$('.lift-modes'),counter=$('.lift-count');
 const length=166/24,axis=.496,back=35.13;
 let lab=false,clock=0,movie=0,mode=0,manual=null,releasePos=0,releaseAt=-50,returnPlaying=false,
     drag=null,hover=false,press=0,switchAt=-1e5,oldMode=0,position=axis,curtain=false,modeText='',lastGate=0;
 function pass(k,mag=1,still=false){
  if(!lab&&clock<4.25&&!still&&steam.readyState>=2){volumePass([2,3,0][k],mag);return}
  let image=film,band=k,rows=3;
  if(still||film.readyState<2||!film.videoWidth){
   if(k===2||!images.hero31.naturalWidth){fit('s41',full,mag);return}
   image=!lab&&clock<9.35&&images.hero61.naturalWidth?images.hero61:images.hero31;rows=2;
  }
  const iw=image.videoWidth||image.naturalWidth,ih=(image.videoHeight||image.naturalHeight)/rows;
  const q=Math.min(iw/W,ih/H)/mag,sw=W*q,sh=H*q;
  c.drawImage(image,(iw-sw)*.5,ih*band+(ih-sh)*.5,sw,sh,0,0,W,H)
 }
 function hand(x,a){
  const y=H*(sm?.885:.89),s=sm?1.23:.98,N=performance.now(),target=drag?.active?1:hover?.58:0;
  press=rm.matches?target:mix(press,target,1-Math.exp(-Math.min(80,N-lastGate)/66));lastGate=N;
  if(Math.abs(press-target)>.015&&!playing)queueDraw();
  overlay(a,()=>{
   c.save();c.translate(x,y);const k=s*(1+.12*press);c.scale(k,k);
   dot(0,0,23,'#050a10ce');
   c.lineWidth=1.6;c.strokeStyle=drag?.active?lime:'#fff';c.beginPath();c.arc(0,0,22.6,0,Math.PI*2);c.stroke();
   c.strokeStyle=press>.5?lime:ink;c.lineJoin='round';c.lineCap='round';c.lineWidth=2.2;
   for(const dir of [-1,1]){
    const d=dir*(5.3+press*1.75);
    c.beginPath();c.moveTo(d,-5);c.lineTo(d+dir*5,0);c.lineTo(d,5);c.stroke()
   }
   c.restore()
  })
 }
 function seam(x,alpha,accent=true){
  const p=Math.round(x*scale)/scale;
  overlay(alpha,()=>{
   const shadow=c.createLinearGradient(p-7,0,p+7,0);
   shadow.addColorStop(0,'#01060600');shadow.addColorStop(.5,'#01060662');shadow.addColorStop(1,'#01060600');
   fill(p-7,0,14,H,shadow);fill(p-1/scale,0,2/scale,H,'#f0f5f6e5');
   if(accent){fill(p-2.3,0,4.6,sm?16:12,lime);fill(p-2.3,H-(sm?16:12),4.6,sm?16:12,lime)}
  })
 }
 function reveal(raw,kind,opacity=1,second=raw,still=false){
  // The second edge carries a strip of clay between film and wire during a pass.
  const spring=manual==null&&!lab?1-ease(clock,releaseAt,releaseAt+.55):0;
  position=clamp(manual??mix(raw,releasePos,spring));
  const x=position===1?W:Math.round(position*W*scale)/scale;
  const edge=second===raw?x:Math.min(W,Math.max(x,manual==null?mix(second*W,x,spring):x));
  const width=(edge-x)/W;
  if(x>0)pass(2,1,still);
  if(x<W){
   clip([x,0,W-x,H],()=>{
    pass(kind,1,still);
    if(lab){
     const f=rm.matches?1:ease(performance.now(),switchAt,switchAt+420);
     if(f<1){
      const end=x+(W-x)*f;
      clip([end,0,W-end,H],()=>pass(oldMode,1,still));seam(end,Math.sin(f*Math.PI)*.6,false);
      if(!playing)queueDraw()
     }
    }
   });
  }
  if(width>.001){clip([x,0,edge-x,H],()=>pass(1,1,still));seam(edge,.62*ease(width,.01,.15)*ease(W-edge,0,12),false)}
  const on=manual==null?mix(opacity,1,spring):1;
  const right=width>.12&&edge>W*.8?1:kind;
  modeText=right?lang('CLAY','白模'):lang('WIREFRAME','线稿');
  const gate=on*ease(position,0,.054)*ease(1-position,0,.054);
  if(gate>.001){seam(x,gate);hand(x,gate)}
  overlay(on,()=>{
   const pad=sm?20:25,fs=sm?24:18;
   const filmName=!lab&&clock<4.25?lang('STEAM STUDY','蒸汽重绘'):lang('FILM','成片');
   overlay(ease(position,.13,.25),()=>idTag(filmName,pad,pad,ink,'left',fs));
   if(width>.001){
    const labelX=Math.min(edge-pad-(zh()?fs:fs*1.21)-12,W-pad-(zh()?fs:fs*1.21)-12);
    overlay(ease(width,.165,.25),()=>idTag(lang('CLAY','白模'),labelX,pad,lime,'center',fs));
   }
   overlay(ease(1-edge/W,.18,.31),()=>idTag(kind?lang('CLAY','白模'):lang('WIREFRAME','线稿'),W-pad,pad,lime,'right',fs));
  })
 }
 function drawIntro(){
  const a=cu(.52,1.57),b=cu(1.28,2.26),finish=cu(1.85,2.63);
  if(clock<2.64||manual!=null||releaseAt>0&&clock-releaseAt<.56){
   reveal((1-(1-axis)*a)*(1-finish),0,cu(.65,1.36)*(1-cu(2.04,2.59)),(1-(1-axis)*b)*(1-finish),false);
  }else{
   // The last frame is all geometry. Leave it for the brief through a luma dip.
   volumePass(2,1);
   const k=cu(2.67,4.22);
   overlay(k,()=>pass(0,1,true));
   overlay(.17*Math.sin(k*Math.PI),()=>fill(...full,bg))
  }
 }
 function outro(){
  const rel=clock-80.35,enter=ease(rel,0,1.08),move=ease(rel,1.42,2.3);
  const wipe=ease(rel,2.20,3.31),clear=ease(rel,3.77,4.94);
  if(t<back){
   // The wall's chosen frame opens into the very same view at the final lens.
   if(rel<5.02){
    const x=mix(1,axis,enter)-(sm?.124:.09)*move+(sm?.076:.054)*ease(rel,2.83,3.52);
    const end=x+(1-x)*wipe;
    reveal(mix(x,1,clear),wipe>=1?1:0,ease(rel,.22,.97)*(1-ease(rel,4.24,4.86)),wipe>=1?mix(x,1,clear):mix(end,1,clear),rel<1)
   }else pass(2);
   overlay(range(34.83,35.13),()=>fill(...full,bg));
  }else{
   const r=range(35.13,35.94);
   reveal(mix(.59,axis,r),0,r,mix(.59,axis,r),true);
   if(manual===null)overlay(1-r,()=>fill(...full,bg))
  }
 }
 function drawCompare(){
  reveal(manual??axis,mode,1,manual??axis,false)
 }
 function caption(idx){
  if(lab)return lang('Drag to compare the same frame. Pause and use the timeline to step through the launch.','左右拖动，比较同一帧。暂停后可在时间轴上逐帧查看。');
  if(detail){
   if(detail.failed)return lang('Showing the preview. Select it to return.','高清图加载失败，当前显示预览图。点画面返回。');
   if(!detail.image)return lang('Loading the high-resolution frame…','正在加载高清画面…');
   if(detail.note)return detail.note();
   if(detail.build!=null)return lang('Use the arrow keys to inspect all 14 packages, or select the picture to return.','用左右方向键浏览 14 项分工，点画面返回。');
   if(detail.shot)return lang('Three builders behind this shot. Select the image to return.','这里列出参与这个镜头的三位搭建智能体。点画面返回。');
   return lang('Select the picture to return or press play to continue.','点画面返回，按播放键继续。')
  }
  if(scaling())return scalingText();
  if(clock>=82.64&&clock<87.12)return lang('Watch the engines clear the tower as the wireframe gives way to the finished shot.','线稿渐渐过渡到成片，火箭的发动机越过塔顶。');
  if(clock<2.6)return lang('Drag to reveal the geometry beneath the steam. Both views follow the same frame.','拖动分界线，查看蒸汽下的三维模型。两侧画面逐帧同步。');
  if(clock<4.35)return lang('The launch starts with a single line in the brief.','这段升空镜头，始于简报里的一句话。');
  const x=directorCaption();if(x)return x;
  return captions.filter(line=>line[0]<=t).at(-1)[idx]
 }
 function labLabel(){
  switcher.setAttribute('aria-pressed',String(lab));
  const txt=lab?lang('Back to story','返回故事'):lang('Compare in 3D','3D 对比');
  switcher.setAttribute('aria-label',txt);switcher.title=txt;
  switcher.innerHTML='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(lab?'M8 4L2 10L8 16M2 10H18':'M10 2V18M6 7L3 10L6 13M14 7L17 10L14 13')+'"/></svg><span>'+(lab?lang('Story','返回'):lang('3D<span class="lab-long"> view</span>','3D<span class="lab-long"> 对比</span>'))+'</span>';
  choices.hidden=lab;modes.hidden=!lab;rail.classList.toggle('is-lab',lab);
  seek.max=lab?165:END*100;
  for(const b of modes.querySelectorAll('button'))b.setAttribute('aria-pressed',String(Number(b.dataset.pass)===mode));
 }
 function updateLayers(){
  curtain=lab||(clock>=.76&&clock<2.58)||(clock>=80.63&&clock<85.12)||clock>=87.48;
  split.hidden=!curtain;
  if(!curtain){drag=null;hover=false}
  if(curtain){
   const v=Math.round(position*100);
   split.setAttribute('aria-valuenow',v);
   split.setAttribute('aria-valuetext',lang('Film ','成片 ')+v+'% · '+modeText+' '+(100-v)+'%');
  }
  if(lab)counter.textContent=String(1+Math.min(165,Math.floor(movie*24+1e-5))).padStart(3,'0')+' / 166';
 }
 let saved;
 function switchView(){
  const running=playing;
  if(!lab){
   const pt=movieClock();
   saved={manual,detail,override,releaseAt,releasePos};
   returnPlaying=running;pause();lab=true;
   movie=curtain?pt:rm.matches?freeze:0;manual=curtain&&position>.06&&position<.94?position:axis;
   detail=null;override=null;releaseAt=-50;switchAt=-1e5;
  }else{
   pause();lab=false;({manual,detail,override,releaseAt,releasePos}=saved);
  }
  labLabel();syncFilm(true);draw();
  if(lab?(!rm.matches||running):returnPlaying)start()
 }
 switcher.onclick=switchView;
 for(const b of modes.querySelectorAll('button'))b.onclick=()=>{
  if(!lab||mode===+b.dataset.pass)return;
  oldMode=mode;mode=+b.dataset.pass;switchAt=performance.now();labLabel();draw()
 };
 function setHandle(to){
  if(!lab&&playing)pause();
  manual=clamp(to);draw();
 }
 split.onpointerenter=e=>{if(e.pointerType==='mouse'){hover=true;queueDraw()}};
 split.onpointerleave=()=>{hover=false;queueDraw()};
 split.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  const b=stage.getBoundingClientRect();
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,at:position,w:b.width,active:false,mouse:e.pointerType==='mouse',left:b.left};
  if(e.isTrusted)split.setPointerCapture(e.pointerId);
 };
 split.onpointermove=e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.active){
   if(!drag.mouse&&Math.abs(dy)>7&&Math.abs(dy)>Math.abs(dx)*1.2){drag=null;return}
   if(Math.abs(dx)<(drag.mouse?2:7))return;
   drag.active=true;
  }
  setHandle(drag.mouse?(e.clientX-drag.left)/drag.w:drag.at+dx/drag.w);
 };
 split.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const moved=drag.active,pt=(e.clientX-drag.left)/drag.w;
  drag=null;
  if(!moved){
   if(Math.abs(pt-position)<.052&&Math.abs(pt-.5)<.46)toggle();else setHandle(pt);
  }
  queueDraw()
 };
 split.onpointercancel=split.onlostpointercapture=()=>{drag=null;queueDraw()};
 split.onkeydown=e=>{
  const step=e.shiftKey?.1:.01;
  const map={ArrowLeft:-step,ArrowDown:-step,ArrowRight:step,ArrowUp:step,Home:-1,End:1};
  if(e.key in map){e.preventDefault();setHandle(position+map[e.key])}
  if(e.key===' '||e.key==='Enter'){e.preventDefault();toggle()}
 };
 document.addEventListener('keydown',e=>{if(lab&&e.key==='Escape'){switchView();switcher.focus({preventScroll:true})}});

 function activeKey(){
  let n=0;for(let i=1;i<marks.length;i++)if(elapsed>=marks[i][0])n=i;
  return n
 }
 function icon(){
  const type=playing?'Pause':!lab&&elapsed>=END-.01?'Replay':'Play',caption=lang(type,{Pause:'暂停',Play:'播放',Replay:'重播'}[type]);
  if(play.title===caption)return;
  play.title=caption;play.setAttribute('aria-label',caption);
  const d=type==='Pause'?'M3 2h3.5v12H3zM9.5 2H13v12H9.5z':type==='Replay'?'M2 3V0L0 5h5L3.7 3.9a5.5 5.5 0 1 1-1.15 6H.5A7.4 7.4 0 1 0 2 3Z':'M3 1l12 7-12 7z';
  play.innerHTML='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="'+d+'"/></svg>'
 }
 function syncUI(){
  const key=activeKey(),idx=zh()?2:1,txt=caption(idx);
  updateLayers();
  if(txt!==lastText){story.textContent=txt;lastText=txt}
  if(lastActive!==key){
   [...choices.children].forEach((el,i)=>{if(i===key)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current')});
   lastActive=key
  }
  const pos=lab?movie:elapsed,dur=lab?length:END;
  thumb.style.setProperty('--at',100*pos/dur+'%');
  seek.value=lab?Math.min(165,Math.floor(pos*24+1e-6)):Math.round(pos*100);
  const seconds=String(Math.floor(pos)).padStart(2,'0');
  stamp.textContent=Math.floor(pos/60)+':'+String(Math.floor(pos)%60).padStart(2,'0')+' / '+Math.floor(dur/60)+':'+String(Math.floor(dur)%60).padStart(2,'0');
  seek.setAttribute('aria-valuetext',lab?counter.textContent:marks[key][zh()?3:2]+' '+seconds+' s');
  compare.hidden=lab||!inProof();icon();
  canvas.style.cursor=detail?'zoom-out':(!lab&&((scaling()&&boardRects.length)||(clock>=9.35&&clock<29.5)||(clock>30.5&&clock<44)||(t>15&&t<20)||(t>25.9&&t<28.2)))?'zoom-in':'pointer';
 }
 function draw(){
  if(!ready||!W)return;
  if(detailScale!==!!detail)resolution();
  c.setTransform(scale,0,0,scale,0,0);fill(0,0,W,H,bg);
  if(lab){drawCompare();syncUI();return}
  if(scaling())drawScale();
  else if(clock<4.25)drawIntro();
  else if(t<4.91)brief();
  if(clock>=9.35&&clock<29.5)director();
  else if(clock>=29.5&&clock<44)sharedBuild(clock-29.5);
  else if(clock>=44&&clock<49.25)steamShot();
  else if(clock>=56.5&&clock<75.75)proofs();
  else if(t>=14.12&&t<17.32)cameras();
  else if(t>=17.32&&t<20.98)variants();
  else if(t>=24.95&&t<startFilm)renderWall();
  else if(t>=startFilm)outro();
  if(detail){
   const now=performance.now(),p=rm.matches?1:ease(now,detailTime,detailTime+365);
   const w=Math.min(W,H*width16),h=w/width16;
   const r=rect(detail.from.map((v,i)=>v*(i%2?H:W)),[(W-w)/2,(H-h)/2,w,h],p);
   overlay(p,()=>fill(...full,bg));fit(inspectStill(detail),r);
   overlay(p,()=>{tint(full,.58,detail.shot?.94:.49,sm?.22:.34);
    if(detail.shot)shotFooter(detail.scene,detail.shotIndex);
    if(detail.group!=null)crewPins(detail.group,r,1,0,0,true);
    idTag(detail.title(),18,20,ink);idTag(lang('BACK  ×','返回  ×'),W-18,20,lime,'right');});
   if(p<1)queueDraw();
  }
  syncUI()
 }
 // The chapter clock and the embedded footage have separate time bases.
 function setClock(time){
  elapsed=Math.max(0,Math.min(END,time));
  clock=elapsed<scaleStart?elapsed:elapsed<scaleEnd?scaleStart:elapsed-extra;
  const ptr=(a,b,u,v)=>mix(u,v,clamp((clock-a)/(b-a)));
  t=clock<freeze?clock:clock<freeze+3?freeze:clock<9.35?clock-3:
    clock<29.5?6.35:clock<34?ptr(29.5,34,6.35,10.10):clock<44?10.97:
    clock<45.13?10.98:clock<49.25?ptr(45.13,49.25,10.98,14.12):
    clock<56.5?ptr(49.25,56.5,14.12,20.98):clock<75.75?21:
    clock<80.35?ptr(75.75,80.35,24.95,startFilm):Math.max(startFilm,clock-52);
 }
 function movieClock(){
  return lab?movie:clock<4.25?Math.min(clock,2.5):Math.max(0,t<startFilm?Math.min(t,freeze):t>=35.13?freeze:Math.min(165/24,freeze+t-startFilm))
 }
 let activeVideo=false,needSeek=false;
 function syncFilm(force){
  syncCuts(force);
  const show=lab||clock>=startFilm+52&&t<filmEnd;
  const go=show&&playing,act=movieClock(),held=!go;
  if(held&&!film.paused)film.pause();
  if(film.readyState>=1){
   if(force||activeVideo!==show||go&&Math.abs(film.currentTime-act)>.11&&!film.seeking){
    const pt=held?(Math.min(165,Math.floor(24*act+1e-5))+.28)/24:act;
    if(Math.abs(film.currentTime-pt)>.002)film.currentTime=pt
   }
  }else needSeek=true;
  if(go&&(film.paused||!activeVideo)&&(!film.ended||lab))film.play().catch(()=>{});
  activeVideo=show
 }
 function pause(){playing=false;autoResume=false;cancelAnimationFrame(raf);film.pause();for(const v of sources)v.pause();icon()}
 function tick(now){
  if(!playing)return;
  let dt=Math.max(0,Math.min(.15,(now-prior)/1000));prior=now;
  if(!lab&&(clock<2.5||clock>=45.94&&clock<48.44)&&!steam.error){
   const vtime=clock<2.5?clock:clock-45.94;
   if((steam.readyState<2||steam.seeking)&&steam.networkState!==3){
    // Keep the last decoded render visible while seeking instead of substituting a still.
    syncFilm(false);if(playing)raf=requestAnimationFrame(tick);return
   }
   else if(steam.ended&&vtime>2.29)dt=Math.max(dt,2.501-vtime);
   else if(!steam.paused)dt=Math.min(.15,Math.max(0,steam.currentTime-vtime));
  }
  if(lab){
   movie=(movie+dt)%length;
   if(!film.seeking&&film.readyState>1&&!film.paused&&Math.abs(movie-film.currentTime)<.15)movie=film.currentTime%length;
  }else{
   setClock(elapsed+dt);if(elapsed>=END)pause();
  }
  syncFilm(false);draw();if(playing)raf=requestAnimationFrame(tick)
 }

 function invEase(v){let a=0,b=1;for(let i=0;i<14;i++){let m=(a+b)/2;if(smooth(m)<v)a=m;else b=m}return (a+b)/2}
 function start(){
  if(playing||!ready)return;
  if(!lab&&elapsed>=END-.01){setClock(0);manual=null;releaseAt=-50;}detail=null;
  if(!lab&&manual!=null){
   releasePos=manual;releaseAt=clock;manual=null;
  }
  if(override!==null&&!lab){const k=fixIndex();setClock(extra+56.5+k*4.15+1.45+.99*invEase(1-override));override=null}
  autoResume=false;playing=true;prior=performance.now();syncFilm(true);draw();raf=requestAnimationFrame(tick)
 }
 function goto(time,advance=false){
  pause();detail=null;override=null;manual=null;releaseAt=-50;setClock(time);syncFilm(true);draw();if(advance)start()
 }
 function toggle(){playing?pause():start()}
 function localize(){
  [...choices.children].forEach((btn,i)=>{btn.textContent=marks[i][zh()?3:2]});
  lastActive=-1;lastText='';labLabel();draw()
 }
 marks.forEach(([time,sample,en,cn],i)=>{
  const button=document.createElement('button');button.type='button';button.textContent=lang(en,cn);
  button.onclick=()=>goto(rm.matches?sample:time,!rm.matches);
  choices.append(button);
  if(i){const tap=document.createElement('i');tap.style.left=(time*100/END)+'%';thumb.append(tap)}
 });
 seek.max=END*100;
 seek.oninput=()=>{if(lab){pause();movie=+seek.value/24;syncFilm(true);draw()}else goto(Number(seek.value)/100)};
 play.onclick=toggle;
 compare.oninput=()=>{pause();override=+compare.value/1000;draw()};
 // Inspect the same frame and camera without changing the recorded selection.
 function inspect(x,y){
  const open=(key,r,title,props={})=>{
   pause();detailTime=performance.now();detail={key,title,...props,from:r.map((v,i)=>v/(i%2?H:W))};draw();return true
  };
  if(scaling()){
   const hit=boardRects.find(d=>x>=d.r[0]&&x<=d.r[0]+d.r[2]&&y>=d.r[1]&&y<=d.r[1]+d.r[3]);
   if(hit)return openBoard(hit.i,hit.j);
  }
  if(clock>=9.35&&clock<29.5){
   const ix=plateBounds().findIndex(r=>x>=r[0]&&x<=r[0]+r[2]);
   if(ix>=0&&ix!==sceneNo()){goto(extra+9.5+ix*4+(rm.matches?1.24:0),!rm.matches);return true}
   const card=crewRects.find(({r})=>x>=r[0]&&x<=r[0]+r[2]&&y>=r[1]&&y<=r[1]+r[3]);
   if(card)return openCrew(card.i,card.k,card.r);
   const pin=pinHits.find(({r})=>hitAt([r],x,y)===0);
   if(pin)return openCrew(pin.i,pin.k,pin.r);
   if(ix===sceneNo()&&hitAt([plateBounds()[ix]],x,y)===0)return openGroup(ix)
  }
  if(clock>=29.5&&clock<44){
   const i=hitAt(workHits,x,y);
   if(i>=0)return open(parts[i],workHits[i],()=>workerName(i+1)+'   /   '+lang(taskEN[i],taskZH[i]),{build:i});
   const k=hitAt(plateHits,x,y);
   if(k>=0)return openStage(k);
   if(centreHit&&hitAt([centreHit],x,y)===0)
    return open('board34',centreHit,()=>lang('Liftoff   /   3D preview','升空   /   三维预演'),{preview:'block'})
  }
  if(t>15.04&&t<16.49){
   const i=(y<H/2?0:2)+(x<W/2?0:1);
   return open('cam'+i,[i%2*W/2,Math.floor(i/2)*H/2,W/2,H/2],()=>i?lang('CAMERA 0','机位 0')+i:lang('ORIGINAL','初始机位'))
  }
  if(t>18.04&&t<20.05){
   const i=Math.min(2,Math.floor(x*3/W));
   return open(['a','b','c'][i],[i*W/3,0,W/3,H],()=>lang('TAKE ','方案 ')+['A','B','C'][i])
  }
  if(t>25.9&&t<28.18){
   const m=sm?12:16,w=(W-2*m-20)/5,h=(H-171)/3;
   const j=Math.floor((x-m)/(w+5)),k=Math.floor((y-71)/(h+5)),i=j+k*5;
   if(j>=0&&j<5&&k>=0&&k<3&&t>=25.35+run.reveal.find(a=>a[0]===slideFrames[i].substring(1))[1]*2.65/351){
    const frame=[1,j===4?53:31,frameCounts[j]][k];
    return open(slideFrames[i],[m+j*(w+5),71+k*(h+5),w,h],()=>lang('SHOT ','镜头 ')+(j+1)+lang('  /  FRAME ','  /  帧 ')+frame);
   }
  }
  return false
 }
 canvas.onclick=e=>{
  if(detail){detail=null;draw();return}
  const b=canvas.getBoundingClientRect();
  if(!inspect((e.clientX-b.left)*W/b.width,(e.clientY-b.top)*H/b.height))toggle()
 };
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&detail){detail=null;draw()}});
 canvas.addEventListener('keydown',e=>{if(e.key===' '){e.preventDefault();toggle()}
  else if(detail&&/^Arrow(Left|Right)$/.test(e.key)&&!detail.shot){
   const step=e.key==='ArrowLeft'?-1:1;
   if(detail.group!=null){e.preventDefault();openGroup((detail.group+step+5)%5)}
   else if(detail.worker!=null){e.preventDefault();openCrew(detail.scene,(detail.worker+step+3)%3)}
   else if(detail.stage!=null){e.preventDefault();openStage((detail.stage+step+stages.length)%stages.length)}
   else if(detail.build!=null){
    e.preventDefault();const i=(detail.build+step+parts.length)%parts.length;
    detailTime=performance.now();detail={key:parts[i],build:i,from:[0,0,1,1],title:()=>workerName(i+1)+'   /   '+lang(taskEN[i],taskZH[i])};draw()
   }
  }
  else if(!lab&&!detail&&clock>=9.35&&clock<29.5&&e.key==='Enter'){
   e.preventDefault();openGroup(sceneNo())
  }
  else if(!lab&&!detail&&clock>=9.5&&clock<29.5&&/^[123]$/.test(e.key)){
   e.preventDefault();openCrew(sceneNo(),+e.key-1)
  }
  else if(!lab&&!detail&&clock>=29.5&&clock<44&&workHits.length&&e.key==='Enter'){
   e.preventDefault();const i=workHits.findIndex(Boolean);
   if(i>=0){const [x,y,w,h]=workHits[i];inspect(x+w/2,y+h/2)}
  }
  else if(!lab&&!detail&&clock>=34&&clock<44&&/^[1-6]$/.test(e.key)){
   e.preventDefault();openStage(+e.key-1)
  }
  else if(scaling()&&boardRects.length){
   if(e.key==='Enter'){e.preventDefault();if(detail){detail=null;draw()}else openBoard(2,featured[2]-1)}
   else if(/^([1-5])$/.test(e.key)){const i=Number(e.key)-1;openBoard(i,featured[i]-1)}
   else if(detail?.shot&&/^Arrow(Left|Right)$/.test(e.key)){
    e.preventDefault();const list=boards.flat(),off=e.key==='ArrowLeft'?-1:1;
    const name=list[(list.indexOf(detail.key)+list.length+off)%list.length];
    const i=Number(name[5])-1;openBoard(i,Number(name[6])-1)
   }
  }});
 film.muted=true;film.defaultMuted=true;film.playsInline=true;
 film.addEventListener('error',()=>{if(ready)queueDraw()});
 film.addEventListener('loadedmetadata',()=>{if(needSeek){needSeek=false;syncFilm(true)}});
 film.addEventListener('seeked',()=>{if(!playing)queueDraw()});
 film.addEventListener('loadeddata',()=>{if(!playing)queueDraw()});
 function visibility(){
  if(document.hidden||!inView){if(playing){pause();autoResume=true}}
  else if(ready){
   if(!started){started=true;if(!rm.matches)start()}
   else if(autoResume&&!rm.matches)start()
  }
 }
 redraws.push(localize);
 rm.addEventListener('change',()=>{if(rm.matches)pause()});
 document.addEventListener('visibilitychange',visibility);
 if('IntersectionObserver'in window)new IntersectionObserver(list=>{inView=list.at(-1).intersectionRatio>.09;visibility()},{threshold:[0,.1]}).observe(stage);
 else inView=true;
 new ResizeObserver(size).observe(stage);
 window.visualViewport?.addEventListener('resize',()=>{if(stageWidth){resolution();queueDraw()}});
 size();document.fonts.ready.then(queueDraw);
 Promise.race([mediaReady,new Promise(r=>setTimeout(r,1500))]).then(()=>{
  ready=true;rail.hidden=false;
  const jump=new URLSearchParams(location.search).get('chapter');
  if(clock===0&&jump==='crew'){
   setClock(rm.matches?26.74:25.38);syncFilm(true)
  }else if(clock===0&&jump==='build'){
   setClock(marks[2][rm.matches?1:0]);syncFilm(true)
  }else if(rm.matches&&clock===0){setClock(1.62);syncFilm(true)}
  size();localize();visibility()
 });
})();
