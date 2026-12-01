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
const TNAMES={'2017/1':'Poděbrady','2017/2':'MAJKL CUP','2017/3':'Slapy podvečer','2017/4':'Malevil MENTUR','2017/5':'Slapy HCP tour','2017/6':'Loreta Hezká hra','2018/1':'Slapy','2018/2':'Barbora','2018/3':'MAJKL CUP','2018/4':'Čertovo Břemeno','2018/5':'Kácov','2018/6':'Finále','2019/1':'Slapy','2019/2':'Béřovice','2019/3':'MAJKL CUP','2019/4':'Česká Lípa','2019/5':'Mladá Boleslav','2019/6':'Karlovy Vary','2019/7':'Cihelny','2020/1':'Slapy','2020/2':'Lázně Bohdaneč','2020/3':'MAJKL CUP','2020/4':'Darovanský Dvůr','2020/5':'Loreta','2020/6':'Finále 1 Česká Lípa COVID','2020/7':'Finále 2 Malevil COVID','2021/1':'Slapy','2021/2':'Karlštejn přesun ze 14.5.','2021/3':'MAJKL CUP','2021/4':'Lázně Bohdaneč','2021/5':'Beroun','2021/6':'Finále 1 Waldviertel','2021/7':'Finále 2 Haugschlag','2022/1':'Slapy','2022/2':'Albatros','2022/3':'Mladá Boleslav','2022/4':'MAJKL CUP','2022/5':'Casa Serena','2022/6':'Česká Lípa','2022/7':'Finále 1 Haugschlag','2022/8':'Finále 2 Haugschlag','2023/1':'Písek','2023/2':'Kácov','2023/3':'Dýšina','2023/4':'MAJKL CUP','2023/5':'Casa Serena','2023/6':'Česká Lípa','2023/7':'Finále 1 Haugschlag','2023/8':'Finále 2 Haugschlag','2024/1':'Beroun','2024/2':'Konopiště Radecký','2024/3':'Terasy Ústí','2024/4':'Ypsilonka','2024/5':"Konopiště d'Este",'2024/7':'Finále 1 Německo','2024/8':'Finále 2 Německo','2025/1':'Mstětice','2025/2':'Slapy','2025/3':'Barbora','2025/4':'Most','2025/5':'Konopiště Radecký','2025/6':'Mariánské Lázně','2025/7':'Lázně Bohdaneč','2025/8':'Finále 1 Haugschlag','2025/9':'Finále 2 Waldviertel','2026/1':'Loreta Pyšely','2026/2':'Poděbrady','2026/3':'Čertovo Břemeno','2026/4':'Malevil + Majklova chalupa','2026/5':'Bítozeves 2x9','2026/6':'Telč','2026/7':'Česká Lípa','2026/8':'Finále 1 Haugschlag','2026/9':'Finále 2 Haugschlag'};
const TN=(y,no,f)=>TNAMES[y+'/'+no]??f;
const regKey=r=>String(r||'').replace(/^0+/,'');
window.KunstersCore=Object.freeze({app, TN, TYPES, TEE, cls, esc, fmt, slug, getJSON, tUrl, ALM, IDX, parseDate, pLink, kpiA, kpi, REC, recKey, crumbs, table, regKey});
})();
