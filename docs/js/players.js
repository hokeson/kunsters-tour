(function(){
'use strict';

function install(deps){
  const required=['ALM','IDX','getJSON','tUrl','cgfStats','MEM','regKey','slug','table','esc','fmt','pLink','kpi','kpiA','crumbs'];
  const missing=required.filter(k=>typeof deps?.[k]!=='function');
  if(!deps?.app||!('innerHTML' in deps.app))missing.push('app');
  if(missing.length)throw new Error('KunstersPlayers: chybí závislosti '+missing.join(', '));
  const {app,ALM,IDX,getJSON,tUrl,cgfStats,MEM,regKey,slug,table,esc,fmt,pLink,kpi,kpiA,crumbs}=deps;
  const A=v=>Array.isArray(v)?v:[];
  const nk=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[.,]/g,' ').replace(/\s+/g,' ').trim().toUpperCase();
  async function headcovers(){try{return await window.KunstersHeadcovers.build();}catch(e){console.error('KunstersPlayers: headcovery se nepodařilo načíst',e);return {events:[]};}}
  const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
  function courseRows(res,courses){
    const by={};A(courses).forEach(c=>A(c.tournaments).forEach(k=>by[k]=c));
    const g=new Map();
    res.filter(r=>Number.isFinite(r.stb)).forEach(r=>{const c=by[r.year+'/'+r.no];if(!c)return;if(!g.has(c))g.set(c,[]);g.get(c).push(r);});
    return [...g].map(([c,rs])=>{const stb=rs.map(r=>r.stb),st=rs.map(r=>r.strokes).filter(Number.isFinite);
      return {course:c.name,lat:c.lat,lon:c.lon,n:rs.length,lastYear:Math.max(...rs.map(r=>r.year)),bestStb:Math.max(...stb),worstStb:Math.min(...stb),avgStb:avg(stb),bestStrokes:st.length?Math.min(...st):null,worstStrokes:st.length?Math.max(...st):null,avgStrokes:avg(st)};
    }).sort((x,y)=>y.n-x.n||y.avgStb-x.avgStb);
  }
  function loadLeaflet(){
    if(window.L)return Promise.resolve(window.L);
    const css=document.createElement('link');css.rel='stylesheet';css.href='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css';document.head.appendChild(css);
    return new Promise((ok,ko)=>{const js=document.createElement('script');js.src='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js';js.onload=()=>ok(window.L);js.onerror=ko;document.head.appendChild(js);});
  }
  async function courseMap(id,rows){
    const pts=rows.filter(r=>Number.isFinite(r.lat)&&Number.isFinite(r.lon));
    const el=document.getElementById(id);if(!el||!pts.length)return;
    try{
      const L=await loadLeaflet();
      const m=L.map(el,{scrollWheelZoom:false});
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'&copy; OpenStreetMap'}).addTo(m);
      const max=Math.max(...pts.map(r=>r.n));
      pts.forEach(r=>L.circleMarker([r.lat,r.lon],{radius:6+10*r.n/max,color:'#005e43',fillColor:'#2e9b5f',fillOpacity:.7,weight:2}).bindTooltip(esc(r.course)+' · '+r.n+'× · průměr '+fmt(r.avgStb)+' STB').addTo(m));
      m.fitBounds(pts.map(r=>[r.lat,r.lon]),{padding:[24,24],maxZoom:10});
    }catch(e){console.error('KunstersPlayers: mapu se nepodařilo načíst',e);el.remove();}
  }
  function awards(events,name){const key=nk(name);const out={tiger:0,pig:0};A(events).forEach(e=>['tiger','pig'].forEach(type=>{const x=e[type];if(x&&!x.unresolved&&x.player&&nk(x.player)===key)out[type]++;}));return out;}

