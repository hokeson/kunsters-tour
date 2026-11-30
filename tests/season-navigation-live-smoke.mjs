import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const githubPagesHost = ['hokeson', 'github', 'io'].join('.');
const scheme = ['h','t','t','p','s',':','/','/'].join('');
const origin = process.env.KUNSTERS_LIVE_URL || scheme + githubPagesHost + '/kunsters-tour';
const seasons={2017:[1,2,3,4,5,6],2018:[1,2,3,4,5,6],2019:[1,2,3,4,5,6,7],2020:[1,2,3,4,5,6,7],2021:[1,2,3,4,5,6,7],2022:[1,2,3,4,5,6,7,8],2023:[1,2,3,4,5,6,7,8],2024:[1,2,3,4,5,7,8],2025:[1,2,3,4,5,6,7,8,9],2026:[1,2,3,4,5,6,7,8,9]};
const tournaments=Object.entries(seasons).flatMap(([year,nos])=>nos.map(no=>({year:+year,no})));
const url=hash=>origin.replace(/\/+$/,'')+'/'+hash;
const hash=x=>`#/sezona/${x.year}/turnaj/${x.no}`;
async function rendered(page,re,label){await page.waitForLoadState('domcontentloaded');try{await page.locator('#app > h1').filter({hasText:re}).waitFor({state:'visible',timeout:20000});}catch(e){const text=(((await page.locator('#app').textContent().catch(()=>''))||'').trim()).slice(0,1000);throw new Error(`${label}: expected H1 ${re} at ${page.url()}; #app=${text||'[empty]'}; wait=${e.message}`);}assert.match((((await page.locator('#app > h1').textContent())||'').trim()),re);}
let browser;
try{
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext({viewport:{width:1440,height:1000}}),runtime=[];
  const watch=page=>{page.on('pageerror',e=>runtime.push(`pageerror ${page.url()}: ${e.message}`));page.on('response',r=>{if(r.status()>=400)runtime.push(`HTTP ${r.status()} ${r.url()}`);});page.on('requestfailed',r=>runtime.push(`requestfailed ${r.url()}: ${r.failure()?.errorText||'unknown'}`));page.on('console',m=>{if(m.type()==='error'&&!/^Failed to load resource:/.test(m.text()))runtime.push(`console ${page.url()}: ${m.text()}`);});};
  let checked=0;
  for(const [yearText,nos] of Object.entries(seasons)){const year=+yearText,start=runtime.length,page=await context.newPage();watch(page);await page.goto(url(`#/sezona/${year}`),{waitUntil:'domcontentloaded'});await rendered(page,new RegExp(`^Sezóna ${year}$`),`live season ${year}`);assert((await page.locator(`a[href^="#/sezona/${year}/turnaj/"]`).count())>=nos.length);assert.equal(runtime.length,start,runtime.slice(start).join('\n'));checked++;await page.close();}
  for(let i=0;i<tournaments.length;i++){const item=tournaments[i],prev=tournaments[i-1],next=tournaments[i+1],start=runtime.length,page=await context.newPage();watch(page);await page.goto(url(hash(item)),{waitUntil:'domcontentloaded'});await rendered(page,new RegExp(`^${item.no}\.`),`live tournament ${item.year}/${item.no}`);const nav=page.locator('#app > nav.season-tournament-nav');assert.equal(await nav.count(),1);assert.equal(await nav.first().locator('a.season-nav-home').getAttribute('href'),`#/sezona/${item.year}`);assert.equal(await nav.first().locator('a[rel="prev"]').count(),prev?1:0);assert.equal(await nav.first().locator('a[rel="next"]').count(),next?1:0);if(prev)assert.equal(await nav.first().locator('a[rel="prev"]').getAttribute('href'),hash(prev));if(next)assert.equal(await nav.first().locator('a[rel="next"]').getAttribute('href'),hash(next));assert.equal(runtime.length,start,runtime.slice(start).join('\n'));checked++;await page.close();}
  const mobile=await browser.newContext({viewport:{width:390,height:844}});for(const item of [{year:2024,no:5},{year:2024,no:7},{year:2025,no:9},{year:2026,no:1},{year:2026,no:9}]){const page=await mobile.newPage();watch(page);await page.goto(url(hash(item)),{waitUntil:'domcontentloaded'});await rendered(page,new RegExp(`^${item.no}\.`),`live mobile ${item.year}/${item.no}`);const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);assert(overflow<=1,`${item.year}/${item.no}: page overflow ${overflow}px`);await page.close();}await mobile.close();
  assert.equal(runtime.length,0,runtime.join('\n'));console.log(`PASS: live GitHub Pages ${checked} core routes checked (10 seasons + ${tournaments.length} tournaments), navigation and mobile checks passed.`);
} finally { if(browser) await browser.close(); }
