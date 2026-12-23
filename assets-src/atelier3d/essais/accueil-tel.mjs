// node accueil-tel.mjs <base ou dist> <préfixe> <LxH…> : le premier écran de l'accueil sur téléphone
import { serve } from './srv.mjs'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [src,out,...sizes]=process.argv.slice(2);const s=src.startsWith('http')?null:await serve(src);const base=s?`http://127.0.0.1:${s.address().port}`:src;
const b=await chromium.launch();
for(const z of sizes){const [w,h]=z.split('x').map(Number);const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,isMobile:true,hasTouch:true});const p=await c.newPage();
 await p.goto(base+'/?apercu-theme=x',{waitUntil:'load'});await p.waitForTimeout(4500);
 await p.screenshot({path:`${out}-${z}.jpg`,type:'jpeg',quality:86});
 console.log(z,JSON.stringify(await p.evaluate(()=>{const q=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return [Math.round(r.top),Math.round(r.bottom)]};return {h1:q('h1'),stage:q('.film__stage, [data-film] canvas'),article:q('[data-film] article')}})));await c.close()}
await b.close();s?.close();
