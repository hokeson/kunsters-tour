(function(global){
'use strict';
const base=global.KunstersSeasons;
if(!base||typeof base.install!=='function')throw new Error('KunstersSeasonsNavigation requires KunstersSeasons.');
const A=v=>Array.isArray(v)?v:[];
function heading(app,text){return [...app.querySelectorAll('h2')].find(h=>h.textContent.trim().startsWith(text));}
function blockEnd(h){let n=h?.nextElementSibling,last=h;while(n&&n.tagName!=='H2'){last=n;n=n.nextElementSibling;}return last;}
function moveBlockAfter(h,target){if(!h||!target)return;const end=blockEnd(h),nodes=[];for(let n=h;n;){const next=n.nextElementSibling;nodes.push(n);if(n===end)break;n=next;}let anchor=target;nodes.forEach(n=>{anchor.parentNode.insertBefore(n,anchor.nextSibling);anchor=n;});}
function unifySeasonLayout(app){
  const tournaments=heading(app,'Turnaje sezóny');if(!tournaments)return;
  const rule=app.querySelector('.rulebox'),pageNav=app.querySelector('.season-page-nav'),h1=app.querySelector('h1');
  moveBlockAfter(tournaments,rule||pageNav||h1);
}
function tournamentList(a){return A(a?.tournaments).filter(t=>t&&Number.isInteger(+t.year)&&Number.isInteger(+t.no)).slice().sort((x,y)=>(+x.year)-(+y.year)||(+x.no)-(+y.no));}
function tournamentNav(a,year,no){
  const list=tournamentList(a),i=list.findIndex(t=>+t.year===+year&&+t.no===+no);if(i<0)return '';
  const prev=list[i-1],next=list[i+1],link=(t,label)=>t?'<a class="pill" href="#/sezona/'+(+t.year)+'/turnaj/'+(+t.no)+'">'+label+'</a>':'';
  return '<div class="season-nav season-tournament-nav">'+link(prev,'← '+prev.year+' · '+prev.no+'. turnaj')+' <a class="pill" href="#/sezona/'+(+year)+'">Sezóna '+(+year)+'</a> '+link(next,next.year+' · '+next.no+'. turnaj →')+'</div>';
}
async function unifyTournamentNav(app,deps,year,no){
  const a=await deps.ALM(),html=tournamentNav(a,year,no);if(!html)return;
  [...app.querySelectorAll('.season-nav')].filter(n=>!n.closest('.season-page-nav')).forEach(n=>n.remove());
  const h1=app.querySelector('h1');if(h1)h1.insertAdjacentHTML('afterend',html);
  const fit=app.querySelector('.fit');if(fit)fit.insertAdjacentHTML('afterend',html);
}
const originalInstall=base.install.bind(base);
global.KunstersSeasons=Object.freeze({install(deps){const api=originalInstall(deps);return Object.freeze({...api,async season(year){await api.season(year);unifySeasonLayout(deps.app);},async seasonTournament(year,no){await api.seasonTournament(year,no);await unifyTournamentNav(deps.app,deps,year,no);}});}});
})(window);
