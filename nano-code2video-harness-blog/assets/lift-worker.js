/* Inflating and unpacking for the launch player, away from the page's
   main thread. Where a page cannot start a worker, it loads this same
   file as an ordinary script and runs the jobs itself. */
(()=>{
 'use strict';
 async function inflate(buffer){
  const h=new Uint8Array(buffer);
  if(h[0]!==31||h[1]!==139)return buffer;
  return new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 }
 // A vertex must be present as soon as ANY corner of any incident face
 // or line starts moving. Earlier, all its fragments are fully transparent.
 // Precompute this conservative bound once, never during a camera gesture.
 function firstUse(count,faces,indices,time){
  const first=new Uint8Array(count);
  for(let i=0;i<count;i++)first[i]=time[i*8];
  const end=3*faces;
  for(let i=0;i<end;i+=3){
   const a=indices[i],b=indices[i+1],c=indices[i+2];
   const t=Math.min(time[a*8],time[b*8],time[c*8]);
   first[a]=Math.min(first[a],t);first[b]=Math.min(first[b],t);first[c]=Math.min(first[c],t)
  }
  for(let i=end;i<indices.length;i+=2){
   const a=indices[i],b=indices[i+1];
   first[a]=Math.min(first[a],time[b*8]);first[b]=Math.min(first[b],time[a*8])
  }
  return first
 }
 const jobs={
  async inflate(buffer){const a=await inflate(buffer);return [a,[a]]},
  // Geometry and motion of one part, ready for upload. Positions keep their
  // original 16 bits. The fourth component fills the vertex up to whole
  // words, which every GPU reads directly: a particle's diameter, or the
  // moment at which a mesh vertex is first needed.
  async part(points,discrete,[az,el],packed,moves){
   const [geometry,motion]=await Promise.all([inflate(packed),inflate(moves)]);
   const [count,faces=0,edges=0]=new Uint32Array(geometry,0,points?1:3);
   const off=points?4:12,bytes=count*(points?12:6),pad=bytes%4;
   if(!count||geometry.byteLength!==off+bytes+pad+(points?0:12*faces+8*edges))throw Error('Invalid model');
   if(motion.byteLength!==count*8)throw Error('Invalid part motion');
   const xyz=new Int16Array(geometry,off,bytes/2),time=new Uint8Array(motion);
   const indices=points?null:new Uint32Array(geometry.slice(off+bytes+pad));
   const first=discrete&&!points?firstUse(count,faces,indices,time):null;
   // Fit the resting pose once. Orbiting never changes the zoom.
   const rad=Math.PI/180,a=az*rad,e=el*rad,c=Math.cos(a),s=Math.sin(a),d=Math.cos(e),b=Math.sin(e);
   const from=points?6:3,to=points?6:4,vertices=new Int16Array(count*to);
   let xMax=0,yMax=0;
   for(let i=0,j=0,n=0;i<count;i++,j+=from,n+=to){
    const x=xyz[j],y=xyz[j+1],z=xyz[j+2],t=c*x+s*y,k=4.9/(4.9*32767-d*t-b*z);
    xMax=Math.max(xMax,Math.abs(k*(c*y-s*x)));yMax=Math.max(yMax,Math.abs(k*(d*z-b*t)));
    vertices[n]=x;vertices[n+1]=y;vertices[n+2]=z;
    if(points){vertices[n+3]=xyz[j+5];vertices[n+4]=xyz[j+3];vertices[n+5]=xyz[j+4]}
    // Rounded down, so that a vertex can only be early, never late.
    else if(first)vertices[n+3]=Math.floor(first[i]*32767/255)
   }
   return [{points,count,faces,vertices,indices,motion:time,xMax,yMax},
    [vertices.buffer,motion,...(indices?[indices.buffer]:[])]]
  }
 };
 if(typeof document==='undefined'){
  self.onmessage=async({data:{n,job,args}})=>{
   try{const [result,moved]=await jobs[job](...args);self.postMessage({n,result},moved)}
   catch(e){self.postMessage({n,error:String(e?.message||e)})}
  };
  self.postMessage({})
 }else window.launchJobs=jobs
})();
