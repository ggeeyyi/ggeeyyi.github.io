/* Prepare the element ranges for close views without blocking navigation. */
'use strict';
self.onmessage=({data:{id,m,buffer}})=>{
 const [n,faces,edges]=new Uint32Array(buffer,0,3);
 const verts=new Int16Array(buffer,12,n*3);
 const idx=new Uint32Array(buffer,12+n*6+n%2*2,faces*3+edges*2);
 const blocks=partitionMesh(id,m,verts,idx,faces);
 // Attenuate dense, subpixel edges at a distance.
 const gap=new Float32Array(n).fill(1e4);
 for(let i=faces*3;i<idx.length;i+=2){
  const u=idx[i],v=idx[i+1],j=3*u,k=3*v;
  const x=verts[j]-verts[k],y=verts[j+1]-verts[k+1],z=verts[j+2]-verts[k+2];
  const d=m.scale*Math.sqrt(x*x+y*y+z*z)/32767;
  if(d){gap[u]=Math.min(gap[u],d);gap[v]=Math.min(gap[v],d)}
 }
 self.postMessage({id,buffer,gap,blocks},[buffer,gap.buffer])
};

// Prepare the full-precision element buffer once before GPU upload. No
// vertex or primitive is removed. The material offsets stay unchanged.
function partitionMesh(id,m,verts,idx,faces){
 const [nx,ny,nz]=id===6?[24,24,64]:id===7?[12,12,12]:[14,14,14];
 const size=nx*ny*nz,counts=new Int32Array(2*size),bins=new Uint16Array(idx.length/2);
 const dst=new Uint32Array(idx.length),blocks=[];
 const all=[32767,32767,32767,-32767,-32767,-32767];
 // Morton order keeps a compact visible region in relatively few draw calls.
 const spread=n=>{n=(n|n<<8)&0xf00f;n=(n|n<<4)&0x30c3;return (n|n<<2)&0x9249};
 const order=new Uint32Array(size);
 for(let k=0;k<size;k++){
  const x=k%nx,y=Math.floor(k/nx)%ny,z=Math.floor(k/(nx*ny));
  order[k]=((spread(x)<<2|spread(y)<<1|spread(z))<<16)|k
 }
 order.sort();
 for(const [mat,f,n,e,l] of m.ranges){
  counts.fill(0);
  const binsById=new Array(size);
  function bucket(first,count,stride){
   const shift=stride===3?0:size,to=1/(stride*65536),bias=32768*stride;
   for(let j=0,a=first;j<count;j++,a+=stride){
    const u=idx[a]*3,v=idx[a+1]*3,w=stride===3?idx[a+2]*3:0;
    const x=verts[u]+verts[v]+(stride===3?verts[w]:0);
    const y=verts[u+1]+verts[v+1]+(stride===3?verts[w+1]:0);
    const z=verts[u+2]+verts[v+2]+(stride===3?verts[w+2]:0);
    const k=(((z+bias)*to*nz|0)*ny+((y+bias)*to*ny|0))*nx+((x+bias)*to*nx|0);
    bins[(stride===3?0:n)+j]=k;
    counts[k+shift]++
   }
  }
  bucket(3*f,n,3);bucket(3*faces+2*e,l,2);
  let face=f,edge=e;
  for(let j=0;j<size;j++){
   const k=order[j]&65535,a=counts[k],b=counts[k+size];
   if(!a&&!b)continue;
   const block=[mat,face,a,edge,b,...all];
   blocks.push(block);binsById[k]=block;
   counts[k]=face*3;counts[k+size]=faces*3+edge*2;
   face+=a;edge+=b
  }
  function scatter(first,count,stride){
   const shift=stride===3?0:size;
   for(let j=0,a=first;j<count;j++){
    const k=bins[(stride===3?0:n)+j],box=binsById[k];
    let out=counts[k+shift];counts[k+shift]+=stride;
    for(let i=0;i<stride;i++){
     const v=dst[out++]=idx[a++],u=3*v;
     for(let axis=0;axis<3;axis++){
      const q=verts[u+axis];
      if(q<box[axis+5])box[axis+5]=q;
      if(q>box[axis+8])box[axis+8]=q
     }
    }
   }
  }
  scatter(3*f,n,3);scatter(3*faces+2*e,l,2)
 }
 idx.set(dst);
 for(const b of blocks)for(let j=0;j<6;j++)
  b[j+5]=m.center[j%3]+b[j+5]*(m.scale/32767);
 return blocks
}
