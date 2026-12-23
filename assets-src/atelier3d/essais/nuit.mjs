// node nuit.mjs <dist> <sortie> <large|haut> <échantillons> : la première image du film, circuit par circuit (pour l'allumage de l'accueil)
import { serve } from './srv.mjs'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [dist,out,fmt='large',N=10]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const [W,H,D]=fmt==='large'?[1280,720,1.5]:[540,960,2];
const V=fmt==='large'?{p:[5.1,.8,2.05],l:[-.2,1.16,0],fov:52,o:{ox:.17,oy:0}}:{p:[5.9,.88,1.5],l:[-.2,1.08,0],fov:68,o:{ox:0,oy:-.08}};
const L={plein:{},violet:{hex:0,vio:1.15,day:.12,exposure:1.45,hemi:.45,bloom:.42},noir:{hex:0,vio:0,day:.1,exposure:1.5,hemi:.32,bloom:.42}};
const s=await serve(dist);const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:D});const p=await c.newPage();p.setDefaultTimeout(600000);p.on('pageerror',e=>console.log('PAGE',e.message));
await p.addInitScript((D)=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,o){return g.call(this,t,o?{...o,failIfMajorPerformanceCaveat:false,preserveDrawingBuffer:true}:o)};window.__monde={keep:true,dpr:D,px:9e6,move:9e6,msaa:0}},D);
await p.goto(`http://127.0.0.1:${s.address().port}/?apercu-theme=x&q=ultra`,{waitUntil:'load'});
await p.evaluate(()=>{const f=document.querySelector('[data-film]');document.documentElement.style.scrollBehavior='auto';scrollTo(0,f.offsetTop+f.offsetHeight-innerHeight*1.02)});
await p.waitForFunction(()=>window.sc37Monde?.ready,null,{timeout:300000});
for(const [n,l] of Object.entries(L)){const t0=Date.now();
 const u=await p.evaluate(async([V,l,N])=>{const d=window.sc37Monde,w=d.world;d.running=false;d.wake=()=>{};await new Promise(r=>setTimeout(r,300));d.pick();d.apply();w.tweens.clear();
  w.fadeNow=0;w.fade.set(0);w.place(V.p,V.l,V.fov,V.o);w.insideT=0;w.snap();
  Object.assign(w.lightT,{hex:1,vio:1,ins:0,day:.3,hemi:.78,exposure:1.25,bloom:.24,vignette:.3,sat:1.05,ca:0,dust:.1,wet:0,rain:0,envI:1.35,neutral:.72},l);Object.assign(w.light,w.lightT);
  Object.assign(w.fxT,{rear:.7,smoke:0,head:.45,carbon:-10,tail:0,brake:0,stars:0});Object.assign(w.fx,w.fxT);
  w.applyFx(true);w.eng.envDirty=12;for(let i=0;i<8;i++){w.step(.001);w.draw(false)}w.rested=1;for(let i=0;i<N;i++){w.draw(true);if(i%3===2)await new Promise(r=>setTimeout(r))}
  const cv=document.querySelector('.monde canvas');return [cv.width,cv.height,cv.toDataURL('image/png')]},[V,l,+N]);
 fs.writeFileSync(`${out}/${n}${fmt==='large'?'':'-tall'}.png`,Buffer.from(u[2].split(',')[1],'base64'));console.log(n,u[0]+'x'+u[1],((Date.now()-t0)/1000).toFixed(0)+' s')}
await b.close();s.close();
