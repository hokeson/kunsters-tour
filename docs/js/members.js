(function(){
'use strict';
let _mem=null;
function install(deps){
const {getJSON,IDX,tUrl,regKey,slug}=deps;
const memberNameKey=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[.,]/g,' ').replace(/\s+/g,' ').trim().toUpperCase();
const memberGolferId=v=>{const n=Number(v);return Number.isInteger(n)&&n>0?n:null;};
async function MEM(){
  if(_mem)return _mem;
  const m=await getJSON('data/members.json').catch(()=>({members:[]}));
  const members=Array.isArray(m.members)?m.members:[];
  const ignored=new Set((m.ignoredGolferIds||[]).map(memberGolferId).filter(Boolean));
  const aliases=new Map(Object.entries(m.aliases||{}).map(([from,to])=>[memberGolferId(from),memberGolferId(to)]).filter(([from,to])=>from&&to));
  const byId=new Map(),byNumber=new Map(),byName=new Map();
  members.forEach(member=>{
    const canonical=memberGolferId(member.golferId);
    if(canonical)byId.set(canonical,member);
    (member.historicalGolferIds||[]).forEach(v=>{const id=memberGolferId(v);if(id)byId.set(id,member);});
    (member.cgfNumbers||[]).forEach(v=>{const n=regKey(v);if(n)byNumber.set(n,member);});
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
async function cgfStats(){
  const idx=await IDX();const m={};const M=await MEM();
  for(const t of idx.tournaments){try{const d=await getJSON(tUrl(t.tournamentId));
    d.players.forEach(p=>{if(!M.is(p)||!p.holes.some(h=>h.strokes!=null))return;const k=regKey(p.memberNumber);const s=m[k]||(m[k]={rounds:0,eagles:0,birdies:0,pars:0,bogeys:0,doubles:0,worse:0,picked:0,holes:0,hio:0,eagleList:[]});m['n:'+slug(p.name)]=s;s.rounds++;s.name=s.name||M.name(p);
      p.holes.forEach(h=>{s.holes++;if(h.pickedUp||h.type==='PICKED UP'){s.picked++;return;}const r=h.relativeToPar;if(r==null)return;if(h.type==='HOLE IN ONE')s.hio++;if(r<=-2){s.eagles++;s.eagleList.push({d,p,h});}else if(r===-1)s.birdies++;else if(r===0)s.pars++;else if(r===1)s.bogeys++;else if(r===2)s.doubles++;else s.worse++;});});}catch(e){}}
  return m;
}
return Object.freeze({MEM,cgfStats});
}
window.KunstersMembers=Object.freeze({install});
})();
