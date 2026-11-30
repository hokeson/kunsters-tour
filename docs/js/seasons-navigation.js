(function(global){
'use strict';
const base=global.KunstersSeasons;
if(!base||typeof base.install!=='function')throw new Error('KunstersSeasonsNavigation requires KunstersSeasons.');
const A=v=>Array.isArray(v)?v:[];
const directChildren=app=>[...app.children];
function headingText(node){const h=node?.matches?.('h2')?node:node?.querySelector?.(':scope > h2');return h?.textContent?.trim()||'';}
function isBlockStart(node){return node?.matches?.('h2, section.season-headcovers');}
function takeBlock(app,start){if(!start||start.parentNode!==app)return [];const out=[];for(let n=start;n;){const next=n.nextElementSibling;out.push(n);if(next&&isBlockStart(next))break;n=next;}return out;}
function findBlock(app,test){return directChildren(app).find(n=>isBlockStart(n)&&test(headingText(n)));}
function insertBlocksAfter(anchor,blocks){if(!anchor)return;let at=anchor;blocks.flat().forEach(node=>{at.parentNode.insertBefore(node,at.nextSibling);at=node;});}
function rewriteSeasonTournamentLinks(app,year){app.querySelectorAll('a[href^="#/turnaj/"]').forEach(a=>{const m=/^#\/turnaj\/(\d{4})\/(\d+)$/.exec(a.getAttribute('href')||'');if(m&&+m[1]===+year)a.setAttribute('href','#/sezona/'+m[1]+'/turnaj/'+m[2]);});}
function seasonYearNav(year){const y=+year,prev=y>2017?y-1:null,next=y<2026?y+1:null;return '<nav class="season-nav season-page-nav" aria-label="Listování sezonami">'+(prev?'<a class="pill" rel="prev" href="#/sezona/'+prev+'">← Sezóna '+prev+'</a>':'<span class="season-nav-spacer" aria-hidden="true"></span>')+'<a class="pill season-nav-home" href="#/sezony">Všechny sezóny</a>'+(next?'<a class="pill" rel="next" href="#/sezona/'+next+'">Sezóna '+next+' →</a>':'<span class="season-nav-spacer" aria-hidden="true"></span>')+'</nav>';}
function unifySeasonLayout(app,year){
  rewriteSeasonTournamentLinks(app,year);
  [...app.querySelectorAll(':scope > .season-page-nav')].forEach(n=>n.remove());
  const h1=app.querySelector(':scope > h1');if(h1)h1.insertAdjacentHTML('afterend',seasonYearNav(year));
  const finalStart=findBlock(app,t=>t.startsWith('Konečné pořadí')),pointsStart=findBlock(app,t=>t.includes('body Kunsters')),headcoversStart=findBlock(app,t=>t.startsWith('Headcovery')),tournamentStart=findBlock(app,t=>t.startsWith('Turnaje sezóny'));
  const order=[finalStart,pointsStart,headcoversStart,tournamentStart].filter(Boolean).map(n=>takeBlock(app,n));
  const rule=app.querySelector(':scope > .rulebox'),pageNav=app.querySelector(':scope > .season-page-nav');
  insertBlocksAfter(rule||pageNav||h1,order);
  app.classList.add('season-layout-unified');
}
function tournamentList(a){return A(a?.tournaments).filter(t=>t&&Number.isInteger(+t.year)&&Number.isInteger(+t.no)).slice().sort((x,y)=>(+x.year)-(+y.year)||(+x.no)-(+y.no));}
function tournamentNav(a,year,no){const list=tournamentList(a),i=list.findIndex(t=>+t.year===+year&&+t.no===+no);if(i<0)return '';const prev=list[i-1],next=list[i+1],link=(t,label,rel)=>t?'<a class="pill" rel="'+rel+'" href="#/sezona/'+(+t.year)+'/turnaj/'+(+t.no)+'">'+label+'</a>':'<span class="season-nav-spacer" aria-hidden="true"></span>',prevLink=prev?link(prev,'← '+prev.year+' · '+prev.no+'. turnaj','prev'):link(null,'','prev'),nextLink=next?link(next,next.year+' · '+next.no+'. turnaj →','next'):link(null,'','next');return '<nav class="season-nav season-tournament-nav" aria-label="Listování turnaji">'+prevLink+' <a class="pill season-nav-home" href="#/sezona/'+(+year)+'">Sezóna '+(+year)+'</a> '+nextLink+'</nav>';}
async function unifyTournamentNav(app,deps,year,no){const a=await deps.ALM(),html=tournamentNav(a,year,no);[...app.querySelectorAll(':scope > .season-nav')].forEach(n=>n.remove());if(!html)return;const h1=app.querySelector(':scope > h1');if(h1)h1.insertAdjacentHTML('afterend',html);app.classList.add('season-tournament-layout-unified');}
const originalInstall=base.install.bind(base);
global.KunstersSeasons=Object.freeze({install(deps){const api=originalInstall(deps);return Object.freeze({...api,async season(year){await api.season(year);unifySeasonLayout(deps.app,year);},async seasonTournament(year,no){await api.seasonTournament(year,no);await unifyTournamentNav(deps.app,deps,year,no);}});}});
})(window);