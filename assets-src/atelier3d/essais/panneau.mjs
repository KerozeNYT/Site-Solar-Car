// panneau.mjs : le petit panneau « Aperçu privé » de la maquette, ouvert, sur ordinateur et téléphone, et avec « moins d'animations »
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [dir,out]=process.argv.slice(2);
const T={html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',webp:'image/webp',png:'image/png',svg:'image/svg+xml',json:'application/json',mp4:'video/mp4',woff2:'font/woff2'};
const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/')u='/index.html';const f=path.join(dir,u);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
 r.setHeader('content-type',T[f.split('.').pop()]||'application/octet-stream');fs.createReadStream(f).pipe(r)}).listen(0);
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const [n,w,h,calm] of [['pc',1440,810,false],['tel',390,844,false],['calme',1440,810,true]]){
 const c=await b.newContext({viewport:{width:w,height:h},isMobile:w<700,hasTouch:w<700,reducedMotion:calm?'reduce':'no-preference'});
 await c.addInitScript(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,o){return g.call(this,t,o?{...o,failIfMajorPerformanceCaveat:false}:o)};window.__monde={dpr:.35,msaa:0}});
 const p=await c.newPage();p.on('pageerror',e=>console.log(n,'PAGE',String(e).slice(0,200)));await p.goto(`http://127.0.0.1:${srv.address().port}/`);await p.waitForTimeout(2500);
 if(!calm){await p.evaluate(()=>{const a=document.querySelector('a[href="/vitres-teintees/"]');a.click()});await p.waitForFunction(()=>document.documentElement.classList.contains('monde-live'),null,{timeout:60000}).catch(()=>console.log(n,'3D absente'));await p.waitForTimeout(2500);await p.evaluate(()=>scrollBy(0,500));await p.waitForTimeout(3000);await p.evaluate(()=>scrollBy(0,600));await p.waitForTimeout(3000);await p.evaluate(()=>{document.querySelector('.ap').open=true})}
 await p.waitForTimeout(1600);console.log(n,'|',await p.evaluate(()=>document.querySelector('.ap div').innerText.replace(/\n/g,' / ')));await p.screenshot({path:`${out}-${n}.jpg`,type:'jpeg',quality:85});
 if(calm){await p.click('.ap button');await p.waitForTimeout(3500);console.log(n,'après clic | film',await p.evaluate(()=>[document.documentElement.className,!!document.querySelector('[data-film] canvas'),matchMedia('(prefers-reduced-motion: reduce)').matches].join(' ')));await p.evaluate(()=>document.querySelector('a[href="/vitres-teintees/"]').click());await p.waitForFunction(()=>document.documentElement.classList.contains('monde-live'),null,{timeout:60000}).catch(()=>console.log(n,'3D absente'));await p.waitForTimeout(2000);await p.screenshot({path:`${out}-${n}-2.jpg`,type:'jpeg',quality:85});console.log(n,'3D',await p.evaluate(()=>document.documentElement.className))}
 await c.close()}
await b.close();srv.close();
