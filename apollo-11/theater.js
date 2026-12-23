'use strict';
/* Pause the film and the theater offers the study that explains the picture.

   from, to   one-based film frames at 24 fps, both included. First match wins.
   say        the link itself. Keep it under forty characters for small screens.
   go         puts the study in the matching state. Studies clamp the frame.
   at, focus  where the page lands, and the control that takes focus there.

   Short studies accept about a second either side, since nobody pauses on an
   exact frame. Stretches with no study are left out, so no link appears. */
(() => {
const theater = document.getElementById('theater'), movie = theater?.querySelector('video');
const link = document.getElementById('theater-link'), bar = link?.closest('.modalbar');
if (!movie || !bar) return;
const send = (name,detail) => window.dispatchEvent(new CustomEvent('apollo:'+name,{detail}));
const archive = img => ({at:'#archive .chapter-line',focus:'#film-picture',top:true,go:() => send('archive',{img})});
const sound = key => ({at:'#sound-study',focus:'.snd-play',go:frame => send('sound',{key,frame})});
const alarm = scene => ({at:'#dsky',focus:'.dk-go',go:frame => send('dsky',{scene,time:(frame-1)/24})});
const landing = key => ({at:'#landing-study',focus:'.ls-play',go:frame => send('landing',{key,frame})});
const STUDIES = [
 {from:1,to:1827,say:'Explore this camera in 3D',at:'#launch-viewer',focus:'.av-play',go:frame => send('camera',{frame})},
 {from:1828,to:2740,say:'Compare docking with NASA photos',...archive('dock')},
 {from:2741,to:2827,say:'Hear the docking collar let go',...sound('part')},
 {from:2828,to:3302,say:'Compare Eagle with a NASA photograph',...archive('orbit')},
 {from:3303,to:3513,say:'Work the 1202 alarm yourself',...alarm(0)},
 {from:3514,to:3636,say:'Compare Mission Control with NASA photos',...archive('houston')},
 {from:3637,to:3698,say:'Press the switch in Houston',...sound('press')},
 {from:3847,to:3936,say:'Work the 1201 alarm yourself',...alarm(1)},
 {from:3988,to:4058,say:'Line up the window marks yourself',at:'#sight-study',focus:'.sx-play',go:frame => send('sight',{frame})},
 {from:4307,to:4380,say:'See why the light comes first',...landing('light')},
 {from:4798,to:4946,say:'Step through first contact',...landing('land')},
 {from:4947,to:5020,say:'Follow the last grain',...landing('dust')},
 {from:5129,to:5240,say:'Uncover the wireframe of this shot',at:'#wipe',focus:'#split',go:() => send('frame',{img:'land'})}
];
const stamp = link.querySelector('time'), text = link.querySelector('b');
const pad = n => String(n).padStart(2,'0');
const frameNow = () => Math.floor(movie.currentTime*24+.01)+1;
const studyAt = frame => STUDIES.find(s => frame>=s.from && frame<=s.to);
let rested = false, timer = 0;

function hide() {
 clearTimeout(timer);
 if (link.hidden) return;
 if (document.activeElement===link && theater.open) movie.focus({preventScroll:true});
 link.hidden = true;bar.classList.remove('has-link');
}
function show() {
 const study = rested && theater.open && movie.paused && !movie.ended && studyAt(frameNow());
 if (!study) return hide();
 const s = Math.floor(movie.currentTime+.0005);
 stamp.innerHTML = '<em>Paused at </em>'+pad(Math.floor(s/60))+':'+pad(s%60);
 text.textContent = study.say;
 link.hidden = false;bar.classList.add('has-link');
}
// Native controls pause the film for a moment while its timeline is dragged.
// Waiting briefly keeps the link from flashing during that.
function settle() {clearTimeout(timer);timer = setTimeout(show,240)}

movie.addEventListener('pause',() => {
 if (!theater.open || movie.ended) return;
 rested = true;settle();
});
movie.addEventListener('seeked',() => {if (rested && movie.paused) settle()});
movie.addEventListener('play',() => {rested = false;hide()});
theater.addEventListener('close',() => {rested = false;hide()});

link.addEventListener('click',() => {
 const frame = frameNow(), study = studyAt(frame);
 if (!study) return hide();
 theater.close();
 // Closing hands focus back to whatever opened the film. Move on after that.
 requestAnimationFrame(() => {
  const place = document.querySelector(study.at);
  const studyPanel = place.closest("details.replay");
  if (studyPanel) studyPanel.open = true;
  study.go(frame);
  place.scrollIntoView({block:!study.top && innerHeight>place.offsetHeight+130?'center':'start',behavior:'instant'});
  const target = place.querySelector(study.focus) || document.querySelector(study.focus);
  target?.focus({preventScroll:true});
  // Local arrival cue without a long animated scroll past unrelated chapters.
  const contextArrival = place.closest('#archive')?.querySelector('.pair') || place;
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
   contextArrival.animate?.([{opacity:.68,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],
    {duration:300,easing:'cubic-bezier(.22,.8,.3,1)'});
 });
});
})();
