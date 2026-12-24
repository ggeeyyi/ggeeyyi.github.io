(() => {
  'use strict';
  const ease=(v)=> {v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
  const image=async src=>{
    const im=new Image();
    im.src=src;
    await im.decode();
    return im;
  };
  // Use the same Latin faces as the Voyager page. Load all before first paint,
  // so glyph widths (including the tachometer) stay stable throughout playback.
  const voyagerFonts = async () => {
    const base='https://cdn.openai.com/common/fonts/openai-sans/v4/OpenAISans-';
    const weights={400:'Regular',500:'Medium',600:'Semibold',700:'Bold'};
    try {
      const fonts=await Promise.all(Object.entries(weights).map(([weight,name])=>
        new FontFace('OpenAI Sans', 'url("'+base+name+'.woff2") format("woff2")', {weight}).load()
      ));
      fonts.forEach(face=>document.fonts.add(face));
      return true;
    } catch {
      // A blocked external font must never prevent the local editor from opening.
      return false;
    }
  };
  const assets = {};
  const ready = Promise.all([
    image('media/nvidia.svg'), image('media/openai.png'), image('nanolize.png'),
    image('media/openai-blossom.svg'), voyagerFonts(),
    document.fonts.load('680 39px RallySans'), document.fonts.load('540 27px RallySans')
  ]).then(([nvidia,wordmark,mark,blossom,fonts])=>{
    assets.nvidia=nvidia; assets.blossom=blossom;
    window.rallyTypeface=fonts ? 'OpenAI Sans' : 'RallySans';
    // The supplied 1600×900 artboard has generous white margins. Keep the
    // complete glyphs and lay the margin out as part of the white rail.
    const glyph=document.createElement('canvas');
    glyph.width=680;glyph.height=188;
    glyph.getContext('2d').drawImage(wordmark,460,366,680,188,0,0,680,188);
    assets.openai=glyph; assets.mark=mark;
    window.rallyLoaded=true;
  });
  const telemetry=f=>{
    const [gear,kmh,rpm,progress,sec,rate,suspension]=window.rallyData[Math.min(2439,f)];
    return {gear,kmh,rpm,progress,sec,rate,suspension};
  };
  function handoff(c,f){
    if(f<470||f>540)return;
    c.save();
    c.beginPath();c.rect(968,92,952,536);c.clip();
    if(f<480){
      // The old plate is already fading to near-black. Add only the missing
      // white contribution to change the fade target without double fading.
      const x=(f-470)/10, u=x*x*x*(10+x*(-15+x*6));
      c.globalCompositeOperation='lighter';c.globalAlpha=u;c.fillStyle='#faf9f8';c.fillRect(968,92,952,536);
    } else if (f<510) {
      c.fillStyle='#fff'; c.fillRect(968,92,952,536);
      const u=ease((f-479)/7)*(1-ease((f-502)/7));
      c.globalAlpha=u;
      c.translate(1444,360+5*(1-u));
      c.fillStyle='#141615';
      c.textBaseline='middle';
      c.textAlign='right';
      c.font='500 48px "OpenAI Sans", RallySans, Arial, sans-serif';
      c.fillText('GPT-Ada',-29,0);
      c.fillStyle='#d3d6d4';c.fillRect(-1,-22,2,44);
      c.fillStyle='#555c5a';c.textAlign='left';c.font='400 41px "OpenAI Sans", RallySans, Arial, sans-serif';
      c.fillText('End of demo',29,0);
    } else {
      const edge=952*ease(1-(1-(f-509)/31)**1.5);
      c.fillStyle='#fff';c.fillRect(968+Math.round(edge),92,952-Math.round(edge),536)
    }
    c.restore();
  }

  function close(c,f,base,planes){
    const k=f-2440, t=ease((k+1)/11), show=ease((k-4)/15);
    c.save();
    c.fillStyle='#fff';c.fillRect(0,0,1920,720);
    if(k<10){
      // The rainy layer includes the last matched views moving outwards.
      // For a standalone master, the same image occupies the central band.
      const u=(k+1)/11,half=Math.floor(952*(1-u*u*u*(10+u*(-15+6*u))));
      c.save();c.beginPath();c.rect(0,92,half,536);c.rect(1920-half,92,half,536);c.clip();
      c.globalAlpha=1-t;
      if(planes)c.drawImage(planes,0,0,1920,540,0,90,1920,540);
      else c.drawImage(base,0,0,1920,720);
      c.restore();
    }
    c.translate(960,360+13*(1-show));c.globalAlpha=show;
    c.font='680 92px RallySans,Arial,sans-serif';c.letterSpacing='-4px';
    c.textBaseline='middle';c.textAlign='left';
    const word=c.measureText('nanolize').width;
    const left=-(word+125)/2;
    c.drawImage(assets.mark,left,-112,116,116);
    c.fillStyle='#101111';c.fillText('nanolize',left+125,-50);
    c.globalAlpha=show*ease((k-10)/13);c.fillStyle='#76b900';
    c.textAlign='center';c.font='660 53px RallySans,Arial,sans-serif';c.letterSpacing='-1.7px';
    c.fillText('nano-code2video',0,63+6*(1-ease((k-10)/16)));
    c.restore()
  }
  function paint(c,f,base,opening,planes){
    if(f>=2440){close(c,f,base,planes);return}
    c.save();
    // Cover codec bleed from the old bars, keeping the original 16:9 views.
    c.fillStyle='#fff';
    if(!opening){
      c.fillRect(0,89,1920,4);c.fillRect(0,627,1920,4);
      if(f<1408||f>=1424){
        c.fillRect(951,91,18,538);
        c.fillStyle='#ced2d0';c.fillRect(959,92,2,536);
      }
    }
    handoff(c,f);
    const values=telemetry(f);
    drawRallyBrand(c,f,assets,values);
    if(f>=470&&f<548) {
      // The Ada panel ends first. Wait for the moving second image to carry
      // the 3D credit in. Keep the two ownership labels mutually exclusive.
      c.fillStyle='#fff';
      c.globalAlpha=f<480?ease((f-470)/10):1-ease((f-511)/30);
      c.fillRect(964,0,956,90);
    }
    c.restore();
  }
  window.rallyBrand = {ready,paint,telemetry};
})();
