(function(){
'use strict';
function showStartupError(error){
  const el=document.getElementById('app');
  if(el)el.innerHTML='<p>Aplikaci se nepodařilo spustit.</p>';
  console.error(error);
}
try{
  const required=['KunstersCore','KunstersMembers','KunstersRules','KunstersSeasons','KunstersSeasonHeadcovers','KunstersHome','KunstersPlayers','KunstersRecords','KunstersTournaments','KunstersTournament','KunstersHeadcovers','KunstersCourses','KunstersCalendar','KunstersFame','KunstersGallery'];
  const missing=required.filter(name=>!window[name]);
  if(missing.length)throw new Error('Chybí moduly: '+missing.join(', '));

  const C=window.KunstersCore;
  if(!C.app||!('innerHTML' in C.app))throw new Error('Chybí cílový element aplikace.');
  const M=window.KunstersMembers.install(C);
  const R=window.KunstersRules.install(C);
  const seasonDeps={...C,RULES:window.KunstersRules.RULES};
  const S0=window.KunstersSeasons.install(seasonDeps);
  const S=window.KunstersSeasonHeadcovers.install(seasonDeps,S0);
  const CAL=window.KunstersCalendar.install(C);
  const deps={...C,...M,...R,...S,RULES:window.KunstersRules.RULES,nextBox:CAL.homeBox};
  const H=window.KunstersHome.install(deps);
  const P=window.KunstersPlayers.install(deps);
  const E=window.KunstersRecords.install(deps);
  const T=window.KunstersTournaments.install(deps);
  const TT=window.KunstersTournament.install(deps);
  const K=window.KunstersCourses.install(deps);
  const F=window.KunstersFame.install(deps);
  const G=window.KunstersGallery.install(deps);
  const {app,esc,IDX}=C;

  const NAV=[['','Almanach'],['kalendar','Kalendář'],['sezony','Sezóny'],['turnaje','Turnaje'],['hriste','Hřiště'],['hraci','Hráči'],['rekordy','Rekordy'],['sin-slavy','Síň slávy'],['galerie','Galerie'],['pravidla','Pravidla'],['metodika','Metodika'],['headcovery','Headcovery']];
  const YC={2017:'#e3d5b9',2018:'#738e1e',2019:'#9fb185',2020:'#8f9f86',2021:'#87998c',2022:'#9cb1bc',2023:'#64968d',2024:'#98975c',2025:'#efd6c2',2026:'#d8dbc5'};
  const SC={'':2021,sezony:2019,turnaje:2022,hraci:2023,rekordy:2024,pravidla:2018,metodika:2026,kalendar:2026,'sin-slavy':2017,galerie:2020,t:2025,headcovery:2025};
  function paint(sec,h){const y=(h[0]==='sezona'||h[0]==='turnaj')&&YC[h[1]]?+h[1]:SC[sec]??2021;if(document.body)document.body.style.setProperty('--bg',YC[y]);}
  function nav(cur){const n=document.getElementById('nav');if(n)n.innerHTML=NAV.map(([k,l])=>'<a href="#/'+k+'"'+(cur===k?' class="on"':'')+'>'+l+'</a>').join('');}
  async function route(){
    let h=location.hash.replace(/^#\/?/,'').split('/');
    if(h[0]==='turnaj'&&h[1]&&h[2]){history.replaceState(null,'','#/sezona/'+h[1]+'/turnaj/'+h[2]);h=['sezona',h[1],'turnaj',h[2]];}
    const sec={t:'',sezona:'sezony',turnaj:'turnaje',hrac:'hraci',rekord:'rekordy'}[h[0]]??h[0];
    nav(sec);paint(sec,h);if(document.body)document.body.classList.toggle('wide',h[0]==='pravidla'||h[0]==='sezona');
    try{
      if(h[0]==='t'&&h[1]&&h[2]==='p')await T.player(h[1],h[3]);
      else if(h[0]==='t'&&h[1])await T.tournament(h[1]);
      else if(h[0]==='sezony')await S.seasons();
      else if(h[0]==='sezona'&&h[2]==='odpocty')await S.seasonDeductions(h[1]);
      else if(h[0]==='sezona'&&h[2]==='turnaj')await TT.page(h[1],h[3]);
      else if(h[0]==='sezona')await S.season(h[1]);
      else if(h[0]==='turnaje')await T.tournamentsAll();
      else if(h[0]==='hriste')await K.page();
      else if(h[0]==='kalendar')await CAL.page();
      else if(h[0]==='hraci')await P.players();
      else if(h[0]==='hrac')await P.playerProfile(h[1]);
      else if(h[0]==='rekordy')await E.records();
      else if(h[0]==='rekord')await E.recordDetail(h[1]);
      else if(h[0]==='sin-slavy')await F.page();
      else if(h[0]==='galerie')await G.page();
      else if(h[0]==='metodika')await R.methodology();
      else if(h[0]==='pravidla')await R.rulesPage();
      else if(h[0]==='headcovery')app.innerHTML=await window.KunstersHeadcovers.page();
      else await H.home();
      window.scrollTo(0,0);
      if(h[0]==='rekordy'&&h[1]){const e=document.getElementById(h[1]);if(e&&e.scrollIntoView)e.scrollIntoView();}
    }catch(e){app.innerHTML='<p>Data se nepodařilo načíst. ('+esc(e.message)+')</p>';console.error(e);}
  }
  {const m=document.getElementById('mail'),a=['info','kunsters.cz'].join('@');if(m){m.href='mailto:'+a;m.textContent=a;}}
  IDX().then(i=>{const g=document.getElementById('gen');if(g&&i.generatedAt)g.textContent='aktualizováno '+new Date(i.generatedAt).toLocaleString('cs-CZ');}).catch(console.error);
  window.addEventListener('hashchange',route);route();
  (async()=>{try{const me=(document.currentScript||[...document.scripts].find(s=>/app\.js/.test(s.src))||{}).src||'';const cur=(/v=(\d+)/.exec(me)||[])[1];const html=await (await fetch(location.href.split('#')[0],{cache:'reload'})).text();const nw=(/app\.js\?v=(\d+)/.exec(html)||[])[1];if(cur&&nw&&cur!==nw&&sessionStorage.getItem('kv')!==nw){sessionStorage.setItem('kv',nw);location.reload();}}catch(e){console.error(e);}})();
}catch(error){showStartupError(error);}
})();