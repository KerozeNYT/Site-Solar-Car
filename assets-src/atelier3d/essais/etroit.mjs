// node etroit.mjs <dist> <largeurs> : colonnes trop étroites dans les panneaux, sur toutes les pages
import { serve } from './srv.mjs'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [dist,ws='1440']=process.argv.slice(2);const s=await serve(dist);const base=`http://127.0.0.1:${s.address().port}`;
const pages=[];const walk=(d)=>{for(const e of fs.readdirSync(d,{withFileTypes:true})){const f=d+'/'+e.name;if(e.isDirectory()){if(!/\/(appli|design|assets|img|monde|models|video|map|stills|fiche-google)$/.test(f))walk(f)}else if(e.name==='index.html')pages.push(f.slice(dist.length).replace('index.html',''))}};walk(dist);
const b=await chromium.launch();const seen=new Map();
for(const w of ws.split(',').map(Number)){const c=await b.newContext({viewport:{width:w,height:820}});await c.route(/googleapis|workers\.dev|openstreetmap|\.(webp|png|mp4)/,r=>r.abort());
 for(const u of pages){const p=await c.newPage();await p.goto(base+u+'?apercu-theme=x',{waitUntil:'load'});
  const r=await p.evaluate(()=>{const o=[];for(const e of document.querySelectorAll('main [data-scene]:not([data-hero]) *')){const k=getComputedStyle(e);if(k.display!=='grid')continue;const cols=k.gridTemplateColumns.split(' ').map(parseFloat).filter(x=>x>0);if(cols.length<2)continue;const kids=[...e.children];const bad=kids.filter(x=>{const q=x.getBoundingClientRect();return q.width&&q.width<185&&x.textContent.trim().length>90&&q.height>q.width*1.7});if(bad.length)o.push((e.className||e.tagName)+' '+cols.map(Math.round).join('/')+' '+bad.map(x=>Math.round(x.getBoundingClientRect().width)+'×'+Math.round(x.getBoundingClientRect().height)).slice(0,3).join(','))}return o});
  for(const x of r){const n=w+' '+x.split(' ').slice(0,-1).join(' ');if(!seen.has(n))seen.set(n,[x,[]]);seen.get(n)[1].push(u)}await p.close()}await c.close()}
for(const [n,[x,l]] of seen)console.log(n,'|',x.split(' ').pop(),'|',l.length,'pages, ex.',l[0]);console.log(pages.length,'pages');await b.close();s.close();
