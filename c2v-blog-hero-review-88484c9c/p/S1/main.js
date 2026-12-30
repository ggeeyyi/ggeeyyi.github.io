const SITE = '/nano-code2video-harness-blog/';
const W=1200, H=675, END=28, FPS=24, N=14;
const $=s=>document.querySelector(s), canvas=$('canvas'), ctx=canvas.getContext('2d',{alpha:false});
const query=new URLSearchParams(location.search), zh=query.get('lang')==='zh';
const L=(en,cn)=>zh?cn:en;
document.documentElement.lang=L('en','zh-Hans');
document.title=L('Apollo 11 · Building the launch shot','阿波罗 11 号 · 搭建发射镜头');
const ice='#94d5ff', paper='#faf9f6', ash='#becbda', gold='#ffca85', green='#aff884', ink='#080f18';
const sans='"DM Sans",system-ui,sans-serif', serif='"Source Serif",Georgia,serif', mono='"Geist Mono",monospace';
const shots=[
  [0, 'One AI agent plans five scenes.', '总导演智能体把任务书拆成五场戏。'],
  [2.04, 'Software sends each lead a scene brief.', '程序把每场戏的任务书交给对应的场景导演。'],
  [4.83, 'The leads split the work among 62 builder agents.', '五位场景导演将任务拆分，交给 62 位搭建智能体。'],
  [8.15, 'The last of the 14 finished 57m 18s after the first began.', '升空组从第一位开工到最后一位收工，共 57 分 18 秒。'],
  [12.05, 'This opening shot is one of five in the Liftoff scene.', '这是开场镜头，升空这场戏共含 5 个镜头。'],
  [15.95, 'Four agents frame the same instant.', '四位智能体为同一瞬间提出四种取景方案。'],
  [19.95, 'The judges vote on pairs of anonymous images.', '评审智能体每次对比两张匿名画面，投票选出一张。'],
  [25.15, 'The wider view fits both plumes.', '取景更宽，两侧蒸汽云都能完整入画。']
];
const scenes=L(['Pad 39A','Ignition','Liftoff','Ascent','Separation'],['发射台','点火','升空','爬升','级间分离']);
const counts=[12,14,14,11,11], lens=[77,76,73,56];
// lift.js intervals, relative seconds including retries.
const intervals=[[0,3095.28],[.29,3241.55],[6.31,3222.63],[6.56,3012.2],[7.2,3190.77],[8.85,3227.49],[10.1,3437.64],[23.84,3314.05],[25.56,3209.76],[34.06,3213.06],[34.67,3202.44],[7.84,3236.72],[35.4,3206.07],[36.16,3221.32]];
const together=Math.max(...intervals.map(d=>d[0])), apart=Math.min(...intervals.map(d=>d[1])), last=Math.max(...intervals.map(d=>d[1]));
const span=Math.round(apart-together);
const overlap=L(Math.floor(span/60)+'m '+span%60+'s',Math.floor(span/60)+' 分 '+span%60+' 秒');
// The same left-to-right ordering is used for the row, the intervals and the pin flight.
// Original prologueParts anchors, dock, optional label and alignment.
const pins=[
  [12,.195,.41,210,325,'South plume','南侧蒸汽','center'],
  [1,.335,.905,329,573],
  [10,.454,.751,441,532],
  [9,.4714,.684,469,454,'Exhaust','尾焰','right'],
  [7,.454,.558,481,335],
  [14,.4565,.4955,504,274],
  [6,.47,.372,437,163,'Saturn V','土星五号','right'],
  [8,.4665,.582,532,392],
  [2,.523,.835,739,578],
  [5,.54,.448,753,291],
  [4,.526,.366,741,216],
  [3,.521,.575,804,361,'Tower steel','塔架钢构','left'],
  [11,.5435,.6,753,443],
  [13,.811,.60,1002,444,'North plume','北侧蒸汽','center']
].map(([id,u,v,dx,dy,en,cn,align])=>{
  // Align the crown and arm to the visible steel in steam pass 0 at frame 60.
  const [x,y]=id===4?[.539,.407]:id===5?[.526,.472]:[12,13,1].includes(id)?[u,v-.034]:[6,7,8,14].includes(id)?[u+.027,.16+(v-.158)*.804]:
    id===9?[u+.026,.505+(v-.585)*1.55]:[u+.016,v-.024];
  return {id,x:x*W,y:y*H,dx,dy,name:L(en,cn),align};
});
const art={}, load=[];
const fontSheet=document.createElement('link');
fontSheet.rel='stylesheet';
fontSheet.href=SITE+'assets/fonts.css';
load.push(new Promise(resolve=>{fontSheet.onload=fontSheet.onerror=resolve}).then(()=>
  Promise.allSettled([sans,mono,'italic'].map(f=>document.fonts.load(f==='italic'?'italic 500 42px '+serif:'600 40px '+f)))));
