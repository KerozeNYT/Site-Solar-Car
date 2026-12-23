// node titres.mjs <dist> <largeurs> : titres qui dépassent de l'écran, sur toutes les pages
import { serve } from './srv.mjs'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [dist,ws='360,390,430']=process.argv.slice(2);const s=await serve(dist);
const walk=(d,l=[])=>{for(const e of fs.readdirSync(d,{withFileTypes:true})){const f=d+'/'+e.name;if(e.isDirectory())walk(f,l);else if(e.name==='index.html')l.push(f.slice(dist.length).replace('index.html',''))}return l};
const pages=walk(dist).filter(p=>!/^\/(appli|design)\//.test(p));const b=await chromium.launch();let n=0,bad=0;
for(const w of ws.split(',').map(Number)){const c=await b.newContext({viewport:{width:w,height:700},isMobile:true,hasTouch:true});await c.route(/workers\.dev|openstreetmap|googleapis|\.(webp|avif|jpg|png|mp4|bin|glb)/,r=>r.abort());const p=await c.newPage();
 for(const u of pages){await p.goto(`http://127.0.0.1:${s.address().port}${u}?apercu-theme=x`,{waitUntil:'domcontentloaded'});await p.waitForTimeout(120);n++;
  const r=await p.evaluate(()=>{const W=document.documentElement.clientWidth;const o=[];for(const e of document.querySelectorAll('h1,h2,h3,.btn,.kicker,.lead')){const q=e.getBoundingClientRect();if(!q.width||e.closest('[data-film],.marquee,.brands,.works-block,.sr-only,[inert]'))continue;const R=document.createRange();R.selectNodeContents(e);const t=R.getBoundingClientRect();if(t.right>W+1||t.left<-1)o.push([e.tagName,e.textContent.trim().slice(0,50),Math.round(t.left),Math.round(t.right)])}return {sw:document.documentElement.scrollWidth-W,o}});
  if(r.o.length||r.sw>1){bad++;console.log(w,u,r.sw,JSON.stringify(r.o.slice(0,4)))}}await c.close()}
console.log(n,'pages regardées,',bad,'avec un dépassement');await b.close();s.close();
