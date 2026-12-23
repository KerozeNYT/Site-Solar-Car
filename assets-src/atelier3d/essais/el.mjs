// node el.mjs <dist> <sortie.jpg> <LxH> <page> <sélecteur> [marge] : une partie de page, sans 3D
import { serve } from './srv.mjs'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [dist,out,z,u,sel,m='0']=process.argv.slice(2);const [w,h]=z.split('x').map(Number);const s=await serve(dist);const b=await chromium.launch();
const c=await b.newContext({viewport:{width:w,height:h},isMobile:w<700,hasTouch:w<700});await c.route(/googleapis|workers\.dev|openstreetmap/,r=>r.abort());const p=await c.newPage();p.on('pageerror',e=>console.log('PAGE',String(e).slice(0,200)));
await p.goto(`http://127.0.0.1:${s.address().port}${u}?apercu-theme=x`,{waitUntil:'load'});await p.waitForTimeout(800);
const y=await p.evaluate(([sel,m])=>{document.documentElement.style.scrollBehavior='auto';const e=document.querySelector(sel);const q=e.getBoundingClientRect();scrollTo(0,q.top+scrollY-m);return [Math.round(q.width),Math.round(q.height),document.documentElement.className]},[sel,+m]);await p.waitForTimeout(1500);console.log(y.join(' '));
await p.screenshot({path:out,type:'jpeg',quality:86});await b.close();s.close();
