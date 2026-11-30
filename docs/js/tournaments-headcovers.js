(function(global){
'use strict';
const base=global.KunstersTournaments;
if(!base||typeof base.install!=='function')throw new Error('KunstersTournamentHeadcovers requires KunstersTournaments.');
let cache=null;
const awards=()=>cache||(cache=global.KunstersHeadcovers.build());
const eventFor=async(year,no)=>(await awards()).events.find(e=>+e.year===+year&&+e.no===+no)||null;
function holder(x,pLink){
  if(!x)return '–';
  if(x.unresolved)return (x.players||x.tied||[]).map(pLink).join(' / ')||'–';
  return x.player?pLink(x.player):'–';
}
function awardPills(event,pLink){
  if(!event)return '';
  return '<span class="pill hc-tournament-award">🐯 Tygřík: '+holder(event.tiger,pLink)+'</span><span class="pill hc-tournament-award">🐷 Prasátko: '+holder(event.pig,pLink)+'</span>';
}
function injectDetail(app,event,pLink){
  if(!event||app.querySelector('.hc-tournament-award'))return;
  const meta=app.querySelector('.meta');
  if(meta)meta.insertAdjacentHTML('beforeend',awardPills(event,pLink));
}
async function contextFor(id,SEAS){
  for(let year=2023;year<=2026;year++){
    try{
      const season=await SEAS(year);
      const tournament=(season.tournaments||[]).find(x=>String(x.cgfId)===String(id));
      if(tournament)return {year,no:tournament.no};
    }catch(e){}
  }
  return null;
}
const originalInstall=base.install.bind(base);
global.KunstersTournaments=Object.freeze({install(deps){
  const api=originalInstall(deps);
  return Object.freeze({...api,
    async tournament(id){const ctx=await contextFor(id,deps.SEAS);const event=ctx?await eventFor(ctx.year,ctx.no):null;await api.tournament(id);injectDetail(deps.app,event,deps.pLink);}
  });
}});
})(window);
