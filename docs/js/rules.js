(function(){
'use strict';

const RULES=[
 {year:2017,planned:6,counted:4,drop:2,place:'40/30/15/10/5',par:2,birdie:10,eagle:30,alb:null,hio:40,low:'–',coef:'Majkl Cup ×1,5; Finále ×2',fee:'zdarma (jen fee)',tie:'–'},
 {year:2018,planned:6,counted:4,drop:2,place:'45/30/20/15/10/5',par:2,birdie:10,eagle:30,alb:null,hio:40,low:'–',coef:'Majkl Cup ×1,5; Finále 1 ×1,75; Finále 2 ×2',fee:'zdarma (jen fee)',tie:'–'},
 {year:2019,planned:7,counted:4,drop:3,place:'50/35/25/20/15/10/5/3',par:3,birdie:10,eagle:30,alb:35,hio:50,low:'–',coef:'Majkl Cup ×1,5; Finále 1 ×1,75; Finále 2 ×2',fee:'zdarma (jen fee)',tie:'Kunratice, pak horší HCP vyhrává'},
 {year:2020,planned:7,counted:5,drop:2,place:'50/35/25/20/15/10/5/3',par:3,birdie:10,eagle:30,alb:35,hio:50,low:'−5 / −10 / −20',coef:'Majkl Cup ×1,5; Finále 1 ×1,75; Finále 2 ×2',fee:'2 000 Kč',tie:'Kunratice, pak horší HCP vyhrává',note:'Plus INDOOR turnaj 28. 2. 2020 (mimo 7 turnajů). Dvoudenní finále 2.–3. 10.'},
 {year:2021,planned:7,counted:5,drop:2,place:'50/35/25/20/15/10/5/3',par:3,birdie:10,eagle:30,alb:35,hio:50,low:'−5 / −10 / −20',coef:'Majkl Cup ×1,5; Finále 1 ×1,75; Finále 2 ×2',fee:'2 000 Kč',tie:'Kunratice, pak horší HCP vyhrává'},
 {year:2022,planned:8,counted:5,drop:3,place:'50/35/25/20/15/10/5/3',par:3,birdie:10,eagle:30,alb:35,hio:50,low:'−5 / −10 / −20',coef:'Majkl Cup ×1,5; Finále 1 ×1,75; Finále 2 ×2',fee:'2 500 Kč',tie:'Kunratice, pak horší HCP vyhrává'},
 {year:2023,planned:8,counted:5,drop:3,place:'50/35/25/20/15/10/5/3',par:3,birdie:10,eagle:30,alb:35,hio:50,low:'−5 / −10 / −20',coef:'Majkl Cup ×1,5; Finále 1 ×1,75; Finále 2 ×2',fee:'3 000 Kč',tie:'Kunratice, pak horší HCP vyhrává'},
 {year:2024,planned:8,counted:5,drop:3,place:'50/35/25/20/15/10/5/3',par:2,birdie:5,eagle:30,alb:35,hio:50,low:'−5 / −10 / −20',coef:'Finále 1 ×1,25; Finále 2 ×1,5',fee:'3 000 Kč',tie:'nižší HCP vyhrává',note:'Turnaj na Slapech byl zrušen – odehráno 7 turnajů.'},
 {year:2025,planned:9,counted:6,drop:3,place:'50/35/25/20/15/10/5/3',par:2,birdie:5,eagle:30,alb:35,hio:50,low:'−5 / −10 / −20',coef:'Finále 1 ×1,25; Finále 2 ×1,5',fee:'3 500 Kč',tie:'nižší HCP vyhrává'},
 {year:2026,planned:9,counted:5,drop:4,place:'50/35/25/20/15/10/5/3',par:2,birdie:5,eagle:30,alb:35,hio:50,low:'−5 / −10 / −20',coef:'Finále 1 ×1,25; Finále 2 ×1,5',fee:'3 500 Kč',tie:'nižší HCP vyhrává'},
 {year:2027,planned:9,counted:null,drop:null,place:'50/35/25/20/15/10/5/3',par:1.5,birdie:5,eagle:30,alb:35,hio:50,low:'−5 / −10 / −20',coef:'Karlovy Vary ×1,25; Finále 1 ×1,25; Finále 2 ×1,5',fee:null,tie:'nižší HCP vyhrává',note:'Předběžně podle Majkla (1. 12. 2026).'}];

const CHANGES=[
 [2017,'První ročník: 6 turnajů (finále 13. 10. s přespáním a přesahem do soboty), počítají se 4 nejlepší výsledky. Body za 1.–5. místo (40/30/15/10/5), za par 2, birdie 10, eagle 30, hole-in-one 40. Majkl Cup ×1,5 a finále ×2.'],
 [2018,'Finále je dvoudenní: první den ×1,75, druhý den ×2. Body se dávají za 1.–6. místo (45/30/20/15/10/5).'],
 [2019,'Body za 1.–8. místo (50/35/25/20/15/10/5/3). Par nově za 3 body, přibyl albatros (35) a hole-in-one stoupl na 50. Pravidlo pro rovnost: nejdřív trvalé bydliště v Kunraticích, pak vyhrává hráč s horším HCP.'],
 [2020,'7 turnajů (plus INDOOR), počítá se 5 nejlepších – škrtají se 2. Nově srážky za mizernou hru: 19–15 STB −5 bodů, 14–10 STB −10, 9 STB a méně −20. Vítěz turnaje dočasně získává zelené sako Kunsters, musí v něm přijet na další turnaj, a rozděluje 10 bodů ostatním. Říjnové finále dvoudenní s přespáním.'],
 [2021,'Stejný formát jako 2020: 7 turnajů plus INDOOR, počítá se 5 nejlepších, srážky za slabé STB a 10 bodů k rozdělení od vítěze.'],
 [2022,'8 turnajů, počítá se 5 nejlepších (škrtají se 3). Buggy jen ze zdravotních důvodů.'],
 [2023,'Putovní kokarda hrdosti pro vítěze a prasátko potupy pro posledního. Rozdělování 10 bodů vítězem už v propozicích není.'],
 [2024,'Turnaj na Slapech byl zrušen, odehráno 7 z 8 turnajů. Méně bodů za hru: par 2, birdie 5. Majkl Cup už bez koeficientu, finále jen ×1,25 a ×1,5. Pravidlo pro rovnost se otočilo: lepší umístění má hráč s nižším HCP a kritérium Kunratic zmizelo.'],
 [2025,'9 turnajů, počítá se 6 nejlepších.'],
 [2026,'Jubilejní 10. ročník: 9 turnajů, ale počítá se jen 5 nejlepších (škrtají se 4).'],
 [2027,'Předběžně: par jen za 1,5 bodu (místo 2) a turnaj v Karlových Varech ×1,25.']];

function install(deps){
  const {app, ALM, esc, table, getJSON} = deps;

async function rulesPage(){
  const a=await ALM();const cnt={};a.tournaments.forEach(t=>cnt[t.year]=(cnt[t.year]||0)+1);
  const rows=RULES.map(r=>Object.assign({played:cnt[r.year]},r));
  const v=x=>x==null?'–':String(x);
  const note=r=>r.note?'<span class="rule-note" tabindex="0" title="'+esc(r.note)+'" aria-label="Poznámka: '+esc(r.note)+'">ⓘ</span>':'<span class="muted">–</span>';
  app.innerHTML='<h1>Vývoj pravidel</h1><p class="muted">Podle PDF propozic jednotlivých ročníků. Do ročníkového pořadí se započítávají jen nejlepší výsledky, ostatní se škrtají.</p>'+ 
   '<div class="fit"><table class="rules hfreeze"><thead><tr><th>Rok</th><th class="n">Turnajů v propozicích</th><th class="n">Odehráno (almanach)</th><th class="n">Počítá se nejlepších</th><th class="n">Škrtá se</th><th>Body za umístění</th><th class="n">Par</th><th class="n">Birdie</th><th class="n">Eagle</th><th class="n">Albatros</th><th class="n">HIO</th><th>Srážky za STB 19–15 / 14–10 / ≤9</th><th>Koeficienty</th><th>Při rovnosti</th><th title="Poznámka">ⓘ</th></tr></thead><tbody>'+ 
   rows.map(r=>r.missing?'<tr><td style="white-space:nowrap"><a href="#/sezona/'+r.year+'">'+r.year+'</a></td><td class="n">?</td><td class="n">'+v(r.played)+'</td><td colspan="12" class="muted">Propozice nejsou k dispozici</td></tr>':
    '<tr><td style="white-space:nowrap"><a href="#/sezona/'+r.year+'">'+r.year+'</a></td><td class="n">'+(r.plannedNote||r.planned)+'</td><td class="n'+(r.played!==(r.plannedN||r.planned)?' warn':'')+'">'+v(r.played)+'</td><td class="n big">'+r.counted+'</td><td class="n">'+r.drop+'</td><td>'+r.place+'</td><td class="n">'+r.par+'</td><td class="n">'+r.birdie+'</td><td class="n">'+r.eagle+'</td><td class="n">'+v(r.alb)+'</td><td class="n">'+r.hio+'</td><td>'+r.low+'</td><td>'+esc(r.coef)+'</td><td>'+esc(r.tie)+'</td><td class="n">'+note(r)+'</td></tr>').join('')+
   '</tbody></table></div><p class="muted small">„Škrtá se“ = kolik nejhorších výsledků škrtne hráč, který odehraje všechny turnaje z propozic. Zvýrazněný počet odehraných turnajů se liší od plánu v propozicích. Ikona ⓘ obsahuje poznámku k ročníku.</p>'+ 
   '<h2>Co se kdy měnilo</h2><div class="timeline">'+CHANGES.map(([y,t])=>'<div class="tl"><div class="y">'+y+'</div><div>'+esc(t)+'</div></div>').join('')+'</div>';
}

async function methodology(){
  const a=await ALM();
  app.innerHTML='<h1>Metodika almanachu</h1><p class="muted">Zdroj: '+esc(a.source)+'</p>'+ 
   table([{k:'area',label:'Oblast'},{k:'method',label:'Postup',f:r=>'<span class="wrap">'+esc(r.method)+'</span>'},{k:'note',label:'Poznámka',f:r=>'<span class="wrap">'+esc(r.note)+'</span>'}],a.methodology)+
   '<h2>Zdrojová data podle sezón</h2>'+table([{k:'year',label:'Rok',n:1},{k:'summary',label:'Načteno'}],a.seasonSources||[])+
   await coverage();
}

// Pokrytí daty z ČGF, od klubů a hráčů: data/cgf-coverage.json vzniká při publikaci webu (scripts/build-coverage.js).
async function coverage(){
  const c=await getJSON('data/cgf-coverage.json').catch(()=>null);
  if(!c?.years?.length)return '';
  const sum=(xs,k)=>xs.reduce((a,x)=>a+(x[k]||0),0);
  const kinds=[['Turnaje','tournaments',1],['Skórkarty','scorecards',1],['Jamky','scorecards',18]];
  const total=kinds.map(([label,k,m])=>{const all=sum(c.years,k)*m,doc=sum(c.years,k+'Cgf')*m,club=sum(c.years,k+'Club')*m;return {label,cgf:doc-club,club,doc,miss:all-doc,all,pct:Math.round(100*doc/all)+' %'};});
  const part=sum(c.years,'tournamentsPartial');
  total.splice(1,0,{label:'– z toho částečně',cgf:null,club:null,doc:null,miss:part,all:null,pct:null},{label:'– z toho bez skórkaret',cgf:null,club:null,doc:null,miss:total[0].miss-part,all:null,pct:null});
  const picked=sum(c.years,'holesPickedUpCgf'),docHoles=sum(c.years,'scorecardsCgf')*18;
  total.push({label:'– zahrané',cgf:null,club:null,doc:docHoles-picked,miss:null,all:null,pct:null},{label:'– škrtnuté',cgf:null,club:null,doc:picked,miss:null,all:null,pct:null});
  const of=(x,k,m)=>(x[k+'Cgf']*m)+' z '+(x[k]*m)+(x[k+'Club']?' <span class="muted small">('+(x[k+'Club']*m)+' od klubů a hráčů)</span>':'')+(x[k+'Partial']?' <span class="muted small">+ '+x[k+'Partial']+' částečně</span>':'');
  const R=c.requests||[],ST={doplneno:'doplněno',ceka:'čeká na odpověď',nema:'klub data nemá'},cnt=k=>R.filter(r=>r.status===k).length;
  return '<h2>Pokrytí daty z ČGF, od klubů a hráčů</h2><p class="muted">Kolik KUNSTERS turnajů, skórkaret členů a jejich jamek je doloženo skórkartou. „Z ČGF“ = veřejně na webu ČGF, „Od klubů a hráčů“ = výsledky a skórkarty, které na ČGF veřejné nejsou a na naši žádost je poslal pořadatelský klub, nebo je z aplikace TeeTime poslali sami hráči (PDF jsou u turnaje). Celkem = odehrané výsledky v datech sezón; chybějící vycházejí jen z historických Excel tabulek. Turnaj je doložený, když má skórkartu každý člen, který ho odehrál; částečně doložený má skórkarty jen některých členů (např. jen toho, kdo si ji sám dohledal v TeeTime). Jamky se dělí na zahrané a škrtnuté (škrtnutá je i jamka po odstoupení); u výsledků jen z Excelu rozdělení neznáme.</p>'+
   table([{k:'label',label:''},{k:'cgf',label:'Z ČGF',n:1},{k:'club',label:'Od klubů a hráčů',n:1},{k:'doc',label:'Doloženo',n:1},{k:'miss',label:'Chybí',n:1},{k:'all',label:'Celkem',n:1},{k:'pct',label:'Pokryto'}],total)+
   '<h3>Podle sezón (doloženo z celkem)</h3>'+
   table([{k:'year',label:'Rok',n:1},{k:'t',label:'Turnaje',f:r=>r.t},{k:'s',label:'Skórkarty',f:r=>r.s},{k:'h',label:'Jamky',f:r=>r.h},{k:'p',label:'Škrtnuté',n:1}],c.years.map(x=>({year:x.year,t:of(x,'tournaments',1),s:of(x,'scorecards',1),h:of(x,'scorecards',18),p:x.holesPickedUpCgf})))+
   (R.length?'<h3>Vyžádáno od klubů</h3><p class="muted">Turnaje bez veřejných výsledků na ČGF, o které jsme v prosinci 2026 požádali pořadatelský klub nebo hřiště: '+R.length+' turnajů, doplněno '+cnt('doplneno')+', čeká '+cnt('ceka')+', bez dat '+cnt('nema')+'.</p>'+
   table([{k:'year',label:'Rok',n:1},{k:'no',label:'#',n:1},{k:'name',label:'Turnaj',f:r=>'<a href="#/sezona/'+r.year+'/turnaj/'+r.no+'">'+esc(window.KunstersCore.TND(r.year,r.no,r.name))+'</a>'},{k:'club',label:'Klub'},{k:'status',label:'Stav',f:r=>'<span class="wrap">'+esc(ST[r.status]||r.status)+(r.note?' <span class="muted small">('+esc(r.note)+')</span>':'')+'</span>'}],R):'');
}


  return Object.freeze({rulesPage, methodology});
}

window.KunstersRules=Object.freeze({RULES, install});
})();