// node premiers.mjs <dist> <préfixe> <LxH> <pages…> : le premier écran de chaque page sur téléphone, 3D en marche
import { serve } from './srv.mjs'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [dist,out,z,...pages]=process.argv.slice(2);const [w,h]=z.split('x').map(Number);const s=await serve(dist);
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});let n=0;
for(const u of pages){const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,isMobile:true,hasTouch:true});await c.route(/workers\.dev|openstreetmap|googleapis/,r=>r.abort());const p=await c.newPage();p.setDefaultTimeout(90000);
 await p.goto(`http://127.0.0.1:${s.address().port}${u}?apercu-theme=x`,{waitUntil:'load'});await p.waitForTimeout(2200);
 await p.screenshot({path:`${out}-${String(n).padStart(2,'0')}.jpg`,type:'jpeg',quality:84});console.log(n++,u);await c.close()}
await b.close();s.close();