document.head.append(fontSheet);
const stills=['early1','take2','take3','take4','take5'];
for(const key of [...stills,'reframe2','cam0','cam1','cam2','cam3']){
  const img=art[key]=new Image();
  img.src=SITE+'assets/lift/'+key+'.webp';
  load.push(img.decode());
}

let small, time=0;
const mix=(a,b,p)=>a+(b-a)*p, clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>x*x*(3-2*x), ease=(t,a,b)=>smooth(clamp((t-a)/(b-a))), e=(a,b)=>ease(time,a,b);
const rect=(a,b,p)=>a.map((v,i)=>mix(v,b[i],p));
const full=[0,0,W,H];
function alpha(a,draw){
  if(a<=0)return;
  ctx.save();ctx.globalAlpha*=a;draw();ctx.restore();
}
function fill(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function stroke(x,y,w,h,c,l=2){ctx.strokeStyle=c;ctx.lineWidth=l;ctx.strokeRect(x,y,w,h)}
function path(c,l,...pts){
  ctx.beginPath();ctx.moveTo(pts[0],pts[1]);
  for(let i=2;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1]);
  ctx.strokeStyle=c;ctx.lineWidth=l;ctx.stroke();
}
function gradient(x,y,u,v,stops){
  const g=ctx.createLinearGradient(x,y,u,v);
  stops.forEach(([a,c])=>g.addColorStop(a,c));return g;
}
function dot(x,y,r,c=ice,border=0){
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();
  if(border){ctx.lineWidth=border;ctx.strokeStyle='#061321';ctx.stroke()}
}
function text(str,x,y,size,c=paper,weight=550,align='left',f=sans){
  size=Math.max(size,small?37:21);
  ctx.font=(f===serif?'italic ':'')+weight+' '+size+'px '+f;
  ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=c;
  ctx.letterSpacing=zh?'0px':f===sans?(-size*.025)+'px':'0px';
  ctx.fillText(str,x,y);
  return ctx.measureText(str).width;
}
function image(key,r){
  ctx.drawImage(art[key],...r);
}
function clip(r,fn){
  ctx.save();ctx.beginPath();ctx.rect(...r);ctx.clip();fn();ctx.restore();
}
function corner(x,y,w,h,c,len=18,l=3){
  for(const i of [0,1])for(const j of [0,1]){
    const a=x+w*i,b=y+h*j;
    path(c,l,a+len*(1-2*i),b,a,b,a,b+len*(1-2*j));
  }
}
const night=gradient(0,0,0,H,[[0,'#111e2d'],[.5,'#0d1723'],[1,'#080e17']]);
const shadow=gradient(0,0,0,150,[[0,'#02080fee'],[.62,'#040b1455'],[1,'#040b1400']]);
function arrow(x,y,p){
  alpha(p,()=>{
    const u=x+mix(10,54,p);
    path('#97a9bd',3,x,y,u,y);
    path('#97a9bd',3,u-12,y-12,u,y,u-12,y+12);
  });
}
function role(i,x,y,p=0){
  const size=mix(small?44:41,85,p),c=i===2?ice:paper;
  const num=text([1,5,62][i],x,y-2,mix(62,108,p),c,700);
  text(L(['Showrunner','Scene Leads','Builders'],['总导演','场景导演','搭建智能体'])[i],x+num+mix(11,20,p),y+2,size,c,570);
}
const row=i=>164+85*i;
const bx=j=>403+49*j+12*Math.floor(j/5);
const radius=20;
const focusText=L('Liftoff: 14 of 62','62 位中，14 位负责升空');
function matrix(){
  const spread=e(1.11,2.02), dispatch=e(3.12,3.65), focus=e(5.56,6.15), leave=e(8.04,8.44);
  if(spread<1){
    const zoom=1.25+.05*e(0,2.2);
    image('reframe2',[W*(.735-.49*zoom),-53,W*zoom,H*zoom]);
    fill(...full,gradient(0,0,W,0,[[0,'#060e18'],[.128,'#060e18'],[.37,'#061321bd'],[.78,'#07152408'],[1,'#0715242a']]));
    fill(...full,gradient(0,250,0,H,[[0,'#070f1900'],[1,'#070f19ff']]));
    alpha(spread,()=>fill(...full,night));
  }
  alpha(1-leave,()=>{
    const rise=e(.93,1.73);
    const x=mix(121,44,rise),y=mix(223,64,rise);
    role(0,x,y,1-rise);
    alpha(1-rise,()=>dot(x-56,y,23));
    arrow(zh?276:348,64,e(1.53,1.93));
    alpha(e(1.76,2.08),()=>role(1,zh?411:448,64));
    arrow(zh?718:788,64,e(3.62,4.75));
    alpha(e(4.77,5.13),()=>role(2,zh?842:898,64));
    alpha(spread,()=>fill(42,116,1116,1.5,'#43505d'));
    alpha(focus,()=>{
      const w=1140;
      fill(30,row(2)-42,w,84,'#ffbd660d');
      stroke(30,row(2)-42,w,84,gold,2.7);
      corner(30,row(2)-42,w,84,gold,32-12*focus,5);
    });
    for(let i=0;i<5;i++){
      const y=row(i),inset=e(.03+.078*i,.69+.078*i);
      const turn=e(1.04,1.64),fold=e(1.55,2.04);
      const box=rect([mix(45+i*224,321,fold),mix(418,y-36,turn),mix(211,224,fold),mix(119,72,turn)],
        [45,y-34,121,68],dispatch);
      const col=i===2&&focus>.4?gold:paper;
      alpha(.96,()=>{
        clip(box,()=>{
          const r=box.slice();r[3]=r[2]*H/W;
          r[1]+=box[3]*(1-inset)-(r[3]-box[3])*.45;image(stills[i],r);
        });
        if(!turn)fill(box[0],box[1]+box[3]*(1-inset),box[2],2,ice);
      });
      const appear=e(1.87+i*.02,2.11+i*.02);
      alpha(appear,()=>{
        text(scenes[i],mix(666,185,dispatch),y,mix(47,small?37:34,dispatch),col,530);
        alpha(1-e(3.33,3.68),()=>dot(mix(606,146,dispatch),y,radius*(1-e(3.38,3.69))));
      });
      for(let j=0;j<counts[i];j++){
        if(i===2&&time>=8.04)continue;
        const at=3.62+.055*j+.045*Math.floor(j/5);
        const p=e(at,at+.34);
        alpha(p,()=>dot(bx(j)-17*(1-p),y,radius*(.68+.32*p),ice));
      }
      alpha(e(4.76,5.06),()=>text(counts[i],1127,y,42,col,640,'center',mono));
    }
    alpha(spread,()=>fill(42,554,1116,1.5,'#43505d'));
    alpha(e(1.85,2.1)*(1-e(3.75,4.03)),()=>text(L('One brief per lead','每位场景导演一份任务书'),600,611,43,ash,480,'center',serif));
    const leg=e(4.04,4.39);
    alpha(leg,()=>text(L('One dot = one builder agent','每个点代表一位搭建智能体'),1157,612,small?37:33,ash,490,'right'));
  });
}
const film=document.createElement('video');
film.muted=true;film.playsInline=true;film.preload='auto';
film.src=SITE+'assets/lift/steam.mp4';
const filmStart=10.35, held=60/FPS;
const movieTime=()=>Math.min(held,Math.max(0,time-filmStart));
const frameAt=()=>Math.floor(movieTime()*FPS+1e-6);
function seekFilm(){
  if(time<8.1||time>=16.8)return Promise.resolve();
  const goal=(frameAt()+.25)/FPS;
  if(film.readyState>=2&&!film.seeking&&Math.abs(film.currentTime-goal)<.001)return Promise.resolve();
  return new Promise(resolve=>{
    const seek=()=>{
      film.addEventListener('seeked',resolve,{once:true});
      film.currentTime=goal;
    };
    if(film.readyState)seek();else film.addEventListener('loadedmetadata',seek,{once:true});
  });
}
// Move the tip horizontally to the proposal's axis as the new exposure wipes in.
const wipe=()=>e(15.85,16.28),shift=(.497-.470)*W;
function plate(){
  const dest=[-shift*wipe(),0,W,H];
  if(film.readyState>=2){
    ctx.drawImage(film,0,0,film.videoWidth/2,film.videoHeight/2,...dest);
  }else image('take3',dest);
}
const chartX=j=>486+50*j;
const chartY=s=>572-s/last*425;
function work(){
  const enter=e(8.26,8.99), reveal=e(11.36,12.88), clear=e(11.83,12.25);
  const now=e(8.99,10.56)*last;
  const start=chartY(together),end=chartY(apart);
  if(time>=8.12)alpha(e(8.12,9.3)*.22+reveal*.78,plate);
  alpha(e(8.64,9.02)*(1-clear),()=>{
    text(L('5 shots','5 个镜头'),1151,66,42,paper,520,'right');
    fill(42,116,1116,1.6,'#677481');
    const left=413;
    for(let i=0;i<N;i++){
      const [a,b]=intervals[pins[i].id-1],x=chartX(i);
      const top=chartY(b),bottom=chartY(a),head=chartY(Math.max(a,Math.min(b,now)));
      fill(x-9,top,18,bottom-top,'#d1edff23');
      fill(x-9,head,18,bottom-head,'#8ed2ff84');
      const high=Math.max(end,head);
      if(high<start)fill(x-9,high,18,start-high,'#8ed2ffb5');
    }
    const ceiling=chartY(Math.min(apart,now));
    path(gold,3,left+25,start,left,start,left,ceiling,left+25,ceiling);
    for(const y of [start,ceiling])path('#ffca8580',1.6,left+30,y,1157,y);
    alpha(e(9.21,9.72),()=>{
      text(L('All 14 worked','14 位智能体'),48,305,45,paper,550);
      text(L('in parallel for','并行工作了'),48,360,45,paper,550);
      text(overlap,45,444,zh?52:72,gold,650);
    });
  });
  alpha(e(5.57,6.12)*(1-clear),()=>{
    text(focusText,44,mix(611,66,e(8.4,9.02)),mix(zh?40:45,50,enter),gold,620);
  });
  if(time<8.04)return;
  const mark=e(12.7,13.26), leave=e(15.55,15.95);
  alpha(e(12.25,12.73)*(1-leave),()=>{
    fill(...full,shadow);
    text(L('14 contributions, 1 shot','14 份成果，1 个镜头'),600,60,54,paper,590,'center');
  });
  const points=pins.map(({id,x,y,dx,dy,align,name},i)=>{
    const [a,b]=intervals[id-1];
    const fromX=mix(bx(i),chartX(i),enter),fromY=mix(334,chartY(Math.min(b,Math.max(a,now))),enter);
    const delay=Math.abs(i-6.5)*.017;
    const arrive=e(12.05+delay,12.94+delay);
    const u=mix(fromX,dx,arrive),v=mix(fromY,dy,arrive)+Math.sin(Math.PI*arrive)*(i-7)*12;
    const line=e(12.81+delay,13.29+delay);
    alpha(line*(1-leave),()=>{
      const tx=mix(u,x,line),ty=mix(v,y,line);
      path('#041322a0',6,u,v,tx,ty);
      path('#deefff',2.8,u,v,tx,ty);
      fill(tx-3,ty-3,6,6,paper);
    });
    alpha(mark*(1-leave),()=>{
      if(!name)return;
      const tx=dx+(align==='left'?35:align==='right'?-35:0),ty=dy+(align==='center'?49:0);
      const cx=tx+(align==='left'?94:align==='right'?-94:0);
      ctx.translate(cx,ty);ctx.scale(1,.42);
      const g=ctx.createRadialGradient(0,0,0,0,0,205);
      g.addColorStop(0,'#041322ad');g.addColorStop(1,'#05152500');
      fill(-205,-205,410,410,g);ctx.scale(1,1/.42);
      ctx.shadowColor='#030811';ctx.shadowBlur=5;ctx.shadowOffsetY=1;
      text(name,tx-cx,0,42,paper,650,align);
    });
    return [u,v];
  });
  alpha(1-leave,()=>{
    for(const [x,y] of points)dot(x,y,mix(radius,16,mark),ice,mark*3.5);
  });
}
const tile=i=>[603*(i%2),340.5*Math.floor(i/2),597,334.5];
function proposals(){
  if(time<16.28){
    const p=wipe();
    clip([W*(1-p),0,W*p,H],()=>image('cam0',[shift*(1-p),0,W,H]));
    return;
  }
  const split=e(16.28,16.97), gap=6*split;
  const hide=e(19.59,20.04), pair=e(19.99,20.71);
  const info=e(16.7,17.09)*(1-hide);
  for(const i of [1,2,3,0]){
    const half=tile(i), right=i%2, below=i>1;
    const w=right?half[2]*split:mix(W,half[2],split);
    const h=below?half[3]*split:mix(H,half[3],split);
    const pane=[right?W-w:0,below?H-h:0,w,h];
    const main=i===0||i===3;
    const r=main?rect(pane,panel(i===3),pair):pane;
    const [x,y]=r;
    if(!w||!h)continue;
    alpha(main?1:1-e(19.99,20.45),()=>{
      // Each new view opens at its own rocket, without distorting the aspect ratio.
      if(i&&split<1){
        const axis=[0,.447,.520,.488][i];
        const mag=Math.max(1,w/half[2],h/half[3]), sw=half[2]*mag,sh=half[3]*mag;
        clip(r,()=>image('cam'+i,[x-(sw-w)*axis,y-(sh-h)*.36,sw,sh]));
      }else image('cam'+i,r);
      alpha(info,()=>{
        fill(x,y,w,105,gradient(0,y,0,y+105,[[0,'#020912f0'],[.6,'#09121c9c'],[1,'#09132100']]));
        dot(x+36,y+36,16,ice);
        const agent=i?L('Camera agent '+i,'摄影智能体 '+i):L('Scene lead','场景导演');
        text(agent,x+68,y+36,small?38:34,paper,570);
        text(lens[i]+L(' mm',' 毫米'),x+w-20,y+36,small?37:31,paper,530,'right',mono);
      });
    });
  }
  if(gap&&split<1){
    fill(W-603*split,0,gap,H,ink);
    fill(0,H-340.5*split,W,gap,ink);
  }
}
function check(x,y,s,c){
  path('#08141fc2',s*.31,x-s*.83,y,x-s*.2,y+s*.61,x+s*.86,y-s*.63);
  path(c,s*.2,x-s*.83,y,x-s*.2,y+s*.61,x+s*.86,y-s*.63);
}
const panel=(right)=>[right?609:22,155,569,320];
function blind(){
  const intro=e(20.34,20.75), finish=e(25.06,25.83);
  const turn=1.42;
  const trial=i=>20.54+i*turn;
  alpha(intro*(1-e(25.04,25.36)),()=>{
    text(L('AI judges vote','智能体盲选'),34,73,52,paper,620);
    text(L('Names hidden, pictures side by side','隐去署名，并排看图'),1165,74,small?39:36,ash,500,'right');
    for(let i=0;i<3;i++){
      const x=85+365*i,y=542;
      const start=trial(i),stamp=e(start+.69,start+.98);
      const current=e(start,start+.25)*(1-stamp);
      alpha(current,()=>corner(x-11,y-11,322+22,111,gold,21,4));
      for(let j=0;j<2;j++){
        const cell=[x+165*j,y,157,88];
        alpha(.27+.73*(current+stamp),()=>image('cam'+(j?3:i),cell));
        alpha(stamp,()=>{
          if(!j)fill(...cell,'#06101e88');
          stroke(...cell,j?green:'#718091',j?4:2);
          if(j)check(cell[0]+126,y+61,19,green);
        });
      }
    }
  });
  if(time<20.71)return;
  const i=Math.min(2,Math.max(0,Math.floor((time-trial(0))/turn)));
  const age=time-trial(i), change=i?ease(age,0,.38):1;
  const select=ease(age,.62,.88)*(i===2?1:1-ease(age,1.21,1.41));
  alpha(1-finish,()=>{
    const [x,y,w,h]=panel(false);
    clip(panel(false),()=>{
      if(i&&change<1) image('cam'+(i-1),[x-(w+16)*change,y,w,h]);
      image('cam'+i,[x+(w+16)*(1-change),y,w,h]);
      alpha(select,()=>fill(x,y,w,h,'#0309114b'));
    });
    alpha(select,()=>stroke(x,y,w,h,'#7a8794',4));
  });
  const r=rect(panel(true),full,finish);
  image('cam3',r);
  alpha(select*(1-e(25.06,25.38)),()=>{
    stroke(...r,green,6);
    check(1123,423,33,green);
  });
  alpha(e(25.4,25.83),()=>{
    fill(...full,gradient(0,0,0,193,[[0,'#040912eb'],[.58,'#040b1577'],[1,'#040b1500']]));
    check(65,74,26,green);
    const w=text(L('Camera 3','3 号机位'),111,74,52,green,700);
    text(L('wins all three matchups','三场对比全部胜出'),111+w+15,74,52,paper,570);
    text(L('56 mm','56 毫米'),1157,74,40,paper,550,'right',mono);
    corner(27,129,W-54,H-156,green,38,4);
  });
}
function draw(){
  const scale=canvas.width/W;
  ctx.setTransform(scale,0,0,canvas.height/H,0,0);
  ctx.lineCap='round';ctx.lineJoin='round';
  fill(...full,night);
  if(time<8.94)matrix();
  if(time>=5.4&&time<16.28)work();
  if(time>=15.85&&time<20.71)proposals();
  if(time>=19.95)blind();
  const cue=shots.findLast(d=>time>=d[0])[zh?2:1];
  if($('#caption').textContent!==cue){
    $('#caption').textContent=cue;
    canvas.setAttribute('aria-label',cue);
  }
  slider.value=time;
  slider.style.setProperty('--at',100*time/END+'%');
  $('output').textContent='0:'+String(Math.floor(time)).padStart(2,'0')+' / 0:'+END;
}
const slider=$('input'),button=$('button');
slider.max=END;
slider.setAttribute('aria-label',L('Seek','播放进度'));
let playing=false, raf, origin, active=false, request=0;
window.__ready=false;
window.__clock=()=>time;
function setButton(){
  const replay=time===END;
  button.title=playing?L('Pause','暂停'):replay?L('Replay','重播'):L('Play','播放');
  button.setAttribute('aria-label',button.title);
  $('path').setAttribute('d',playing?'M5 4h5v16H5zm9 0h5v16h-5z':replay?'M12 5v-4l-6 5.5L12 12V8a5.5 5.5 0 1 1-5.4 6.5H3.5A8.5 8.5 0 1 0 12 5':'M6 3l15 9-15 9z');
}
function pause(){
  playing=false;
  cancelAnimationFrame(raf);
  film.pause();setButton();
}
async function freeze(sec){
  const n=++request;
  time=Math.max(0,Math.min(END,sec));pause();
  window.__ready=false;
  if(!active)return;
  await seekFilm();
  if(n===request){draw();window.__ready=true}
}
function tick(stamp){
  time=Math.max(0,Math.min(END,(stamp-origin)/1000));
  if(time>=filmStart&&time<filmStart+held){
    if(film.paused)film.play().catch(()=>{});
    if(!film.seeking&&Math.abs(movieTime()-film.currentTime)>.07)film.currentTime=movieTime();
  }else if(time>=filmStart+held&&time<16.28&&film.paused&&film.currentTime<held&&!film.seeking){
    film.currentTime=held+.01;
  }
  draw();
  if(time===END)pause();else raf=requestAnimationFrame(tick);
}
function toggle(){
  if(!active)return;
  if(playing){freeze(time);return}
  request++;
  if(time===END)time=0;
  if(time<filmStart&&film.currentTime>.04)film.currentTime=0;
  playing=true;setButton();
  window.__ready=true;
  origin=performance.now()-time*1000;
  raf=requestAnimationFrame(tick);
}
button.onclick=canvas.onclick=toggle;
slider.oninput=()=>freeze(Number(slider.value));
window.addEventListener('keydown',event=>{
  if(event.key===' '&&event.target!==button){event.preventDefault();toggle()}
  if(event.target!==slider&&['ArrowLeft','ArrowRight'].includes(event.key)){
    event.preventDefault();freeze(time+(event.key==='ArrowRight'?1:-1));
  }
});
function resize(){
  const width=canvas.getBoundingClientRect().width;
  small=width<665;
  canvas.width=Math.round(width*Math.min(2,devicePixelRatio));
  canvas.height=Math.round(canvas.width*H/W);
  if(active)draw();
}
new ResizeObserver(resize).observe($('#stage'));
Promise.all(load).then(async()=>{
  resize();active=true;
  if(query.has('t'))await freeze(Number(query.get('t'))||0);
  else {draw();toggle()}
});
