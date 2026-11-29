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
function seasonNav(year){const y=+year;if(y<2017||y>2026)return '';return '<div class="season-nav">'+(y>2017?'<a class="pill" href="#/sezona/'+(y-1)+'">← '+(y-1)+'</a>':'')+' <a class="pill" href="#/sezony">Všechny sezóny</a> '+(y<2026?'<a class="pill" href="#/sezona/'+(y+1)+'">'+(y+1)+' →</a>':'')+'</div>';}
function tournamentAwards(events,year,no,deps){
  if(+year<2023)return '';
  const e=events.find(x=>+x.year===+year&&+x.no===+no);if(!e)return '';
  return '<span class="pill season-hc-award">🐯 Tygřík: '+holder(e.tiger,deps.pLink)+'</span><span class="pill season-hc-award">🐷 Prasátko: '+holder(e.pig,deps.pLink)+'</span>';
}
function injectSeason(app,events,year,deps){if(!app.querySelector('.season-page-nav')){const h1=app.querySelector('h1');if(h1)h1.insertAdjacentHTML('afterend','<div class="season-page-nav">'+seasonNav(year)+'</div>');}if(+year<2023||app.querySelector('.season-headcovers'))return;const target=app.querySelector('.rulebox')||app.querySelector('h2');if(target)target.insertAdjacentHTML(target.classList&&target.classList.contains('rulebox')?'afterend':'beforebegin',summary(events,year,deps));}
function injectTournament(app,events,year,no,deps){if(+year<2023||app.querySelector('.season-hc-award'))return;const target=app.querySelector('.meta')||app.querySelector('.kpis');if(target)target.insertAdjacentHTML('beforeend',tournamentAwards(events,year,no,deps));}
const originalInstall=base.install.bind(base);
global.KunstersSeasons=Object.freeze({install(deps){const api=originalInstall(deps);return Object.freeze({...api,
  async season(year){const data=+year>=2023?await awards():{events:[]};await api.season(year);injectSeason(deps.app,data.events,year,deps);},
  async seasonTournament(year,no){const data=+year>=2023?await awards():null;await api.seasonTournament(year,no);if(data)injectTournament(deps.app,data.events,year,no,deps);}
});}});
})(window);
