(function(){
'use strict';

const app=document.getElementById('app');
const TYPES=[['HOLE IN ONE','Hole-in-one'],['ALBATROS','Albatros'],['EAGLE','Eagle'],['BIRDIE','Birdie'],['PAR','Par'],['BOGEY','Bogey'],['DOUBLE BOGEY','Double bogey'],['TRIPLE BOGEY','Triple bogey'],['OTHER','Other'],['PICKED UP','Škrtnutá']];
const TEE={YELLOW:'žlutá',BLUE:'modrá',WHITE:'bílá',RED:'červená',BLACK:'černá',ORANGE:'oranžová',GREEN:'zelená'};
const cls=t=>t?t.replace(/ /g,'-'):'';
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=v=>v==null||v===''?'–':(typeof v==='number'&&!Number.isInteger(v)?v.toFixed(2).replace(/0$/,''):String(v)).replace('.',',');
const slug=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const cache={};
function getJSON(u){if(!cache[u])cache[u]=fetch(u,{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(u+' '+r.status);return r.json();}).catch(e=>{delete cache[u];throw e;});return cache[u];}
const tUrl=id=>'data/imports/'+id+'.json';
const ALM=()=>getJSON('data/almanac.json');
const IDX=()=>getJSON('data/imports/index.json').catch(()=>({tournaments:[]}));
function parseDate(d){const m=/(\d+)\.\s*(\d+)\.\s*(\d{4})/.exec(d||'');return m?new Date(+m[3],+m[2]-1,+m[1]):new Date(0);}
const pLink=n=>n?String(n).split(/,\s*/).map(x=>'<a href="#/hrac/'+slug(x)+'">'+esc(x)+'</a>').join(', '):'–';
const kpiA=(href,v,l)=>'<a class="kpi click" href="'+href+'"><div class="v">'+v+'</div><div class="l">'+l+'</div></a>';
const kpi=(v,l)=>'<div class="kpi"><div class="v">'+v+'</div><div class="l">'+l+'</div></div>';
const REC={'Nejvíce titulů':'tituly','Nejvíce turnajových vítězství':'vitezstvi','Nejvíce pódií':'podia','Nejvíce odehraných turnajů':'turnaje','Nejvíce birdie':'birdie','Nejvíce parů':'par','Nejvyšší STB':'stb','Nejnižší počet ran':'rany'};
const recKey=r=>REC[r.record]||slug(r.record);
const crumbs=(...a)=>'<div class="crumbs">'+a.join(' › ')+'</div>';
let tblSeq=0;
function table(cols,rows,opt={}){
  const id='tb'+(++tblSeq);
  setTimeout(()=>{const el=document.getElementById(id);if(!el)return;
    el.querySelectorAll('th[data-i]').forEach(th=>th.addEventListener('click',()=>{
      const c=cols[+th.dataset.i];const dir=th.dataset.dir==='desc'?'asc':(th.dataset.dir==='asc'?'desc':(c.n?'desc':'asc'));
      const sorted=rows.slice().sort((a,b)=>{const x=a[c.k],y=b[c.k];if(x==null)return 1;if(y==null)return -1;const r=c.n?(x-y):String(x).localeCompare(String(y),'cs');return dir==='asc'?r:-r;});
      el.closest('.scroll').outerHTML=table(cols,sorted,Object.assign({},opt,{sortedBy:+th.dataset.i,dir}));
    }));},0);
  const S=opt.sortedBy;const sc=i=>S===i?' sorted':'';
  return '<div class="scroll"><table id="'+id+'"'+(opt.cls?' class="'+opt.cls+'"':'')+'><thead><tr>'+(opt.rowNum?'<th class="n rn">#</th>':'')+cols.map((c,i)=>'<th data-i="'+i+'"'+(S===i?' data-dir="'+opt.dir+'"':'')+' class="'+(c.n?'n ':'')+(c.hs?'hide-s ':'')+'sortable'+sc(i)+'" title="Seřadit">'+c.label+(S===i?(opt.dir==='asc'?' ▲':' ▼'):'')+'</th>').join('')+'</tr></thead><tbody>'+rows.map((r,ri)=>'<tr'+(opt.rowCls&&(S==null||opt.sepOn===S)?' class="'+opt.rowCls(r,ri,rows)+'"':'')+'>'+(opt.rowNum?'<td class="n rn">'+(ri+1)+'.</td>':'')+cols.map((c,i)=>'<td class="'+(c.n?'n ':'')+(c.hs?'hide-s':'')+sc(i)+'">'+(c.f?c.f(r):esc(fmt(r[c.k])))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
// Zkrácené názvy turnajů pro zobrazení (odsouhlasil Honza 2026-12-01), klíč rok/číslo.
const TNAMES={'2017/1':'Poděbrady','2017/2':'MAJKL CUP','2017/3':'Slapy podvečer','2017/4':'Malevil MENTUR','2017/5':'Slapy HCP tour','2017/6':'Loreta Hezká hra','2018/1':'Slapy','2018/2':'Barbora','2018/3':'MAJKL CUP','2018/4':'Čertovo Břemeno','2018/5':'Kácov','2018/6':'Finále','2019/1':'Slapy','2019/2':'Béřovice','2019/3':'MAJKL CUP','2019/4':'Česká Lípa','2019/5':'Mladá Boleslav','2019/6':'Karlovy Vary','2019/7':'Cihelny','2020/1':'Slapy','2020/2':'Lázně Bohdaneč','2020/3':'MAJKL CUP','2020/4':'Darovanský Dvůr','2020/5':'Loreta','2020/6':'Finále 1 Česká Lípa COVID','2020/7':'Finále 2 Malevil COVID','2021/1':'Slapy','2021/2':'Karlštejn přesun ze 14.5.','2021/3':'MAJKL CUP','2021/4':'Lázně Bohdaneč','2021/5':'Beroun','2021/6':'Finále 1 Waldviertel','2021/7':'Finále 2 Haugschlag','2022/1':'Slapy','2022/2':'Albatros','2022/3':'Mladá Boleslav','2022/4':'MAJKL CUP','2022/5':'Casa Serena','2022/6':'Česká Lípa','2022/7':'Finále 1 Haugschlag','2022/8':'Finále 2 Haugschlag','2023/1':'Písek Kestřany','2023/2':'Kácov','2023/3':'Dýšina','2023/4':'MAJKL CUP','2023/5':'Casa Serena','2023/6':'Česká Lípa','2023/7':'Finále 1 Haugschlag','2023/8':'Finále 2 Haugschlag','2024/1':'Beroun','2024/2':'Konopiště Radecký','2024/3':'Terasy Ústí','2024/4':'Ypsilonka','2024/5':"Konopiště d'Este",'2024/7':'Finále 1 Německo','2024/8':'Finále 2 Německo','2025/1':'Mstětice','2025/2':'Slapy','2025/3':'Barbora','2025/4':'Most','2025/5':'Konopiště Radecký','2025/6':'Mariánské Lázně','2025/7':'Lázně Bohdaneč','2025/8':'Finále 1 Haugschlag','2025/9':'Finále 2 Waldviertel','2026/1':'Loreta Pyšely','2026/2':'Poděbrady','2026/3':'Čertovo Břemeno','2026/4':'Malevil + Majklova chalupa','2026/5':'Bítozeves 2x9','2026/6':'Telč','2026/7':'Česká Lípa','2026/8':'Finále 1 Haugschlag','2026/9':'Finále 2 Haugschlag'};
const TN=(y,no,f)=>TNAMES[y+'/'+no]??f;
// Den a měsíc turnaje (d.m. bez mezer) k zkrácenému názvu v seznamech, kde je rok zvlášť (Honza 2026-12-02).
const TDATES={'2017/1':'26.5.','2017/2':'10.6.','2017/3':'18.8.','2017/4':'22.9.','2017/5':'13.10.','2017/6':'14.10.','2018/1':'20.4.','2018/2':'11.5.','2018/3':'2.6.','2018/4':'22.6.','2018/5':'21.9.','2018/6':'22.9.','2019/1':'26.4.','2019/2':'24.5.','2019/3':'8.6.','2019/4':'21.6.','2019/5':'20.9.','2019/6':'4.10.','2019/7':'5.10.','2020/1':'24.4.','2020/2':'22.5.','2020/3':'5.6.','2020/4':'19.6.','2020/5':'18.9.','2020/6':'2.10.','2020/7':'3.10.','2021/1':'23.4.','2021/2':'21.5.','2021/3':'11.6.','2021/4':'25.6.','2021/5':'17.9.','2021/6':'9.10.','2021/7':'10.10.','2022/1':'22.4.','2022/2':'13.5.','2022/3':'27.5.','2022/4':'10.6.','2022/5':'24.6.','2022/6':'16.9.','2022/7':'1.10.','2022/8':'2.10.','2023/1':'21.4.','2023/2':'12.5.','2023/3':'26.5.','2023/4':'9.6.','2023/5':'23.6.','2023/6':'15.9.','2023/7':'30.9.','2023/8':'1.10.','2024/1':'19.4.','2024/2':'3.5.','2024/3':'17.5.','2024/4':'7.6.','2024/5':'21.6.','2024/7':'21.9.','2024/8':'22.9.','2025/1':'25.4.','2025/2':'16.5.','2025/3':'30.5.','2025/4':'13.6.','2025/5':'27.6.','2025/6':'22.8.','2025/7':'12.9.','2025/8':'27.9.','2025/9':'28.9.','2026/1':'24.4.','2026/2':'15.5.','2026/3':'29.5.','2026/4':'5.6.','2026/5':'19.6.','2026/6':'28.8.','2026/7':'18.9.','2026/8':'3.10.','2026/9':'4.10.','2027/1':'23.4.','2027/2':'14.5.','2027/3':'28.5.','2027/4':'11.6.','2027/5':'25.6.','2027/6':'27.8.','2027/7':'17.9.','2027/8':'2.10.','2027/9':'3.10.'};
// Název turnaje z ČGF + datum d.m.rrrr (ČGF datum „01. 10. 2022“), pokud ho název už nemá.
const CND=(name,date)=>{const m=String(date||'').match(/(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/);if(!m)return String(name||'');const d=(+m[1])+'.'+(+m[2])+'.';return String(name||'').replace(/\s/g,'').includes(d)?String(name||''):name+' '+d+m[3];};
const TND=(y,no,f)=>{const k=y+'/'+no;return k in TNAMES&&TDATES[k]?TNAMES[k]+' '+TDATES[k]:TN(y,no,f);};
const regKey=r=>String(r||'').replace(/^0+/,'');
// "Slovo pořadatelů" box: remember last open/closed state across pages (default closed).
const RECAP_KEY='kunsters.recapOpen';
const recapAttr=()=>{try{return localStorage.getItem(RECAP_KEY)==='1'?' open':''}catch(e){return''}};
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.matches&&d.matches('details.recap'))try{localStorage.setItem(RECAP_KEY,d.open?'1':'0')}catch(err){}},true);
window.KunstersCore=Object.freeze({app, recapAttr, TN, TND, CND, TYPES, TEE, cls, esc, fmt, slug, getJSON, tUrl, ALM, IDX, parseDate, pLink, kpiA, kpi, REC, recKey, crumbs, table, regKey});
})();
