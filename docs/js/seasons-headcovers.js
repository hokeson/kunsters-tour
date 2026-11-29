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
function summary(events,year,deps){if(+year<2023)return '';const es=yearEvents(events,year),t=counts(es,'tiger'),p=counts(es,'pig'),list=(rows,icon)=>rows.length?rows.map(x=>'<span class="season-hc-player">'+icon.repeat(x.count)+' '+deps.pLink(x.player)+'</span>').join(' · '):'–';return '<section class="season-headcovers"><h2>Headcovery '+year+'</h2><div class="meta"><span class="pill">'+list(t,'🐯')+'</span><span class="pill">'+list(p,'🐷')+'</span><a class="pill" href="#/headcovery">Kompletní historie →</a></div></section>';}
function seasonNav(year){const y=+year;if(y<2017||y>2026)return '';return '<div class="season-nav">'+(y>2017?'<a class="pill" href="#/sezona/'+(y-1)+'">← '+(y-1)+'</a>':'')+' <a class="pill" href="#/sezony">Všechny sezóny</a> '+(y<2026?'<a class="pill" href="#/sezona/'+(y+1)+'">'+(y+1)+' →</a>':'')+'</div>';}
function tournamentAwards(events,year,no,deps){if(+year<2023)return '';const e=events.find(x=>+x.year===+year&&+x.no===+no);if(!e)return '';return '<span class="pill season-hc-award">🐯 Tygřík: '+holder(e.tiger,deps.pLink)+'</span><span class="pill season-hc-award">🐷 Prasátko: '+holder(e.pig,deps.pLink)+'</span>';}
function heading(app,text){return [...app.querySelectorAll('h2')].find(h=>h.textContent.trim().startsWith(text));}
function blockEnd(h){let n=h?.nextElementSibling,last=h;while(n&&n.tagName!=='H2'){last=n;n=n.nextElementSibling;}return last;}
function moveBlockBefore(h,target){if(!h||!target||h===target)return;const end=blockEnd(h),nodes=[];for(let n=h;n;){const next=n.nextElementSibling;nodes.push(n);if(n===end)break;n=next;}nodes.forEach(n=>target.parentNode.insertBefore(n,target));}
function reorderSeason(app){const finalH=heading(app,'Konečné pořadí'),pointsH=[...app.querySelectorAll('h2')].find(h=>h.textContent.includes('body Kunsters')),tournamentsH=heading(app,'Turnaje sezóny');if(pointsH)moveBlockBefore(finalH,pointsH);else if(tournamentsH)moveBlockBefore(finalH,tournamentsH);}
async function cgfSeasonHcp(year,deps,api){
  const period=new Map();let c;try{c=await api.seasonCtx(year);}catch(e){return period;}
  A(c?.s?.players).forEach(p=>{const reg=deps.regKey(p.reg);if(!reg)return;const x={};if(p.hcpBefore!=null)x.before=p.hcpBefore;if(p.hcpAfter!=null)x.after=p.hcpAfter;if(x.before!=null||x.after!=null)period.set(reg,x);});
  const tournaments=A(c?.s?.tournaments).slice().sort((x,y)=>(+x.no||0)-(+y.no||0));
  for(const t of tournaments){const z=c?.imp?.[t.no];A(z?.players).forEach(p=>{const reg=deps.regKey(p.memberNumber);if(!reg)return;const x=period.get(reg)||{};if(x.before==null&&p.hcpBefore!=null)x.before=p.hcpBefore;if(p.hcpAfter!=null)x.after=p.hcpAfter;period.set(reg,x);});}
  return period;
}
async function enhanceFinalTable(app,year,deps,api){
  const h=heading(app,'Konečné pořadí'),table=h?.nextElementSibling?.querySelector('table')||(h?.nextElementSibling?.tagName==='TABLE'?h.nextElementSibling:null);if(!table||table.dataset.seasonEnhanced)return;
  const a=await deps.ALM(),st=A(a?.standings).filter(x=>x&&+x.year===+year).sort((a,b)=>a.rank-b.rank),period=await cgfSeasonHcp(year,deps,api),hr=table.tHead?.rows?.[0];if(!hr||hr.cells.length<3)return;
  hr.cells[2].textContent='HCP po sezóně';const before=document.createElement('th');before.className='n';before.textContent='HCP před sezónou';hr.insertBefore(before,hr.cells[2]);const pts=document.createElement('th');pts.className='n';pts.textContent='KUNSTERS body';hr.insertBefore(pts,hr.cells[4]);
  [...table.tBodies[0].rows].forEach((tr,i)=>{const s=st[i]||{},x=period.get(deps.regKey(s.reg))||{},b=document.createElement('td');b.className='n';b.textContent=deps.fmt(x.before);tr.insertBefore(b,tr.cells[2]);tr.cells[3].textContent=deps.fmt(x.after);const p=document.createElement('td');p.className='n';p.textContent='–';tr.insertBefore(p,tr.cells[4]);});table.dataset.seasonEnhanced='1';
  try{const c=await api.seasonCtx(year),points=new Map(A(c?.s?.players).map(p=>[deps.regKey(p.reg),p.best]));[...table.tBodies[0].rows].forEach((tr,i)=>{const s=st[i]||{};tr.cells[4].textContent=deps.fmt(points.get(deps.regKey(s.reg)));});}catch(e){console.info('KunstersSeasonsHeadcovers: historické KUNSTERS body nejsou v samostatných datech sezóny',year);}
}
function injectSeason(app,events,year,deps){if(!app.querySelector('.season-page-nav')){const h1=app.querySelector('h1');if(h1)h1.insertAdjacentHTML('afterend','<div class="season-page-nav">'+seasonNav(year)+'</div>');}if(+year<2023||app.querySelector('.season-headcovers'))return;const target=heading(app,'Turnaje sezóny');if(target)target.insertAdjacentHTML('beforebegin',summary(events,year,deps));}
function injectTournament(app,events,year,no,deps){if(+year<2023||app.querySelector('.season-hc-award'))return;const target=app.querySelector('.meta')||app.querySelector('.kpis');if(target)target.insertAdjacentHTML('beforeend',tournamentAwards(events,year,no,deps));}
const originalInstall=base.install.bind(base);
global.KunstersSeasons=Object.freeze({install(deps){const api=originalInstall(deps);return Object.freeze({...api,async season(year){const data=+year>=2023?await awards():{events:[]};await api.season(year);reorderSeason(deps.app);await enhanceFinalTable(deps.app,year,deps,api);injectSeason(deps.app,data.events,year,deps);},async seasonTournament(year,no){const data=+year>=2023?await awards():null;await api.seasonTournament(year,no);if(data)injectTournament(deps.app,data.events,year,no,deps);}});}});
})(window);
