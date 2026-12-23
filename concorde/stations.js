(()=>{
 const w=document.querySelector('#windows');
 const experiments=[
  ['Queen Mary College','33 m','120 mm quartz','A tilted mirror caught the Sun. A second mirror slid back and forth inside an interferometer, recording the far-infrared glow at the Sun’s edge.','The team’s 1975 paper','https://jcgl.orpheusweb.co.uk/history/EclipseDocs/NaturePaper-060675/Page1.jpeg'],
  ['Paris Observatory & Kitt Peak','35.5 m','4 × 100 mm discs','Four discs surround a small central opening. A stabilised mirror below this distinctive clover scanned the corona for the infrared glow of hot dust.','The observers’ report','https://doi.org/10.1515/9783112482124-077'],
  ['Institut d’astrophysique de Paris','38 m','136 mm silica','The long tube pivots on two axes. Inside the box at its foot, a flat mirror directed light to one of three cameras, from a wide view to a 3,000 mm close-up.','See the camera drawings, figs. 87–91','https://articles.adsabs.harvard.edu/pdf/1975LAstr..89..149K'],
  ['Los Alamos','41.5 m','120 mm silica','A motorised mirror sent the beam down a vertical optical bench. The team looked for five-minute oscillations in the corona’s green emission line.','Read the flight report','https://www.osti.gov/servlets/purl/4400559#page=3']
 ];
 const buttons=[...w.querySelectorAll('.port-sheet button')],readout=w.querySelector('.port-reading');
 function pick(i){
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  const [name,position,diam,what,label,link]=experiments[i];
  readout.children[0].textContent=position+' aft of nose · '+diam;
  readout.children[1].textContent=name;readout.children[2].textContent=what;
  readout.children[3].textContent=label+' ↗';readout.children[3].href=link;
 }
 buttons.forEach((b,i)=>{b.onclick=()=>pick(i);b.onkeydown=e=>{
  let k=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
  if(!k)return;e.preventDefault();buttons[(i+k+4)%4].focus();pick((i+k+4)%4);
 }});
 w.querySelector('#show-plan').onclick=()=>window.openStill('assets/refs/plan.webp','Through the roof · The cabin drawing in the film');
 pick(1);
})();
