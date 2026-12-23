// node large.mjs <dist> <largeurs,…> <pages…> : ce qui dépasse de la largeur de l'écran
import { serve } from './srv.mjs'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [dist,ws,...pages]=process.argv.slice(2);
const s=await serve(dist);const base=`http://127.0.0.1:${s.address().port}`;
const b=await chromium.launch();let bad=0;
for(const w of ws.split(',').map(Number)){
 const c=await b.newContext({viewport:{width:w,height:w<700?844:w<1100?1100:900},isMobile:w<700,hasTouch:w<700});
 await c.route(/googleapis|workers\.dev|openstreetmap/,r=>r.abort());
 for(const u of pages){const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(String(e).slice(0,200)));
  await p.goto(base+u+(u.includes('?')?'&':'?')+'apercu-theme=x',{waitUntil:'load'});await p.waitForTimeout(250);
  const r=await p.evaluate((w)=>{const W=document.documentElement.scrollWidth;const o=[];for(const e of document.querySelectorAll('body *')){const q=e.getBoundingClientRect();if(q.right>w+1&&q.width&&getComputedStyle(e).position!=='fixed'){let a=e.parentElement,clip=false;while(a&&a!==document.body){if(a.tagName!=='MAIN'&&/hidden|auto|scroll|clip/.test(getComputedStyle(a).overflowX)){clip=true;break}a=a.parentElement}if(!clip)o.push(e.tagName+'.'+String(e.className.baseVal??e.className).slice(0,50)+' '+Math.round(q.right))}}return {W,iw:innerWidth,o:o}},w);
  r.o=r.o.filter(x=>!/brands__|marquee/.test(x));if(r.W>w||r.iw>w||er.length||r.o.length){bad++;console.log(w,u,r.W,r.iw,r.o.slice(0,4).join(' ; '),er.join(' | '))}
  await p.close()}
 await c.close()}
console.log('pages avec débordement ou erreur :',bad);await b.close();s.close();
