(function(){
'use strict';

function install(deps){
    const {app, ALM, IDX, getJSON, tUrl, cgfStats, regKey, slug, table, esc, fmt, pLink, kpi, kpiA, crumbs} = deps;


async function players(){
  const [a0,cs]=await Promise.all([ALM(),cgfStats()]);
  const a=Object.assign({},a0,{players:a0.players.map(p=>Object.assign({},p,{eagles:(cs[regKey(p.reg)]||cs['n:'+slug(p.player)]||{}).eagles||0}))});
  app.innerHTML='<h1>Hráči</h1><p class="muted">'+a.players.length+' evidovaných hráčů. Kliknutím na záhlaví sloupce seřadíte.</p>'+
   table([{k:'player',label:'Hráč',f:r=>pLink(r.player)},{k:'seasons',label:'Sezóny',n:1},{k:'tournaments',label:'Turnaje',n:1},{k:'titles',label:'Tituly',n:1},{k:'wins',label:'Vítězství',n:1},{k:'podiums',label:'Pódia',n:1},{k:'avgStb',label:'Průměr STB',n:1},{k:'bestStb',label:'Nejlepší STB',n:1},{k:'avgStrokes',label:'Průměr ran',n:1,hs:1},{k:'bestStrokes',label:'Nejméně ran',n:1,hs:1},{k:'pars',label:'Par',n:1,hs:1},{k:'birdies',label:'Birdie',n:1,hs:1},{k:'eagles',label:'Eagle*',n:1}],a.players,{rowNum:1})+'<p class="muted small">* Eagle se počítá ze skórkaret naimportovaných z ČGF (almanach eagle neevidoval).</p>';
}

async function playerProfile(s){
  const [a,idx]=await Promise.all([ALM(),IDX()]);
  const p=a.players.find(x=>slug(x.player)===s);
  if(!p){app.innerHTML='<p>Hráč nenalezen. <a href="#/hraci">Seznam hráčů</a></p>';return;}
  const yrs=a.playerYears.filter(x=>x.player===p.player).sort((x,y)=>x.year-y.year);
  const fin=Object.fromEntries(a.standings.filter(x=>x.player===p.player).map(x=>[x.year,x]));
  yrs.forEach(y=>{y.finalRank=fin[y.year]?.rank;y.hcp=fin[y.year]?.hcp;});
  const res=a.results.filter(x=>x.player===p.player).sort((x,y)=>y.year-x.year||y.no-x.no);
  const titles=a.champions.filter(c=>c.player===p.player).map(c=>c.year);
  const css=await cgfStats();const cs=css[regKey(p.reg)]||css['n:'+s]||{eagles:0,eagleList:[]};
  // ČGF scorecards for this player (by registration number or name)
  const cgf=[];
  for(const t of idx.tournaments){try{const d=await getJSON(tUrl(t.tournamentId));const pl=d.players.find(x=>String(x.memberNumber)===String(p.reg)||slug(x.name)===s);if(pl)cgf.push({d,pl});}catch(e){}}
  const maxStb=Math.max(...yrs.map(y=>y.avgStb||0),1);
  app.innerHTML=crumbs('<a href="#/hraci">Hráči</a>',esc(p.player))+'<h1>'+esc(p.player)+'</h1>'+
   '<div class="meta"><span class="pill">Sezóny '+p.firstYear+'–'+p.lastYear+'</span>'+(titles.length?'<span class="pill">🏆 Mistr '+titles.join(', ')+'</span>':'')+'</div>'+
   '<div class="kpis">'+kpi(p.tournaments,'Turnajů')+kpi(p.wins,'Vítězství')+kpi(p.podiums,'Pódií')+kpi(p.titles,'Titulů')+kpi(fmt(p.avgStb),'Průměr STB')+kpi(p.bestStb,'Nejlepší STB')+kpi(fmt(p.bestStrokes),'Nejméně ran')+kpiA('#/rekord/birdie',p.pars+' / '+p.birdies+' / '+cs.eagles,'Par / Birdie / Eagle*')+'</div>'+
   (cs.eagleList.length?'<p>🦅 Eagle: '+cs.eagleList.map(x=>'<a href="#/t/'+x.d.tournamentId+'/p/'+x.p.golferId+'">'+esc(x.d.tournament.name)+', jamka '+x.h.hole+' (par '+x.h.par+', '+x.h.strokes+' rány)</a>').join('; ')+'</p>':'')+
   (cgf.length?'<h2>Skórkarty z ČGF</h2><div class="cards">'+cgf.map(({d,pl})=>'<a class="card" href="#/t/'+d.tournamentId+'/p/'+pl.golferId+'"><div class="t">'+esc(d.tournament.name)+'</div><div class="m">'+esc(d.tournament.date)+' · '+pl.rank+'. místo · '+fmt(pl.stbTotal)+' netto STB</div><div class="m">HCP '+fmt(pl.hcpBefore)+' → '+fmt(pl.hcpAfter)+'</div></a>').join('')+'</div>':'')+
   '<h2>Vývoj po sezónách</h2><div class="bars">'+yrs.map(y=>'<span>'+y.year+'</span><div class="bar" style="background:var(--g);width:'+(100*(y.avgStb||0)/maxStb).toFixed(1)+'%"></div><span>'+fmt(y.avgStb)+'</span>').join('')+'</div><p class="muted small">Průměr STB bodů v sezóně</p>'+
   table([{k:'year',label:'Rok',n:1,f:r=>'<a href="#/sezona/'+r.year+'">'+r.year+'</a>'},{k:'finalRank',label:'Konečné pořadí',n:1},{k:'hcp',label:'HCP',n:1,hs:1},{k:'tournaments',label:'Turnaje',n:1},{k:'wins',label:'Vítězství',n:1},{k:'podiums',label:'Pódia',n:1},{k:'avgStb',label:'Průměr STB',n:1},{k:'bestStb',label:'Nejlepší STB',n:1},{k:'avgStrokes',label:'Průměr ran',n:1,hs:1},{k:'pars',label:'Par',n:1,hs:1},{k:'birdies',label:'Birdie',n:1,hs:1}],yrs)+
   '<h2>Všechny výsledky ('+res.length+')</h2>'+
   table([{k:'year',label:'Rok',n:1},{k:'tournament',label:'Turnaj',f:r=>'<a href="#/turnaj/'+r.year+'/'+r.no+'">'+esc(r.tournament)+'</a>'},{k:'rank',label:'Pořadí',n:1},{k:'hcp',label:'HCP',n:1,hs:1},{k:'strokes',label:'Rány',n:1},{k:'stb',label:'STB',n:1},{k:'pars',label:'Par',n:1,hs:1},{k:'birdies',label:'Birdie',n:1,hs:1}],res);
}

  return Object.freeze({players, playerProfile});
}

window.KunstersPlayers=Object.freeze({install});
})();