async function players(){
  const [a0,cs,hc]=await Promise.all([ALM(),cgfStats(),headcovers()]);
  const source=A(a0?.players);
  const a=Object.assign({},a0,{players:source.map(p=>{const aw=awards(hc.events,p.player);return Object.assign({},p,{...(c=>({eagles:c.eagles||0,albatros:c.albatros||0,hio:c.hio||0}))(cs[regKey(p?.reg)]||cs['n:'+slug(p?.player)]||{}),tigers:aw.tiger,pigs:aw.pig});})});
  app.innerHTML='<h1>Hráči</h1><p class="muted">'+a.players.length+' evidovaných hráčů. Kliknutím na záhlaví sloupce seřadíte.</p>'+table([{k:'player',label:'Hráč',f:r=>pLink(r.player)},{k:'seasons',label:'Sezóny',n:1},{k:'tournaments',label:'Turnaje',n:1},{k:'titles',label:'Tituly',n:1},{k:'wins',label:'Vítězství',n:1},{k:'podiums',label:'Pódia',n:1},{k:'tigers',label:'🐯',n:1},{k:'pigs',label:'🐷',n:1},{k:'avgStb',label:'Průměr STB',n:1},{k:'bestStb',label:'Nejlepší STB',n:1},{k:'avgStrokes',label:'Průměr ran',n:1,hs:1},{k:'bestStrokes',label:'Nejméně ran',n:1,hs:1},{k:'pars',label:'Par',n:1,hs:1},{k:'birdies',label:'Birdie',n:1,hs:1},{k:'eagles',label:'Eagle*',n:1},{k:'albatros',label:'Albatros*',n:1,hs:1},{k:'hio',label:'HIO*',n:1,hs:1}],a.players,{rowNum:1})+'<p class="muted small">🐯 vítěz turnaje · 🐷 nejnižší STB, podle historických pravidel platných v dané sezóně. * Eagle, albatros a HIO se počítají ze skórkaret naimportovaných z ČGF.</p>';
}

