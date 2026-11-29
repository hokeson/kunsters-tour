(function(global){
'use strict';
const base=global.KunstersSeasons;
if(!base||typeof base.install!=='function')throw new Error('KunstersSeasonsHeadcovers requires KunstersSeasons.');
let cache=null;
const awards=()=>cache||(cache=global.KunstersHeadcovers.build());
const yearEvents=(events,year)=>events.filter(e=>+e.year===+year).sort((a,b)=>a.no-b.no);
function counts(events,key){const m=new Map();events.forEach(e=>{const x=e[key];if(x&&!x.unresolved&&x.player)m.set(x.player,(m.get(x.player)||0)+1);});return [...m].map(([player,count])=>({player,count})).sort((a,b)=>b.count-a.count||a.player.localeCompare(b.player,'cs'));}
function holder(x,pLink){if(!x)return '–';if(x.unresolved)return (x.players||x.tied||[]).map(pLink).join(' / ')||'–';return x.player?pLink(x.player):'–';}
function summary(events,year,deps){
  if(+year<2023)return '';
  const es=yearEvents(events,year),t=counts(es,'tiger'),p=counts(es,'pig');
  const list=rows=>rows.length?rows.map(x=>deps.pLink(x.player)+' '+x.count+'×').join(' · '):'–';
  return '<section class="season-headcovers"><h2>Headcovery '+year+'</h2><div class="meta"><span class="pill">🐯 '+list(t)+'</span><span class="pill">🐷 '+list(p)+'</span><a class="pill" href="#/headcovery">Kompletní historie →</a></div></section>';
}
function tournamentAwards(events,year,no,deps){
  if(+year<2023)return '';
  const e=events.find(x=>+x.year===+year&&+x.no===+no);if(!e)return '';
  return '<span class="pill season-hc-award">🐯 Tygřík: '+holder(e.tiger,deps.pLink)+'</span><span class="pill season-hc-award">🐷 Prasátko: '+holder(e.pig,deps.pLink)+'</span>';
}
function injectSeason(app,events,year,deps){if(+year<2023||app.querySelector('.season-headcovers'))return;const h=app.querySelector('h2');if(h)h.insertAdjacentHTML('beforebegin',summary(events,year,deps));}
function injectTournament(app,events,year,no,deps){if(+year<2023||app.querySelector('.season-hc-award'))return;const target=app.querySelector('.meta')||app.querySelector('.kpis');if(target)target.insertAdjacentHTML('beforeend',tournamentAwards(events,year,no,deps));}
const originalInstall=base.install.bind(base);
base.install=function(deps){const api=originalInstall(deps);return Object.freeze({...api,
  async season(year){const data=await awards();await api.season(year);injectSeason(deps.app,data.events,year,deps);},
  async seasonTournament(year,no){const data=+year>=2023?await awards():null;await api.seasonTournament(year,no);if(data)injectTournament(deps.app,data.events,year,no,deps);}
});};
})(window);
