// node eveil.mjs <dist> <sortie> <LxH> : l'ouverture de l'accueil, image par image (temps figés avec l'API des animations)
import { serve } from './srv.mjs'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [dist,out,z='1440x810']=process.argv.slice(2);const [w,h]=z.split('x').map(Number);const s=await serve(dist);const b=await chromium.launch();
const c=await b.newContext({viewport:{width:w,height:h},isMobile:w<700,hasTouch:w<700});await c.route(/googleapis|workers\.dev|openstreetmap/,r=>r.abort());const p=await c.newPage();p.on('pageerror',e=>console.log('PAGE',String(e).slice(0,200)));
await p.goto(`http://127.0.0.1:${s.address().port}/?apercu-theme=x`,{waitUntil:'commit'});
await p.waitForFunction(()=>document.documentElement.classList.contains('eveil-on'),null,{timeout:8000}).catch(()=>console.log('pas d’éveil'));
await p.evaluate(()=>{const A=document.getAnimations().filter(a=>a.animationName==='eveil');A.forEach(a=>a.pause());window.A=A;window.setTimeout0=window.setTimeout});console.log('animations',await p.evaluate(()=>A.length));
let n=0;for(const t of [0,620,700,900,1400,1500,1600,1700,1950,2300]){await p.evaluate(t=>A.forEach(a=>a.currentTime=t),t);await p.evaluate(()=>document.documentElement.classList.add('is-eveil','eveil-on'));await p.waitForTimeout(60);await p.screenshot({path:`${out}-${String(n++).padStart(2,'0')}.jpg`,type:'jpeg',quality:82})}
await b.close();
// en vrai : ce qui se passe et quand
const b2=await chromium.launch();const p2=await (await b2.newContext({viewport:{width:w,height:h}})).newPage();
await p2.addInitScript(()=>{window.L=[];const t0=performance.now();new MutationObserver(()=>{const k=document.documentElement.className.split(' ').filter(x=>/eveil/.test(x)).join(' ');if(!L.length||L.at(-1)[1]!==k)L.push([Math.round(performance.now()-t0),k])}).observe(document,{subtree:true,attributes:true,attributeFilter:['class']})});
await p2.goto(`http://127.0.0.1:${s.address().port}/?apercu-theme=x`);await p2.waitForTimeout(5000);console.log(JSON.stringify(await p2.evaluate(()=>L)));await p2.reload();await p2.waitForTimeout(1500);console.log('rechargée',JSON.stringify(await p2.evaluate(()=>L)));await b2.close();s.close();
