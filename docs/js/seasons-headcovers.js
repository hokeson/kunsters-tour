(function(global){
'use strict';
const base=global.KunstersSeasons;
if(!base||typeof base.install!=='function')throw new Error('KunstersSeasonsHeadcovers requires KunstersSeasons.');
let cache=null;
const awards=()=>cache||(cache=global.KunstersHeadcovers.build());
const A=v=>Array.isArray(v)?v:[];
const yearEvents=(events,year)=>events.filter(e=>+e.year===+year).sort((a,b)=>a.no-b.no);
function counts(events,key){const m=new Map();events.forEach(e=>{const x=e[key];if(x&&!x.unresolved&&x.player)m.set(x.player,(m.get(x.player)||0)+1);});return [...m].map(([player,count])=>({player,count})).sort((a,b)=>b.count-a.count||a.player.localeCompare(b.player,'cs'));}
function holder(x,pLink){if(!x)return '–';if(x.unresolved)return (x.players||x.tied||[]).map(pLink).join(' / ')||'–';return x.player?pLink(x.player):'–';}
function summary(events,year,deps){
  if(+year<2023)return '';
  const es=yearEvents(events,year),t=counts(es,'tiger'),p=counts(es,'pig');
  const list=(rows,icon)=>rows.length?rows.map(x=>'<span class="season-hc-player">'+icon.repeat(x.count)+' '+deps.pLink(x.player)+'</span>').join(' · '):'–';
  return '<section class="season-headcovers"><h2>Headcovery '+year+'</h2><div class="meta"><span class="pill">'+list(t,'🐯')+'</span><span class="pill">'+list(p,'🐷')+'</span><a class="pill" href="#/headcovery">Kompletní historie →</a></div></section>';
}
function seasonNav(year){const y=+year;if(y<2017||y>2026)return '';return '<div class="season-nav">'+(y>2017?'<a class="pill" href="#/sezona/'+(y-1)+'">← '+(y-1)+'</a>':'')+' <a class="pill" href="#/sezony">Všechny sezóny</a> '+(y<2026?'<a class="pill" href="#/sezona/'+(y+1)+'">'+(y+1)+' →</a>':'')+'</div>';}
function tournamentAwards(events,year,no,deps){
  if(+year<2023)return '';
  const e=events.find(x=>+x.year===+year&&+x.no===+no);if(!e)return '';
  return '<span class="pill season-hc-award">🐯 Tygřík: '+holder(e.tiger,deps.pLink)+'</span><span class="pill season-hc-award">🐷 Prasátko: '+holder(e.pig,deps.pLink)+'</span>';
}
function heading(app,text){return [...app.querySelectorAll('h2')].find(h=>h.textContent.trim().startsWith(text));}
function reorderSeason(app){
  const finalH=heading(app,'Konečné pořadí'),pointsH=[...app.querySelectorAll('h2')].find(h=>h.textContent.includes('body Kunsters'));
  if(finalH&&pointsH){const finalTable=finalH.nextElementSibling;if(finalTable&&finalTable.classList.contains('scroll')){pointsH.parentNode.insertBefore(finalH,pointsH);pointsH.parentNode.insertBefore(finalTable,pointsH);}}
}
async function enhanceFinalTable(app,year,deps,api){
  const h=heading(app,'Konečné pořadí');if(!h)return;
  const table=h.nextElementSibling?.querySelector('table')||(h.nextElementSibling?.tagName==='TABLE'?h.nextElementSibling:null);if(!table||table.dataset.seasonEnhanced)return;
  const a=await deps.ALM(),st=A(a?.standings).filter(x=>x&&+x.year===+year).sort((a,b)=>a.rank-b.rank),results=A(a?.results).filter(x=>x&&+x.year===+year),firstHcp=new Map();
  results.slice().sort((a,b)=>(+a.no||0)-(+b.no||0)).forEach(r=>{if(r.player&&!firstHcp.has(r.player)&&r.hcp!=null)firstHcp.set(r.player,r.hcp);});
  let points=new Map();try{const c=await api.seasonCtx(year);A(c?.s?.players).forEach(p=>points.set(p.display,p.best));}catch(e){console.warn('KunstersSeasonsHeadcovers: body sezóny nejsou dostupné',year,e);}
  const hr=table.tHead?.rows?.[0];if(!hr||hr.cells.length<3)return;
  hr.cells[2].textContent='HCP po';
  const before=document.createElement('th');before.className='n';before.textContent='HCP před';hr.insertBefore(before,hr.cells[2]);
  const pts=document.createElement('th');pts.className='n';pts.textContent='KUNSTERS body';hr.insertBefore(pts,hr.cells[4]);
  [...table.tBodies[0].rows].forEach((tr,i)=>{const s=st[i]||{},b=document.createElement('td');b.className='n';b.textContent=deps.fmt(firstHcp.get(s.player));tr.insertBefore(b,tr.cells[2]);const p=document.createElement('td');p.className='n';p.textContent=deps.fmt(points.get(s.player));tr.insertBefore(p,tr.cells[4]);});
  table.dataset.seasonEnhanced='1';
}
function injectSeason(app,events,year,deps){
  if(!app.querySelector('.season-page-nav')){const h1=app.querySelector('h1');if(h1)h1.insertAdjacentHTML('afterend','<div class="season-page-nav">'+seasonNav(year)+'</div>');}
  if(+year<2023||app.querySelector('.season-headcovers'))return;
  const target=heading(app,'Turnaje sezóny');if(target)target.insertAdjacentHTML('beforebegin',summary(events,year,deps));
}
function injectTournament(app,events,year,no,deps){if(+year<2023||app.querySelector('.season-hc-award'))return;const target=app.querySelector('.meta')||app.querySelector('.kpis');if(target)target.insertAdjacentHTML('beforeend',tournamentAwards(events,year,no,deps));}
const originalInstall=base.install.bind(base);
global.KunstersSeasons=Object.freeze({install(deps){const api=originalInstall(deps);return Object.freeze({...api,
  async season(year){const data=+year>=2023?await awards():{events:[]};await api.season(year);reorderSeason(deps.app);await enhanceFinalTable(deps.app,year,deps,api);injectSeason(deps.app,data.events,year,deps);},
  async seasonTournament(year,no){const data=+year>=2023?await awards():null;await api.seasonTournament(year,no);if(data)injectTournament(deps.app,data.events,year,no,deps);}
});}});
})(window);
