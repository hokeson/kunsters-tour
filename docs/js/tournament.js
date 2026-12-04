(function(global){
'use strict';
// Single KUNSTERS tournament page: #/sezona/<year>/turnaj/<no>.
// Combines season JSON (places, points), the almanac (fallback rows, seasonal HCP)
// and the linked ČGF import (HCP before/after, eagles, picked-up holes, scorecards).
const A=v=>Array.isArray(v)?v:[];
const num=v=>v==null||v===''||!Number.isFinite(Number(v))?null:Number(v);
const nameKey=v=>String(v||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[.,]/g,' ').replace(/\s+/g,' ').trim().toUpperCase();
const round2=v=>Math.round(v*100)/100;

function install(deps){
  const {app,esc,fmt,pLink,crumbs,kpi,ALM,getJSON,regKey,table}=deps;
  const RULES=A(deps.RULES);
  let memberCache=null,headcoverCache=null;

  async function members(){
    if(memberCache)return memberCache;
    let m={};try{m=await getJSON('data/members.json');}catch(e){}
    const byReg=new Map(),byName=new Map(),ignored=new Set(A(m.ignoredGolferIds).map(String));
    A(m.members).forEach(x=>{const id='m'+(x.golferId??x.name);A(x.cgfNumbers).forEach(n=>{const r=regKey(n);if(r)byReg.set(r,id);});[x.golferId,...A(x.historicalGolferIds)].filter(v=>v!=null).forEach(g=>byReg.set('g'+g,id));const k=nameKey(x.name);if(k)byName.set(k,byName.has(k)?null:id);});
    const key=(reg,name,golferId)=>{if(golferId!=null&&ignored.has(String(golferId)))return null;const g=golferId!=null&&byReg.get('g'+golferId);const r=regKey(reg);return g||(r&&byReg.get(r))||byName.get(nameKey(name))||(r?'r'+r:null);};
    return memberCache={key};
  }
  async function headcovers(year,no){
    if(+year<2023||!global.KunstersHeadcovers?.build)return null;
    try{headcoverCache=headcoverCache||global.KunstersHeadcovers.build();const d=await headcoverCache;return A(d.events).find(e=>+e.year===+year&&+e.no===+no)||null;}catch(e){console.warn('KunstersTournament: headcovery nejsou dostupné',e);return null;}
  }
  function holeStats(c){
    const holes=A(c?.holes);if(!holes.length)return null;
    let eagles=0,picked=0;holes.forEach(h=>{if(!h)return;if(h.pickedUp||h.type==='PICKED UP')picked++;else if(h.type==='EAGLE')eagles++;});
    return {eagles,picked};
  }
  function navHtml(list,year,no){
    const i=list.findIndex(t=>+t.year===+year&&+t.no===+no);if(i<0)return '';
    const prev=list[i-1],next=list[i+1],spacer='<span class="season-nav-spacer" aria-hidden="true"></span>';
    const link=(t,label,rel)=>'<a class="pill" rel="'+rel+'" href="#/sezona/'+(+t.year)+'/turnaj/'+(+t.no)+'">'+label+'</a>';
    return '<nav class="season-nav season-tournament-nav" aria-label="Listování turnaji">'+(prev?link(prev,'← '+prev.year+' · '+prev.no+'. turnaj','prev'):spacer)+' <a class="pill season-nav-home" href="#/sezona/'+(+year)+'">Sezóna '+(+year)+'</a> '+(next?link(next,next.year+' · '+next.no+'. turnaj →','next'):spacer)+'</nav>';
  }
  function holderText(x){if(!x)return '–';if(x.unresolved)return A(x.players||x.tied).map(pLink).join(' / ')||'–';return x.player?pLink(x.player):'–';}
  function dateText(t){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t?.date||''));return m?(+m[3])+'. '+(+m[2])+'. '+m[1]:'';}
  function lowDeduction(rule,stb){if(!rule||!/\d/.test(String(rule.low||''))||stb==null)return 0;return stb<=9?-20:stb<=14?-10:stb<=19?-5:0;}

  // Point components: stored values first (2026); otherwise derived from the season rules,
  // shown only when they add up exactly to the recorded historical total.
  function points(r,rule){
    const stored=r.placePts!=null||r.parPts!=null||r.birdiePts!=null;
    if(stored)return {place:num(r.placePts),par:num(r.parPts),birdie:num(r.birdiePts),eagle:num(r.eaglePts),low:num(r.lowPts),derived:false};
    if(!rule||r.total==null)return null;
    const scale=String(rule.place||'').split('/').map(Number).filter(Number.isFinite);
    const place=num(r.place),c={place:place>=1&&place<=scale.length?scale[place-1]:0,par:(num(r.pars)||0)*(num(rule.par)||0),birdie:(num(r.birdies)||0)*(num(rule.birdie)||0),eagle:(num(r.eagles)||0)*(num(rule.eagle)||0),low:lowDeduction(rule,num(r.stb)),derived:true};
    return round2(c.place+c.par+c.birdie+c.eagle+c.low)===round2(Number(r.total))?c:null;
  }

  function recap(x){
    if(!x||!A(x.blocks).length)return'';
    return'<details class="recap"'+window.KunstersCore.recapAttr()+'><summary><b>Slovo pořadatelů</b> <span class="muted small">· e-mail '+esc(String(x.date||'').split('-').reverse().map(Number).join('. '))+' · '+esc(x.title||'')+'</span></summary>'+A(x.blocks).map(b=>Array.isArray(b)?'<ul>'+b.map(i=>'<li>'+esc(i)+'</li>').join('')+'</ul>':'<p>'+esc(b)+'</p>').join('')+(x.signature?'<p class="muted">'+esc(x.signature)+'</p>':'')+'</details>';
  }

  async function page(yv,nv){
    const year=Number(yv),no=Number(nv);
    if(!Number.isInteger(year)||!Number.isInteger(no)||no<1){app.innerHTML='<p>Turnaj nebyl nalezen. <a href="#/turnaje">Všechny turnaje</a></p>';return;}
    const [a,M]=await Promise.all([ALM(),members()]);
    const list=A(a?.tournaments).filter(t=>t&&Number.isInteger(+t.year)&&Number.isInteger(+t.no)).slice().sort((x,y)=>(+x.year)-(+y.year)||(+x.no)-(+y.no));
    const at=list.find(t=>+t.year===year&&+t.no===no);
    let ctx=null;try{ctx=await deps.seasonCtx(year);}catch(e){console.warn('KunstersTournament: sezonní data nejsou dostupná',year,e);}
    const st=A(ctx?.s?.tournaments).find(t=>t&&+t.no===no)||null;
    if(!at&&!st){app.innerHTML='<p>Turnaj nebyl nalezen. <a href="#/sezona/'+year+'">Zpět na sezónu</a></p>';return;}
    const imp=ctx?.imp?.[no]||null,rule=RULES.find(r=>+r.year===year)||null;
    const almRows=A(a?.results).filter(r=>r&&+r.year===year&&+r.no===no);
    const almByKey=new Map(almRows.map(r=>[M.key(r.reg,r.player),r]));
    const cgfByKey=new Map();A(imp?.players).forEach(p=>{const k=M.key(p.memberNumber,p.name,p.golferId);if(k&&!cgfByKey.has(k))cgfByKey.set(k,p);});
    let rows=A(ctx?.s?.players).map(p=>({p,r:A(p.results).find(r=>r&&+r.no===no)})).filter(x=>x.r?.played).map(({p,r})=>{const key=M.key(p.reg,p.display||p.name);return {key,player:p.display||p.name,place:num(r.place),strokes:num(r.strokes),stb:num(r.stb),pars:num(r.pars),birdies:num(r.birdies),eagles:num(r.eagles),total:num(r.total),bonus:num(r.bonus),src:r};});
    if(!rows.length)rows=almRows.map(r=>({key:M.key(r.reg,r.player),player:r.player,place:num(r.rank),strokes:num(r.strokes),stb:num(r.stb),pars:num(r.pars),birdies:num(r.birdies),eagles:null,total:num(r.points),bonus:null,src:{}}));
    rows.forEach(x=>{
      const c=x.key&&cgfByKey.get(x.key),h=holeStats(c),al=x.key&&almByKey.get(x.key);
      x.cgf=c||null;x.picked=h?h.picked:null;
      if(x.eagles==null&&h)x.eagles=h.eagles;
      if(c&&(c.hcpBefore!=null||c.hcpAfter!=null)){x.hcpBefore=num(c.hcpBefore);x.hcpAfter=num(c.hcpAfter);x.hcpSeason=false;}
      else{const v=num(al?.hcp);x.hcpBefore=v;x.hcpAfter=null;x.hcpSeason=v!=null;}
      const pts=points(x.src,rule);x.placePts=pts?.place??null;x.parPts=pts?.par??null;x.birdiePts=pts?.birdie??null;x.eaglePts=pts?.eagle??null;x.lowPts=pts?.low??null;x.ptsDerived=!!pts?.derived;
      x.scorecard=c&&imp?.tournamentId&&A(c.holes).length?'#/t/'+imp.tournamentId+'/p/'+c.golferId:null;
    });
    rows.sort((p,q)=>(p.place??99)-(q.place??99)||(q.stb??-1)-(p.stb??-1));
    const coef=num(st?.coef)||1,hasCoef=coef!==1&&rows.some(r=>r.bonus!=null);
    const hasEagle=rows.some(r=>r.eagles>0),hasEaglePts=hasEagle&&rows.some(r=>r.eaglePts),hasLow=rows.some(r=>r.lowPts),hasPicked=rows.some(r=>r.picked!=null),hasHcpAfter=rows.some(r=>r.hcpAfter!=null),anyDerived=rows.some(r=>r.ptsDerived);
    const name=window.KunstersCore.TN(year,no,st?.name||at?.name||'Turnaj'),date=dateText(st);
    const stbs=rows.map(r=>r.stb).filter(v=>v!=null),strokes=rows.filter(r=>r.strokes!=null&&r.strokes>50);
    const minS=strokes.length?Math.min(...strokes.map(r=>r.strokes)):null,maxS=strokes.length?Math.max(...strokes.map(r=>r.strokes)):null;
    const who=(rs,v,k)=>rs.filter(r=>r[k]===v).map(r=>pLink(r.player)).join(', ');
    const maxP=hasPicked?Math.max(...rows.map(r=>r.picked??0)):null;
    const winner=rows.filter(r=>r.place===1);
    const hc=await headcovers(year,no),rc=(await getJSON('data/tournament-recaps.json').catch(()=>({})))?.[year]?.[no];
    const winnerText=winner.length?winner.map(r=>pLink(r.player)).join(', '):(at?.winner?pLink(at.winner):'–');
    const tigerIsWinner=hc&&holderText(hc.tiger)===winner.map(r=>pLink(r.player)).join(' / ');
    const cards=[
      kpi((tigerIsWinner?'🐯 ':'')+winnerText,'Vítěz'),
      hc&&!tigerIsWinner?kpi('🐯 '+holderText(hc.tiger),'Tygřík'):'',
      kpi(stbs.length?fmt(Math.max(...stbs)):'–','Nejlepší STB'),
      kpi(minS!=null?fmt(minS):'–','Nejméně ran'+(minS!=null?': '+who(strokes,minS,'strokes'):'')),
      kpi(maxS!=null?fmt(maxS):'–','Nejvíc ran'+(maxS!=null?': '+who(strokes,maxS,'strokes'):'')),
      hasPicked?kpi(fmt(maxP),'Nejvíc škrtlých jamek'+(maxP>0?': '+who(rows.filter(r=>r.picked!=null),maxP,'picked'):'')):'',
      hc?kpi(holderText(hc.pig),'🐷').replace('class="kpi"','class="kpi kpi-pig"'):''
    ].join('');
    const hcpCell=(v,season)=>v==null?'–':fmt(v)+(season?' <span class="muted small" title="sezónní HCP z výsledkové tabulky">*</span>':'');
    const ptsCell=k=>r=>r[k]==null?'–':fmt(r[k]);
    const cols=[
      {k:'place',label:'Pořadí',n:1,f:r=>r.place==null?'–':fmt(r.place)+'.'},
      {k:'player',label:'Hráč',f:r=>pLink(r.player)},
      {k:'hcpBefore',label:'HCP před',n:1,f:r=>hcpCell(r.hcpBefore,r.hcpSeason)},
      ...(hasHcpAfter?[{k:'hcpAfter',label:'HCP po',n:1,hs:1,f:r=>hcpCell(r.hcpAfter,false)}]:[]),
      {k:'strokes',label:'Rány',n:1,f:r=>r.strokes==null?'<span class="muted" title="škrtnutá jamka – celkový počet ran se nepočítá">x</span>':fmt(r.strokes)},
      {k:'stb',label:'STB',n:1},
      {k:'pars',label:'Par',n:1},
      {k:'birdies',label:'Birdie',n:1},
      ...(hasEagle?[{k:'eagles',label:'Eagle',n:1}]:[]),
      ...(hasPicked?[{k:'picked',label:'Škrtlé',n:1,hs:1}]:[]),
      {k:'placePts',label:'Body za pořadí',n:1,hs:1,f:ptsCell('placePts')},
      {k:'parPts',label:'Body par',n:1,hs:1,f:ptsCell('parPts')},
      {k:'birdiePts',label:'Body birdie',n:1,hs:1,f:ptsCell('birdiePts')},
      ...(hasEaglePts?[{k:'eaglePts',label:'Body eagle',n:1,hs:1,f:ptsCell('eaglePts')}]:[]),
      ...(hasLow?[{k:'lowPts',label:'Srážka',n:1,hs:1,f:ptsCell('lowPts')}]:[]),
      {k:'total',label:'Celkem',n:1},
      ...(hasCoef?[{k:'bonus',label:'Celkem ×'+fmt(coef),n:1,f:r=>r.bonus==null?'–':fmt(r.bonus)}]:[]),
      {k:'scorecard',label:'Skórkarta',f:r=>r.scorecard?'<a href="'+r.scorecard+'">skórkarta</a>':'–'}
    ];
    const notes=['Pořadí a body KUNSTERS jsou jen pro členy tour. Při shodě STB rozhoduje tie-break platný v sezóně '+year+'.',
      '„x“ u ran = škrtnutá jamka, celkový počet ran se nepočítá.',
      'HCP před/po = HCP podle ČGF před turnajem a po něm'+(rows.some(r=>r.hcpSeason)?'; * = sezónní HCP z výsledkové tabulky (výsledek ČGF pro hráče není k dispozici)':'')+'.',
      rule?'Body '+year+': pořadí '+esc(rule.place)+'; par '+fmt(rule.par)+', birdie '+fmt(rule.birdie)+', eagle '+fmt(rule.eagle)+(/\d/.test(String(rule.low||''))?'; srážky za nízké STB '+esc(rule.low):'')+'.':'',
      anyDerived?'Rozpad bodů je dopočtený podle propozic a zobrazuje se jen tam, kde přesně dává historický součet „Celkem“.':'',
      hasCoef?'Koeficient turnaje ×'+fmt(coef)+'.':'',
      hasPicked?'Škrtlé = počet nedohraných jamek ze skórkarty ČGF.':''].filter(Boolean);
    app.innerHTML=crumbs('<a href="#/sezony">Sezóny</a>','<a href="#/sezona/'+year+'">'+year+'</a>',no+'. turnaj')+
      '<h1>'+no+'. '+esc(name)+'</h1>'+navHtml(list,year,no)+
      '<p class="muted">'+[date,rows.length+' hráčů',imp?.tournamentId?'<a href="#/t/'+esc(imp.tournamentId)+'">'+(imp.source?'Výsledky ČGF →':'Skórkarty po jamkách →')+'</a>':'',...A(st?.resultsPdfs).map(f=>'<a href="'+esc(f)+'" target="_blank" rel="noopener">'+(/skorkarty/.test(f)?'Skórkarty PDF':'Výsledková listina PDF'+(/netto/.test(f)?' (netto)':/brutto/.test(f)?' (brutto)':''))+'</a>')].filter(Boolean).join(' · ')+'</p>'+
      recap(rc)+'<div class="kpis tournament-kpis">'+cards+'</div>'+
      '<h2>Výsledky KUNSTERS</h2>'+table(cols,rows,{cls:'tournament-results'})+
      '<div class="muted small tournament-notes">'+notes.map(n=>'<p>'+n+'</p>').join('')+'</div>';
  }
  return Object.freeze({page});
}
global.KunstersTournament=Object.freeze({install});
})(window);
