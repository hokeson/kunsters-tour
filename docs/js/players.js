(function(){
'use strict';

function install(deps){
  const required=['ALM','IDX','getJSON','tUrl','cgfStats','MEM','regKey','slug','table','esc','fmt','pLink','kpi','kpiA','crumbs'];
  const missing=required.filter(k=>typeof deps?.[k]!=='function');
  if(!deps?.app||!('innerHTML' in deps.app))missing.push('app');
  if(missing.length)throw new Error('KunstersPlayers: chybí závislosti '+missing.join(', '));
  const {app,ALM,IDX,getJSON,tUrl,cgfStats,MEM,regKey,slug,table,esc,fmt,pLink,kpi,kpiA,crumbs}=deps;
  const A=v=>Array.isArray(v)?v:[];

async function players(){
  const [a0,cs]=await Promise.all([ALM(),cgfStats()]);
  const source=A(a0?.players);
  const a=Object.assign({},a0,{players:source.map(p=>Object.assign({},p,{eagles:(cs[regKey(p?.reg)]||cs['n:'+slug(p?.player)]||{}).eagles||0}))});
  app.innerHTML='<h1>Hráči</h1><p class="muted">'+a.players.length+' evidovaných hráčů. Kliknutím na záhlaví sloupce seřadíte.</p>'+table([{k:'player',label:'Hráč',f:r=>pLink(r.player)},{k:'seasons',label:'Sezóny',n:1},{k:'tournaments',label:'Turnaje',n:1},{k:'titles',label:'Tituly',n:1},{k:'wins',label:'Vítězství',n:1},{k:'podiums',label:'Pódia',n:1},{k:'avgStb',label:'Průměr STB',n:1},{k:'bestStb',label:'Nejlepší STB',n:1},{k:'avgStrokes',label:'Průměr ran',n:1,hs:1},{k:'bestStrokes',label:'Nejméně ran',n:1,hs:1},{k:'pars',label:'Par',n:1,hs:1},{k:'birdies',label:'Birdie',n:1,hs:1},{k:'eagles',label:'Eagle*',n:1}],a.players,{rowNum:1})+'<p class="muted small">* Eagle se počítá ze skórkaret naimportovaných z ČGF (almanach eagle neevidoval).</p>';
}

async function playerProfile(s){
  s=String(s||'');
  const [a,idx,M]=await Promise.all([ALM(),IDX(),MEM()]);
  const allPlayers=A(a?.players),p=allPlayers.find(x=>slug(x?.player)===s);
  if(!p){app.innerHTML='<p>Hráč nenalezen. <a href="#/hraci">Seznam hráčů</a></p>';return;}
  const yrs=A(a?.playerYears).filter(x=>x?.player===p.player).map(x=>Object.assign({},x)).sort((x,y)=>x.year-y.year);
  const fin=Object.fromEntries(A(a?.standings).filter(x=>x?.player===p.player).map(x=>[x.year,x]));
  yrs.forEach(y=>{y.finalRank=fin[y.year]?.rank;y.hcp=fin[y.year]?.hcp;});
  const res=A(a?.results).filter(x=>x?.player===p.player).slice().sort((x,y)=>y.year-x.year||y.no-x.no);
  const titles=A(a?.champions).filter(c=>c?.player===p.player).map(c=>c.year);
  const css=await cgfStats(),cs=css[regKey(p.reg)]||css['n:'+s]||{eagles:0,eagleList:[]};
  const canonical=M.resolve({reg:p.reg,name:p.player});
  const cgf=[];
  for(const t of A(idx?.tournaments)){
    try{
      if(!t?.tournamentId)continue;
      const d=await getJSON(tUrl(t.tournamentId)),importPlayers=A(d?.players);
      let pl=null;
      if(canonical)pl=importPlayers.find(x=>M.resolve(x)?.golferId===canonical.golferId);
      if(!pl&&p.reg)pl=importPlayers.find(x=>regKey(x?.memberNumber)===regKey(p.reg));
      if(!pl&&!canonical)pl=importPlayers.find(x=>slug(x?.name)===s);
      if(pl)cgf.push({d,pl});
    }catch(e){console.error('KunstersPlayers: skórkartu se nepodařilo načíst',t?.tournamentId,e);}
  }
  const maxStb=Math.max(...yrs.map(y=>Number(y.avgStb)||0),1);
  app.innerHTML=crumbs('<a href="#/hraci">Hráči</a>',esc(p.player))+'<h1>'+esc(p.player)+'</h1><div class="meta"><span class="pill">Sezóny '+fmt(p.firstYear)+'–'+fmt(p.lastYear)+'</span>'+(titles.length?'<span class="pill">&#127942; Mistr '+titles.join(', ')+'</span>':'')+'</div><div class="kpis">'+kpi(fmt(p.tournaments),'Turnajů')+kpi(fmt(p.wins),'Vítězství')+kpi(fmt(p.podiums),'Pódií')+kpi(fmt(p.titles),'Titulů')+kpi(fmt(p.avgStb),'Průměr STB')+kpi(fmt(p.bestStb),'Nejlepší STB')+kpi(fmt(p.bestStrokes),'Nejméně ran')+kpiA('#/rekord/birdie',fmt(p.pars)+' / '+fmt(p.birdies)+' / '+fmt(cs.eagles),'Par / Birdie / Eagle*')+'</div>'+(A(cs.eagleList).length?'<p>&#129413; Eagle: '+A(cs.eagleList).map(x=>'<a href="#/t/'+esc(x.d?.tournamentId)+'/p/'+esc(x.p?.golferId)+'">'+esc(x.d?.tournament?.name)+', jamka '+fmt(x.h?.hole)+' (par '+fmt(x.h?.par)+', '+fmt(x.h?.strokes)+' rány)</a>').join('; ')+'</p>':'')+(cgf.length?'<h2>Skórkarty z ČGF</h2><div class="cards">'+cgf.map(({d,pl})=>'<a class="card" href="#/t/'+esc(d.tournamentId)+'/p/'+esc(pl.golferId)+'"><div class="t">'+esc(d.tournament?.name)+'</div><div class="m">'+esc(d.tournament?.date)+' · '+fmt(pl.rank)+'. místo · '+fmt(pl.stbTotal)+' netto STB</div><div class="m">HCP '+fmt(pl.hcpBefore)+' → '+fmt(pl.hcpAfter)+'</div></a>').join('')+'</div>':'')+'<h2>Vývoj po sezónách</h2><div class="bars">'+yrs.map(y=>'<span>'+fmt(y.year)+'</span><div class="bar" style="background:var(--g);width:'+(100*(Number(y.avgStb)||0)/maxStb).toFixed(1)+'%"></div><span>'+fmt(y.avgStb)+'</span>').join('')+'</div><p class="muted small">Průměr STB bodů v sezóně</p>'+table([{k:'year',label:'Rok',n:1,f:r=>'<a href="#/sezona/'+r.year+'">'+r.year+'</a>'},{k:'finalRank',label:'Konečné pořadí',n:1},{k:'hcp',label:'HCP',n:1,hs:1},{k:'tournaments',label:'Turnaje',n:1},{k:'wins',label:'Vítězství',n:1},{k:'podiums',label:'Pódia',n:1},{k:'avgStb',label:'Průměr STB',n:1},{k:'bestStb',label:'Nejlepší STB',n:1},{k:'avgStrokes',label:'Průměr ran',n:1,hs:1},{k:'pars',label:'Par',n:1,hs:1},{k:'birdies',label:'Birdie',n:1,hs:1}],yrs)+'<h2>Všechny výsledky ('+res.length+')</h2>'+table([{k:'year',label:'Rok',n:1},{k:'tournament',label:'Turnaj',f:r=>'<a href="#/turnaj/'+r.year+'/'+r.no+'">'+esc(r.tournament)+'</a>'},{k:'rank',label:'Pořadí',n:1},{k:'hcp',label:'HCP',n:1,hs:1},{k:'strokes',label:'Rány',n:1},{k:'stb',label:'STB',n:1},{k:'pars',label:'Par',n:1,hs:1},{k:'birdies',label:'Birdie',n:1,hs:1}],res);
}

  return Object.freeze({players,playerProfile});
}
window.KunstersPlayers=Object.freeze({install});
})();