// node chap.mjs <dist> <préfixe> <LxH> <chapitres> [part 0..1,…] [bars] : un chapitre du film, à la bonne seconde (défilement mesuré)
import { serve } from './srv.mjs'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [dist,out,z='390x664',ids='stars',parts='.5',bars]=process.argv.slice(2);const [w,h]=z.split('x').map(Number);const s=await serve(dist);
const tel=w<700;const b=await chromium.launch();const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:tel?2:1,isMobile:tel,hasTouch:tel});await c.route(/workers\.dev|openstreetmap|googleapis/,r=>r.abort());const p=await c.newPage();p.on('pageerror',e=>console.log('PAGE',e.message));
await p.goto(`http://127.0.0.1:${s.address().port}/?apercu-theme=x`,{waitUntil:'load'});
if(bars)await p.addStyleTag({content:`.monde-on .film .tour__stage{--bars:${bars}px!important;--rise:${(h-bars)*.08}px!important}`});await p.waitForTimeout(3300);
const R=await p.evaluate(async()=>{document.documentElement.style.scrollBehavior='auto';const S=document.querySelector('[data-film]'),a=S.offsetTop,z=a+S.offsetHeight-innerHeight,o={};
 for(let y=a;y<=z;y+=40){scrollTo(0,y);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const i=S.querySelector('article.is-active')?.dataset.chapter;if(i){(o[i]||=[y,y])[1]=y}}return o});
console.log(JSON.stringify(R));
for(const id of ids.split(','))for(const k of parts.split(',').map(Number)){const [y0,y1]=R[id]||[0,0];await p.evaluate(y=>scrollTo(0,y),y0+(y1-y0)*k);await p.waitForTimeout(3600);await p.screenshot({path:`${out}-${id}-${k}.jpg`,type:'jpeg',quality:86});console.log(id,k,await p.evaluate(()=>document.querySelector('[data-film] article.is-active')?.dataset.chapter))}
await b.close();s.close();
