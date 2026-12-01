(function(){
'use strict';
// Hřiště: přiřazení turnajů (data/courses.json), statistiky po hřištích a mapa (Leaflet + OpenStreetMap).
const A=v=>Array.isArray(v)?v:[];
// Barva kolečka podle poslední sezóny na hřišti (2017 fialová → 2026 žlutá, paleta viridis).
const YEAR_COLOR={2017:'#440154',2018:'#482878',2019:'#3e4989',2020:'#31688e',2021:'#26828e',2022:'#1f9e89',2023:'#35b779',2024:'#6ece58',2025:'#b5de2b',2026:'#fde725'};
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
function rows(results,courses){
  const by={};A(courses).forEach(c=>A(c.tournaments).forEach(k=>by[k]=c));
  const g=new Map();
  A(results).filter(r=>Number.isFinite(r.stb)).forEach(r=>{const c=by[r.year+'/'+r.no];if(!c)return;if(!g.has(c))g.set(c,[]);g.get(c).push(r);});
  return [...g].map(([c,rs])=>{const stb=rs.map(r=>r.stb),st=rs.map(r=>r.strokes).filter(Number.isFinite),yrs=rs.map(r=>r.year);
    const bestStb=Math.max(...stb),bestStrokes=st.length?Math.min(...st):null;
    return {course:c.name,lat:c.lat,lon:c.lon,n:new Set(rs.map(r=>r.year+'/'+r.no)).size,years:[...new Set(yrs)].sort(),starts:rs.length,firstYear:Math.min(...yrs),lastYear:Math.max(...yrs),
      bestStb,bestStbBy:[...new Set(rs.filter(r=>r.stb===bestStb).map(r=>r.player))],worstStb:Math.min(...stb),avgStb:avg(stb),
      bestStrokes,bestStrokesBy:[...new Set(rs.filter(r=>r.strokes===bestStrokes).map(r=>r.player))],worstStrokes:st.length?Math.max(...st):null,avgStrokes:avg(st)};
  }).sort((x,y)=>y.n-x.n||y.starts-x.starts||y.avgStb-x.avgStb);
}
function loadLeaflet(){
  if(window.L)return Promise.resolve(window.L);
  const css=document.createElement('link');css.rel='stylesheet';css.href='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css';document.head.appendChild(css);
  return new Promise((ok,ko)=>{const js=document.createElement('script');js.src='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js';js.onload=()=>ok(window.L);js.onerror=ko;document.head.appendChild(js);});
}
async function map(id,rs,label){
  const pts=rs.filter(r=>Number.isFinite(r.lat)&&Number.isFinite(r.lon));
  const el=document.getElementById(id);if(!el||!pts.length)return;
  try{
    const L=await loadLeaflet();
    const m=L.map(el,{scrollWheelZoom:false,zoomSnap:.25});
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'&copy; OpenStreetMap'}).addTo(m);
    const max=Math.max(...pts.map(r=>r.n));
    pts.slice().sort((x,y)=>x.lastYear-y.lastYear).forEach(r=>L.circleMarker([r.lat,r.lon],{radius:6+10*r.n/max,color:'#1d2b24',fillColor:YEAR_COLOR[r.lastYear]||'#888',fillOpacity:.85,weight:1.5}).bindTooltip(label(r)+'<br>sezóny '+r.years.join(', ')).addTo(m));
    const ys=[...new Set(pts.map(r=>r.lastYear))].sort();
    el.insertAdjacentHTML('afterend','<p class="muted small map-legend">Barva = poslední sezóna na hřišti: '+ys.map(y=>'<span class="map-key"><i style="background:'+YEAR_COLOR[y]+'"></i>'+y+'</span>').join(' ')+'</p>');
    m.fitBounds(pts.map(r=>[r.lat,r.lon]),{padding:[24,24],maxZoom:10});
  }catch(e){console.error('KunstersCourses: mapu se nepodařilo načíst',e);el.remove();}
}
function install(deps){
  const {app,ALM,getJSON,table,esc,fmt,pLink}=deps;
  const load=()=>getJSON('data/courses.json').catch(e=>{console.error('KunstersCourses: hřiště se nepodařilo načíst',e);return {courses:[]};});
  async function page(){
    const [a,crs]=await Promise.all([ALM(),load()]);
    const rs=rows(a?.results,crs?.courses);
    app.innerHTML='<h1>Hřiště</h1><p class="muted">'+rs.length+' hřišť, na kterých se hrála KUNSTERS tour 2017–2026. Kliknutím na záhlaví sloupce seřadíte.</p><div id="course-map" class="course-map wide" role="img" aria-label="Mapa hřišť KUNSTERS tour"></div><p class="muted small">Velikost kolečka odpovídá počtu turnajů. Souřadnice jsou přibližné (areál hřiště).</p>'+table([{k:'course',label:'Hřiště'},{k:'n',label:'Turnajů',n:1},{k:'starts',label:'Startů',n:1,hs:1},{k:'firstYear',label:'Ročníky',n:1,hs:1,f:r=>r.firstYear===r.lastYear?r.firstYear:r.firstYear+'–'+r.lastYear},{k:'bestStb',label:'Nejlepší STB',n:1},{k:'bestStbBy',label:'Zahrál',hs:1,f:r=>r.bestStbBy.map(pLink).join(', ')},{k:'avgStb',label:'Průměr STB',n:1},{k:'bestStrokes',label:'Nejméně ran',n:1,hs:1},{k:'bestStrokesBy',label:'Zahrál',hs:1,f:r=>r.bestStrokesBy.map(pLink).join(', ')||'–'},{k:'avgStrokes',label:'Průměr ran',n:1,hs:1}],rs,{rowNum:1});
    map('course-map',rs,r=>esc(r.course)+' · '+r.n+' turnajů · průměr '+fmt(r.avgStb)+' STB');
  }
  return Object.freeze({page,load});
}
window.KunstersCourses=Object.freeze({install,rows,map});
})();
