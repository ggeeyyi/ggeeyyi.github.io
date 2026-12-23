(()=>{
 const {path,corridor,takeoff,landing}={"corridor":[[624,-65.07,279.79,-64.8,329.67,-64.69,304.58],[625,-50.43,275.38,-50.52,325.57,-50.22,300.34],[626,-36.11,271.19,-36.54,321.62,-36.04,296.26],[627,-22.04,267.15,-22.81,317.86,-22.21,292.4],[628,-8.27,263.3,-9.38,314.28,-8.58,288.64],[629,5.25,259.58,3.79,310.84,4.74,285.1],[630,18.55,256.05,16.73,307.54,17.86,281.67],[631,31.57,252.66,29.46,304.39,30.73,278.42],[632,44.42,249.41,41.94,301.37,43.4,275.31],[633,57.02,246.35,54.21,298.54,55.82,272.34],[634,69.43,243.38,66.3,295.8,68.05,269.47],[635,81.64,240.55,78.19,293.16,80.11,266.77],[636,93.64,237.9,89.87,290.7,91.95,264.18],[637,105.5,235.3,101.41,288.34,103.62,261.72],[638,117.15,232.88,112.76,286.07,115.14,259.39],[639,128.66,230.56,123.95,283.93,126.51,257.16],[640,140.01,228.37,134.99,281.93,137.69,255.07],[641,151.22,226.28,145.9,279.99,148.72,253.07],[642,162.27,224.33,156.64,278.22,159.65,251.17],[643,173.18,222.46,167.29,276.5,170.38,249.4],[644,183.99,220.69,177.76,274.87,181.02,247.72],[645,194.61,219.06,188.11,273.38,191.51,246.14],[646,205.16,217.51,198.33,271.98,201.9,244.65],[647,215.58,216.06,208.45,270.68,212.14,243.29],[648,225.86,214.71,218.46,269.46,222.29,242.02],[649,236.03,213.44,228.34,268.34,232.3,240.81],[650,246.1,212.31,238.13,267.27,242.25,239.73],[651,256.08,211.22,247.81,266.32,252.06,238.74],[652,265.92,210.27,257.39,265.47,261.78,237.8],[653,275.7,209.37,266.89,264.67,271.39,236.99],[654,285.39,208.6,276.28,264.0,280.92,236.23],[655,294.98,207.89,285.59,263.39,290.34,235.6],[656,304.47,207.3,294.8,262.86,299.72,235.02],[657,313.88,206.76,303.96,262.42,309.0,234.53],[658,323.19,206.31,312.99,262.03,318.19,234.14],[659,332.45,205.96,321.97,261.73,327.3,233.79],[660,341.63,205.65,330.89,261.52,336.31,233.53],[661,350.74,205.47,339.72,261.39,345.31,233.36],[662,359.73,205.34,348.47,261.32,354.17,233.28],[663,368.71,205.3,357.17,261.34,363.0,233.25],[664,377.6,205.35,365.82,261.4,371.77,233.3],[665,386.41,205.45,374.38,261.56,380.45,233.45],[666,395.2,205.64,382.86,261.76,389.09,233.65],[667,403.91,205.92,391.33,262.05,397.64,233.93],[668,412.53,206.25,399.71,262.43,406.14,234.3],[669,421.11,206.66,408.05,262.85,414.6,234.72],[670,429.65,207.12,416.34,263.37,423.02,235.19],[671,438.13,207.72,424.55,263.93,431.39,235.79],[672,446.58,208.32,432.76,264.58,439.68,236.4],[673,454.93,209.05,440.88,265.28,447.92,237.13],[674,463.29,209.83,449.0,266.03,456.16,237.88],[675,471.56,210.65,457.04,266.87,464.32,238.71],[676,479.8,211.57,465.03,267.79,472.43,239.63],[677,488.03,212.53,473.02,268.76,480.51,240.59],[678,496.18,213.58,480.93,269.78,488.54,241.65],[679,504.28,214.72,488.8,270.88,496.57,242.75],[680,512.39,215.9,496.67,272.04,504.52,243.94],[681,520.42,217.14,504.51,273.24,512.47,245.14],[682,528.45,218.46,512.3,274.53,520.34,246.46],[683,536.4,219.87,520.05,275.87,528.21,247.84],[684,544.35,221.33,527.8,277.29,536.05,249.26],[685,552.31,222.84,535.47,278.76,543.85,250.73],[686,560.18,224.44,543.15,280.28,551.64,252.29],[687,568.06,226.08,550.83,281.85,559.4,253.93],[688,575.91,227.77,558.43,283.5,567.13,255.63],[689,583.71,229.55,566.04,285.24,574.85,257.37],[690,591.48,231.41,573.65,286.99,582.51,259.15],[691,599.25,233.33,581.22,288.83,590.2,261.03],[692,607.03,235.29,588.75,290.76,597.82,262.95],[693,614.74,237.3,596.29,292.69,605.48,264.96],[694,622.45,239.4,603.8,294.71,613.07,267.02],[695,630.16,241.59,611.31,296.78,620.67,269.13],[696,637.85,243.82,618.79,298.93,628.27,271.33],[697,645.54,246.11,626.27,301.13,635.84,273.57],[698,653.19,248.44,633.76,303.38,643.41,275.86],[699,660.82,250.85,641.22,305.68,650.95,278.24],[700,668.49,253.36,648.68,308.07,658.5,280.67],[701,676.09,255.88,656.15,310.5,666.06,283.14],[702,683.74,258.48,663.59,312.99,673.58,285.7],[703,691.36,261.17,671.04,315.56,681.12,288.27],[704,698.99,263.87,678.49,318.17,688.66,290.97],[705,706.59,266.66,685.92,320.84,696.18,293.68],[706,714.23,269.54,693.35,323.55,703.7,296.48],[707,721.85,272.47,700.84,326.36,711.23,299.36],[708,729.44,275.44,708.29,329.21,718.78,302.25],[709,737.09,278.51,715.76,332.15,726.33,305.23],[710,744.7,281.62,723.23,335.14,733.86,308.31],[711,752.37,284.78,730.68,338.17,741.44,311.38],[712,760.01,288.03,738.18,341.26,748.99,314.55],[713,767.66,291.33,745.69,344.43,756.59,317.81],[714,775.33,294.68,753.22,347.66,764.17,321.07],[715,783.01,298.12,760.76,350.93,771.76,324.43],[716,790.71,301.61,768.31,354.29,779.41,327.87],[717,798.42,305.18,775.87,357.7,787.03,331.37],[718,806.14,308.81,783.46,361.16,794.7,334.91],[719,813.93,312.49,791.09,364.71,802.39,338.5],[720,821.69,316.25,798.7,368.31,810.1,342.19],[721,829.46,320.07,806.37,371.96,817.82,345.92],[722,837.3,323.98,814.05,375.7,825.56,349.74],[723,845.15,327.94,821.79,379.49,833.36,353.62],[724,853.02,331.99,829.55,383.37,841.17,357.58],[725,860.95,336.04,837.33,387.3,849.0,361.6],[726,868.9,340.24,845.16,391.28,856.9,365.66],[727,876.87,344.48,853.01,395.35,864.81,369.82],[728,884.9,348.77,860.93,399.48,872.78,374.03],[729,892.95,353.16,868.86,403.69,880.77,378.33],[730,901.03,357.59,876.85,407.96,888.79,382.68],[731,909.2,362.12,884.87,412.32,896.87,387.12],[732,917.36,366.7,892.95,416.73,905.01,391.62],[733,925.63,371.38,901.09,421.19,913.21,396.17],[734,933.92,376.14,909.25,425.79,921.44,400.85],[735,942.23,380.96,917.52,430.39,929.73,405.54],[736,950.65,385.84,925.82,435.1,938.09,410.37],[737,959.1,390.8,934.18,439.89,946.47,415.25],[738,967.65,395.87,942.6,444.74,954.96,420.18],[739,976.24,401.02,951.1,449.68,963.48,425.21]],"path":[[0,308.63,236.17],[6.5,356.2,240.56],[16.5,430.98,250.04],[26.5,503.63,262.54],[36.5,576.86,275.61],[46.5,650.5,291.71],[56.5,724.74,310.88],[66.5,797.44,330.55],[74,854.28,345.12]],"takeoff":[[206.6,56.83],[169.44,113.66],[145.8,162.32],[144.58,203.25],[182.88,223.95],[261.2,232.0]],"landing":[[881.67,352.47],[896.2,371.87],[885.94,409.09],[862.61,442.21]]}, route=document.querySelector('#chart');
 if(!route)return;
 const at=id=>route.querySelector('#cf-'+id),time=at('time'),toggle=at('chart-play'),follow=at('fix'),map=route.querySelector('.fm-map'),sheet=route.querySelector('.fm-sheet');
 const into=(data,t)=>{
   let i=data.findIndex(p=>p[0]>=t); if(i<=0)return data[i<0?data.length-1:0].slice(1);
   let a=data[i-1],b=data[i],k=(t-a[0])/(b[0]-a[0]);return a.slice(1).map((p,n)=>p+(b[n+1]-p)*k)
 };
 const points=data=>data.map(p=>p.join(',')).join(' '),pair=path.map(a=>a.slice(1));
 // Belt of totality. Past the last plotted minute it keeps its heading and runs off the sheet.
 const [c0,c1]=corridor.slice(-2),belt=[...corridor,c1.map((v,i)=>v+(v-c0[i])*9)];
 const projected=belt.map(c=>c.slice(1,3)).concat(belt.map(c=>c.slice(3,5)).reverse());
 const line=(i,name)=>'<polyline class="'+name+'" points="'+points(belt.map(c=>c.slice(i,i+2)))+'"/>';
 at('belt').innerHTML='<polygon points="'+points(projected)+'"/>'+line(1,'limit')+line(3,'limit')+line(5,'axis')
  +corridor.filter(c=>c[0]%10===0).map(c=>'<circle r="2.1" cx="'+c[5]+'" cy="'+c[6]+'"/>').join('')
  +[[660,'11 h'],[690,'11 h 30'],[720,'12 h']].map(([t,name])=>{const [,,a,b]=into(corridor,t);return '<text x="'+(a-2)+'" y="'+(b+13)+'">'+name+'</text>'}).join('');
 // Pencil: one smooth line through every reconstructed position, with arrowheads by distance along it.
 const curve=p=>p.slice(1).reduce((d,b,i)=>{const a=p[i],z=p[i-1]||a,c=p[i+2]||b;return d+'C'+[a[0]+(b[0]-z[0])/6,a[1]+(b[1]-z[1])/6,b[0]-(c[0]-a[0])/6,b[1]-(c[1]-a[1])/6,...b]},'M'+p[0]);
 const track=at('track');track.setAttribute('d',curve([...takeoff,...pair,...landing]));
 at('heads').setAttribute('d',[105,290,480,800,975].map(l=>{
  const p=track.getPointAtLength(l),q=track.getPointAtLength(l-3),a=Math.atan2(p.y-q.y,p.x-q.x),wing=(w,r)=>(p.x+r*Math.cos(a+w))+' '+(p.y+r*Math.sin(a+w));
  return 'M'+wing(2.6,11)+'L'+p.x+' '+p.y+'L'+wing(-2.65,10)}).join(''));
 // Red pins: Gando, interception, exit, Fort-Lamy. Yellow pin: longest duration on the ground, around 11:34 UT.
 const pins=[takeoff[0],pair[0],pair.at(-1),landing.at(-1),into(corridor,694.5).slice(4)],move=([x,y])=>'<g transform="translate('+x+' '+y+')';
 at('rings').innerHTML=pins.slice(0,4).map((p,i)=>move(p)+(i===1?'':' scale(.68)')+'"><use href="#fm-ring"/></g>').join('');
 at('pins').innerHTML=pins.map((p,i)=>move(p)+'"><use href="#fm-pin-'+(i>3?'y':'r')+'"/></g>').join('');
 const Z=2.5,calm=matchMedia('(prefers-reduced-motion:reduce)');
 let playing=false,fixed=false,k=0,raf=0,last=0,value=2190,x=0,y=0;
 function draw(){
  const s=value/60,[nx,ny,mx,my,sx,sy]=into(corridor,653.5+s);[x,y]=into(path,s);
  at('chart-shadow').setAttribute('transform','translate('+sx+' '+sy+') scale('+Math.hypot(nx-mx,ny-my)/58+')');
  const [ax,ay]=into(path,Math.max(0,s-1.5)),[bx,by]=into(path,Math.min(74,s+1.5)),turn=') rotate('+Math.atan2(by-ay,bx-ax)*180/Math.PI+')';
  at('chart-jet').setAttribute('transform','translate('+x+' '+y+turn);
  at('jet-shade').setAttribute('transform','translate('+(x+4)+' '+(y+7)+turn);
  at('chart-progress').setAttribute('d','M'+points([...path.filter(a=>a[0]<s).map(p=>p.slice(1)),[x,y]]));
  const seconds=39210+Math.round(value), display=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(v=>String(v).padStart(2,'0')).join(':')+' UT';
  at('map-time').textContent=display;time.setAttribute('aria-valuetext',display);
  time.style.setProperty('--p',value/44.4+'%');
  // Follow: k runs 0 to 1. The sheet scales and slides, and never shows past its own edge.
  const e=k*k*(3-2*k),W=map.clientWidth,H=map.clientHeight,S=sheet.offsetWidth*Z,hold=(v,min)=>Math.max(min,Math.min(0,v));
  sheet.style.transform=e?'translate3d('+e*(hold(W/2-x*S/1000,W-S)-sheet.offsetLeft)+'px,'+e*hold(H/2-y*S/1000,H-S*.51)+'px,0) scale('+(1+e*(Z-1))+')':'';
 }
 function stop(){playing=false;toggle.textContent='Play'}
 function tick(now){
  const dt=last?Math.min(now-last,60):0;last=now;
  if(playing&&(value=Math.min(4440,value+dt*.18))>=4440)stop();
  k=fixed?Math.min(1,k+dt/900):Math.max(0,k-dt/900);
  time.value=value;draw();
  sheet.style.willChange=k===+fixed?'':'transform';
  raf=playing||k!==+fixed?requestAnimationFrame(tick):(last=0);
 }
 const run=()=>{if(!raf)raf=requestAnimationFrame(tick)};
 toggle.onclick=()=>{if(playing)return stop();if(value>=4440)value=0;playing=true;toggle.textContent='Pause';run()};
 time.oninput=()=>{stop();value=+time.value;draw()};
 follow.onclick=()=>{fixed=!fixed;follow.setAttribute('aria-pressed',String(fixed));if(calm.matches){k=+fixed;draw()}else run()};
 // Touch or mouse: draw the aircraft along its track. While following, pull the paper beneath it.
 const when=path.map(([t,px])=>[px,t*60]);let from=null,moved=false;
 const slide=e=>{const r=sheet.getBoundingClientRect(),u=r.width/1000;stop();value=into(when,fixed?x-(e.clientX-from)/u:(e.clientX-r.left)/u)[0];from=e.clientX;time.value=value;draw()};
 map.onpointerdown=e=>{if(!e.button){from=e.clientX;moved=false}};
 map.onpointermove=e=>{
  if(from===null||!e.buttons||!moved&&Math.abs(e.clientX-from)<5)return;
  if(!moved){moved=true;map.setPointerCapture(e.pointerId)}
  slide(e);
 };
 map.onpointerup=e=>{if(from!==null&&!moved&&!fixed)slide(e);from=null};
 map.onpointercancel=()=>{from=null};
 new IntersectionObserver(e=>{if(!e[0].isIntersecting)stop()}).observe(map);
 new ResizeObserver(draw).observe(map);draw()
})();

