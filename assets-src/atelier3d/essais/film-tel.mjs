// node film-tel.mjs <dist> <préfixe> <LxH> : chaque chapitre du film sur téléphone (texte et image)
import { serve } from './srv.mjs'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [dist,out,z='390x664',only,bars]=process.argv.slice(2);const [w,h]=z.split('x').map(Number);const s=await serve(dist);
const b=await chromium.launch();const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,isMobile:true,hasTouch:true});await c.route(/workers\.dev|openstreetmap|googleapis/,r=>r.abort());const p=await c.newPage();p.on('pageerror',e=>console.log('PAGE',e.message));
await p.goto(`http://127.0.0.1:${s.address().port}/?apercu-theme=x`,{waitUntil:'load'});if(bars)await p.addStyleTag({content:`.monde-on .film .tour__stage{--bars:${bars}px!important;--rise:${(h-bars)*.08}px!important}`});await p.waitForTimeout(3500);
const T=await p.evaluate(()=>[...document.querySelectorAll('[data-film] article')].map(a=>[a.dataset.chapter,+a.dataset.from,+a.dataset.to]));
let n=0;for(const [id,a,e] of T){const i=String(n++).padStart(2,'0');if(only&&!only.split(',').includes(id))continue;const t=id==='hero'?0:(a+e)/2;
 await p.evaluate(t=>{const S=document.querySelector('[data-film]');document.documentElement.style.scrollBehavior='auto';const l=document.querySelector('[data-film-at]');window.scrollTo(0,window.__filmScroll?window.__filmScroll(t):S.offsetTop+(S.offsetHeight-innerHeight)*t/46.125)},t);
 await p.waitForTimeout(3200);await p.screenshot({path:`${out}-${i}.jpg`,type:'jpeg',quality:84});console.log(i,id,t.toFixed(1),await p.evaluate(()=>document.querySelector('[data-film] article.is-active')?.dataset.chapter))}
await b.close();s.close();