async function playerProfile(s){
  s=String(s||'');
  const [a,idx,M,hc,crs]=await Promise.all([ALM(),IDX(),MEM(),headcovers(),getJSON('data/courses.json').catch(e=>{console.error('KunstersPlayers: hřiště se nepodařilo načíst',e);return {courses:[]};})]);
  const allPlayers=A(a?.players),p=allPlayers.find(x=>slug(x?.player)===s);
  if(!p){app.innerHTML='<p>Hráč nenalezen. <a href="#/hraci">Seznam hráčů</a></p>';return;}
  const aw=awards(hc.events,p.player);
  const yrs=A(a?.playerYears).filter(x=>x?.player===p.player).map(x=>Object.assign({},x)).sort((x,y)=>x.year-y.year);
  const fin=Object.fromEntries(A(a?.standings).filter(x=>x?.player===p.player).map(x=>[x.year,x]));
  yrs.forEach(y=>{y.finalRank=fin[y.year]?.rank;y.hcp=fin[y.year]?.hcp;});
  const res=A(a?.results).filter(x=>x?.player===p.player).slice().sort((x,y)=>y.year-x.year||y.no-x.no);
  const titles=A(a?.champions).filter(c=>c?.player===p.player).map(c=>c.year);
  const css=await cgfStats(),cs=css[regKey(p.reg)]||css['n:'+s]||{eagles:0,albatros:0,hio:0,eagleList:[],albatrosList:[],hioList:[]};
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
  const strokes=res.map(x=>x.strokes).filter(Number.isFinite),worstStrokes=strokes.length?Math.max(...strokes):null;
  const maxStb=Math.max(...yrs.map(y=>Number(y.avgStb)||0),1);
  const courses=courseRows(res,crs?.courses);
  app.innerHTML=crumbs('<a href="#/hraci">Hráči</a>',esc(p.player))+'<h1>'+esc(p.player)+'</h1><div class="meta"><span class="pill">Sezóny '+fmt(p.firstYear)+'–'+fmt(p.lastYear)+'</span>'+(titles.length?'<span class="pill">&#127942; Mistr '+titles.join(', ')+'</span>':'')+(aw.tiger?'<span class="pill">🐯 '+aw.tiger+'×</span>':'')+(aw.pig?'<span class="pill">🐷 '+aw.pig+'×</span>':'')+'</div><div class="kpis">'+kpi(fmt(p.tournaments),'Turnajů')+kpi(fmt(p.wins),'Vítězství')+kpi(fmt(p.podiums),'Pódií')+kpi(fmt(p.titles),'Titulů')+kpi(fmt(p.avgStb),'Průměr STB')+kpi(fmt(p.bestStb),'Nejlepší STB')+kpi(fmt(p.bestStrokes),'Nejméně ran')+kpi(fmt(worstStrokes),'Nejvíce ran')+kpiA('#/headcovery','🐯 '+aw.tiger+' / 🐷 '+aw.pig,'Headcovery od 2023')+kpiA('#/rekord/birdie',fmt(p.pars)+' / '+fmt(p.birdies)+' / '+fmt(cs.eagles),'Par / Birdie / Eagle*')+kpiA('#/rekord/eagle',fmt(cs.albatros)+' / '+fmt(cs.hio),'Albatros / HIO*')+'</div>'+[['Eagle','eagleList'],['Albatros','albatrosList'],['Hole-in-one','hioList']].map(([L,k])=>A(cs[k]).length?'<p>&#129413; '+L+': '+A(cs[k]).map(x=>'<a href="#/t/'+esc(x.d?.tournamentId)+'/p/'+esc(x.p?.golferId)+'">'+esc(x.d?.tournament?.name)+', jamka '+fmt(x.h?.hole)+' (par '+fmt(x.h?.par)+', '+fmt(x.h?.strokes)+' rány)</a>').join('; ')+'</p>':'').join('')+(cgf.length?'<h2>Skórkarty z ČGF</h2><div class="cards">'+cgf.map(({d,pl})=>'<a class="card" href="#/t/'+esc(d.tournamentId)+'/p/'+esc(pl.golferId)+'"><div class="t">'+esc(d.tournament?.name)+'</div><div class="m">'+esc(d.tournament?.date)+' · '+fmt(pl.rank)+'. místo · '+fmt(pl.stbTotal)+' netto STB</div><div class="m">HCP '+fmt(pl.hcpBefore)+' → '+fmt(pl.hcpAfter)+'</div></a>').join('')+'</div>':'')+'<h2>Vývoj po sezónách</h2><div class="bars">'+yrs.map(y=>'<span>'+fmt(y.year)+'</span><div class="bar" style="background:var(--g);width:'+(100*(Number(y.avgStb)||0)/maxStb).toFixed(1)+'%"></div><span>'+fmt(y.avgStb)+'</span>').join('')+'</div><p class="muted small">Průměr STB bodů v sezóně</p>'+table([{k:'year',label:'Rok',n:1,f:r=>'<a href="#/sezona/'+r.year+'">'+r.year+'</a>'},{k:'finalRank',label:'Konečné pořadí',n:1},{k:'hcp',label:'HCP',n:1,hs:1},{k:'tournaments',label:'Turnaje',n:1},{k:'wins',label:'Vítězství',n:1},{k:'podiums',label:'Pódia',n:1},{k:'avgStb',label:'Průměr STB',n:1},{k:'bestStb',label:'Nejlepší STB',n:1},{k:'avgStrokes',label:'Průměr ran',n:1,hs:1},{k:'pars',label:'Par',n:1,hs:1},{k:'birdies',label:'Birdie',n:1,hs:1}],yrs)+(courses.length?'<h2>Nejhranější hřiště</h2>'+table([{k:'course',label:'Hřiště'},{k:'n',label:'Turnajů',n:1},{k:'lastYear',label:'Naposledy',n:1,hs:1},{k:'bestStb',label:'Nejlepší STB',n:1},{k:'worstStb',label:'Nejhorší STB',n:1,hs:1},{k:'avgStb',label:'Průměr STB',n:1},{k:'bestStrokes',label:'Nejméně ran',n:1,hs:1},{k:'worstStrokes',label:'Nejvíce ran',n:1,hs:1},{k:'avgStrokes',label:'Průměr ran',n:1,hs:1}],courses)+'<div id="course-map" class="course-map" role="img" aria-label="Mapa hřišť, na kterých hráč hrál"></div>':'')+'<h2>Všechny výsledky ('+res.length+')</h2>'+table([{k:'year',label:'Rok',n:1},{k:'tournament',label:'Turnaj',f:r=>'<a href="#/turnaj/'+r.year+'/'+r.no+'">'+esc(r.tournament)+'</a>'},{k:'rank',label:'Pořadí',n:1},{k:'hcp',label:'HCP',n:1,hs:1},{k:'strokes',label:'Rány',n:1},{k:'stb',label:'STB',n:1},{k:'pars',label:'Par',n:1,hs:1},{k:'birdies',label:'Birdie',n:1,hs:1}],res);
  courseMap('course-map',courses);
}

  return Object.freeze({players,playerProfile});
}
window.KunstersPlayers=Object.freeze({install});
})();