(() => {
 const root=document.querySelector('.edge-study');
 const seek=root.querySelector('input'), toggle=root.querySelector('#cf-edge-play'),clock=root.querySelector('output'),film=root.querySelector('img');
 const spots=[['Tail',458,1513,2],['Crown',1611,1215,5],['Shoulder',2518,1049,9],['Visor',3123,964,12],['Probe',3283,983,13]];
 const url=i=>'assets/motion/edge-'+i+'.webp';
 const layer=root.querySelector('svg'),jumps=root.querySelector('.edge-jumps');
 const refs=spots.map(([name,x,y,t])=>{
  const spot=document.createElementNS('http://www.w3.org/2000/svg','circle');
  spot.setAttribute('cx',x); spot.setAttribute('cy',y); spot.setAttribute('r',59);
  layer.append(spot);
  const btn=document.createElement('button');btn.type='button';btn.textContent=name;
  btn.onclick=()=>{stop();draw(t)};jumps.append(btn);return [spot,btn,t];
 });
 let start,raf=0,ready=false;
 const pool=[];
 function fill(){if(ready)return;ready=true;for(let n=0;n<16;n++){const img=new Image();pool.push(img);img.src=url(n)}}
 function draw(n){
   const active=spots.map(s=>s[3]).filter(t=>t<=n).length-1;
   seek.value=n; film.src=url(n);
   const val=(n<2?'−':'+')+(Math.abs(n-2)/24).toFixed(3)+' s';
   clock.textContent=val;seek.setAttribute('aria-valuetext',val+' from tail contact');
   refs.forEach(([spot,btn,cut],i)=>{
     spot.setAttribute('stroke',n<cut?'#ffcb7b':i===active?'white':'#b7c9ea66');
     spot.setAttribute('stroke-dasharray',n<cut?'none':'20 13');
     btn.setAttribute('aria-pressed',String(i===active));btn.classList.toggle('lit',n<cut);
   });
 }
 function stop(){cancelAnimationFrame(raf);raf=0;toggle.textContent='Replay'}
 function frame(now){let i=Math.max(0,Math.floor((now-start)/220));if(i>=16)return stop();if(+seek.value!==i)draw(i);raf=requestAnimationFrame(frame)}
 toggle.onclick=()=>{if(raf)return stop();fill();start=performance.now();toggle.textContent='Pause';draw(0);raf=requestAnimationFrame(frame)};
 seek.oninput=()=>{fill();stop();draw(+seek.value)};
 new IntersectionObserver(([entry])=>{if(entry.isIntersecting)fill();else stop()}).observe(root);
 draw(5);
})();
