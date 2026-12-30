/* Preview of the hero micro-tweaks. The original hero script is patched here, in the browser:
   ?tw=a,b,c turns on those tweaks only, ?tw=none shows the hero as published. */
(()=>{
 const H=window.__HERO,q=new URLSearchParams(location.search),all=H.tweaks.map(t=>t.id);
 const on=q.has('tw')?q.get('tw').split(',').filter(x=>all.includes(x)):H.tweaks.filter(t=>t.on).map(t=>t.id);
 let src=H.src;const failed=[];
 const put=(id,edits)=>{
  for(const [a,b] of edits){
   if(src.split(a).length!==2){failed.push(id);return}
   src=src.replace(a,()=>b)
  }
 };
 for(const t of H.tweaks)if(on.includes(t.id)&&t.edits.length&&(!t.needs||on.includes(t.needs)))put(t.id,t.edits);
 const held=H.shared.ids.filter(x=>on.includes(x));
 if(held.length)put(held.join('+'),H.shared.edits.map(([a,b])=>[a,b.replace(/@(\w+)@/g,(_,k)=>on.includes(k)?H.shared.values[k]:'0')]));
 const s=document.createElement('script');s.textContent=src;document.currentScript.after(s);
 window.__tweaksOn=on;

 // Links inside the page stay on this preview.
 for(const a of document.querySelectorAll('a[href^="#"]'))a.setAttribute('href',location.pathname+location.search+a.getAttribute('href'));

 const css=document.createElement('style');
 css.textContent=`
#tw{position:fixed;right:14px;bottom:14px;z-index:999;width:348px;max-width:calc(100vw - 20px);max-height:calc(100vh - 28px);overflow:auto;
 background:#0a1017f2;border:1px solid #2b3a48;border-radius:10px;color:#dfe7ee;font:13px/1.45 system-ui,-apple-system,"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif;box-shadow:0 8px 30px #0009}
#tw *{box-sizing:border-box}
#tw header{display:flex;align-items:center;gap:8px;padding:9px 12px;cursor:pointer;user-select:none}
#tw header b{font-weight:600;color:#b9e769}
#tw header span{color:#8fa0af;margin-left:auto;font-size:12px}
#tw .body{padding:0 12px 12px}
#tw.shut .body{display:none}
#tw.shut{width:auto;opacity:.92}
#tw.shut header{padding:6px 10px}
#tw h4{margin:10px 0 4px;font:600 11px/1 ui-monospace,Menlo,monospace;letter-spacing:.08em;color:#8fa0af}
#tw label{display:grid;grid-template-columns:18px 1fr auto;gap:2px 6px;align-items:start;padding:5px 0;border-top:1px solid #1b2733;cursor:pointer}
#tw label input{margin:3px 0 0;accent-color:#b9e769}
#tw label i{font-style:normal;color:#ffd27d;font-size:12px;white-space:nowrap}
#tw label small{grid-column:2/4;color:#8fa0af;font-size:12px;line-height:1.45}
#tw .row{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
#tw button,#tw a.btn{font:inherit;color:#dfe7ee;background:#16222e;border:1px solid #2f4152;border-radius:6px;padding:5px 9px;cursor:pointer;text-decoration:none}
#tw button.go{background:#b9e769;border-color:#b9e769;color:#08110a;font-weight:600}
#tw p{margin:8px 0 0;color:#8fa0af;font-size:12px}
#tw p.bad{color:#ff9d8a}
@media (max-width:760px){#tw{right:10px;bottom:10px;font-size:12.5px}}
`;
 document.head.append(css);
 const el=(tag,attrs={},...kids)=>{const e=document.createElement(tag);for(const k in attrs)k==='text'?e.textContent=attrs[k]:e.setAttribute(k,attrs[k]);e.append(...kids);return e};
 const box=el('div',{id:'tw'}),head=el('header',{},el('b',{text:'头图微调'}),el('span',{})),body=el('div',{class:'body'});
 box.append(head,body);
 let shut=true;
 const fold=()=>{box.classList.toggle('shut',shut);head.lastChild.textContent=shut?on.length+'/'+all.length+' ▸':on.length+' / '+all.length+' 项已开 ▾'};
 head.onclick=()=>{shut=!shut;fold()};
 let group='';
 for(const t of H.tweaks){
  if(t.group!==group){group=t.group;body.append(el('h4',{text:group==='开场'?'开场（前 12.5 秒）':'AGENT SCALING（12.5–41 秒）'}))}
  const c=el('input',{type:'checkbox','data-id':t.id});c.checked=on.includes(t.id);
  body.append(el('label',{},c,el('span',{text:t.name}),el('i',{text:t.cost==='0'?'':t.cost}),el('small',{text:t.desc})))
 }
 const go=extra=>{
  const p=new URLSearchParams(location.search),picked=[...body.querySelectorAll('input')].filter(c=>c.checked).map(c=>c.dataset.id);
  const ids=picked.filter(id=>{const t=H.tweaks.find(t=>t.id===id);return !t.needs||picked.includes(t.needs)});
  p.set('tw',ids.length?ids.join(','):'none');p.delete('t');p.delete('from');
  for(const k in extra||{})p.set(k,extra[k]);
  location.search=p.toString()
 };
 const btn=(text,fn,cls)=>{const b=el('button',{type:'button',text});if(cls)b.className=cls;b.onclick=fn;return b};
 body.append(el('div',{class:'row'},
  btn('应用并从头播放',()=>go(),'go'),
  btn('从 33 秒播放',()=>go({from:'33'})),
  btn('全部关掉（现状）',()=>{for(const c of body.querySelectorAll('input'))c.checked=false;go()})));
 const mmss=x=>Math.floor(x/60)+':'+(x%60<10?'0':'')+(Math.round(x%60*10)/10).toFixed(1);
 body.append(el('p',{text:'总长 '+(window.__end?mmss(window.__end):'?')+'（线上现状 2:18.5）。勾选后点“应用”。这是预览页，线上博客没有改动。'}));
 const links=el('p',{});
 links.append(el('a',{href:H.blog,text:'线上博客',style:'color:#9fd3ff'}),' · ',el('a',{href:location.pathname.replace(/[^/]*$/,'')+'lift.patch.txt',text:'补丁（默认 7 项的 diff）',style:'color:#9fd3ff'}));
 body.append(links);
 if(failed.length)body.append(el('p',{class:'bad',text:'这些补丁没对上原脚本，未生效：'+failed.join('，')}));
 fold();document.body.append(box)
})();
