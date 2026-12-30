const SITE = '/nano-code2video-harness-blog/';
const $ = q => document.querySelector(q), params = new URLSearchParams(location.search);
const zh = params.get('lang') === 'zh', L = (en,cn) => zh ? cn : en;
document.documentElement.lang = L('en','zh-CN');
const css = document.createElement('link');
css.rel = 'stylesheet';
const styled = new Promise(resolve=>css.onload=resolve);
css.href = SITE+'assets/fonts.css';
document.head.append(css);
const home = SITE+'index.html?lang='+L('en','zh');
const dir = SITE+'assets/lift/', END = 40, FILM = 28, CARD = FILM+5*1.5;
const W = 1000, H = 562.5, canvas = $('#scene'), ctx = canvas.getContext('2d',{alpha:false});
const slider = $('#seek'), play = $('#play'), nav = $('nav'), note = $('#note'), chapter = $('#chapter');
const {min,max,round,floor,cos,PI} = Math, clamp = x=>max(0,min(1,x));
const mix = (a,b,u)=>a+(b-a)*u;
function ease(a,b,t=now){const f=clamp((t-a)/(b-a));return f*f*(3-2*f)}
const breath=(start,period=2.2)=>(1-cos(2*PI*(now-start)/period))/2;
const gold='#ffbe68', paper='#f8f9f9', pale='#d2dce6', bg='#080f18', blue='#9ad6fa';
const sans='"DM Sans","PingFang SC","Microsoft YaHei",sans-serif', mono='"Geist Mono",monospace', serif='"Source Serif",serif';
const names=L(['Pad 39A','Ignition','Liftoff','Ascent','Separation'],['发射台','点火','升空','爬升','级间分离']);
const teams=[12,14,14,11,11];
const groups=[1,5,1,...teams,3,2,1], total=groups.reduce((a,b)=>a+b);
const offsets=groups.map((_,i)=>groups.slice(0,i).reduce((a,b)=>a+b,0));
// Job-relative seconds, in task order, from lift.js intervals.
const intervals=[[0,3095.28],[.29,3241.55],[6.31,3222.63],[6.56,3012.20],[7.2,3190.77],[8.85,3227.49],[10.10,3437.64],[23.84,3314.05],[25.56,3209.76],[34.06,3213.06],[34.67,3202.44],[7.84,3236.72],[35.4,3206.07],[36.16,3221.32]];
const latest=max(...intervals.map(p=>p[0])), first=min(...intervals.map(p=>p[1])), last=max(...intervals.map(p=>p[1]));
const overlap=round(first-latest), overlapText=floor(overlap/60)+L('m ',' 分 ')+(overlap%60)+L('s',' 秒');
const early=names.map((_,i)=>'early'+(i+1));
const scenes=names.map((_,i)=>'plan'+(i+1)), takes=names.map((_,i)=>'take'+(i+1)), cams=[0,1,2,3].map(i=>'cam'+i);
const shots=['s11','s21','s31','s41','s51'];
const movieURL=dir+'rushes.mp4';
const stills={};
function load(key){
  if(!stills[key]){
    const pic=stills[key]=new Image();
    pic.src=dir+key+'.webp';
  }
  return stills[key];
}
const tagline=L('Coding the launch','用代码重现发射');
$('h1 b').textContent=L('Apollo 11','阿波罗 11 号');
$('h1 span').textContent=tagline;
document.title=$('h1 b').textContent+' · '+tagline;
const reel=L('Film excerpts','成片节选');
const schedule=[
  [0,     L('Plan','分场'),      setup,    ['crane2',...early],1],
  [2.8,   L('Handoff','分发'),   setup,    ['crane2',...early,...scenes],2],
  [5.8,   L('Review','审分镜'),  setup,    ['crane2',...scenes],3],
  [7.8,   L('Assign','分工'),    setup,    ['crane2',...scenes,...takes],8],
  [12,    L('Build','搭建'),     build,    ['take3'],8],
  [17.5,  L('In parallel','并行'),craft,    ['s12'],11],
  [20.5,  L('Select','盲选'),    choose,   cams,11],
  [23.5,  L('Revise','修片'),    repair,   ['southern','revised'],11],
  [25.5,  L('Render','渲染'),    render,   shots,11],
  [FILM,  reel,                 film,     takes,11],
  [CARD,  L('Credits','制作记录'),credits,  ['take5'],11]
];
const notes=[
 [0,L('Each mark counts one coding agent. A program passes files between them.','每一格代表一位编程智能体。调度程序在智能体之间传递文件。')],
 [5.8,L('Leads split scenes into tasks. Building and storyboard review overlap.','场景导演把各场拆成任务。一位独立智能体评审升空分镜时，搭建已同步开展。')],
 [12,L('The opening shot is one of 5 in Liftoff. All 14 builders started within 37 seconds.','开场镜头是升空场的 5 个镜头之一。14 位搭建智能体在 37 秒内全部开工。')],
 [17.5,L('The last 6 marks bring the tally to 75.','最后 6 格亮起，已登场的智能体达到 75 位。')],
 [20.5,L('Judges see no names. Their number is unknown, so the tally stays at 75.','评委看不到作者姓名。评委数量未知，计数停在 75。')],
 [25.5,L('This timing covers Liftoff alone.','这里只计入升空场的渲染用时。')],
 [FILM,L('Five scenes from the launch rebuild. The highlighted marks follow each scene’s builders.','发射重制的五场戏。每场对应的搭建智能体会在计数条上亮起。')],
 [CARD,L('The rebuild’s total agent count and elapsed time are unknown.','此次重制的智能体总数与从输入到成片的总用时均未知。')]
];
let now=0, beat=0, age=0, small, minSize, h, width;
function rect(x,y,w,d,color){
  ctx.fillStyle=color;ctx.fillRect(x,y,w,d);
}
function line(x,y,r,b,color=paper,size=1.5){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(r,b);
  ctx.lineWidth=size;ctx.strokeStyle=color;ctx.stroke();
}
function stroke(x,y,w,d,color=paper,size=1.5){
  ctx.lineWidth=size;ctx.strokeStyle=color;ctx.strokeRect(x,y,w,d);
}
function fade(f,fn){
  if(f<=0)return;
  ctx.save();ctx.globalAlpha*=clamp(f);fn();ctx.restore();
}
function mask(x,y,w,d,fn){
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,d);ctx.clip();fn();ctx.restore();
}
function shade(x,y,r,b,...colors){
  const gr=ctx.createLinearGradient(x,y,r,b);
  colors.forEach((c,i)=>gr.addColorStop(i/(colors.length-1),c));
  rect(0,0,W,h,gr);
}
function picture(key,x=0,y=0,w=W,d=h,zoom=1,ax=.5,ay=.5){
  const src=typeof key==='string'?stills[key]:key;
  if(!src)return;
  const sw=src.videoWidth||src.naturalWidth, sh=src.videoHeight||src.naturalHeight;
  if(!sw||!sh)return;
  const scale=max(w/sw,d/sh)*zoom, a=w/scale,b=d/scale;
  ctx.drawImage(src,(sw-a)*ax,(sh-b)*ay,a,b,x,y,w,d);
}
function font(size,weight,face){
  ctx.font=weight+' '+max(minSize,size)+'px '+face;
}
const printed=[];
function label(str,x,y,size=25,color=paper,weight=550,align='left',maxW=W,face=sans){
  if(ctx.globalAlpha>.6)printed.push(str);
  font(size,weight,face);
  ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';
  ctx.fillText(str,x,y,maxW);
  return min(maxW,ctx.measureText(str).width);
}
function slug(str,x=44,y=52,color=gold){
  rect(x,y-9,25,small?6:4,color);
  label(str.toUpperCase(),x+39,y-5,small?30:18.5,color,570,'left',870,mono);
}
function title(num,role,caption,dy=0){
  const y=(small?92:134)+dy;
  const w=label(num,40,y-1,small?96:106,gold,650);
  label(role,65+w,y+6,64,paper,590,'left',820-w);
  label(caption,44,y+(small?77:85),small?34:29,pale,490,'left',915);
}
function tick(x,y,w,d,active=0){
  if(active){
    ctx.save();ctx.shadowColor='#ffb95a';ctx.shadowBlur=active*6*width/700;
    rect(x,y,w,d,gold);ctx.restore();
    rect(x,y,w,d,'rgba(255,255,237,'+active+')');
  }else rect(x,y,w,d,gold);
}
function corners(x,y,w,d,len=19,size=3.5,color=gold){
  for(const f of [0,1])for(const k of [0,1]){
    const a=x+w*f,b=y+d*k;
    line(a,b,a+len*(1-f*2),b,color,size);line(a,b,a,b+len*(1-k*2),color,size);
  }
}
function row(y,d,cb){
  const gap=small?9:11,w=(916-4*gap)/5;
  for(let i=0;i<5;i++)cb(i,42+i*(gap+w),y,w,d);
}
function setup(){
  const spread=.18+.82*ease(.04,1.32), working=ease(7.8,8.49), focus=ease(10.4,11.32);
  const lift=ease(11.48,12.25), depart=ease(11.48,11.99);
  picture('crane2',0,0,W,h,1.40+.12*ease(0,11),.235,.12);
  shade(0,0,W,40,'#060b12f9','#060d18dc','#0a111c21');
  shade(0,0,0,h,'#06101a12','#070e173d','#070d16f0');
  const heads=[
    ['1',L('Showrunner','位总导演'),L('Writes a brief for each of 5 scenes.','把一份提示词拆成 5 份场景说明。')],
    ['5',L('Scene leads','位场景导演'),L('Each gets a brief. All 5 plan in parallel.','每位领一份说明，五场同时规划。')],
    ['5',L('Scene leads','位场景导演'),L('1 agent reviews the storyboard.','另有 1 位智能体评审升空分镜。')],
    ['62',L('builder agents','位搭建智能体'),L('The program sends each agent one task.','调度程序按导演的方案，给每位智能体分派一项任务。')]
  ];
  const dy=-ease(7.27,7.8)*(small?8:19);
  if(!small)slug(L('APOLLO 11   /   LAUNCH REBUILD','阿波罗 11 号   /   发射重制'),44,56+dy*.6);
  title(...heads[beat],dy);
  const gaps=small?9:11, sw=(916-gaps*4)/5;
  const raise=ease(2.8,3.48);
  const y=mix(small?248:286,small?246:277,raise)-ease(7.27,7.8)*35;
  const d=mix(small?131:128,small?113:105,ease(7.27,7.8));
  for(const i of [0,4,1,3,2]){
    const x=42+(2+(i-2)*spread)*(sw+gaps),mid=x+sw/2;
    const selected=i===2&&(beat===2||focus>0), boost=selected?(beat===2?ease(0,.33,age):focus):0;
    const top=y-boost*7+(1-spread)*Math.abs(i-2)*8;
    const pass=ease(3.25,4.8);
    if(pass<1)picture(early[i],x,top,sw,d,1+.055*raise);
    if(pass>0)mask(x,top,sw*pass,d,()=>picture(scenes[i],x,top,sw,d,1+.055*raise));
    if(pass>0&&pass<1)line(x+sw*pass,top,x+sw*pass,top+d,gold,3);
    if(working)fade(working,()=>picture(takes[i],x,top,sw,d,1+.055*focus));
    stroke(x,top,sw,d,'#e4eeff40');
    if(selected)fade(boost,()=>corners(x-2,top-2,sw+4,d+4,20,5));
    const leader=beat===1||beat===2;
    if(leader){
      const f=ease(2.8+i*.055,3.18+i*.055);
      tick(mid-10-15*boost,top-12*f,20,19*f,.45*f);
      if(beat===2&&i===2)tick(mid+5,top-12*boost,20,19*boost,.6*boost);
    }
    fade(ease(1.11,1.36),()=>label(names[i],mid,top+d+(small?34:27),small?30:23,selected?gold:paper,580,'center',sw+4));
    if(beat===3){
      const ty=top+d+(small?80:71);
      label(teams[i],mid,ty,small?39:37,gold,630,'center');
      const mark=small?18:17, pitch=mark+4;
      for(let j=0;j<teams[i];j++){
        const q=ease(0,.3,age-.028*j),m=min(7,teams[i]-7*floor(j/7));
        const tx=mid+(j%7-(m-1)*.5)*pitch-mark*.5;
        tick(tx,ty+25+floor(j/7)*(small?19:18),mark,14,i===2&&focus?focus*.72:(1-q)*.63);
      }
    }
  }
  if(depart>0){
    fade(depart,()=>rect(0,0,W,h,bg));
    unfold(lift);
    traces();
  }
}
function unfold(progress){
  const sw=small?176:174.4;
  picture('take3',mix(500-sw/2,478,progress),mix(small?204:235,0,progress),
     mix(sw,522,progress),mix(small?113:105,h,progress),1.055-.055*progress+.065*ease(12.25,17.5),.485,.5);
  fade(progress,()=>{
    shade(482,0,630,0,bg,'#080f18ca','#080f1800');
    shade(0,h*.8,0,h,'#060c1400','#060c147a');
  });
}
function build(){
  const zoom=1+.065*ease(12.25,17.5), x=478, size=W-x;
  unfold(ease(11.48,12.25));
  traces();
  slug(L('Liftoff  /  5 shots','升空场  /  5 个镜头'));
  const used=label('14',40,123,87,gold,640);
  label(L('of 62','／ 62'),55+used,130,60,paper,560);
  label(L('builder agents','位搭建智能体'),44,190,small?37:34,paper,500);
  const touch=breath(12);
  const pins=[
    [L('Rocket','火箭'),.496,.33,562,82],
    [L('Tower','发射塔'),.536,.50,837,183],
    [L('Exhaust','尾焰'),.496,.655,820,393]
  ];
  for(const [i,[str,u,v,tx,ty]] of pins.entries()){
    const px=x+.485*size+(u-.485)*h*16/9*zoom, py=h*(.5+(v-.5)*zoom);
    const w=small?(zh?124:145):119, d=small?50:41;
    const f=ease(.18+i*.23,.64+i*.23,age);
    fade(f,()=>{
      line(px,py,tx+w/2,ty,'#111c27aa',5);
      line(px,py,tx+w/2,ty,gold,2.4);
      const r=5+2*touch;
      tick(px-r,py-r,r*2,r*2,.62*touch);
      rect(tx,ty-d/2,w,d,'#070e18e8');
      label(str,tx+w/2,ty,small?30:24,paper,570,'center',w-7);
    });
  }
}
function traces(){
  const workWidth=414, X=s=>44+workWidth*s/last, y=238, pitch=small?10.5:11.5;
  const cursor=ease(12.52,16.16)*last;
  for(const [i,[a,b]] of intervals.entries()){
    const yy=y+i*pitch;
    const f=ease(11.72+i*.012,12.33+i*.012), rise=ease(11.57+i*.012,12.12+i*.012), mark=small?18:17;
    const cx=500+(i%7-3)*(mark+4)-mark/2;
    const cy=(small?422:436)+floor(i/7)*(small?19:18);
    const r=[mix(cx,X(a),f),mix(cy,yy,rise),mix(mark,X(b)-X(a),f),mix(14,pitch*.64,Math.sqrt(rise))];
    rect(...r,'#495360');
    if(f<1)fade(1-f*f,()=>rect(...r,gold));
    const finish=min(cursor,b);
    if(finish>a)rect(X(a),yy,X(finish)-X(a),pitch*.64,'#98a8b7');
    if(finish>latest)rect(X(latest),yy,X(min(finish,first))-X(latest),pitch*.64,gold);
    if(cursor>a&&cursor<b)rect(X(cursor)-3,yy-1,6,pitch*.64+2,'#fff1d0');
  }
  if(now<12.49)return;
  const y2=y+14*pitch+10;
  if(cursor>0&&cursor<last)line(X(cursor),y-7,X(cursor),y2-8,'#fff0ce',2);
  line(X(latest),y2,X(first),y2,gold,2);
  for(const end of [first,latest])line(X(end),y2-7,X(end),y2+3,gold,2);
  label(L(overlapText+' in parallel','并行 '+overlapText),44,y2+36,small?36:33,gold,590,'left',444);
}
function symbol(i,x,y,r){
  ctx.save();ctx.translate(x,y);ctx.scale(r,r);
  ctx.lineWidth=.071;ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle=paper;
  const path=new Path2D([
    'M-.97 -.48 H.3 V.47 H-.97 Z M.3 -.17 L.89 -.54 V.54 L.3 .17',
    'M-.47 0 A.47 .47 0 1 0 .47 0 A.47 .47 0 1 0 -.47 0',
    'M-.96 -.12 V.12 M-.64 -.32 V.32 M-.32 -.75 V.75 M0 -.36 V.36 M.32 -.58 V.58 M.64 -.24 V.24 M.96 -.11 V.11'
  ][i]);ctx.stroke(path);
  if(i===1)for(let k=0;k<8;k++){ctx.rotate(PI/4);line(.72,0,.93,0,paper,.071)}
  ctx.restore();
}
function craft(){
  picture('s12',0,0,W,h,1.07+.07*ease(17.5,20.5),.88,.31);
  shade(0,0,950,0,'#070e17f0','#09121b39');
  shade(0,0,0,h,'#060d16a0','#080e16b3','#080f18fc');
  if(!small)slug(L('Liftoff  /  In parallel','升空场  /  并行工作'));
  title('6',L('more agents','位智能体加入'),L('They work alongside the builders.','与搭建智能体并行工作。'));
  const roles=L(['Camera','Lighting','Sound'],['摄影','灯光','声音']);
  for(let i=0;i<3;i++){
    const x=195+305*i, y=small?292:318, f=ease(0,.57,age-.1*i);
    if(i)line(x-152,y-40,x-152,h-52,'#fff5dc55',2);
    symbol(i,x,y,38+f*11);
    const s=[3,2,1][i],w=23;
    for(let j=0;j<s;j++)tick(x-w/2+(j-(s-1)*.5)*(w+6),y+62,w,16*f,.36*f);
    label(s+L(' ',' 位')+roles[i],x,y+117,small?41:33,paper,590,'center');
  }
}
function choose(){
  const win=ease(20.82,21.63);
  picture('cam3',0,0,W,h,1.29,.3,.4);
  shade(0,0,0,h,'#080f17fe','#0a121ce0','#080f18fc');
  slug(L('Camera selection','机位盲选'));
  label(L('Blind judging','智能体盲评'),41,119,67,paper,620);
  label(L('Judge agents pick Camera 3 in all 3 matchups.','评委智能体看不到作者，3 号机位三轮全胜。'),44,187,small?34:29,pale,480,'left',913);
  for(let i=0;i<4;i++){
    const w=220,d=small?157:145,x=42+232*i,y=small?239:250, chosen=i===3;
    picture(cams[i],x,y,w,d);
    if(!chosen)rect(x,y,w,d,'rgba(7,14,18,'+(.23*win)+')');
    stroke(x,y,w,d,'#ffffff50');
    if(chosen)fade(win,()=>corners(x-3,y-3,w+6,d+6,29,6));
    const txt=i?L('Camera '+i,i+' 号机位'):L('Scene lead','场景导演');
    label(txt,x+w/2,y+d+45,small?33:26,chosen?gold:paper,630,'center');
  }
}
function repair(){
  const q=ease(23.56,25.22), at=W*q;
  picture('southern');mask(0,0,at,h,()=>picture('revised'));
  if(q>0&&q<1)line(at,0,at,h,'#ffe6b3',3);
  shade(0,h*.44,0,h,'#04091200','#050a13ee');
  slug(L('Liftoff  /  Revision','升空场  /  修片'),43,h-118);
  label(L('Sunlight fades inside the plume.','让阳光在烟云里逐渐衰减。'),42,h-56,small?46:44,paper,560,'left',910);
}
function render(){
  picture('s41',0,0,W,h,1.41,.023,.32);
  shade(0,0,W,0,'#08121ffb','#070f1bd6','#090e171b');
  shade(0,0,0,h,'#06091200','#070e179e');
  slug(L('Liftoff  /  Render','升空场  /  渲染'));
  title('351',L('frames at 4K','帧 4K 画面'),L('8 GPU nodes   ·   About 39 minutes','8 个 GPU 节点   ·   约 39 分钟'),small?57:19);
  row(299,small?135:128,(i,x,y,w,d)=>{
    const f=ease(0,1.6,age);
    picture(shots[i],x,y,w,d,1.04);
    fade(.75*(1-f),()=>rect(x,y,w,d,bg));
    stroke(x,y,w,d,'#ffffff3d');
  });
}
function filmIndex(){return min(4,max(0,floor((now-FILM)/1.5)))}
function film(){
  const index=filmIndex(),vid=players[index%2];
  picture(vid?.readyState>=2&&!vid.seeking?vid:takes[index],0,0,W,h,1,.5,.48);
  shade(0,h*.65,0,h,'#03081000','#050b14bf');
  const x=42,y=h-59;
  rect(x,y-21,5,43,gold);
  label(names[index],x+22,y,small?49:44,paper,550,'left',870,serif);
}
function credits(){
  const vid=players[0], settle=ease(0,.52,age);
  picture(vid?.readyState>=2?vid:'take5',0,0,W,h,1+.035*ease(0,3.6,age),.5,.48);
  ctx.save();ctx.globalAlpha=.55+.45*settle;
  shade(0,0,W,0,'#030910f5','#040a13c6','#070f1a8c');
  shade(0,0,0,h,'#020a130a','#080f18c9','#080f18fc');
  ctx.restore();
  const row1=small?83:108,row2=small?154:189;
  slug(L('Apollo 11   /   Launch rebuild','阿波罗 11 号   /   发射重制'),42,small?37:48);
  label(L('Judges excluded','未计盲评智能体'),958,small?32:43,small?30:21,pale,530,'right',360);
  for(let i=0;i<2;i++){
    const n=i?62:14,f=ease(.01+i*.23,.44+i*.23,age);
    ctx.save();ctx.globalAlpha=f;
    const y=(i?row2:row1)+(1-f)*13;
    const left=i?L('5 launch scenes','发射段 · 5 场'):L('Liftoff','升空场');
    label(left,42,y,small?44:42,paper,550,'left',409);
    const right=L('builder agents','位搭建智能体');
    const w=label(right,958,y+3,small?38:34,paper,510,'right');
    label(n,945-w,y,small?51:55,gold,640,'right');
    ctx.restore();
    if(i===0)line(42,(row1+row2)/2,42+916*f,(row1+row2)/2,'#a8bed466',1.5);
  }
  ctx.save();ctx.globalAlpha=ease(.32,.74,age);
  label(L('Plus 5 leads, 1 showrunner, 1 reviewer and 6 specialists','另有 5 位场景导演、1 位总导演、1 位分镜评审和 6 位专项智能体'),42,row2+(small?54:56),small?30:24,pale,510,'left',915);
  ctx.restore();
  const base=small?249:288;
  line(42,base,42+916*ease(.45,1,age),base,'#91c8edab',2);
  const separate=ease(.61,1.06,age);
  ctx.save();ctx.globalAlpha=separate;ctx.translate(0,9*(1-separate));
  label(L('Full film’s first master  ·  Separate run  ·  Fig. 9','全片首版母片  ·  另一次运行  ·  图 9'),42,base+(small?41:39),small?31:24,blue,600,'left',900);
  label(L('10,006 model sessions','10,006 次模型会话'),41,base+(small?94:91),small?43:46,paper,580);
  ctx.restore();
}
function tally(){
  const end=schedule[beat][4],count=offsets[end]??total;
  const selected=beat<3?beat:beat===4?5:beat===6?8:beat===9?3+filmIndex():-1;
  const focus=beat===9?breath(FILM,1.5):breath(schedule[beat][0],beat===6?1.5:2.2);
  rect(0,h,W,H-h,'#0b121b');line(0,h,W,h,'#324250');
  const y=(h+H)/2, b=max(6,min(10,width*.0098))*W/width, side=small?21:33;
  const tail=now>=CARD?L('agents shown','位已知智能体'):L(count===1?'agent so far':'agents so far','位智能体已登场');
  const tw=label(tail,W-side,y+1,small?31:21,pale,500,'right');
  label(count,W-side-tw-(small?12:9),y,small?43:31,gold,650,'right');
  const left=side, right=W-side-(small?max(305,10*minSize):215), gutter=small?3:5;
  const pitch=(right-left-(groups.length-1)*gutter)/total;
  const gap=max(1.8,W/width*.86), w=pitch-gap;
  for(const [i,n] of groups.entries()){
    const x=left+offsets[i]*pitch+i*gutter;
    const active=i===selected||beat===5&&i>=8||beat===3&&i===5&&now>10.66;
    const pulse=active ? .22+.74*focus : 0;
    for(let j=0;j<n;j++){
      const a=x+j*pitch;
      if(i>=end)rect(a,y-b/2,w,b,'#2b3745');
      else tick(a,y-b/2,w,b,pulse);
    }
    if(active&&beat>2){
      const y1=y-b/2-(small?8:5);
      line(x,y1,x+n*pitch-gap,y1,'#ffe4af',small?4:2.7);
      line(x,2*y-y1,x+n*pitch-gap,2*y-y1,'#ffe4af',small?4:2.7);
    }
  }
}
const players=[], startFrames=[13,10,18,10,24];
function videoClock(i,t){
  return (i*60+startFrames[i]+min(35,max(0,floor((t-FILM-1.5*i)*24+.00001)))+.25)/24;
}
function player(i){
  const slot=i%2;
  if(players[slot])return players[slot];
  const vid=players[slot]=document.createElement('video');
  vid.playsInline=vid.muted=true;vid.preload='auto';vid.src=movieURL;
  vid.loaded=vid.readyState>=1?Promise.resolve():new Promise(resolve=>vid.onloadedmetadata=resolve);
  vid.onseeked=()=>{if(!playing&&now>=FILM)paint()};
  return vid;
}
async function position(i,t,cut=i){
  const vid=player(i);
  vid.cut=cut;
  await vid.loaded;
  const aim=videoClock(i,t);
  vid.pause();
  if(Math.abs(vid.currentTime-aim)<.0001&&!vid.seeking&&vid.readyState>=2)return;
  await new Promise(resolve=>{
    vid.addEventListener('seeked',resolve,{once:true});
    vid.currentTime=aim;
  });
}
function stopClips(){players.forEach(v=>v.pause())}
function follow(){
  if(now<FILM||now>=CARD){
    stopClips();
    if(now>=CARD&&players[0]?.cut!==-1)position(4,CARD,-1);
    if(now>=FILM-2&&now<FILM&&players[0]?.cut!==0)position(0,FILM);
    return;
  }
  const i=filmIndex(),vid=player(i),other=players[1-i%2];
  other?.pause();
  if(i<4&&other?.cut!==i+1)position(i+1,FILM+(i+1)*1.5);
  if(vid.readyState<1||vid.seeking)return;
  const aim=videoClock(i,now);
  if(vid.cut!==i||Math.abs(vid.currentTime-aim)>.09){
    vid.cut=i;vid.currentTime=aim;
  }
  if(vid.paused)vid.play().catch(()=>{});
}
function tc(t){return '0:'+String(floor(t)).padStart(2,'0')}
function size(){
  width=canvas.clientWidth;
  const scale=min(2.5,max(1.5,devicePixelRatio));
  canvas.width=round(width*scale);canvas.height=round(width*H/W*scale);
  small=width<=620;minSize=11*W/width;h=H-max(55,26*W/width);
  ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
  ctx.imageSmoothingQuality='high';
}
function paint(){
  rect(0,0,W,H,bg);
  printed.length=0;
  schedule[beat][2]();tally();
  const description=printed.join(' · ');
  if(canvas.getAttribute('aria-label')!==description)canvas.setAttribute('aria-label',description);
}
function seek(t){
  now=max(0,min(END,t));
  beat=schedule.findLastIndex(b=>now>=b[0]);
  age=now-schedule[beat][0];
}
function update(){
  slider.value=now;
  slider.style.setProperty('--at',(now*100/END)+'%');
  const stamp=tc(now)+'<span> / '+tc(END)+'</span>';
  if($('time').innerHTML!==stamp)$('time').innerHTML=stamp;
  const text=notes.findLast(b=>now>=b[0])[1];
  if(text!==note.textContent)note.textContent=text;
  if(chapter.textContent!==schedule[beat][1])chapter.textContent=schedule[beat][1];
  const end=now>=CARD;
  nav.hidden=!end;
  nav.inert=end&&age<.94;
  if(end)nav.style.opacity=ease(.85,1.28,age);
  const label=playing?L('Pause','暂停'):now>=END?L('Replay','重播'):L('Play','播放');
  if(play.title!==label){
    play.title=label;play.setAttribute('aria-label',label);
    const path=playing?'M5 4H10V20H5ZM14 4H19V20H14Z':now>=END?'M4 3V9H10M4.7 9A8 8 0 1 1 5 16':'M6 3L21 12L6 21Z';
    play.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'" '+(now>=END?'fill="none" stroke="currentColor" stroke-width="2.5"':'')+'/></svg>';
  }
}
let playing=false,origin=0,raf,version=0;
window.__ready=false;
window.__clock=()=>now;
function tickFrame(ms){
  if(!playing)return;
  seek((ms-origin)/1000);
  if(now>=END)playing=false;
  follow();paint();update();
  if(playing)raf=requestAnimationFrame(tickFrame);
}
function pause(){
  playing=false;cancelAnimationFrame(raf);stopClips();update();
}
function start(){
  if(playing)return;
  if(now>=END)seek(0);
  playing=true;origin=performance.now()-now*1000;
  schedule.forEach(b=>b[3].forEach(load));
  tickFrame(performance.now());
}
function toggle(){if(playing)pause();else start()}
async function freeze(t){
  const request=++version;
  pause();seek(t);update();
  const images=schedule[beat][3].map(k=>load(k).decode());
  if(now>=FILM)images.push(position(filmIndex(),now,now>=CARD?-1:filmIndex()));
  await Promise.all(images);
  if(request===version&&!playing){paint();update()}
}
slider.max=END;slider.setAttribute('aria-label',L('Seek','调整播放进度'));
let resume=false;
slider.onpointerdown=()=>{resume=playing;pause()};
slider.oninput=()=>freeze(+slider.value);
slider.onchange=()=>{if(resume){resume=false;start()}};
slider.onpointerup=()=>{if(resume){resume=false;start()}};
play.onclick=canvas.onclick=toggle;
document.addEventListener('keydown',e=>{
  if($('dialog').open||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.code==='Space'&&!e.target.closest('button,a')){e.preventDefault();toggle()}
  if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
    e.preventDefault();
    freeze(e.key==='Home'?0:e.key==='End'?END:now+(e.key==='ArrowLeft'?-1:1)*.5);
  }
});
const paths=['M7 4 L20 12 L7 20Z','M3 4H8Q12 4 12 7Q12 4 16 4H21V19H16Q12 19 12 21Q12 19 8 19H3ZM12 7V21','M12 2L21 7V17L12 22L3 17V7ZM3 7L12 12L21 7M12 12V22'];
const buttons=[L('Watch the film','观看影片'),L('How it works','读制作方法'),L('Explore 3D','探索三维场景')];
[...nav.children].forEach((b,i)=>{
  b.innerHTML='<svg viewBox="0 0 24 24" stroke="currentColor" fill="'+(i?'none':'currentColor')+'" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="'+paths[i]+'"/></svg>'+buttons[i];
});
$('#read').href=home+'#design';
async function init(){
  size();
  await styled;
  await Promise.all([document.fonts.load('600 48px "DM Sans"'),document.fonts.load('550 21px "Geist Mono"'),document.fonts.load('550 40px "Source Serif"')]);
  await freeze(Number(params.get('t'))||0);
  new ResizeObserver(()=>{size();paint()}).observe(canvas);
  if(!params.has('t'))start();
  if(now>=CARD&&params.get('view')==='3d')openView(true);
  if(now>=CARD&&params.get('view')==='film')await openView(false,true);
  window.__ready=true;
}
const dialog=$('dialog'), orbit=$('#orbit'), excerpt=$('#excerpt'), guide=$('#guide');
$('#close').setAttribute('aria-label',L('Close','关闭'));
$('#close').onclick=()=>dialog.close();
$('#set').onclick=()=>openView(true);
$('#film').onclick=()=>openView(false);
dialog.onclose=()=>excerpt.pause();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
async function openView(model,still=false){
  pause();
  orbit.hidden=!model;excerpt.hidden=model;
  $('#detail').textContent=model?L('Pad 39A · 3D schematic','发射台 · 三维示意图'):L('Apollo 11 · Launch excerpts','阿波罗 11 号 · 发射片段');
  guide.textContent=model?L('Drag or use the arrow keys to orbit the set.','拖动或用方向键旋转场景。'):L('Five scenes from the rebuild','发射重制的五场戏');
  dialog.showModal();
  if(model){drawSet();orbit.focus();return}
  const project=document.createElement('a');
  project.textContent=L('Film project ↗','影片项目页 ↗');
  project.href='https://nanolize.github.io/nano-apollo-11/';
  project.target='_blank';project.rel='noopener noreferrer';
  guide.append(project);
  if(!excerpt.src)excerpt.src=movieURL;
  excerpt.currentTime=0;
  if(!still)await excerpt.play();
  else if(excerpt.readyState<2)await new Promise(resolve=>excerpt.onloadeddata=resolve);
}
let az=-.53,tilt=.24,grab;
function drawSet(){
  if(!dialog.open||orbit.hidden)return;
  const c=orbit.getContext('2d'), {sin}=Math;
  orbit.width=1800;orbit.height=1013;c.scale(1.8,1.8);
  const sky=c.createRadialGradient(505,259,10,505,224,564);
  sky.addColorStop(0,'#1a354b');sky.addColorStop(1,'#060e17');
  c.fillStyle=sky;c.fillRect(0,0,1000,563);
  const C=cos(az),S=sin(az),P=sin(tilt),Q=cos(tilt);
  function project([x,y,z]){
    const dx=x*C-y*S,d=x*S+y*C,dy=(z-58)*Q+d*P,depth=(z-58)*P-d*Q,k=1210/(340-depth);
    return [500+dx*k,275-dy*k,depth];
  }
  const mesh=[];
  function path(points,col,w=1.5,fill){
    const a=points.map(project);
    mesh.push([a.reduce((s,p)=>s+p[2],0)/a.length,()=>{
      c.beginPath();for(const [x,y] of a)c.lineTo(x,y);
      if(fill){c.closePath();c.fillStyle=fill;c.fill()}
      c.lineWidth=w;c.strokeStyle=col;c.stroke()
    }]);
  }
  const edge=(a,b,col,w)=>path([a,b],col,w);
  for(let i=-160;i<=160;i+=8){
    edge([i,-135,0],[i,135,0],'#6097b431',1);
    edge([-170,i,0],[170,i,0],'#6097b431',1);
  }
  for(const r of [42,76])path(Array.from({length:129},(_,i)=>[r*cos(i*PI/64),r*sin(i*PI/64),.2]),'#6191aa77',1.2);
  function box(x,y,z,w,d,h,tone,col){
    const base=[[x-w,y-d,z],[x+w,y-d,z],[x+w,y+d,z],[x-w,y+d,z]],cap=base.map(([a,b])=>[a,b,z+h]);
    for(let j=0;j<4;j++){const k=(j+1)%4;path([base[j],base[k],cap[k],cap[j]],col,1.2,tone)}
    path(cap,col,1.2,tone);
  }
  box(0,0,0,29,23,5,'#122434','#5f879b');
  box(0,0,5,23,16,4,'#284556','#8bbcd2');
  const x=12,y=2;
  for(const f of [-1,1])for(const g of [-1,1]){
    const a=x+5*f,b=y+5*g;
    edge([a,b,9],[a,b,116],'#f2af75',3);
    for(let z=9;z<115;z+=7){
      edge([a,b,z],[a-10*f,b,z+7],'#dc8961',1);
      edge([a,b,z],[a,b-10*g,z+7],'#d37952',1);
    }
  }
  for(let z=9;z<=115;z+=7)box(x,y,z,5.5,5.5,.6,'#673c31','#dd8055');
  for(const z of [19,41,59,67,77,84,93,100])box(1,0,z,7,1.5,1.2,'#ab5932','#f69761');
  box(5,y,117,21,1.4,2.5,'#af7832',gold);
  edge([x,y,117],[x,y,126],gold,2);
  edge([-15,y,119],[x,y,126],gold,1.3);
  const rings=[[10,5.9],[13,5],[18,5],[37,5],[43,5],[47,5],[65,5],[70,5],[75,3.3],[90,3.3],[96,2.1],[101,2.1],[105,.55],[115,.35],[119,.04]];
  const vertex=([z,r],a)=>[-9+r*cos(a),r*sin(a),z];
  for(let j=1;j<rings.length;j++)for(let i=0;i<24;i++){
    const a=i*PI/12,b=(i+1)*PI/12;
    const white=![3,5,7,10].includes(j);
    const shade=(white?62:14)+10*cos(a+az+2.12);
    path([vertex(rings[j-1],a),vertex(rings[j-1],b),vertex(rings[j],b),vertex(rings[j],a)],
      white?'#bcdbeb99':'#476177',.6,'hsl(204 32% '+shade+'%)');
  }
  mesh.sort((a,b)=>a[0]-b[0]).forEach(item=>item[1]());
  const tags=[
    [[-9,0,83],L('Saturn V','土星五号'),146,157],
    [[12,2,75],L('Tower','发射塔'),863,230],
    [[-14,-14,9],L('Launch deck','发射平台'),202,397]
  ];
  for(const [p,txt,u,v] of tags){
    const [a,b]=project(p),off=u<500?1:-1;
    c.font='530 '+max(23,11500/orbit.offsetWidth)+'px '+sans;
    c.fillStyle=paper;c.textAlign='center';c.textBaseline='middle';c.fillText(txt,u,v,253);
    const stop=u+off*min(134,c.measureText(txt).width/2+10);
    c.beginPath();c.moveTo(stop,v);c.lineTo((a+stop)/2,v);c.lineTo(a,b);
    c.strokeStyle=gold;c.lineWidth=1.6;c.stroke();c.fillStyle=gold;c.fillRect(a-4,b-4,8,8);
  }
}
orbit.onpointerdown=e=>{orbit.setPointerCapture(e.pointerId);grab=[e.clientX,e.clientY,az,tilt]};
orbit.onlostpointercapture=()=>grab=null;
orbit.onpointermove=e=>{
  if(!grab)return;
  az=grab[2]+(e.clientX-grab[0])*6/orbit.offsetWidth;
  tilt=max(.03,min(1.12,grab[3]+(e.clientY-grab[1])*2/orbit.offsetWidth));
  drawSet();
};
orbit.onkeydown=e=>{
  if(!e.key.startsWith('Arrow'))return;
  e.preventDefault();
  az+=(e.key==='ArrowRight')*.14-(e.key==='ArrowLeft')*.14;
  tilt=max(.03,min(1.12,tilt+(e.key==='ArrowUp')*.07-(e.key==='ArrowDown')*.07));drawSet()
};
new ResizeObserver(drawSet).observe(orbit);
init();
