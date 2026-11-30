(function(global){
'use strict';
const base=global.KunstersRecords;
if(!base||typeof base.install!=='function')throw new Error('KunstersRecordsHeadcovers requires KunstersRecords.');
let cache=null;
const awards=()=>cache||(cache=global.KunstersHeadcovers.build());
function ranking(events,key){
  const counts=new Map();
  events.forEach(event=>{const award=event[key];if(award&&!award.unresolved&&award.player)counts.set(award.player,(counts.get(award.player)||0)+1);});
  return [...counts].map(([player,count])=>({player,count})).sort((a,b)=>b.count-a.count||a.player.localeCompare(b.player,'cs'));
}
function section(events,deps){
  const tiger=ranking(events,'tiger'),pig=ranking(events,'pig');
  const cols=[{k:'player',label:'Hráč',f:r=>deps.pLink(r.player)},{k:'count',label:'Počet',n:1}];
  return '<h2>Headcovery od 2023</h2><p class="muted small">Statistiky putovních headcoverů se počítají z kompletní historie přes KunstersHeadcovers.build().</p><div class="two"><div><h3>🐯 Nejvíce tygříků</h3>'+deps.table(cols,tiger,{rowNum:1})+'</div><div><h3>🐷 Nejvíce prasátek</h3>'+deps.table(cols,pig,{rowNum:1})+'</div></div><p><a href="#/headcovery">Kompletní historie headcoverů →</a></p>';
}
function inject(app,html){
  if(app.querySelector('.records-headcovers'))return;
  const wrap=document.createElement('section');wrap.className='records-headcovers';wrap.innerHTML=html;
  const target=app.querySelector('#skrtle');if(target)target.insertAdjacentElement('beforebegin',wrap);else app.appendChild(wrap);
}
const originalInstall=base.install.bind(base);
global.KunstersRecords=Object.freeze({install(deps){
  const api=originalInstall(deps);
  return Object.freeze({...api,async records(){const data=await awards();await api.records();inject(deps.app,section(data.events,deps));}});
}});
})(window);
