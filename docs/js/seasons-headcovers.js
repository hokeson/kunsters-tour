(function(global){
'use strict';
const A=v=>Array.isArray(v)?v:[];
const heading=(app,text)=>[...app.querySelectorAll('h2')].find(h=>h.textContent.trim().startsWith(text));
// Restored from 5e9d543 (dropped in 1bec5c2): season HCP before/after and KUNSTERS points in the final standings.
// Member identity from data/members.json (cgfNumbers, then unique name), so historical typos in season reg numbers still match ČGF imports.
const nameKey=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[.,]/g,' ').replace(/\s+/g,' ').trim().toUpperCase();
let memberKeyCache=null;
async function memberKey(deps){
  if(memberKeyCache)return memberKeyCache;
  let m={};try{m=await deps.getJSON('data/members.json');}catch(e){}
  const byReg=new Map(),byName=new Map();
  A(m.members).forEach(x=>{const id='m'+(x.golferId??x.name);A(x.cgfNumbers).forEach(n=>{const r=deps.regKey(n);if(r)byReg.set(r,id);});const k=nameKey(x.name);if(k)byName.set(k,byName.has(k)?null:id);});
  return memberKeyCache=(reg,name)=>{const r=deps.regKey(reg);return (r&&byReg.get(r))||byName.get(nameKey(name))||(r?'r'+r:null);};
}
async function cgfSeasonHcp(year,deps,api){
  const period=new Map(),K=await memberKey(deps);let c;try{c=await api.seasonCtx(year);}catch(e){return period;}
  A(c?.s?.players).forEach(p=>{const reg=K(p.reg,p.name);if(!reg)return;const x={};if(p.hcpBefore!=null)x.before=p.hcpBefore;if(p.hcpAfter!=null)x.after=p.hcpAfter;if(x.before!=null||x.after!=null)period.set(reg,x);});
  const tournaments=A(c?.s?.tournaments).slice().sort((x,y)=>(+x.no||0)-(+y.no||0));
  for(const t of tournaments){const z=c?.imp?.[t.no];A(z?.players).forEach(p=>{const reg=K(p.memberNumber,p.name);if(!reg)return;const x=period.get(reg)||{};if(x.before==null&&p.hcpBefore!=null)x.before=p.hcpBefore;if(p.hcpAfter!=null)x.after=p.hcpAfter;period.set(reg,x);});}
  return period;
}
async function enhanceFinalTable(app,year,deps,api){
  const h=heading(app,'Konečné pořadí'),table=h?.nextElementSibling?.querySelector('table')||(h?.nextElementSibling?.tagName==='TABLE'?h.nextElementSibling:null);if(!table||table.dataset.seasonEnhanced)return;
  const a=await deps.ALM(),st=A(a?.standings).filter(x=>x&&+x.year===+year).sort((a,b)=>a.rank-b.rank),period=await cgfSeasonHcp(year,deps,api),K=await memberKey(deps),hr=table.tHead?.rows?.[0];if(!hr||hr.cells.length<3)return;
  hr.cells[2].textContent='HCP po sezóně';const before=document.createElement('th');before.className='n';before.textContent='HCP před sezónou';hr.insertBefore(before,hr.cells[2]);const pts=document.createElement('th');pts.className='n';pts.textContent='KUNSTERS body';hr.insertBefore(pts,hr.cells[4]);
  [...table.tBodies[0].rows].forEach((tr,i)=>{const s=st[i]||{},x=period.get(K(s.reg,s.player))||{},b=document.createElement('td');b.className='n';b.textContent=deps.fmt(x.before);tr.insertBefore(b,tr.cells[2]);tr.cells[3].textContent=deps.fmt(x.after);const p=document.createElement('td');p.className='n';p.textContent='–';tr.insertBefore(p,tr.cells[4]);});table.dataset.seasonEnhanced='1';
  try{const c=await api.seasonCtx(year),ts=A(c?.s?.tournaments).slice().sort((x,y)=>(+x.no||0)-(+y.no||0)),withImp=ts.filter(t=>c?.imp?.[t.no]),hasStatic=A(c?.s?.players).some(p=>p.hcpBefore!=null||p.hcpAfter!=null);if(!hasStatic&&withImp.length&&withImp.length<ts.length){const f=withImp[0],l=withImp[withImp.length-1],note=document.createElement('p');note.className='muted small season-hcp-note';note.textContent='HCP podle výsledků ČGF: před sezónou = HCP před '+f.no+'. turnajem, po sezóně = HCP po '+l.no+'. turnaji. Výsledky ČGF jsou k dispozici pro '+withImp.length+' z '+ts.length+' turnajů.';(table.closest('.scroll')||table).insertAdjacentElement('afterend',note);}}catch(e){}
  try{const c=await api.seasonCtx(year),points=new Map(A(c?.s?.players).map(p=>[K(p.reg,p.name),p.best]));[...table.tBodies[0].rows].forEach((tr,i)=>{const s=st[i]||{};tr.cells[4].textContent=deps.fmt(points.get(K(s.reg,s.player)));});}catch(e){console.info('KunstersSeasonsHeadcovers: historické KUNSTERS body nejsou v samostatných datech sezóny',year);}
}
function install(d, previous){
  if(!previous||typeof previous!=='object')return previous;
  const app=d&&d.app,esc=d&&d.esc||String,getJSON=d&&d.getJSON,pLink=d&&d.pLink||esc,RULES=Array.isArray(d&&d.RULES)?d.RULES:[];
  const titleOf=h=>String(h&&h.textContent||'').trim();
  const sectionNodes=h=>{const out=[];for(let n=h;n;n=n.nextSibling){if(n!==h&&n.nodeType===1&&/^H[12]$/.test(n.tagName))break;out.push(n)}return out};
  const findHeading=label=>[...app.querySelectorAll('h2')].find(h=>titleOf(h).startsWith(label));
  const moveBlockBefore=(heading,target)=>{if(!heading||!target||heading===target)return;sectionNodes(heading).forEach(n=>app.insertBefore(n,target));};
  let cache=null;
  async function headcoverEvents(){if(cache)return cache;if(!global.KunstersHeadcovers?.build)return [];try{return cache=(await global.KunstersHeadcovers.build()).events||[]}catch(e){console.warn('Kunsters season headcovers unavailable',e);return []}}
  const textHolder=x=>!x?'–':x.unresolved?((x.players||x.tied||[]).join(' / ')||'–'):(x.player||'–');
  const counts=(events,key)=>{const m=new Map();events.forEach(e=>{const x=e[key];if(x&&!x.unresolved&&x.player)m.set(x.player,(m.get(x.player)||0)+1)});return [...m].map(([player,count])=>({player,count})).sort((a,b)=>b.count-a.count||a.player.localeCompare(b.player,'cs'));};
  const holderList=(rows,icon)=>rows.length?rows.map(x=>'<span class="season-hc-player">'+icon.repeat(x.count)+' '+pLink(x.player)+'</span>').join(' · '):'<span class="muted">–</span>';
  async function tournamentAwards(year,no){const events=await headcoverEvents(),e=events.find(x=>+x.year===+year&&+x.no===+no);if(!e)return '';return '<div class="kpi"><div class="v">🐯 '+esc(textHolder(e.tiger))+'</div><div class="l">Tygřík</div></div><div class="kpi"><div class="v">🐷 '+esc(textHolder(e.pig))+'</div><div class="l">Prasátko</div></div>';}
  async function injectSeason(year){
    if(+year<2023)return;
    const events=(await headcoverEvents()).filter(x=>+x.year===+year).sort((a,b)=>a.no-b.no);if(!events.length)return;
    const h=findHeading('Turnaje sezóny');if(!h)return;
    const t=counts(events,'tiger'),p=counts(events,'pig'),s=document.createElement('section');s.className='season-headcovers';
    s.innerHTML='<h2>Headcovery '+year+'</h2><div class="meta"><span class="pill">'+holderList(t,'🐯')+'</span><span class="pill">'+holderList(p,'🐷')+'</span><a class="pill" href="#/headcovery">Kompletní historie →</a></div>';
    app.insertBefore(s,h);
  }
  function reorderSeason(){const points=findHeading('Výsledky'),finalH=findHeading('Konečné pořadí');if(finalH){finalH.textContent='Konečné pořadí podle výsledků KUNSTERS';if(points)moveBlockBefore(finalH,points)}}
  async function fillHistoricPoints(year,no){if(!getJSON||(+year!==2025&&+year!==2026))return;let s;try{s=await getJSON('data/seasons/'+year+'.json')}catch(e){return}const t=(s.tournaments||[]).find(x=>+x.no===+no);if(!t)return;const rule=RULES.find(x=>+x.year===+year)||{},placeScale=String(rule.place||'50/35/25/20/15/10/5/3').split('/').map(Number),parValue=Number(rule.par)||2,birdieValue=Number(rule.birdie)||5,coef=Number(t.coef)||1,data=(s.players||[]).map(p=>({p,r:(p.results||[]).find(r=>+r.no===+no)})).filter(x=>x.r&&x.r.played).map(x=>x.r).sort((a,b)=>(a.place??99)-(b.place??99)),table=[...app.querySelectorAll('table.season')].find(tb=>[...tb.querySelectorAll('th')].some(th=>titleOf(th)==='Body za pořadí dle STB'));if(!table)return;[...table.querySelectorAll('tbody tr')].forEach((tr,i)=>{const r=data[i];if(!r)return;const td=[...tr.children],place=Number(r.place),placePts=r.placePts??(place>=1&&place<=placeScale.length?placeScale[place-1]:0),parPts=r.parPts??((Number(r.pars)||0)*parValue),birdiePts=r.birdiePts??((Number(r.birdies)||0)*birdieValue);if(td[6])td[6].textContent=placePts;if(td[7])td[7].textContent=parPts;if(td[8])td[8].textContent=birdiePts;if(coef!==1&&td[10]&&(r.bonus==null||r.bonus===''))td[10].textContent=Math.round((Number(r.total)||0)*coef);});}
  const out=Object.assign({},previous);
  if(typeof previous.season==='function')out.season=async y=>{await previous.season(y);reorderSeason();try{await enhanceFinalTable(app,y,d,previous);}catch(e){console.warn('Kunsters season final table enhancement failed',e);}await injectSeason(y);};
  if(typeof previous.seasonTournament==='function')out.seasonTournament=async(y,no)=>{await previous.seasonTournament(y,no);await fillHistoricPoints(y,no);if(+y>=2023){const awards=await tournamentAwards(y,no),k=app.querySelector('.kpis');if(k&&awards)k.insertAdjacentHTML('beforeend',awards)}};
  return Object.freeze(out);
}
global.KunstersSeasonHeadcovers=Object.freeze({install});
})(window);