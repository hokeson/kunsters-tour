(function(){
'use strict';

function install(deps){
  const required=['ALM','getJSON','tUrl','regKey','table','esc','fmt','pLink','kpi','crumbs'];
  const missing=required.filter(k=>typeof deps?.[k]!=='function');
  if(!deps?.app||!('innerHTML' in deps.app))missing.push('app');
  if(!Array.isArray(deps?.RULES))missing.push('RULES');
  if(missing.length)throw new Error('KunstersSeasons: chybí závislosti '+missing.join(', '));
  const {app,ALM,getJSON,tUrl,regKey,table,esc,fmt,pLink,kpi,crumbs,RULES}=deps;
  const arr=v=>Array.isArray(v)?v:[];
  const validYear=v=>{const n=Number(v);return Number.isInteger(n)&&n>=2017&&n<=2100?n:null;};
  const SEAS=y=>{const year=validYear(y);if(!year)return Promise.reject(new Error('Neplatný rok sezóny.'));return getJSON('data/seasons/'+year+'.json');};
  const dateText=v=>{const s=String(v||'');return s?s.split('-').reverse().map(Number).join('. '):'–';};

  async function seasons(){
    const a=await ALM();
    const standings=arr(a?.standings),champions=arr(a?.champions),sources=arr(a?.seasonSources);
    const years=[...new Set(standings.map(s=>s?.year).filter(Number.isFinite))].sort((x,y)=>y-x);
    const champ=Object.fromEntries(champions.filter(Boolean).map(c=>[c.year,c.player]));
    const src=Object.fromEntries(sources.filter(Boolean).map(c=>[c.year,c.summary]));
    const top3=y=>standings.filter(s=>s&&s.year===y&&s.rank<=3).sort((p,q)=>p.rank-q.rank);
    app.innerHTML='<h1>Sezóny</h1><div class="cards">'+years.map(y=>{const t=top3(y);const w=t.find(s=>s.rank===1);return '<a class="card season-card" href="#/sezona/'+y+'"><div class="t">'+y+'</div><div class="w1">f3c6 '+esc(w?w.player:(champ[y]||''))+'</div>'+t.filter(s=>s.rank>1).map(s=>'<div class="w2">'+(s.rank===2?'f948':'f949')+' '+esc(s.player)+'</div>').join('')+'<div class="m">'+esc(src[y]||'')+'</div></a>';}).join('')+'</div>';
  }

  async function season(y){
    y=validYear(y);if(!y)throw new Error('Neplatný rok sezóny.');
    const a=await ALM();
    const st=arr(a?.standings).filter(s=>s&&s.year===y).sort((p,q)=>p.rank-q.rank);
    const ts=arr(a?.tournaments).filter(t=>t&&t.year===y).sort((p,q)=>p.no-q.no);
    const py=Object.fromEntries(arr(a?.playerYears).filter(p=>p&&p.year===y).map(p=>[p.player,p]));
    const rows=st.map(s=>Object.assign({},py[s.player]||{},s));
    const rule=RULES.find(x=>x&&x.year===y);
    app.innerHTML=crumbs('<a href="#/sezony">Sezóny</a>',String(y))+'<h1>Sezóna '+y+'</h1>'+(rule?(rule.missing?'<p class="muted">Propozice pro tento ročník nemáme.</p>':'<div class="rulebox"><b>Pravidla '+y+':</b> do pořadí se počítá <b>'+fmt(rule.counted)+' nejlepších</b> výsledků z '+fmt(rule.planned)+' turnajů · par '+fmt(rule.par)+' b., birdie '+fmt(rule.birdie)+' b. · '+esc(rule.coef)+' · <a href="#/pravidla">vývoj pravidel →</a></div>'):'')+
      (await seasonOfficial(y))+'<h2>'+(y===2026?'Konečné pořadí (almanach)':'Konečné pořadí')+'</h2>'+table([{k:'rank',label:'#',n:1},{k:'player',label:'Hráč',f:r=>pLink(r.player)},{k:'hcp',label:'HCP',n:1},{k:'tournaments',label:'Turnaje',n:1},{k:'wins',label:'Vítězství',n:1},{k:'podiums',label:'Pódia',n:1},{k:'avgStb',label:'Průměr STB',n:1,hs:1},{k:'bestStb',label:'Nejlepší STB',n:1,hs:1}],rows)+
      '<h2>Turnaje sezóny</h2>'+table([{k:'no',label:'#',n:1},{k:'name',label:'Turnaj',f:r=>'<a href="#/turnaj/'+r.year+'/'+r.no+'">'+esc(r.name)+'</a>'},{k:'participants',label:'Hráčů',n:1},{k:'winner',label:'Vítěz',f:r=>pLink(r.winner)},{k:'bestStb',label:'Nejlepší STB',n:1},{k:'avgStb',label:'Průměr STB',n:1,hs:1},{k:'bestStrokes',label:'Nejméně ran',n:1,hs:1}],ts);
  }

  async function seasonCtx(y){
    y=validYear(y);if(!y)throw new Error('Neplatný rok sezóny.');
    const raw=await SEAS(y),a=await ALM();
    if(!raw||typeof raw!=='object')throw new Error('Data sezóny '+y+' nemají platnou strukturu.');
    const s=Object.assign({},raw,{players:arr(raw.players),tournaments:arr(raw.tournaments),deductions:raw.deductions&&typeof raw.deductions==='object'?raw.deductions:{}});
    const counted=Number(s.counted);s.counted=Number.isInteger(counted)&&counted>=0?counted:0;
    const byReg={};arr(a?.results).forEach(r=>{if(r?.reg)byReg[regKey(r.reg)]=r.player;});
    s.players=s.players.filter(p=>p&&typeof p==='object').map(p=>{
      const player=Object.assign({},p);player.results=arr(p.results).map(r=>r&&typeof r==='object'?Object.assign({},r):{played:false});player.display=byReg[regKey(player.reg)]||player.name||'';
      const vals=player.results.map((r,i)=>({i,v:r.played?(r.bonus??r.total??0):null})).filter(x=>x.v!=null).sort((x,y)=>y.v-x.v);
      const keep=new Set(vals.slice(0,s.counted).map(x=>x.i));player.results.forEach((r,i)=>{r.pts=r.played?(r.bonus??r.total??0):null;r.counted=keep.has(i);});return player;
    });
    const imp={};
    for(const t of s.tournaments){if(!t||!t.cgfId)continue;try{const d=await getJSON(tUrl(t.cgfId));if(d&&typeof d==='object')imp[t.no]=d;else console.warn('KunstersSeasons: neplatný import turnaje',t.cgfId);}catch(e){console.error('KunstersSeasons: import turnaje se nepodařilo načíst',t.cgfId,e);}}
    return {s,a,imp};
  }

  const ptsCell=(r,href)=>{r=r&&typeof r==='object'?r:{played:false};return !r.played?'<span class="muted">'+esc(r.note||'–')+'</span>':'<a href="'+esc(href)+'" class="'+(r.counted?'cnt':'drop')+'">'+fmt(r.pts)+'</a>';};

  async function seasonOfficial(y){
    let ctx;try{ctx=await seasonCtx(y);}catch(e){console.error('KunstersSeasons: oficiální tabulka se nepodařila načíst',y,e);return '<p class="muted">Oficiální výsledkovou tabulku se nepodařilo načíst.</p>';}
    const {s}=ctx;
    const head='<tr><th class="n">#</th><th>Hráč</th><th class="n">HCP duben</th>'+s.tournaments.filter(Boolean).map(t=>'<th class="n tcol"><a href="#/sezona/'+y+'/turnaj/'+fmt(t.no)+'">'+fmt(t.no)+'. '+esc(String(t.name||'Turnaj').replace(/ – .*$/,''))+'</a><div class="small muted">'+dateText(t.date)+(Number(t.coef)!==1?' ×'+fmt(t.coef):'')+'</div></th>').join('')+'<th class="n">Celkem vše</th><th class="n">'+fmt(s.counted)+' nejlepších</th></tr>';
    const rows=s.players.map(p=>'<tr><td class="n">'+fmt(p.bestRank)+'.</td><td>'+pLink(p.display)+'</td><td class="n">'+fmt(p.hcp)+'</td>'+p.results.map((r,i)=>'<td class="n">'+ptsCell(r,'#/sezona/'+y+'/turnaj/'+(i+1))+'</td>').join('')+'<td class="n">'+fmt(p.totalAll)+'</td><td class="n big">'+fmt(p.best)+'</td></tr>').join('');
    const source=String(s.source||'neuvedený zdroj').split(' (')[0],asOf=dateText(s.asOf);
    return '<h2>Výsledky '+y+' – body Kunsters</h2><p class="muted small">Replika výsledkové tabulky (Excel „'+esc(source)+'“, stav k '+asOf+'). Do pořadí se počítá '+fmt(s.counted)+' nejlepších výsledků; <span class="drop">přeškrtnuté</span> výsledky se nezapočítávají. Kliknutím na turnaj zobrazíte detail (rány, STB, par, birdie, body). · <a href="#/sezona/'+y+'/odpocty">Odpočty bodů →</a></p><div class="fit"><table class="season"><thead>'+head+'</thead><tbody>'+rows+'</tbody></table></div>';
  }

  async function seasonDeductions(y){
    y=validYear(y);if(!y)throw new Error('Neplatný rok sezóny.');const {s}=await seasonCtx(y);
    const rows=s.players.map(p=>{const d=s.deductions[p.name]&&typeof s.deductions[p.name]==='object'?s.deductions[p.name]:{};return '<tr><td>'+pLink(p.display)+'</td>'+p.results.map((r,i)=>'<td class="n">'+ptsCell(r,'#/sezona/'+y+'/turnaj/'+(i+1))+'</td>').join('')+'<td class="n">'+fmt(d.all??p.totalAll)+'</td><td class="n big">'+fmt(d.best??p.best)+'</td><td class="n '+((d.deduct??0)>0?'neg':'')+'">'+fmt(d.deduct)+'</td></tr>';}).join('');
    app.innerHTML=crumbs('<a href="#/sezony">Sezóny</a>','<a href="#/sezona/'+y+'">'+y+'</a>','Odpočty')+'<h1>Odpočty bodů '+y+'</h1><p class="muted">Kolik bodů hráč ztratil tím, že se počítá jen '+fmt(s.counted)+' nejlepších výsledků. Odečet = celkem za všechny turnaje − '+fmt(s.counted)+' nejlepších.</p><div class="fit"><table class="season"><thead><tr><th>Hráč</th>'+s.tournaments.filter(Boolean).map(t=>'<th class="n tcol"><a href="#/sezona/'+y+'/turnaj/'+fmt(t.no)+'">'+esc(String(t.name||'Turnaj').replace(/ – .*$/,''))+'</a></th>').join('')+'<th class="n">Celkem bodů za všechny turnaje</th><th class="n">'+fmt(s.counted)+' nejlepších výsledků</th><th class="n">Odečet bodů</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
  }

  async function seasonTournament(y,no){
    y=validYear(y);no=Number(no);if(!y||!Number.isInteger(no)||no<1)throw new Error('Neplatný turnaj sezóny.');
    const {s,imp}=await seasonCtx(y),t=s.tournaments.find(x=>x&&Number(x.no)===no);if(!t){app.innerHTML='<p>Turnaj nebyl v sezóně nalezen. <a href="#/sezona/'+y+'">Zpět na sezónu</a></p>';return;}
    const d=imp[no],cg={};arr(d?.players).forEach(p=>{if(p)cg[regKey(p.memberNumber)]=p;});
    const st=p=>{if(!p)return null;const holes=arr(p.holes);let pars=0,bir=0,eag=0;holes.forEach(h=>{if(!h)return;const r=h.relativeToPar;if(r==null)return;if(r===0)pars++;else if(r===-1)bir++;else if(r<=-2)eag++;});return {stb:p.stbTotal??p.officialScore,pars,bir,eag,strokes:holes.length&&holes.every(h=>h&&h.strokes!=null)?holes.reduce((a,h)=>a+h.strokes,0):null};};
    const rows=s.players.map(p=>({p,r:p.results[no-1]})).filter(x=>x.r?.played).map(x=>Object.assign({p:x.p},x.r)).sort((a,b)=>(typeof a.place==='number'?a.place:99)-(typeof b.place==='number'?b.place:99));
    const fin=Number(t.coef)!==1,chk=(x,v)=>v==null||x==null||+x===+v?'':' <span class="warn" title="Výsledek k prověření – skórkarta ČGF: '+esc(v)+'">⚠ ČGF '+esc(v)+'</span>';
    const body=rows.map(r=>{const c=cg[regKey(r.p.reg)],q=st(c);return '<tr><td class="n">'+fmt(r.place)+'.</td><td>'+pLink(r.p.display)+'</td><td class="n">'+(r.strokes==null?'<span class="muted" title="neúplný počet ran (škrtnutá jamka)">x</span>':fmt(r.strokes))+'</td><td class="n">'+fmt(r.stb)+(q?chk(r.stb,q.stb):'')+'</td><td class="n">'+fmt(r.pars)+(q?chk(r.pars,q.pars):'')+'</td><td class="n">'+fmt(r.birdies)+(q?chk(r.birdies,q.bir+q.eag):'')+'</td><td class="n">'+fmt(r.placePts)+'</td><td class="n">'+fmt(r.parPts)+'</td><td class="n">'+fmt(r.birdiePts)+'</td><td class="n'+(fin?'':' big')+'">'+fmt(r.total)+'</td>'+(fin?'<td class="n big">'+fmt(r.bonus)+'</td>':'')+'<td>'+(c&&d?.tournamentId?'<a href="#/t/'+esc(d.tournamentId)+'/p/'+esc(c.golferId)+'">skórkarta</a>':'<span class="muted">–</span>')+'</td></tr>';}).join('');
    const best=rows.length?Math.max(...rows.map(r=>Number(r.stb)||0)):0;
    app.innerHTML=crumbs('<a href="#/sezony">Sezóny</a>','<a href="#/sezona/'+y+'">'+y+'</a>',no+'. turnaj')+'<h1>'+no+'. '+esc(t.name||'Turnaj')+'</h1><p class="muted">'+dateText(t.date)+' · '+rows.length+' hráčů Kunsters'+(fin?' · body se násobí koeficientem ×'+fmt(t.coef):'')+(d?.tournamentId?' · <a href="#/t/'+esc(d.tournamentId)+'">výsledky a skórkarty z ČGF</a>':' · skórkarty z ČGF zatím nejsou naimportované')+'</p><div class="kpis">'+kpi(rows[0]?pLink(rows[0].p.display):'–','Vítěz turnaje')+kpi(fmt(best),'Nejlepší STB')+kpi(rows.reduce((a,r)=>a+(Number(r.pars)||0),0),'Parů celkem')+kpi(rows.reduce((a,r)=>a+(Number(r.birdies)||0),0),'Birdie celkem')+'</div><div class="fit"><table class="season"><thead><tr><th class="n">Pořadí</th><th>Hráč</th><th class="n">Rány</th><th class="n">STB</th><th class="n">Par</th><th class="n">Birdie</th><th class="n">Body za pořadí dle STB</th><th class="n">Body par</th><th class="n">Body birdie</th><th class="n">Celkem</th>'+(fin?'<th class="n">Bonus ×'+fmt(t.coef)+'</th>':'')+'<th>Skórkarta</th></tr></thead><tbody>'+body+'</tbody></table></div><p>'+(no>1?'<a href="#/sezona/'+y+'/turnaj/'+(no-1)+'">← předchozí turnaj</a> · ':'')+'<a href="#/sezona/'+y+'">celé pořadí</a>'+(no<s.tournaments.length?' · <a href="#/sezona/'+y+'/turnaj/'+(no+1)+'">další turnaj →</a>':'')+'</p>';
  }

  return Object.freeze({SEAS,seasonCtx,seasons,season,seasonDeductions,seasonTournament});
}
window.KunstersSeasons=Object.freeze({install});
})();
