(function(){
'use strict';
// Fotky z turnajů: [rok, číslo turnaje (null = mimo turnaj), popisek (jen mimo turnaj), [[soubor, šířka, výška, popisek fotky?], …]].
// Velké fotky v img/galerie/ (max 1600 px, z WhatsAppu 1280 px), náhledy v img/galerie/m/ (max 480 px). Bez EXIF (GPS).
const GAL=[
  [2017,1,null,[["2017-1-b.jpg",960,720],["2017-1-a.jpg",1600,1200]]],
  [2017,3,null,[["2017-3-a.jpg",1200,1600],["2017-3-b.jpg",1600,1200]]],
  [2017,4,null,[["2017-4-a.jpg",1600,1200]]],
  [2018,6,null,[["2018-6-a.jpg",1280,719],["2018-6-b.jpg",1280,719]]],
  [2019,1,null,[["2019-1-a.jpg",1600,1200],["2019-1-b.jpg",1200,1600],["2019-1-c.jpg",960,1280,"Pulák"]]],
  [2019,2,null,[["2019-2-e.jpg",1280,720],["2019-2-a.jpg",1600,1200],["2019-2-b.jpg",1280,622,"Majkl z vody"],["2019-2-c.jpg",1280,960],["2019-2-d.jpg",1280,720]]],
  [2019,4,null,[["2019-4-d.jpg",1280,960],["2019-4-a.jpg",1600,1200],["2019-4-b.jpg",1600,1150],["2019-4-c.jpg",1280,960],["2019-4-e.jpg",1280,720],["2019-4-f.jpg",1280,720]]],
  [2019,6,null,[["2019-6-a.jpg",960,1280,"Čermoň"],["2019-6-b.jpg",960,1280,"Čermoň"]]],
  [2019,7,null,[["2019-7-a.jpg",960,1280,"Šípák"],["2019-7-b.jpg",960,1280,"Pláča"],["2019-7-c.jpg",960,1280,"Opatrňák"],["2019-7-d.jpg",768,1024,"Kráca"]]],
  [2019,null,"Vyhlášení sezóny 2019, 3. 11. 2019",[["2019-vyhlaseni-a.jpg",1200,1600],["2019-vyhlaseni-b.jpg",1200,1600]]],
  [2019,null,"Majkl v prvním zeleném tričku KUNSTERS, 25. 2. 2019",[["2019-jine-a.jpg",960,1280,"Majkl"]]],
  [2020,1,null,[["2020-1-b.jpg",1280,960],["2020-1-a.jpg",1600,1200],["2020-1-c.jpg",961,1280]]],
  [2020,2,null,[["2020-2-g.jpg",1280,960],["2020-2-h.jpg",1280,960],["2020-2-a.jpg",1600,1200],["2020-2-b.jpg",960,1280,"Hruša"],["2020-2-c.jpg",960,1280,"Karlos"],["2020-2-d.jpg",960,1280,"Karlos"],["2020-2-e.jpg",1280,960,"Pulák"],["2020-2-f.jpg",960,1280,"HoKe"],["2020-2-i.jpg",1280,720],["2020-2-j.jpg",1280,720]]],
  [2020,3,null,[["2020-3-b.jpg",1024,768],["2020-3-a.jpg",961,1280,"Majkl"]]],
  [2020,4,null,[["2020-4-d.jpg",1280,960],["2020-4-a.jpg",1600,1200],["2020-4-b.jpg",1280,960,"Pepino a Hruša"],["2020-4-c.jpg",1280,960,"Karlos a Opatrňák"],["2020-4-e.jpg",1280,720],["2020-4-f.jpg",1280,720]]],
  [2020,5,null,[["2020-5-a.jpg",1600,900],["2020-5-b.jpg",1600,1200],["2020-5-c.jpg",1280,720],["2020-5-d.jpg",1280,720]]],
  [2020,6,null,[["2020-6-e.jpg",1280,720],["2020-6-a.jpg",1600,900],["2020-6-b.jpg",1280,960,"Pulák"],["2020-6-c.jpg",960,1280,"Šípák"],["2020-6-d.jpg",960,1280,"Šípák"]]],
  [2020,7,null,[["2020-7-d.jpg",1280,720],["2020-7-a.jpg",1600,900],["2020-7-b.jpg",1600,1200],["2020-7-c.jpg",1200,1600]]],
  [2020,null,"Vyhlášení sezóny 2020, 23. 4. 2021",[["2020-vyhlaseni-a.jpg",900,1600],["2020-vyhlaseni-b.jpg",1600,900],["2020-vyhlaseni-c.jpg",1600,1200]]],
  [2021,1,null,[["2021-1-a.jpg",960,1280,"Pulák, Hruša a Opatrňák"],["2021-1-b.jpg",960,1280,"Hruša"],["2021-1-c.jpg",960,1280,"Opatrňák a Hruša"]]],
  [2021,2,null,[["2021-2-h.jpg",1280,720],["2021-2-f.jpg",1280,960],["2021-2-a.jpg",1600,1200],["2021-2-b.jpg",1280,720,"Majkl, Pepino a Hruša"],["2021-2-c.jpg",1280,720,"Majkl, Pepino a Hruša"],["2021-2-d.jpg",1280,720],["2021-2-e.jpg",960,1280,"Pepino v běhu"],["2021-2-g.jpg",1280,720]]],
  [2021,4,null,[["2021-4-j.jpg",1280,720],["2021-4-k.jpg",1280,720],["2021-4-a.jpg",1600,1200],["2021-4-b.jpg",1200,1600],["2021-4-c.jpg",1600,1200],["2021-4-d.jpg",1280,720],["2021-4-e.jpg",1280,720,"Kráca a Hruša"],["2021-4-f.jpg",1280,720],["2021-4-g.jpg",960,1280,"Románo"],["2021-4-h.jpg",960,1280,"Pepino"],["2021-4-i.jpg",960,1280,"Hruša"]]],
  [2021,5,null,[["2021-5-d.jpg",1280,720],["2021-5-e.jpg",1280,720],["2021-5-a.jpg",1296,972],["2021-5-b.jpg",960,1280,"Pepino"],["2021-5-c.jpg",960,1280,"Šípák"]]],
  [2021,6,null,[["2021-6-f.jpg",1280,720],["2021-6-g.jpg",720,1280],["2021-6-e.jpg",768,1024],["2021-6-a.jpg",768,1024,"Majkl a Kráca"],["2021-6-b.jpg",768,1024,"Pulák"],["2021-6-c.jpg",768,1024,"Hruša"],["2021-6-d.jpg",768,1024,"Kráca"]]],
  [2021,7,null,[["2021-7-a.jpg",1600,900]]],
  [2021,null,"Vyhlášení sezóny 2021, 7. 11. 2021",[["2021-vyhlaseni-c.jpg",1024,768],["2021-vyhlaseni-a.jpg",768,1024],["2021-vyhlaseni-b.jpg",1024,768],["2021-vyhlaseni-d.jpg",1024,768,"Majkl, Karlos a HoKe"],["2021-vyhlaseni-e.jpg",768,1024,"Karlos"]]],
  [2022,1,null,[["2022-1-b.jpg",964,1280],["2022-1-a.jpg",964,1280,"Karlos a Hruša"]]],
  [2022,2,null,[["2022-2-a.jpg",972,1280,"Románo, Karlos a Majkl"]]],
  [2022,3,null,[["2022-3-a.jpg",960,1280,"Pulák"],["2022-3-b.jpg",1280,960,"Hruša, Šípák a Majkl"]]],
  [2022,5,null,[["2022-5-b.jpg",1280,960],["2022-5-e.jpg",1280,964],["2022-5-a.jpg",1280,964,"Opatrňák a Pepino"],["2022-5-c.jpg",1280,964,"Karlos"],["2022-5-d.jpg",1280,964,"Karlos"]]],
  [2022,6,null,[["2022-6-a.jpg",1280,961,"Majkl, Hruša, HoKe a Opatrňák"],["2022-6-b.jpg",1280,358],["2022-6-c.jpg",1280,960,"Hruša, Kráca a Majkl"],["2022-6-d.jpg",964,1280,"Pepino, Šípák a Kráca"]]],
  [2022,7,null,[["2022-7-d.jpg",1280,963],["2022-7-e.jpg",1280,963],["2022-7-a.jpg",720,1280],["2022-7-b.jpg",1280,963,"Opatrňák, Pepino, HoKe a Šípák"],["2022-7-c.jpg",963,1280,"Pulák, Hruša a Karlos"],["2022-7-f.jpg",1280,963,"Kráca"]]],
  [2022,null,"Vyhlášení sezóny 2022, 7. 11. 2022",[["2022-vyhlaseni-d.jpg",1280,964],["2022-vyhlaseni-a.jpg",768,1024,"Čermoň"],["2022-vyhlaseni-b.jpg",964,1280,"Opatrňák"],["2022-vyhlaseni-c.jpg",1280,964,"Hruša, Opatrňák a Románo"],["2022-vyhlaseni-e.jpg",964,1280]]],
  [2023,1,null,[["2023-1-a.jpg",1280,721,"Čermoň, Karlos a Pulák"],["2023-1-b.jpg",768,1024,"Majkl"],["2023-1-c.jpg",1280,964,"Majkl, Románo a Kráca"],["2023-1-d.jpg",964,1280,"Pláča, Pepino a Opatrňák"],["2023-1-e.jpg",1280,720]]],
  [2023,2,null,[["2023-2-a.jpg",1600,1200],["2023-2-b.jpg",1280,960],["2023-2-c.jpg",1280,960],["2023-2-d.jpg",768,1024],["2023-2-e.jpg",768,1024],["2023-2-f.jpg",964,1280,"Románo"],["2023-2-g.jpg",1280,964,"Majkl, Románo a Pláča"]]],
  [2023,3,null,[["2023-3-f.jpg",1280,964],["2023-3-a.jpg",1600,900],["2023-3-b.jpg",1600,900],["2023-3-c.jpg",1280,721],["2023-3-d.jpg",960,1280,"Románo a tygřík"],["2023-3-e.jpg",960,1280,"Románo"],["2023-3-g.jpg",1280,964],["2023-3-h.jpg",964,1280]]],
  [2023,4,null,[["2023-4-a.jpg",1080,813]]],
  [2023,5,null,[["2023-5-a.jpg",1280,964],["2023-5-b.jpg",1024,768],["2023-5-c.jpg",1024,768,"Pulák"],["2023-5-d.jpg",1024,768,"Pulák"],["2023-5-e.jpg",1024,768,"Pulák"]]],
  [2023,6,null,[["2023-6-a.jpg",900,1600],["2023-6-b.jpg",1280,598,"Majkl, Pulák, Šípák a Tomík"],["2023-6-c.jpg",964,1280,"Tomík"],["2023-6-d.jpg",964,1280,"Šípák"],["2023-6-e.jpg",1280,964],["2023-6-f.jpg",964,1280,"Pulák"],["2023-6-g.jpg",964,1280,"Pulák"],["2023-6-h.jpg",964,1280,"Pulák"]]],
  [2023,7,null,[["2023-7-a.jpg",1280,963],["2023-7-b.jpg",1280,963],["2023-7-c.jpg",1280,963],["2023-7-d.jpg",963,1280,"Pulák"],["2023-7-e.jpg",1280,963,"Karlos"],["2023-7-f.jpg",1280,963,"Románo a Karlos"],["2023-7-g.jpg",1280,960,"Tomík"],["2023-7-h.jpg",1280,960,"Tomík"]]],
  [2023,null,"Vyhlášení sezóny 2023, 3. 12. 2023",[["2023-vyhlaseni-a.jpg",768,1024],["2023-vyhlaseni-b.jpg",768,1024],["2023-vyhlaseni-c.jpg",1024,768],["2023-vyhlaseni-d.jpg",1024,768],["2023-vyhlaseni-e.jpg",1024,768]]],
  [2024,1,null,[["2024-1-a.jpg",960,1280],["2024-1-b.jpg",1280,960],["2024-1-c.jpg",960,1280]]],
  [2024,2,null,[["2024-2-a.jpg",964,1280],["2024-2-b.jpg",964,1280],["2024-2-c.jpg",964,1280],["2024-2-d.jpg",1280,964],["2024-2-e.jpg",964,1280]]],
  [2024,3,null,[["2024-3-a.jpg",1280,964],["2024-3-b.jpg",1280,964],["2024-3-c.jpg",964,1280],["2024-3-d.jpg",964,1280],["2024-3-e.jpg",964,1280]]],
  [2024,4,null,[["2024-4-a.jpg",1280,963],["2024-4-b.jpg",960,1280],["2024-4-c.jpg",960,1280],["2024-4-d.jpg",960,1280],["2024-4-e.jpg",960,1280],["2024-4-f.jpg",960,1280]]],
  [2024,7,null,[["2024-7-b.jpg",1280,960],["2024-7-c.jpg",1280,964],["2024-7-a.jpg",960,1280,"Opatrňák"],["2024-7-d.jpg",964,1280,"Hruša"],["2024-7-e.jpg",964,1280,"Hruša"],["2024-7-f.jpg",964,1280,"Hruša"],["2024-7-g.jpg",964,1280,"Hruša"]]],
  [2024,null,"Vyhlášení sezóny 2024, 17. 11. 2024",[["2024-vyhlaseni-a.jpg",1280,721,"Pulák, Hruša a Opatrňák"],["2024-vyhlaseni-b.jpg",1280,720]]],
  [2025,1,null,[["2025-1-a.jpg",964,1280],["2025-1-b.jpg",964,1280],["2025-1-c.jpg",964,1280]]],
  [2025,2,null,[["2025-2-a.jpg",960,1280],["2025-2-b.jpg",1280,960]]],
  [2025,3,null,[["2025-3-d.jpg",960,1280],["2025-3-a.jpg",1280,720],["2025-3-b.jpg",960,1280,"Temřík"],["2025-3-c.jpg",960,1280,"Hruša"],["2025-3-e.jpg",963,1280,"Temřík, Opatrňák a Pepino"],["2025-3-f.jpg",963,1280],["2025-3-g.jpg",1280,963],["2025-3-h.jpg",963,1280],["2025-3-i.jpg",963,1280,"Pulák, Karlos a HoKe"]]],
  [2025,4,null,[["2025-4-a.jpg",964,1280],["2025-4-b.jpg",1280,960]]],
  [2025,6,null,[["2025-6-a.jpg",1280,720],["2025-6-b.jpg",1280,720],["2025-6-c.jpg",1280,720],["2025-6-d.jpg",960,1280]]],
  [2025,7,null,[["2025-7-a.jpg",1280,960],["2025-7-b.jpg",1280,960],["2025-7-c.jpg",1280,960],["2025-7-d.jpg",1280,960],["2025-7-e.jpg",960,1280],["2025-7-f.jpg",960,1280]]],
  [2025,null,"Finále Haugschlag, 27.–28. 9. 2025",[["2025-finale-a.jpg",1600,1205],["2025-finale-b.jpg",900,1600],["2025-finale-c.jpg",960,1280],["2025-finale-d.jpg",964,1280],["2025-finale-e.jpg",964,1280],["2025-finale-f.jpg",449,798],["2025-finale-g.jpg",964,1280],["2025-finale-h.jpg",1280,720],["2025-finale-i.jpg",1280,720],["2025-finale-j.jpg",1280,720],["2025-finale-k.jpg",964,1280]]],
  [2025,null,"Vyhlášení sezóny 2025, 23. 11. 2025",[["2025-vyhlaseni-a.jpg",1205,1600],["2025-vyhlaseni-b.jpg",1205,1600],["2025-vyhlaseni-c.jpg",1280,964],["2025-vyhlaseni-d.jpg",1280,964]]],
  [2026,1,null,[["2026-1-a.jpg",964,1280,"Arnošt"],["2026-1-b.jpg",964,1280,"Pepino"],["2026-1-c.jpg",964,1280,"Rozen"],["2026-1-d.jpg",964,1280,"Rozen"],["2026-1-e.jpg",964,1280,"Kráca"]]],
  [2026,2,null,[["2026-2-a.jpg",964,1280,"Opatrňák, Hruša, Románo a Temřík"],["2026-2-b.jpg",964,1280,"Temřík"],["2026-2-c.jpg",964,1280,"Románo"],["2026-2-d.jpg",964,1280],["2026-2-e.jpg",964,1280,"Šrajbřík"],["2026-2-f.jpg",964,1280,"Arnošt"],["2026-2-g.jpg",964,1280],["2026-2-h.jpg",964,1280],["2026-2-i.jpg",964,1280,"Karlos a Šípák"]]],
  [2026,3,null,[["2026-3-a.jpg",964,1280,"Pulák"],["2026-3-b.jpg",964,1280,"Pulák"],["2026-3-c.jpg",964,1280,"Pulák"],["2026-3-d.jpg",964,1280,"Pulák"],["2026-3-e.jpg",964,1280,"Pulák"]]],
  [2026,4,null,[["2026-4-a.jpg",963,1280,"Pláča"],["2026-4-b.jpg",963,1280,"Temřík"],["2026-4-c.jpg",963,1280,"Temřík"]]],
  [2026,5,null,[["2026-5-b.jpg",960,1280],["2026-5-c.jpg",1280,964],["2026-5-d.jpg",1280,964],["2026-5-a.jpg",720,1280,"Karlos"]]],
  [2026,6,null,[["2026-6-a.jpg",1280,720,"HoKe a Karlos · předávka tygříka"],["2026-6-b.jpg",720,1280,"Karlos · Vítěz"],["2026-6-c.jpg",1280,720,"HoKe a Hruša"],["2026-6-d.jpg",720,1280,"HoKe"]]],
  [2026,7,null,[["2026-7-a.jpg",964,1280,"Hruša"],["2026-7-b.jpg",964,1280,"Čermoň"],["2026-7-c.jpg",964,1280,"Šrajbřík"],["2026-7-d.jpg",964,1280,"Temřík"]]],
  [2026,8,null,[["2026-8-a.jpg",964,1280,"Karlos, Rozen a Opatrňák"],["2026-8-b.jpg",964,1280,"Rozen a Opatrňák"],["2026-8-c.jpg",960,1280,"Rozen a Majkl · předávka prasátka"],["2026-8-d.jpg",1280,960,"Pepino, Hruša, Pulák a Karlos"]]],
  [2026,null,"Vyhlášení sezóny 2026, 17. 11. 2026",[["2026-vyhlaseni-a.jpg",1205,1600],["2026-vyhlaseni-b.jpg",1205,1600],["2026-vyhlaseni-c.jpg",1280,960,"Hruša a Honza Sudík"],["2026-vyhlaseni-d.jpg",960,1280,"Hruša a Opatrňák"]]]
];
// Společná fotka party za každou sezónu (vybral Honza), zobrazí se nahoře.
const PARTA=['2017-1-a.jpg','2019-1-a.jpg','2020-1-a.jpg','2021-4-a.jpg','2022-5-b.jpg','2023-5-a.jpg','2024-7-c.jpg','2025-finale-a.jpg','2026-5-b.jpg'];
const SHIRTS='<details class="recap"><summary><b>Trika KUNSTERS</b> <span class="muted small">· podle čeho poznáš rok na fotce</span></summary><ul>'+
  '<li><b>2017:</b> na fotkách ještě bez klubových triček.</li>'+
  '<li><b>Zelená trika s emblémem:</b> od 1. turnaje 2019 (Slapy 26. 4. 2019) do Lorety 18. 9. 2020.</li>'+
  '<li><b>Světle modrá trika Under Armour s emblémem:</b> objednal je Tomáš Opatrný v červnu 2020, poprvé na finále 2.–3. 10. 2020, nosila se do roku 2024.</li>'+
  '<li><b>Modrá strakatá trika s červeným límečkem:</b> od 1. turnaje 2025 (Mstětice 25. 4. 2025).</li></ul></details>';
function install(deps){
const {app,ALM,esc,TND}=deps;
async function page(){
  const a=await ALM(),all=[];
  const ph=f=>{for(const g of GAL)for(const x of g[3])if(x[0]===f)return [x,g[0]];};
  const parta='<h2>Parta po sezónách</h2><div class="gal">'+PARTA.map(f=>{const [[,w,h],y]=ph(f),c='Sezóna '+y;all.push([f,c]);return '<a href="img/galerie/'+f+'" data-i="'+(all.length-1)+'"><img src="img/galerie/m/'+f+'" width="'+w+'" height="'+h+'" loading="lazy" alt="'+c+'"><span class="cap">'+c+'</span></a>';}).join('')+'</div>';
  const years=[...new Set(GAL.map(g=>g[0]))].sort((x,y)=>x-y);
  const html=years.map(y=>'<h2><a href="#/sezona/'+y+'">Sezóna '+y+'</a></h2>'+GAL.filter(g=>g[0]===y).map(([,no,lab,fs])=>{
    const t=no&&a.tournaments.find(x=>x.year===y&&x.no===no);
    const head=no?'<a href="#/sezona/'+y+'/turnaj/'+no+'">'+no+'. '+esc(TND(y,no,t?t.name:'').replace(/ (\d+\.\d+\.)$/,' $1'+y))+'</a>':esc(lab);
    return '<h3>'+head+'</h3><div class="gal">'+fs.map(([f,w,h,c])=>{all.push([f,c||'']);return '<a href="img/galerie/'+f+'" data-i="'+(all.length-1)+'"><img src="img/galerie/m/'+f+'" width="'+w+'" height="'+h+'" loading="lazy" alt="'+esc(c||((no?'Turnaj ':'')+head.replace(/<[^>]+>/g,'')))+'">'+(c?'<span class="cap">'+esc(c)+'</span>':'')+'</a>';}).join('')+'</div>';
  }).join('')).join('');
  app.innerHTML='<h1>Galerie</h1><p class="muted">Fotky z turnajů a vyhlášení od nejstarších. Klikni na fotku pro zvětšení.</p>'+parta+SHIRTS+html+'<dialog class="lb"><img alt=""><p class="cap"></p><button class="x" aria-label="Zavřít">×</button><button class="p" aria-label="Předchozí">‹</button><button class="n" aria-label="Další">›</button></dialog>';
  const d=app.querySelector('dialog.lb'),im=d.querySelector('img'),cp=d.querySelector('.cap');let cur=0;
  const show=i=>{cur=(i+all.length)%all.length;im.src='img/galerie/'+all[cur][0];cp.textContent=all[cur][1];};
  app.querySelectorAll('.gal a').forEach(el=>el.addEventListener('click',e=>{e.preventDefault();show(+el.dataset.i);d.showModal();}));
  d.querySelector('.x').onclick=()=>d.close();d.querySelector('.p').onclick=()=>show(cur-1);d.querySelector('.n').onclick=()=>show(cur+1);
  d.addEventListener('click',e=>{if(e.target===d||e.target===im)d.close();});
  d.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')show(cur-1);if(e.key==='ArrowRight')show(cur+1);});
}
return Object.freeze({page});
}
window.KunstersGallery=Object.freeze({install,PARTA});
})();
