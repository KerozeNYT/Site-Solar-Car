// node essai.mjs <dossier> <sortie> <w> <h> <échelle> [#page] : l'aperçu tel que le lecteur le reçoit (cadre isolé, règles de sécurité strictes)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [dir,out,W=1440,H=810,sc=.4,start='']=process.argv.slice(2);fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
const T={html:'text/html; charset=utf-8',txt:'text/plain; charset=utf-8',js:'text/javascript',css:'text/css',webp:'image/webp',jpg:'image/jpeg',png:'image/png',svg:'image/svg+xml',json:'application/json',mp4:'video/mp4',woff2:'font/woff2'};
const CSP="default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob:; worker-src 'self' blob:; base-uri 'self'";
const bad=new Set();
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);
 if(u==='/')return r.setHeader('content-type','text/html'),r.end(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{margin:0}iframe{width:100vw;height:100vh;border:0;display:block}</style><iframe sandbox="allow-scripts allow-same-origin allow-popups allow-forms" allow="fullscreen" src="/_f/x/1/index.html${start}"></iframe>`);
 const f=path.join(dir,u.replace(/^\/_f\/x\/1\//,''));if(!u.startsWith('/_f/x/1/')||!fs.existsSync(f)||fs.statSync(f).isDirectory()){if(!bad.has(u))console.log('404',u);bad.add(u);r.writeHead(404);return r.end()}
 r.setHeader('content-type',T[f.split('.').pop()]||'application/octet-stream');r.setHeader('content-security-policy',CSP);fs.createReadStream(f).pipe(r)}).listen(0);
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const touch=+W<700;const c=await b.newContext({viewport:{width:+W,height:+H},hasTouch:touch,isMobile:touch});const p=await c.newPage();p.setDefaultTimeout(90000);
const seen=new Set();p.on('pageerror',e=>console.log('PAGE',(e.stack||e).toString().slice(0,500)));p.on('console',m=>{const t=m.text().slice(0,260);if(/error|warn/.test(m.type())&&!/ReadPixels|KHR_|GPU stall/.test(t)&&!seen.has(t)){seen.add(t);console.log('>',t)}});
await p.addInitScript((sc)=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,o){return g.call(this,t,o?{...o,failIfMajorPerformanceCaveat:false}:o)};window.__monde={dpr:sc,msaa:0}},+sc);
await p.goto(`http://127.0.0.1:${srv.address().port}/`);await p.waitForTimeout(3500);
const f=p.frames().find(x=>x.url().includes('/_f/'));
let i=0;const shot=async(l)=>{await p.screenshot({path:`${out}/${String(i++).padStart(2,'0')}.jpg`,type:'jpeg',quality:82});console.log(i-1,l,await f.evaluate(()=>JSON.stringify({u:location.hash,t:document.title.slice(0,44),y:Math.round(scrollY),scene:document.documentElement.dataset.scene,car:window.sc37Monde?.world.cars.current?.id,cls:document.documentElement.className.replace('js tour-live','')})))};
await shot('ouverture');
const go=async(href,l,ms=6000)=>{const ok=await f.evaluate((h)=>{const a=[...document.querySelectorAll(`a[href="${h}"]`)][0];if(!a)return false;a.click();return true},href);if(!ok)console.log('lien absent',href);await f.waitForFunction(()=>window.sc37Monde?.ready,null,{timeout:120000}).catch(()=>console.log('3D absente'));await p.waitForTimeout(ms);await shot(l)};
if(!start){
await go('/vitres-teintees/','vitres');await go('/covering-dechromage/','covering');await go('/realisations/','réalisations');await go('/reservation/','réservation',4000);await go('/premium/','premium',4000);
await f.evaluate(()=>history.back());await p.waitForTimeout(3500);await shot('retour');
await go('/','accueil',5000);await f.evaluate(()=>{const e=document.querySelector('[data-film]');document.documentElement.style.scrollBehavior='auto';scrollTo(0,(e.offsetHeight-innerHeight)*.42)});await p.waitForTimeout(6000);await shot('film à 42 %');
}
await b.close();srv.close();console.log('introuvables',[...bad].slice(0,30));
