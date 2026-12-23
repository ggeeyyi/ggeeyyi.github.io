'use strict';
// Each WebP holds a small rectangle of consecutive exposures. Keep the original
// frame numbers throughout, even for cropped views and partial final sheets.
window.ApolloFrames = (() => {
 const sets = {
  sight:[3988,4034,1280,720,3,2],
  light:[4331,4356,960,540,3,3],
  'light-z':[4331,4356,1024,576,3,3],
  land:[4798,4946,960,540,3,3],
  dust:[4901,4996,896,504,3,3],
  'dust-z':[4901,4996,544,306,4,4]
 };
 const cache=new Map(), targets=new WeakMap();
 const small=matchMedia('(max-width:760px)').matches || (navigator.deviceMemory||8)<5;
 const softLimit=(small?68:123)*1024*1024;
 const trim=()=>{
   let total=0;
   for(const [id,row] of [...cache.entries()].reverse()){
     if(!row.img)continue;
     total+=row.img.naturalWidth*row.img.naturalHeight*4;
     if(total>softLimit)cache.delete(id);
   }
 };
 const waiting=[];
 let processing=0;
 function advance(){
   while(processing<3 && waiting.length){
     const row=waiting.shift();
     if(row.stillNeeded && !row.stillNeeded() && !row.hot){
       cache.delete(row.src);row.finish(null);continue;
     }
     processing++;
     const im=new Image();im.decoding='async';
     if(!row.hot)im.fetchPriority='low';
     im.src=row.src;
     const loaded=typeof im.decode==='function'? im.decode() : new Promise((ok,no)=>{im.onload=ok;im.onerror=no});
     loaded.then(()=>{
       row.img=im;row.finish(im);
     },()=>{cache.delete(row.src);row.finish(null)}).finally(()=>{processing--;trim();advance()});
   }
 }
 function get(src,hot=false,stillNeeded){
   let row=cache.get(src);
   if(row){
     cache.delete(src);cache.set(src,row);
     if(hot && !row.img){
       const i=waiting.indexOf(row);
       if(i>=0){waiting.splice(i,1);waiting.unshift(row)}
       row.hot=true;row.stillNeeded=stillNeeded;
     }
     return row.promise;
   }
   row={src,hot,stillNeeded};
   row.promise=new Promise(done=>{row.finish=done});
   cache.set(src,row);
   if(hot)waiting.unshift(row);else waiting.push(row);
   advance();return row.promise;
 }
 function create(key,canvas){
   const [first,last,w,h,columns,rows]=sets[key],count=rows*columns;
   const clamp=n=>Math.max(first,Math.min(last,Math.round(n)));
   const id=n=>Math.floor((clamp(n)-first)/count);
   const src=i=>'assets/study/'+key+'-'+String(i).padStart(2,'0')+'.webp';
   const max=id(last);
   const ctx=canvas.getContext('2d',{alpha:false});
   let prev=-1,dir=1;
   const fit=()=>{
     if(canvas.width!==w)canvas.width=w;
     if(canvas.height!==h)canvas.height=h;
   };
   if(!targets.has(canvas))fit();
   function preload(n){return get(src(id(n))).then(Boolean)}
   function ready(n){return !!cache.get(src(id(n)))?.img}
   // Bring sheets into the browser's own cache without keeping decoded pixels.
   function prime(a,b){
     if(navigator.connection?.saveData)return;
     for(let i=id(a);i<=id(b);i++){const im=new Image();im.fetchPriority='low';im.src=src(i)}
   }
   async function show(n){
     const f=clamp(n),chunk=id(f),addr=src(chunk),ticket={f,key};
     if(prev>=0&&f!==prev)dir=Math.sign(f-prev);
     prev=f;targets.set(canvas,ticket);
     let im=cache.get(addr)?.img;
     if(!im)im=await get(addr,true,()=>targets.get(canvas)===ticket);
     else {const row=cache.get(addr);cache.delete(addr);cache.set(addr,row)}
     if(!im || targets.get(canvas)!==ticket)return false;
     fit();
     const j=(f-first)%count;
     ctx.drawImage(im,(j%columns)*w,Math.floor(j/columns)*h,w,h,0,0,w,h);
     canvas.dataset.frame=String(f);canvas.dataset.series=key;
     const next=chunk+dir;
     if(next>=0&&next<=max&&!navigator.connection?.saveData&&!document.hidden){
       const ahead=src(next);
       if(!cache.has(ahead))get(ahead,false,()=>Math.abs(chunk-id(prev))<=1 && canvas.dataset.series===key);
     }
     return true;
   }
   return {show,preload,ready,prime};
 }
 return {create};
})();
