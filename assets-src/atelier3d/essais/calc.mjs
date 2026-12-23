import { serve } from './srv.mjs'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const s=await serve(process.argv[2]);const b=await chromium.launch();const c=await b.newContext({viewport:{width:430,height:932},deviceScaleFactor:1,isMobile:true,hasTouch:true});const p=await c.newPage();
await p.goto(`http://127.0.0.1:${s.address().port}/?apercu-theme=x`,{waitUntil:'load'});await p.waitForTimeout(2500);await p.evaluate(()=>{document.documentElement.style.scrollBehavior='auto';scrollTo(0,2200)});await p.waitForTimeout(2500);
console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('.tour__video')].map(e=>{const g=getComputedStyle(e),r=e.getBoundingClientRect();return {tag:e.tagName,cls:e.className,w:g.width,maxw:g.maxWidth,h:g.height,inset:g.inset,tr:g.transform,rect:[r.left,r.top,r.width,r.height],fit:g.getPropertyValue('--fit'),lift:g.getPropertyValue('--lift')}})),null,1));
await b.close();s.close();
