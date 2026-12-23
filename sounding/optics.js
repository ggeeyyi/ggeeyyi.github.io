'use strict';
// A centered camera at 30 Schwarzschild radii. The D, G and U tables
// are the float32 output of kit/lensing.py :: make_tables().
const {cos,sin,atan2,atan,sqrt,PI,min,max,abs,log,exp}=Math;
const bc=1.5*sqrt(3), uc=1/30, cam=1/sqrt(1-uc);
const escapeRange=log((3000/bc-1)*1e6), captureRange=log(.999e6);
const rp=49/12, maxFlux=(1-sqrt(3/rp))/rp**3;
let D,G,U;
const data=fetch('assets/rays.bin').then(async res=>{
  if(!res.ok) throw Error('Missing tables');
  const buf=await res.arrayBuffer();
  if(buf.byteLength!==4*(384*192+1024+2048*768)) throw Error('Invalid table size');
  D=new Float32Array(buf,0,384*192);
  G=new Float32Array(buf,D.byteLength,1024);
  U=new Float32Array(buf,D.byteLength+G.byteLength);
});
function lookup(a,w,x,y) {
  const i=x|0,j=y|0,idx=i+j*w,dx=x-i,dy=y-j;
  const p=a[idx]*(1-dx)+a[idx+1]*dx;
  return p+(a[idx+w]*(1-dx)+a[idx+w+1]*dx-p)*dy;
}
function smooth(x){x=min(1,max(0,x));return x*x*(3-2*x)}
// Smooth, stretched structures in polar coordinates. For the interactive
// study this takes the place of Cycles' animated 3D noise and blackbody node.
function density(r,t){
  const x=r+0.055*sin(3*t+1.7*r)+0.024*sin(7*t-4*r);
  const bands=.4*sin(9*x+2*t)+.23*cos(24*x-3*t)+.19*sin(47*x+4*t)
    +.13*sin(94*x-2*t)+.11*sin(145*r+9*t)+.15*cos(5*r-5*t);
  return smooth((11.6-r)/3)*(.22+smooth(.44+.66*bands)*1.48);
}
function render(width,degrees,mode){
  const h=width*9/16, out=new Uint8ClampedArray(width*h*4);
  const I=degrees*PI/180,an=sin(I),cn=cos(I);
  // Keep the entire outer rim on screen at high inclinations.
  const scale=(.46+.32*an*an)/width;
  for(let j=0,pos=0;j<h;j++){
    const y=(h-2*j-1)*scale;
    for(let i=0;i<width;i++,pos+=4){
      const x=(2*i+1-width)*scale,q=sqrt(x*x+y*y),ex=x/q,ey=y/q;
      const a=atan(q),b=sin(a)*cam/uc,escape=b>bc;
      let start=0,ix=0,total=0,pn=0;
      if(mode){
        start=a+lookup(D,384,a/(PI/2)*383,uc*2*191);
        ix=min(1022.999999,1023*log(max(abs(b/bc-1)*1e6,1))/(escape?escapeRange:captureRange));
        if(escape){
          const k=ix|0;
          total=PI+2*(G[k]+(G[k+1]-G[k])*(ix-k));
        }
        pn=atan2(-an,ey*cn)+PI;
      }
      let red=0,green=0,blue=0,transmission=1;
      for(let k=0;k<(mode?3:1);k++){
        let r,theta;
        if(!mode){
          if(an<=y*cn) break;
          const d=30*an/(an-y*cn);
          r=d*sqrt(x*x+(y/an)**2);
          theta=atan2(y/an,x);
        }else{
          const p=pn+k*PI;
          if(escape && p>=total-start) break;
          let psi=start+p;
          if(escape && psi>total/2) psi=total-psi;
          const row=min(766.999999,psi*767/(3*PI+3));
          r=1/max(1e-6,lookup(U,2048,(escape?1024:0)+ix,row));
          if(r<3 || r>11.6) continue;
          theta=atan2(ey*sin(p)*an-cos(p)*cn,ex*sin(p));
        }
        if(r<=3 || r>11.6) continue;
        const f=(1-sqrt(3/r))/(r*r*r*maxFlux);
        const g=mode===2?cam*sqrt(1-1.5/r)/(1+sqrt(.5/r**3)*b*ex*cn):1;
        const dens=density(r,theta), T=sqrt(sqrt(f))*g;
        const flux=transmission*dens*T**4*1.12;
        red+=flux*1.56;green+=flux*(.16+T*T*.65);blue+=flux*(.035+T**4*.34);
        transmission*=1-min(.95,dens*.82);
      }
      if(mode && !escape && !red) transmission=0;
      const bg=transmission*1.4;
      out[pos]=bg+255*(1-exp(-red));
      out[pos+1]=bg*1.4+255*(1-exp(-green));
      out[pos+2]=bg*2+255*(1-exp(-blue));
      out[pos+3]=255;
    }
  }
  return out;
}
onmessage=async({data:job})=>{
  try{
    await data;
    const pixels=render(job.width,job.angle,job.mode);
    postMessage({width:job.width,pixels},[pixels.buffer]);
  }catch(e){postMessage({error:true})}
};
