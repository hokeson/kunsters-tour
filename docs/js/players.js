(function(){
'use strict';

function install(deps){
  const required=['ALM','IDX','getJSON','tUrl','cgfStats','MEM','regKey','slug','table','esc','fmt','pLink','kpi','kpiA','crumbs'];
  const missing=required.filter(k=>typeof deps?.[k]!=='function');
  if(!deps?.app||!('innerHTML' in deps.app))missing.push('app');
  if(missing.length)throw new Error('KunstersPlayers: chybí závislosti '+missing.join(', '));
  const {app,ALM,IDX,getJSON,tUrl,cgfStats,seasonFilter,MEM,regKey,slug,table,esc,fmt,pLink,kpi,kpiA,crumbs}=deps;
  const A=v=>Array.isArray(v)?v:[];
  const nk=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[.,]/g,' ').replace(/\s+/g,' ').trim().toUpperCase();
  async function headcovers(){try{return await window.KunstersHeadcovers.build();}catch(e){console.error('KunstersPlayers: headcovery se nepodařilo načíst',e);return {events:[]};}}
  function awards(events,name){const key=nk(name);const out={tiger:0,pig:0};A(events).forEach(e=>['tiger','pig'].forEach(type=>{const x=e[type];if(x&&!x.unresolved&&x.player&&nk(x.player)===key)out[type]++;}));return out;}

// Tabulka hráčů je vysoká přesně do spodního okraje okna, aby se stránka nescrollovala dvakrát.
let fitOn=0;
function fitTable(){const s=document.querySelector('.scroll:has(>table.plist)');if(s)document.documentElement.style.setProperty('--plist-h',Math.max(240,innerHeight-(s.getBoundingClientRect().top+scrollY)-12)+'px');}
async function players(){
  const [a0,cs,hc]=await Promise.all([ALM(),cgfStats(),headcovers()]);
  const source=A(a0?.players);
  const a=Object.assign({},a0,{players:source.map(p=>{const aw=awards(hc.events,p.player);return Object.assign({},p,{...(c=>({eagles:c.eagles||0,albatros:c.albatros||0,hio:c.hio||0}))(cs[regKey(p?.reg)]||cs['n:'+slug(p?.player)]||{}),tigers:aw.tiger,pigs:aw.pig});})});
  app.innerHTML='<h1>Hráči</h1><p class="muted">'+a.players.length+' evidovaných hráčů. Kliknutím na záhlaví sloupce seřadíte.</p>'+table([{k:'player',label:'Hráč',f:r=>pLink(r.player)},{k:'seasons',label:'Sezóny',n:1},{k:'tournaments',label:'Turnaje',n:1},{k:'titles',label:'Tituly',n:1},{k:'wins',label:'Vítězství',n:1},{k:'podiums',label:'Pódia',n:1},{k:'tigers',label:'🐯',n:1},{k:'pigs',label:'🐷',n:1},{k:'avgStb',label:'Průměr STB',n:1},{k:'bestStb',label:'Nejlepší STB',n:1},{k:'avgStrokes',label:'Průměr ran',n:1,hs:1},{k:'bestStrokes',label:'Nejméně ran',n:1,hs:1},{k:'pars',label:'Par',n:1,hs:1},{k:'birdies',label:'Birdie',n:1,hs:1},{k:'eagles',label:'Eagle*',n:1},{k:'albatros',label:'Albatros*',n:1,hs:1},{k:'hio',label:'HIO*',n:1,hs:1}],a.players,{rowNum:1,cls:'plist'})+'<p class="muted small">🐯 vítěz turnaje · 🐷 nejnižší STB, podle historických pravidel platných v dané sezóně. * Eagle, albatros a HIO se počítají ze skórkaret z ČGF, od klubů a hráčů.</p>';
  fitTable();if(!fitOn){fitOn=1;addEventListener('resize',fitTable);}
}

// Vývoj po sezónách: tři panely nad sebou se společnou osou let (HCP, konečné pořadí, turnaje a pódia).
// Sezóna, kdy hráč nebyl členem tour (host), nemá data, takže v grafu zůstane mezera.
const EVO=[{k:'hcp',label:'HCP',c:'#257de0'},{k:'finalRank',label:'Konečné pořadí',c:'#f47230'},{k:'tournaments',label:'Turnaje',c:'#00b894'},{k:'podiums',label:'Pódia',c:'#f2a600'}];
function evoChart(yrs,from,to,W){
  const num=v=>v===null||v===undefined||v===''||!Number.isFinite(+v)?null:+v;
  const by=Object.fromEntries(yrs.map(y=>[y.year,y])),years=[];for(let y=+from;y<=+to;y++)years.push(y);
  const val=(y,k)=>num(by[y]?.[k]);
  W=Math.max(300,Math.round(W||600));
  const L=34,R=10,bw=(W-L-R)/years.length,X=i=>L+bw*(i+.5),PH=[90,90,100],GAP=34,T=22;
  let top=T,svg='';
  const txt=(x,y,t,a,cls)=>'<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'"'+(a?' text-anchor="'+a+'"':'')+' class="'+(cls||'ax')+'">'+t+'</text>';
  const grid=(ticks,Y)=>ticks.map(t=>'<line x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(t).toFixed(1)+'" y2="'+Y(t).toFixed(1)+'" class="gl"/>'+txt(L-6,Y(t)+4,fmt(t),'end')).join('');
  function linePanel(e,h,invert){
    const vs=years.map(y=>val(y,e.k)),ok=vs.filter(v=>v!==null);
    let lo=ok.length?Math.min(...ok):0,hi=ok.length?Math.max(...ok):1;
    if(invert){lo=1;hi=Math.max(hi,2);}else{const pad=Math.max(1,(hi-lo)*.15);lo=Math.max(0,Math.floor(lo-pad));hi=Math.ceil(hi+pad);}
    const Y=v=>invert?top+8+(v-lo)/(hi-lo)*(h-16):top+h-8-(v-lo)/(hi-lo)*(h-16);
    const ticks=invert?[1,hi]:[lo,Math.round((lo+hi)/2),hi];
    let out=txt(L-28,top-8,e.label+(invert?' (1. místo nahoře)':''),'start','pt')+grid(ticks,Y),d='';
    vs.forEach((v,i)=>{if(v===null)return;d+=(i&&vs[i-1]!==null?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1);});
    out+='<path d="'+d+'" fill="none" stroke="'+e.c+'" stroke-width="2" stroke-linejoin="round"/>';
    vs.forEach((v,i)=>{if(v===null)return;out+='<circle cx="'+X(i).toFixed(1)+'" cy="'+Y(v).toFixed(1)+'" r="4" fill="'+e.c+'" stroke="#fff" stroke-width="2"><title>'+years[i]+' · '+e.label+': '+fmt(v)+(invert?'.':'')+'</title></circle>';});
    top+=h+GAP;return out;
  }
  function barPanel(es,h){
    const max=Math.max(1,...years.flatMap(y=>es.map(e=>val(y,e.k)||0))),hi=Math.ceil(max/2)*2;
    const Y=v=>top+h-v/hi*h,base=top+h,w=Math.min(14,(bw-6)/es.length-2);
    let out=txt(L-28,top-8,'Turnaje a pódia','start','pt')+grid([0,hi/2,hi],Y);
    years.forEach((y,i)=>es.forEach((e,j)=>{const v=val(y,e.k);if(!v)return;const x=X(i)+(j-es.length/2)*(w+2)+1,yt=Y(v),r=Math.min(4,base-yt,w/2);
      out+='<path d="M'+x.toFixed(1)+' '+base+'V'+(yt+r).toFixed(1)+'Q'+x.toFixed(1)+' '+yt.toFixed(1)+' '+(x+r).toFixed(1)+' '+yt.toFixed(1)+'H'+(x+w-r).toFixed(1)+'Q'+(x+w).toFixed(1)+' '+yt.toFixed(1)+' '+(x+w).toFixed(1)+' '+(yt+r).toFixed(1)+'V'+base+'Z" fill="'+e.c+'"><title>'+y+' · '+e.label+': '+fmt(v)+'</title></path>';}));
    top+=h;return out;
  }
  svg+=linePanel(EVO[0],PH[0])+linePanel(EVO[1],PH[1],true)+barPanel(EVO.slice(2),PH[2]);
  const step=bw<34?2:1;
  svg+=years.map((y,i)=>(i%step&&i!==years.length-1)?'':txt(X(i),top+16,step>1?"'"+String(y).slice(2):y,'middle')).join('');
  return '<div class="evo"><svg viewBox="0 0 '+W+' '+(top+22)+'" width="'+W+'" height="'+(top+22)+'" role="img" aria-label="Vývoj hráče po sezónách: HCP, konečné pořadí, počet turnajů a pódií">'+svg+'</svg><ul class="evo-legend">'+EVO.map(e=>'<li><span style="background:'+e.c+'"></span>'+e.label+'</li>').join('')+'</ul></div>';
}
// Portréty: jedna fotka za sezónu, docs/img/hraci/<slug>-<rok>.jpg
const PORT={"hruska-petr":[2019,2020,2021,2022,2023,2024,2025,2026],"bauer-michal":[2019,2020,2021,2022,2023,2024,2025,2026],"majer-josef":[2019,2020,2021,2022,2023,2024,2025,2026],"kerzel-jan":[2019,2020,2021,2022,2023,2024,2025,2026],"opatrny-tomas":[2019,2020,2021,2022,2023,2024,2025,2026],"janecek-karel":[2019,2020,2021,2022,2023,2024,2025,2026],"polak-tomas":[2019,2020,2021,2022,2023,2024,2025,2026],"placek-michal":[2019,2020,2021,2023,2025],"kracik-marek":[2019,2020,2021,2022,2023,2024,2026],"sip-jan":[2019,2020,2021,2022,2023,2024,2025,2026],"bares-roman":[2021,2022,2023,2024,2025],"cermak-jan":[2019,2020,2022,2023,2024,2025],"kliment-tomas":[2019,2020,2023],"hlavaty-jan":[2025,2026],"schreiber-pavel":[2023,2025,2026],"temr-honza":[2025,2026],"sudik-jan":[2026],"rozinek-martin":[2026]};
// Přezdívky hráčů (schválil Honza 2026-12-11), zobrazené vedle jména na kartě hráče
const NICK={"bauer-michal":"Majkl","cermak-jan":"Čermoň","kerzel-jan":"HoKe","hruska-petr":"Hruša","janecek-karel":"Karlos","majer-josef":"Pepino","opatrny-tomas":"Opatrňák","polak-tomas":"Pulák","placek-michal":"Pláča","kracik-marek":"Kráca","bares-roman":"Románo","sip-jan":"Šípák","temr-honza":"Temřík","kliment-tomas":"Tomík","rozinek-martin":"Rozen","schreiber-pavel":"Šrajbřík","sudik-jan":"Honza Sudík","wagner-arnost":"Arnošt"};
async function playerProfile(s){
  s=String(s||'');
  const [a,idx,M,hc,crs]=await Promise.all([ALM(),IDX(),MEM(),headcovers(),window.KunstersCourses.install(deps).load()]);
  const allPlayers=A(a?.players),p=allPlayers.find(x=>slug(x?.player)===s);
  if(!p){app.innerHTML='<p>Hráč nenalezen. <a href="#/hraci">Seznam hráčů</a></p>';return;}
  const aw=awards(hc.events,p.player);
  const yrs=A(a?.playerYears).filter(x=>x?.player===p.player).map(x=>Object.assign({},x)).sort((x,y)=>x.year-y.year);
  const fin=Object.fromEntries(A(a?.standings).filter(x=>x?.player===p.player).map(x=>[x.year,x]));
  yrs.forEach(y=>{y.finalRank=fin[y.year]?.rank;y.hcp=fin[y.year]?.hcp;});
  const res=A(a?.results).filter(x=>x?.player===p.player).slice().sort((x,y)=>y.year-x.year||y.no-x.no);
  const titles=A(a?.champions).filter(c=>c?.player===p.player).map(c=>c.year);
  const css=await cgfStats(),cs=css[regKey(p.reg)]||css['n:'+s]||{eagles:0,albatros:0,hio:0,eagleList:[],albatrosList:[],hioList:[]};
  const canonical=M.resolve({reg:p.reg,name:p.player}),inSeason=await seasonFilter();
  const cgf=[];
  for(const t of A(idx?.tournaments)){
    try{
      if(!t?.tournamentId)continue;
      const d=await getJSON(tUrl(t.tournamentId)),importPlayers=A(d?.players);
      let pl=null;
      if(canonical)pl=importPlayers.find(x=>M.resolve(x)?.golferId===canonical.golferId);
      if(!pl&&p.reg)pl=importPlayers.find(x=>regKey(x?.memberNumber)===regKey(p.reg));
      if(!pl&&!canonical)pl=importPlayers.find(x=>slug(x?.name)===s);
      if(pl&&inSeason(t.tournamentId,pl))cgf.push({d,pl});
    }catch(e){console.error('KunstersPlayers: skórkartu se nepodařilo načíst',t?.tournamentId,e);}
  }
  const strokes=res.map(x=>x.strokes).filter(Number.isFinite),worstStrokes=strokes.length?Math.max(...strokes):null;
  const pi=allPlayers.indexOf(p),prev=allPlayers[pi-1],next=allPlayers[pi+1],spacer='<span class="season-nav-spacer" aria-hidden="true"></span>';
  const nav='<nav class="season-nav season-tournament-nav" aria-label="Listování hráči">'+(prev?'<a class="pill" rel="prev" href="#/hrac/'+slug(prev.player)+'">← '+esc(prev.player)+'</a>':spacer)+' <a class="pill season-nav-home" href="#/hraci">Všichni hráči</a> '+(next?'<a class="pill" rel="next" href="#/hrac/'+slug(next.player)+'">'+esc(next.player)+' →</a>':spacer)+'</nav>';
  const courses=window.KunstersCourses.rows(res,crs?.courses);
  const h1='<h1>'+esc(p.player)+(NICK[s]?' <span class="p-nick">„'+esc(NICK[s])+'“</span>':'')+'</h1>';
  app.innerHTML=crumbs('<a href="#/hraci">Hráči</a>',esc(p.player))+(PORT[s]?'<div class="p-head">'+h1+'<div class="p-port">'+PORT[s].map((y,i)=>'<img src="img/hraci/'+s+'-'+y+'.jpg" alt="'+esc(p.player)+', '+y+'" data-y="'+y+'"'+(i?' loading="lazy"':' class="on"')+'>').join('')+'<span class="yr">'+PORT[s][0]+'</span></div></div>':h1)+nav+'<div class="meta"><span class="pill">Sezóny '+fmt(p.firstYear)+'–'+fmt(p.lastYear)+'</span>'+(titles.length?'<span class="pill">&#127942; Mistr '+titles.join(', ')+'</span>':'')+(aw.tiger?'<span class="pill">🐯 '+aw.tiger+'×</span>':'')+(aw.pig?'<span class="pill">🐷 '+aw.pig+'×</span>':'')+'</div><div class="kpis">'+kpi(fmt(p.tournaments),'Turnajů')+kpi(fmt(p.wins),'Vítězství')+kpi(fmt(p.podiums),'Pódií')+kpi(fmt(p.titles),'Titulů')+kpi(fmt(p.avgStb),'Průměr STB')+kpi(fmt(p.bestStb),'Nejlepší STB')+kpi(fmt(p.bestStrokes),'Nejméně ran')+kpi(fmt(worstStrokes),'Nejvíce ran')+kpiA('#/headcovery','🐯 '+aw.tiger+' / 🐷 '+aw.pig,'Headcovery od 2023')+kpiA('#/rekord/birdie',fmt(p.pars)+' / '+fmt(p.birdies)+' / '+fmt(cs.eagles),'Par / Birdie / Eagle*')+kpiA('#/rekord/eagle',fmt(cs.albatros)+' / '+fmt(cs.hio),'Albatros / HIO*')+'</div>'+[['Eagle','eagleList'],['Albatros','albatrosList'],['Hole-in-one','hioList']].map(([L,k])=>A(cs[k]).length?'<p>&#129413; '+L+': '+A(cs[k]).map(x=>'<a href="#/t/'+esc(x.d?.tournamentId)+'/p/'+esc(x.p?.golferId)+'">'+esc(window.KunstersCore.CND(x.d?.tournament?.name,x.d?.tournament?.date))+', jamka '+fmt(x.h?.hole)+' (par '+fmt(x.h?.par)+', '+fmt(x.h?.strokes)+' rány)</a>').join('; ')+'</p>':'').join('')+'<h2>Vývoj po sezónách</h2>'+evoChart(yrs,p.firstYear,p.lastYear,Math.min(app.clientWidth||600,1000)-(innerWidth>700?150:0))+'<p class="muted small">'+(yrs.length<p.lastYear-p.firstYear+1?'Prázdný rok = sezóna, kdy hráč nebyl členem tour (host). ':'')+(yrs.some(y=>y.year===2023&&y.hcp==null)?'HCP za rok 2023 v datech chybí.':'')+'</p>'+table([{k:'year',label:'Rok',n:1,f:r=>'<a href="#/sezona/'+r.year+'">'+r.year+'</a>'},{k:'finalRank',label:'Konečné pořadí',n:1},{k:'hcp',label:'HCP',n:1},{k:'tournaments',label:'Turnaje',n:1},{k:'wins',label:'Vítězství',n:1},{k:'podiums',label:'Pódia',n:1},{k:'avgStb',label:'Průměr STB',n:1},{k:'bestStb',label:'Nejlepší STB',n:1},{k:'avgStrokes',label:'Průměr ran',n:1},{k:'pars',label:'Par',n:1},{k:'birdies',label:'Birdie',n:1}],yrs,{cls:'hfreeze'})+(cgf.length?'<h2>Skórkarty</h2><div class="cards cgf-cards">'+cgf.map(({d,pl})=>'<a class="card" href="#/t/'+esc(d.tournamentId)+'/p/'+esc(pl.golferId)+'"><div class="t">'+esc(d.tournament?.name)+'</div><div class="m">'+esc(d.tournament?.date)+' · '+fmt(pl.rank)+'. místo · '+fmt(pl.stbTotal)+' netto STB</div><div class="m">HCP '+fmt(pl.hcpBefore)+' → '+fmt(pl.hcpAfter)+'</div></a>').join('')+'</div>'+(cgf.length>4?'<button class="more-cgf" onclick="this.textContent=this.previousElementSibling.classList.toggle(\'all\')?\'Sbalit\':\'Zobrazit všechny ('+cgf.length+')\'">Zobrazit všechny ('+cgf.length+')</button>':''):'')+(courses.length?'<h2>Nejhranější hřiště</h2>'+table([{k:'course',label:'Hřiště'},{k:'n',label:'Turnajů',n:1},{k:'lastYear',label:'Naposledy',n:1,hs:1},{k:'bestStb',label:'Nejlepší STB',n:1},{k:'worstStb',label:'Nejhorší STB',n:1,hs:1},{k:'avgStb',label:'Průměr STB',n:1},{k:'bestStrokes',label:'Nejméně ran',n:1,hs:1},{k:'worstStrokes',label:'Nejvíce ran',n:1,hs:1},{k:'avgStrokes',label:'Průměr ran',n:1,hs:1}],courses)+'<div id="course-map" class="course-map" role="img" aria-label="Mapa hřišť, na kterých hráč hrál"></div>':'')+'<h2>Všechny výsledky ('+res.length+')</h2>'+table([{k:'year',label:'Rok',n:1},{k:'tournament',label:'Turnaj',f:r=>'<a href="#/turnaj/'+r.year+'/'+r.no+'">'+esc(window.KunstersCore.TND(r.year,r.no,r.tournament))+'</a>'},{k:'rank',label:'Umístění',n:1},{k:'hcp',label:'HCP',n:1,hs:1},{k:'strokes',label:'Rány',n:1},{k:'stb',label:'STB',n:1},{k:'pars',label:'Par',n:1,hs:1},{k:'birdies',label:'Birdie',n:1,hs:1}],res);
  const pp=app.querySelector('.p-port'),ppi=pp?pp.querySelectorAll('img'):[];if(ppi.length>1){let k=0;const st=setInterval(()=>{if(!pp.isConnected){clearInterval(st);return;}ppi[k].classList.remove('on');k=(k+1)%ppi.length;ppi[k].classList.add('on');pp.querySelector('.yr').textContent=ppi[k].dataset.y;},1500);}
  window.KunstersCourses.map('course-map',courses,r=>esc(r.course)+' · '+r.n+'× · průměr '+fmt(r.avgStb)+' STB');
}

  return Object.freeze({players,playerProfile});
}
window.KunstersPlayers=Object.freeze({install});
})();