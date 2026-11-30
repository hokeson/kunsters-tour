(function(global){
'use strict';
function install(d, previous){
  if(!previous||typeof previous!=='object')return previous;
  const app=d&&d.app;
  const esc=d&&d.esc||String;
  const getJSON=d&&d.getJSON;
  const RULES=Array.isArray(d&&d.RULES)?d.RULES:[];
  const titleOf=h=>String(h&&h.textContent||'').trim();
  const sectionNodes=h=>{const out=[];for(let n=h;n;n=n.nextSibling){if(n!==h&&n.nodeType===1&&/^H[12]$/.test(n.tagName))break;out.push(n)}return out};
  const findHeading=label=>[...app.querySelectorAll('h2')].find(h=>titleOf(h).startsWith(label));
  const moveBlockBefore=(heading,target)=>{if(!heading||!target||heading===target)return;sectionNodes(heading).forEach(n=>app.insertBefore(n,target));};
  async function headcoverEvents(){
    if(!global.KunstersHeadcovers?.build)return [];
    try{return (await global.KunstersHeadcovers.build()).events||[]}catch(e){console.warn('Kunsters season headcovers unavailable',e);return []}
  }
  const textHolder=x=>{
    if(!x)return '–';
    if(x.unresolved)return (x.players||x.tied||[]).join(' / ')||'–';
    return x.player||'–';
  };
  async function tournamentAwards(year,no){
    const events=await headcoverEvents();
    const e=events.find(x=>+x.year===+year&&+x.no===+no);
    if(!e)return '';
    return '<div class="kpi"><div class="v">🐯 '+esc(textHolder(e.tiger))+'</div><div class="l">Tygřík</div></div><div class="kpi"><div class="v">🐷 '+esc(textHolder(e.pig))+'</div><div class="l">Prasátko</div></div>';
  }
  async function injectSeason(year){
    if(+year<2023)return;
    const events=(await headcoverEvents()).filter(x=>+x.year===+year).sort((a,b)=>a.no-b.no);
    if(!events.length)return;
    const h=findHeading('Turnaje sezóny');
    if(!h)return;
    const s=document.createElement('section');
    s.className='season-headcovers';
    s.innerHTML='<h2>Headcovery</h2><div class="hc-season-grid">'+events.map(e=>'<div class="hc-season-item"><a href="#/sezona/'+year+'/turnaj/'+e.no+'"><b>'+e.no+'. '+esc(e.name||'Turnaj')+'</b></a><span>🐯 '+esc(textHolder(e.tiger))+'</span><span>🐷 '+esc(textHolder(e.pig))+'</span></div>').join('')+'</div>';
    app.insertBefore(s,h);
  }
  function reorderSeason(){
    const points=findHeading('Výsledky');
    const finalH=findHeading('Konečné pořadí');
    if(finalH){finalH.textContent='Konečné pořadí podle výsledků KUNSTERS';if(points)moveBlockBefore(finalH,points)}
  }
  async function fillHistoricPoints(year,no){
    if(!getJSON||(+year!==2025&&+year!==2026))return;
    let s;try{s=await getJSON('data/seasons/'+year+'.json')}catch(e){return}
    const t=(s.tournaments||[]).find(x=>+x.no===+no);if(!t)return;
    const rule=RULES.find(x=>+x.year===+year)||{};
    const placeScale=String(rule.place||'50/35/25/20/15/10/5/3').split('/').map(Number);
    const parValue=Number(rule.par)||2,birdieValue=Number(rule.birdie)||5,coef=Number(t.coef)||1;
    const data=(s.players||[]).map(p=>({p,r:(p.results||[]).find(r=>+r.no===+no)})).filter(x=>x.r&&x.r.played).map(x=>x.r).sort((a,b)=>(a.place??99)-(b.place??99));
    const table=[...app.querySelectorAll('table.season')].find(tb=>[...tb.querySelectorAll('th')].some(th=>titleOf(th)==='Body za pořadí dle STB'));
    if(!table)return;
    const rows=[...table.querySelectorAll('tbody tr')];
    rows.forEach((tr,i)=>{const r=data[i];if(!r)return;const td=[...tr.children],place=Number(r.place),placePts=r.placePts??(place>=1&&place<=placeScale.length?placeScale[place-1]:0),parPts=r.parPts??((Number(r.pars)||0)*parValue),birdiePts=r.birdiePts??((Number(r.birdies)||0)*birdieValue);if(td[6])td[6].textContent=placePts;if(td[7])td[7].textContent=parPts;if(td[8])td[8].textContent=birdiePts;if(coef!==1&&td[10]&&(r.bonus==null||r.bonus===''))td[10].textContent=Math.round((Number(r.total)||0)*coef);});
  }
  const out=Object.assign({},previous);
  if(typeof previous.season==='function')out.season=async y=>{await previous.season(y);reorderSeason();await injectSeason(y);};
  if(typeof previous.seasonTournament==='function')out.seasonTournament=async(y,no)=>{await previous.seasonTournament(y,no);await fillHistoricPoints(y,no);if(+y>=2023){const awards=await tournamentAwards(y,no);const k=app.querySelector('.kpis');if(k&&awards)k.insertAdjacentHTML('beforeend',awards)}};
  return Object.freeze(out);
}
global.KunstersSeasonHeadcovers=Object.freeze({install});
})(window);