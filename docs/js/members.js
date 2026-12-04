(function(){
'use strict';
let _mem=null;
function install(deps){
const required=['getJSON','IDX','tUrl','regKey','slug'];
const missing=required.filter(k=>typeof deps?.[k]!=='function');
if(missing.length)throw new Error('KunstersMembers: chybí závislosti '+missing.join(', '));
const {getJSON,IDX,tUrl,regKey,slug}=deps;
const memberNameKey=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[.,]/g,' ').replace(/\s+/g,' ').trim().toUpperCase();
const memberGolferId=v=>{const n=Number(v);return Number.isInteger(n)&&n>0?n:null;};
async function MEM(){
  if(_mem)return _mem;
  const m=await getJSON('data/members.json').catch(e=>{console.error('KunstersMembers: members.json se nepodařilo načíst',e);return {members:[]};});
  const members=Array.isArray(m?.members)?m.members:[];
  const ignored=new Set((Array.isArray(m?.ignoredGolferIds)?m.ignoredGolferIds:[]).map(memberGolferId).filter(Boolean));
  const aliases=new Map(Object.entries(m?.aliases||{}).map(([from,to])=>[memberGolferId(from),memberGolferId(to)]).filter(([from,to])=>from&&to));
  const byId=new Map(),byNumber=new Map(),byName=new Map();
  members.forEach(member=>{
    if(!member||typeof member!=='object')return;
    const canonical=memberGolferId(member.golferId);
    if(canonical)byId.set(canonical,member);
    (Array.isArray(member.historicalGolferIds)?member.historicalGolferIds:[]).forEach(v=>{const id=memberGolferId(v);if(id)byId.set(id,member);});
    (Array.isArray(member.cgfNumbers)?member.cgfNumbers:[]).forEach(v=>{const n=regKey(v);if(n)byNumber.set(n,member);});
    const nk=memberNameKey(member.name);if(nk){const a=byName.get(nk)||[];a.push(member);byName.set(nk,a);}
  });
  const resolve=p=>{
    if(!p)return null;
    const rawId=memberGolferId(p.golferId??p.playerId??p.cgfGolferId);
    if(rawId){if(ignored.has(rawId))return null;const id=aliases.get(rawId)||rawId;return byId.get(id)||null;}
    const number=regKey(p.memberNumber??p.reg??p.registrationNumber??p.cgfNumber);
    if(number)return byNumber.get(number)||null;
    const matches=byName.get(memberNameKey(p.name))||[];
    return matches.length===1?matches[0]:null;
  };
  _mem={members,resolve,is:p=>Boolean(resolve(p)),name:p=>resolve(p)?.name||p?.name||'',canonicalGolferId:p=>resolve(p)?.golferId??null};
  return _mem;
}
// Hráči sezóny KUNSTERS v jednotlivých turnajích ČGF: tournamentId -> golferId členů, kteří v sezóně
// turnaj odehráli. Hosté (člen tour bez přihlášky do sezóny) a hráči mimo pořadí se nepočítají.
let _season=null;
function seasonFilter(){
  return _season||(_season=(async()=>{
    const M=await MEM();const by=new Map();
    const seasons=await Promise.all(Array.from({length:11},(_,i)=>getJSON('data/seasons/'+(2017+i)+'.json').catch(()=>null)));
    for(const s of seasons){
      for(const t of (s?.tournaments||[])){
        const id=t.cgfId??t.cgfTournamentId;if(!id)continue;
        const set=by.get(String(id))||new Set();by.set(String(id),set);
        (s.players||[]).forEach(p=>{if(!(p.results||[]).some(r=>r&&+r.no===+t.no&&r.played))return;const m=M.resolve({reg:p.reg,name:p.name})||M.resolve({name:p.name});if(m)set.add(m.golferId);});
      }
    }
    return (tournamentId,p)=>{const m=M.resolve(p);return Boolean(m)&&Boolean(by.get(String(tournamentId))?.has(m.golferId));};
  })());
}
async function cgfStats(){
  const idx=await IDX();const m={};const M=await MEM();const inSeason=await seasonFilter();
  const tournaments=Array.isArray(idx?.tournaments)?idx.tournaments:[];
  // Importy se stahují souběžně (dřív jeden po druhém), zpracují se ve stejném pořadí.
  const loaded=await Promise.all(tournaments.map(t=>t?.tournamentId?getJSON(tUrl(t.tournamentId)).catch(e=>e):null));
  for(const [i,t] of tournaments.entries()){
    try{
      if(!t?.tournamentId){console.warn('KunstersMembers: turnaj bez tournamentId byl přeskočen',t);continue;}
      const d=loaded[i];if(d instanceof Error)throw d;
      if(!Array.isArray(d?.players)){console.warn('KunstersMembers: import nemá pole players',t.tournamentId);continue;}
      d.players.forEach(p=>{
        const holes=Array.isArray(p?.holes)?p.holes:[];
        if(!inSeason(t.tournamentId,p)||!holes.some(h=>h&&h.strokes!=null))return;
        // Jeden záznam na hráče: registrační číslo ČGF se mění při přestupu do jiného klubu.
        const g='g:'+M.canonicalGolferId(p);
        const s=m[g]||(m[g]={rounds:0,eagles:0,birdies:0,pars:0,bogeys:0,doubles:0,worse:0,picked:0,holes:0,hio:0,albatros:0,eagleList:[],albatrosList:[],hioList:[]});
        m[regKey(p.memberNumber)]=s;m['n:'+slug(p.name)]=s;s.rounds++;s.name=s.name||M.name(p);
        holes.forEach(h=>{if(!h)return;s.holes++;if(h.pickedUp||h.type==='PICKED UP'){s.picked++;return;}const r=h.relativeToPar;if(r==null)return;if(h.type==='HOLE IN ONE'){s.hio++;s.hioList.push({d,p,h});}else if(h.type==='ALBATROS'){s.albatros++;s.albatrosList.push({d,p,h});}else if(h.type==='EAGLE'){s.eagles++;s.eagleList.push({d,p,h});}else if(r===-1)s.birdies++;else if(r===0)s.pars++;else if(r===1)s.bogeys++;else if(r===2)s.doubles++;else s.worse++;});
      });
    }catch(e){console.error('KunstersMembers: statistiky turnaje se nepodařilo načíst',t?.tournamentId,e);}
  }
  return m;
}
return Object.freeze({MEM,cgfStats,seasonFilter});
}
window.KunstersMembers=Object.freeze({install});
})();
