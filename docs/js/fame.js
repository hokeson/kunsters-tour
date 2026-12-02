(function(){
'use strict';
// Texty štítků na podstavci putovního poháru (přepis z fotek podstavce).
const PLAQUE={
  2017:['1. ročník','KUNSTERS 2017','Honza Čermoň Čermák'],
  2018:['2. ročník','KUNSTERS 2018','Tomík „Developer“ Opatrný'],
  2019:['3. ročník','KUNSTERS 2019','zase Tomík Opatrný zvaný','Braník, letos o parník'],
  2020:['4. ročník','KUNSTERS CUP 2020','Petr Hruša Hruška zvaný','PETER PAR - PEAR'],
  2021:['5. ročník','KUNSTERS 2021','Karel Karlos Janeček','ACDC, letos o parník'],
  2022:['6. ročník','KUNSTERS 2022','Tomáš Opatrňák Opatrný','Už zase!!!!!'],
  2023:['7. ročník','KUNSTERS 2023','PETR HRUŠKA už zase','alias PETER PAR'],
  2024:['8. ročník','KUNSTERS 2024','PETR HRUŠKA už zase','alias PETER PAR'],
  2025:['9. ročník','KUNSTERS 2025','TOMÁŠ OPATRNÝ zas a znova'],
  2026:['10. ročník','KUNSTERS 2026','Tomáš Opatrný','kdo jiný ...']
};
function install(deps){
const {app,ALM,esc,pLink}=deps;
async function page(){
  const a=await ALM();
  const rows=a.champions.slice().reverse().map(c=>{const p=PLAQUE[c.year];return '<div class="card fame"><div class="t"><a href="#/sezona/'+c.year+'">'+c.year+'</a> · '+pLink(c.player)+'</div>'+(p?'<div class="plaque">'+p.map(esc).join('<br>')+'</div>':'<div class="m">Štítek na poháru zatím chybí.</div>')+'</div>';}).join('');
  app.innerHTML='<h1>Síň slávy</h1><p class="muted">Putovní pohár KUNSTERS CUP a jeho držitelé.</p><figure class="trophy"><img src="img/pohar.jpg?v=1" width="600" height="1113" alt="Putovní pohár KUNSTERS CUP se štítky vítězů na podstavci"></figure><h2>Vítězové ročníků</h2><div class="cards">'+rows+'</div>';
}
return Object.freeze({page});
}
window.KunstersFame=Object.freeze({install});
})();
