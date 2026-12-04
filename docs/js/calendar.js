(function(){
'use strict';
// Kalendář nadcházející sezóny (data/seasons/<YEAR>.json) a odpočet do příštího turnaje.
const YEAR=2027;
function install(deps){
const {app,getJSON,IDX,table,esc,fmt}=deps;
const DAYS=['ne','po','út','st','čt','pá','so'];
// Sezóna + množina ČGF id turnajů, které už mají import (výsledky na webu).
const load=()=>Promise.all([getJSON('data/seasons/'+YEAR+'.json'),IDX()]).then(([s,i])=>({...s,imported:new Set((i.tournaments||[]).map(x=>String(x.tournamentId)))}));
const results=(s,t)=>t.cgfId&&s.imported.has(String(t.cgfId))?'#/t/'+t.cgfId:null;
const startOf=t=>new Date(t.date+'T'+(t.start||'13:00'));
const dayEnd=t=>new Date(t.date+'T23:59:59');
const dateText=t=>{const d=startOf(t);return DAYS[d.getDay()]+' '+d.getDate()+'. '+(d.getMonth()+1)+'. '+d.getFullYear();};
const place=t=>esc(t.name)+(t.tentative?' <span class="muted" title="Hřiště ještě není potvrzené">?</span>':'');
// Příští turnaj = první, jehož den ještě neskončil (v den turnaje po startu: „hraje se“).
const nextOf=s=>(s.tournaments||[]).find(t=>dayEnd(t)>new Date());
function left(t){
  const ms=startOf(t)-new Date();
  if(ms<=0)return 'Hraje se dnes';
  const m=Math.floor(ms/60000),d=Math.floor(m/1440),h=Math.floor(m%1440/60);
  return 'za '+(d?d+' d ':'')+h+' h '+m%60+' min';
}
let timer=null;
function tick(t){
  clearInterval(timer);
  const run=()=>{const el=document.getElementById('countdown');if(!el){clearInterval(timer);return;}el.textContent=left(t);};
  run();timer=setInterval(run,30000);
}
function nextBox(s,t){
  const r=results(s,t);
  return '<a class="card next-t" href="'+(r||'#/kalendar')+'"><div class="m">Příští turnaj KUNSTERS tour '+s.year+'</div><div class="t">'+t.no+'. '+place(t)+'</div><div class="m">'+dateText(t)+' · start '+esc(t.start||'13:00')+(t.coef!==1?' · body ×'+fmt(t.coef):'')+'</div><div class="cd" id="countdown"></div>'+(r?'<div class="m">Výsledky KUNSTERS →</div>':'')+'</a>';
}
// Pro úvodní stránku: HTML boxu s příštím turnajem (nebo prázdný řetězec).
async function homeBox(){
  const s=await load().catch(()=>null),t=s&&nextOf(s);
  if(!t)return {html:'',start:()=>{}};
  return {html:nextBox(s,t),start:()=>tick(t)};
}
async function page(){
  const s=await load(),ts=s.tournaments||[],n=nextOf(s),ps=s.players||[];
  app.innerHTML='<h1>Kalendář '+s.year+'</h1>'+(n?nextBox(s,n):'')+
    '<p class="muted">'+esc(s.source||'')+' Časy startu jsou předběžné a upřesní se před turnajem.</p>'+
    table([{k:'no',label:'#',n:1},{k:'date',label:'Datum',f:dateText},{k:'start',label:'Start'},{k:'name',label:'Hřiště',f:place},{k:'coef',label:'Koeficient',n:1,f:r=>r.coef!==1?'×'+fmt(r.coef):''},{k:'cgfId',label:'Výsledky',f:r=>(results(s,r)?'<a href="'+results(s,r)+'">KUNSTERS</a> · ':'')+(r.cgfId&&!/^9\d{8}$/.test(r.cgfId)?'<a href="https://www.cgf.cz/cz/turnaje/turnaje-vyhledavani/turnaj?id='+esc(r.cgfId)+'" target="_blank" rel="noopener">ČGF ↗</a>':'<span class="muted">zatím ne</span>')}],ts,{rowCls:r=>r===n?'next-row':''})+
    (s.reserveCourses?.length?'<p class="muted small">Hřiště do rezervy: '+s.reserveCourses.map(esc).join(', ')+'.</p>':'')+
    '<h2>Přihlášení do tour '+s.year+'</h2>'+(ps.length?'<p class="muted">'+ps.length+' přihlášených, zaplaceno '+ps.filter(p=>p.paid).length+'.</p>'+table([{k:'name',label:'Hráč',f:p=>esc(p.name)},{k:'paid',label:'Zaplaceno',f:p=>p.paid?'✓':'–'}],ps):'<p class="muted">Zatím nikdo přihlášený.</p>');
  if(n)tick(n);
}
return Object.freeze({page,homeBox});
}
window.KunstersCalendar=Object.freeze({install});
})();
