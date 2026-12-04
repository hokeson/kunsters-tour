(function(){
'use strict';

function install(deps){
    const {app, ALM, IDX, getJSON, tUrl, MEM, cgfStats, seasonFilter, parseDate, recKey, table, esc, fmt, pLink, kpi, crumbs} = deps;


async function records(){
  const [a,idx]=await Promise.all([ALM(),IDX()]);
  const res=a.results;
  const top=(arr,k,n,asc)=>arr.filter(r=>r[k]!=null&&(k!=='strokes'||r[k]>50)).sort((x,y)=>asc?x[k]-y[k]:y[k]-x[k]).slice(0,n);
  const resCols=k=>[{k:'player',label:'Hráč',f:r=>pLink(r.player)},{k,label:k==='stb'?'STB':'Rány',n:1},{k:'tournament',label:'Turnaj',f:r=>'<a href="#/turnaj/'+r.year+'/'+r.no+'">'+esc(window.KunstersCore.TND(r.year,r.no,r.tournament))+'</a>'},{k:'year',label:'Rok',n:1}];
  // hole records from ČGF scorecards
  const holes=[];
  const M=await MEM();const cs=await cgfStats();const inSeason=await seasonFilter();
  for(const t of idx.tournaments){try{const d=await getJSON(tUrl(t.tournamentId));d.players.filter(p=>inSeason(t.tournamentId,p)).forEach(p=>p.holes.forEach(h=>holes.push({p,h,d})));}catch(e){}}
  const worst=holes.filter(x=>x.h.relativeToPar!=null).sort((x,y)=>y.h.relativeToPar-x.h.relativeToPar).slice(0,5);
  const best=holes.filter(x=>x.h.relativeToPar!=null&&x.h.relativeToPar<0).sort((x,y)=>x.h.relativeToPar-y.h.relativeToPar).slice(0,5);
  const hcpDrop=[];for(const t of idx.tournaments){try{const d=await getJSON(tUrl(t.tournamentId));d.players.filter(p=>inSeason(t.tournamentId,p)).forEach(p=>{if(p.hcpBefore!=null&&p.hcpAfter!=null)hcpDrop.push({p,d,v:p.hcpAfter-p.hcpBefore});});}catch(e){}}
  hcpDrop.sort((x,y)=>x.v-y.v);
  const holeRow=x=>'<tr><td>'+pLink(M.name(x.p))+'</td><td class="n">'+(x.h.relativeToPar>0?'+':'')+x.h.relativeToPar+'</td><td class="n">'+x.h.hole+' (par '+x.h.par+', '+(x.h.strokes??'–')+' ran)</td><td>'+esc(window.KunstersCore.CND(x.d.tournament.name,x.d.tournament.date))+'</td><td><a href="#/t/'+x.d.tournamentId+'/p/'+x.p.golferId+'">skórkarta</a>'+(x.p.source?' · <a href="'+esc(x.p.source)+'" target="_blank" rel="noopener">ČGF ↗</a>':'')+'</td></tr>';
  const holeTable=arr=>'<div class="scroll"><table class="hfreeze"><thead><tr><th>Hráč</th><th class="n">Vůči par</th><th class="n">Jamka</th><th>Turnaj</th><th>Odkaz</th></tr></thead><tbody>'+arr.map(holeRow).join('')+'</tbody></table></div>';
  app.innerHTML='<h1>Rekordy</h1><h2>Rekordy almanachu 2017–2026</h2>'+
   table([{k:'record',label:'Rekord',f:r=>'<a href="#/rekord/'+recKey(r)+'">'+esc(r.record)+' →</a>'},{k:'holder',label:'Držitel',f:r=>pLink(r.holder)},{k:'value',label:'Hodnota',n:1},{k:'unit',label:''}],a.records)+
   '<div class="two"><div><h2>Nejvíc STB v jednom turnaji</h2>'+table(resCols('stb'),top(res,'stb',10))+'</div>'+
   '<div><h2>Nejméně ran v jednom turnaji</h2>'+table(resCols('strokes'),top(res,'strokes',10,true))+'</div></div>'+
   (holes.length?'<h2>Rekordy jamek (ze skórkaret)</h2><p class="muted small">Počítá se ze všech turnajů se skórkartami z ČGF, od klubů a hráčů, s odkazem na konkrétní skórkartu.</p>'+
   (best.length?'<h3>Nejlepší jamky</h3>'+holeTable(best):'')+'<h3>Nejvíc ran nad par na jedné jamce</h3>'+holeTable(worst)+
   (hcpDrop.length?'<h3>Největší snížení HCP v turnaji</h3><div class="scroll"><table class="hfreeze"><thead><tr><th>Hráč</th><th class="n">Změna</th><th class="n">HCP</th><th>Turnaj</th><th>Odkaz</th></tr></thead><tbody>'+hcpDrop.slice(0,5).map(x=>'<tr><td>'+pLink(M.name(x.p))+'</td><td class="n">'+fmt(+x.v.toFixed(1))+'</td><td class="n">'+fmt(x.p.hcpBefore)+' → '+fmt(x.p.hcpAfter)+'</td><td>'+esc(window.KunstersCore.CND(x.d.tournament.name,x.d.tournament.date))+'</td><td><a href="#/t/'+x.d.tournamentId+'/p/'+x.p.golferId+'">skórkarta</a></td></tr>').join('')+'</tbody></table></div>':''):'')+
   (()=>{const S=[...new Set(Object.values(cs))].filter(s=>s.rounds).map(s=>Object.assign({per:+(s.picked/s.rounds).toFixed(2)},s)).sort((x,y)=>y.picked-x.picked||y.per-x.per);return S.length?'<h2 id="skrtle">Nejvíce škrtlých jamek</h2><p class="muted small">Kolikrát hráč jamku nedohrál (zvedl míček) – ze skórkaret z ČGF, od klubů a hráčů, jen hráči přihlášení do sezóny (bez hostů).</p>'+table([{k:'name',label:'Hráč',f:r=>pLink(r.name)},{k:'picked',label:'Škrtnuté jamky',n:1},{k:'rounds',label:'Kol se skórkartou',n:1},{k:'per',label:'Na kolo',n:1},{k:'holes',label:'Odehraných jamek',n:1,hs:1}],S,{rowNum:1}):'';})();
}

async function recordDetail(key){
  const [a,idx,cs]=await Promise.all([ALM(),IDX(),cgfStats()]);
  const res=a.results;
  const cgfOf=r=>{const td=parseDate(r.tournament);return +td>0?idx.tournaments.find(x=>+parseDate(x.date)===+td):null;};
  const tLink=r=>'<a href="#/turnaj/'+r.year+'/'+r.no+'">'+esc(window.KunstersCore.TND(r.year,r.no,r.tournament))+'</a>';
  const scLink=r=>{const c=cgfOf(r);return c?'<a href="#/t/'+c.tournamentId+'">skórkarty</a>':'';};
  const rec=a.records.find(r=>recKey(r)===key);
  const head=(t,sub)=>crumbs('<a href="#/rekordy">Rekordy</a>',esc(t))+'<h1>'+esc(t)+'</h1>'+(sub?'<p class="muted">'+sub+'</p>':'');
  const perPlayer=(rows,k,label)=>{const m={};rows.forEach(r=>{m[r.player]=(m[r.player]||0)+(k?r[k]:1);});return table([{k:'player',label:'Hráč',f:r=>pLink(r.player)},{k:'v',label,n:1}],Object.entries(m).map(([player,v])=>({player,v})).sort((x,y)=>y.v-x.v));};
  const resTable=(rows,extra)=>table([{k:'year',label:'Rok',n:1},{k:'tournament',label:'Turnaj',f:tLink},{k:'player',label:'Hráč',f:r=>pLink(r.player)}].concat(extra,[{k:'_sc',label:'Skórkarta',f:scLink}]),rows);
  const sortRes=rows=>rows.sort((x,y)=>y.year-x.year||y.no-x.no);
  let html='';
  if(key==='eagle'){
    const S=[...new Set(Object.values(cs))];
    const section=(title,k)=>{const list=S.flatMap(s=>s[k]).sort((x,y)=>parseDate(y.d.tournament.date)-parseDate(x.d.tournament.date));
     return '<h2>'+title+' ('+list.length+')</h2>'+(list.length?'<div class="scroll"><table><thead><tr><th>Datum</th><th>Hráč</th><th>Turnaj</th><th class="n">Jamka</th><th class="n">Par</th><th class="n">Rány</th><th>Odkaz</th></tr></thead><tbody>'+
     list.map(x=>'<tr><td>'+esc(x.d.tournament.date)+'</td><td>'+esc(x.p.name)+'</td><td>'+esc(x.d.tournament.name)+'</td><td class="n">'+x.h.hole+'</td><td class="n">'+x.h.par+'</td><td class="n">'+x.h.strokes+'</td><td><a href="#/t/'+x.d.tournamentId+'/p/'+x.p.golferId+'">skórkarta</a></td></tr>').join('')+'</tbody></table></div>':'<p class="muted">Zatím žádný.</p>');};
    html=head('Eagle, albatros a hole-in-one','Eagle = 2 rány pod par, albatros = 3 rány pod par, hole-in-one = jamka na 1 ránu (počítá se jen jako HIO, ne zároveň jako eagle nebo albatros). Zdroj: skórkarty z ČGF, od klubů a hráčů, jen hráči přihlášení do sezóny (bez hostů).')+
     section('Hole-in-one','hioList')+section('Albatros','albatrosList')+section('Eagle','eagleList')+
     '<p class="muted small">Známe je jen z turnajů se skórkartami ('+idx.tournaments.length+').</p>';
  } else if(key==='birdie'||key==='par'){
    const k=key==='birdie'?'birdies':'pars',L=key==='birdie'?'Birdie':'Par';
    const rows=sortRes(res.filter(r=>r[k]>0));const tot=rows.reduce((x,r)=>x+r[k],0);
    html=head(L+' – kdo a kdy',tot+' '+(key==='birdie'?'birdie':'parů')+' v '+rows.length+' výsledcích. Počítají se kusy (jamky), ne rány.')+
     '<div class="two"><div><h2>Podle hráčů</h2>'+perPlayer(rows,k,L)+'</div><div><h2>Podle sezón</h2>'+(()=>{const m={};rows.forEach(r=>m[r.year]=(m[r.year]||0)+r[k]);return table([{k:'year',label:'Rok',n:1,f:r=>'<a href="#/sezona/'+r.year+'">'+r.year+'</a>'},{k:'v',label:L,n:1}],Object.entries(m).map(([year,v])=>({year:+year,v})).sort((x,y)=>y.year-x.year));})()+'</div></div>'+
     '<h2>Všechny turnaje s '+(key==='birdie'?'birdie':'parem')+'</h2>'+resTable(rows,[{k,label:L,n:1}]);
  } else if(key==='tituly'){
    html=head('Sezónní tituly','Mistři jednotlivých sezón.')+'<div class="two"><div><h2>Podle hráčů</h2>'+perPlayer(a.champions,null,'Tituly')+'</div><div><h2>Podle sezón</h2>'+table([{k:'year',label:'Rok',n:1,f:r=>'<a href="#/sezona/'+r.year+'">'+r.year+'</a>'},{k:'player',label:'Mistr',f:r=>pLink(r.player)}],a.champions.slice().reverse())+'</div></div>';
  } else if(key==='vitezstvi'||key==='podia'){
    const max=key==='vitezstvi'?1:3;const rows=sortRes(res.filter(r=>r.rank!=null&&r.rank<=max));
    html=head(key==='vitezstvi'?'Turnajová vítězství':'Pódia (1.–3. místo)',rows.length+' umístění.')+'<div class="two"><div><h2>Podle hráčů</h2>'+perPlayer(rows,null,key==='vitezstvi'?'Vítězství':'Pódia')+'</div><div></div></div>';
  } else if(key==='turnaje'){
    html=head('Odehrané turnaje','Počet odehraných turnajů podle hráčů.')+table([{k:'player',label:'Hráč',f:r=>pLink(r.player)},{k:'tournaments',label:'Turnaje',n:1},{k:'seasons',label:'Sezóny',n:1},{k:'firstYear',label:'Od',n:1},{k:'lastYear',label:'Do',n:1}],a.players.slice().sort((x,y)=>y.tournaments-x.tournaments));
  } else if(key==='stb'||key==='rany'){
    const k=key==='stb'?'stb':'strokes';const rows=res.filter(r=>r[k]!=null&&(k!=='strokes'||r[k]>50)).sort((x,y)=>k==='stb'?y[k]-x[k]:x[k]-y[k]).slice(0,30);
    html=head(key==='stb'?'Nejvyšší STB v turnaji':'Nejnižší počet ran v turnaji','TOP 30 výsledků.')+resTable(rows,[{k,label:k==='stb'?'STB':'Rány',n:1},{k:'hcp',label:'HCP',n:1,hs:1},{k:'rank',label:'Pořadí',n:1}]);
  } else { html='<p>Rekord nenalezen. <a href="#/rekordy">Rekordy</a></p>'; }
  if(rec)html=html.replace('</h1>','</h1><div class="kpis">'+kpi(esc(fmt(rec.value))+' <small>'+esc(rec.unit)+'</small>','Držitel: '+pLink(rec.holder))+'</div>');
  app.innerHTML=html;
}

  return Object.freeze({records, recordDetail});
}

window.KunstersRecords=Object.freeze({install});
})();
