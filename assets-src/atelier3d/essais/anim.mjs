// node anim.mjs <dist> <page> <LxH> : les animations sans fin qui tournent encore en mode « moins d'animations »
import { serve } from './srv.mjs'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [dist,u='/',z='390x664']=process.argv.slice(2);const [w,h]=z.split('x').map(Number);const s=await serve(dist);
const b=await chromium.launch();const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1.5,isMobile:w<700,hasTouch:w<700,reducedMotion:'reduce'});await c.route(/workers\.dev|openstreetmap|googleapis/,r=>r.abort());const p=await c.newPage();
await p.goto(`http://127.0.0.1:${s.address().port}${u}?apercu-theme=x`,{waitUntil:'load'});await p.waitForTimeout(1500);
console.log(await p.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running'&&a.effect?.getComputedTiming().iterations===Infinity).map(a=>(a.animationName||a.constructor.name)+' '+(a.effect.target?.className||a.effect.target?.tagName)+(a.effect.pseudoElement||'')).join('\n')));
console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('[data-film] .ctas > *, [data-film] article')].slice(0,6).map(e=>{const r=e.getBoundingClientRect();return [e.className||e.tagName,Math.round(r.left),Math.round(r.right),Math.round(r.top),Math.round(r.bottom)]}))));
await p.screenshot({path:'out/anim.jpg',type:'jpeg',quality:84,fullPage:false});await b.close();s.close();
