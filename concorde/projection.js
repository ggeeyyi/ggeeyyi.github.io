/* The original 24 fps picture with the effects-only stereo track. */
(() => {
  const master='assets/film/film.m3u8?v=9950dbece4', fallback='assets/film.mp4?v=cc8124cd6e';
  let session=null, current=null, token=0;
  function release(){
    ++token;
    if(session){session.destroy(); session=null}
    if(current){
      current.pause(); current.onerror=null;
      current.removeAttribute('src');current.load();current=null;
    }
  }
  window.stopProjection=release;
  window.startProjection=(video,seconds=0)=>{
    release();
    const id=++token;
    current=video;
    const seek=Math.max(0,Math.min(198.8,+seconds||0));
    const play=()=>{if(id===token)video.play()?.catch(()=>{})};
    const open=(src,pos)=>{
      video.src=src;
      if(pos>0){try{video.currentTime=pos}catch{}}
      play();
    };
    const backup=()=>{
      if(token!==id)return;
      const pos=Math.max(video.currentTime||0,seek);
      if(session){session.destroy();session=null}
      video.onerror=null;
      open(fallback,pos);
    };
    video.preload='auto';
    if(location.protocol==='file:'){open(fallback,seek);return}
    /* Safari plays the playlist itself. Everywhere else hls.js comes first, even where a browser now claims it can. */
    const native=video.canPlayType('application/vnd.apple.mpegurl'), scripted=window.Hls?.isSupported();
    if(native&&(!scripted||/^Apple/.test(navigator.vendor))){
      video.onerror=backup;open(master,seek);return
    }
    if(!scripted){backup();return}
    const hls=session=new Hls({startPosition:seek,maxBufferLength:14,maxMaxBufferLength:26,backBufferLength:12,enableWorker:true});
    hls.on(Hls.Events.ERROR,(_e,data)=>{if(data.fatal&&hls===session)backup()});
    hls.on(Hls.Events.MANIFEST_PARSED,play);
    hls.loadSource(master);
    hls.attachMedia(video);
    play();
  };
})();
