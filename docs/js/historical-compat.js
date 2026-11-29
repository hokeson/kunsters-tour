(function(global){
'use strict';
function tournamentId(t){
  const v=t&&(t.cgfId??t.cgfTournamentId);
  return v!=null&&/^\d+$/.test(String(v))?String(v):null;
}
function normalizeSeason(s){
  if(!s||typeof s!=='object')return s;
  return Object.assign({},s,{tournaments:Array.isArray(s.tournaments)?s.tournaments.map(t=>t&&typeof t==='object'?Object.assign({},t,{cgfId:tournamentId(t)||t.cgfId}):t):[]});
}
const seasons=global.KunstersSeasons;
if(seasons&&typeof seasons.install==='function'){
  global.KunstersSeasons=Object.freeze({install(d){
    const getJSON=d.getJSON;
    return seasons.install(Object.assign({},d,{getJSON:async path=>normalizeSeason(await getJSON(path))}));
  }});
}
const tournaments=global.KunstersTournaments;
if(tournaments&&typeof tournaments.install==='function'){
  global.KunstersTournaments=Object.freeze({install(d){
    const ALM=d.ALM,SEAS=d.SEAS;
    const safeDeps=Object.assign({},d,{
      ALM:async()=>{const a=await ALM();return Object.assign({},a,{results:Array.isArray(a?.results)?a.results:[]});},
      SEAS:async y=>normalizeSeason(await SEAS(y))
    });
    const api=tournaments.install(safeDeps);
    return Object.freeze(Object.assign({},api,{async tournamentHist(yv,nv){
      const y=Number(yv),no=Number(nv);
      if(Number.isInteger(y)&&y>=2017&&Number.isInteger(no)&&no>0){
        try{
          const s=await safeDeps.SEAS(y);
          const st=(s.tournaments||[]).find(t=>t&&Number(t.no)===no);
          const id=tournamentId(st);
          if(id){
            try{await safeDeps.getJSON(safeDeps.tUrl(id));await api.tournament(id);return;}
            catch(e){console.warn('ČGF detail není dostupný, používá se sezonní detail:',e);}
          }
          global.location.hash='#/sezona/'+y+'/turnaj/'+no;
          return;
        }catch(e){console.warn('Sezonní detail není dostupný, používá se bezpečný fallback:',e);}
      }
      return api.tournamentHist(yv,nv);
    }}));
  }});
}
})(window);
