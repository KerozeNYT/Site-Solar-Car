// node vues.mjs <dist> <sortie> <large|haut> <échantillons> [noms…] : l'image fixe de chaque entrée de page
import { serve } from './srv.mjs'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [dist,out,fmt='large',N=12,...only]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const PAGES={'tint-hero':'/vitres-teintees/','tail-hero':'/feux-teintes/','wash-hero':'/detailing/','wrap-hero':'/covering-dechromage/','stars-hero':'/ciel-etoile/','head-hero':'/renovation-phares/','cera-hero':'','wind-hero':'','shop-hero':'/atelier-vouvray/','g-works':'/realisations/','g-low':'/contact/','g-front':'','home-live':'/'};
// l'adresse d'une page qui montre chaque scène, lue dans le site construit
const walk=(d,l=[])=>{for(const e of fs.readdirSync(d,{withFileTypes:true})){const f=d+'/'+e.name;if(e.isDirectory())walk(f,l);else if(e.name==='index.html')l.push(f)}return l};
for(const f of walk(dist)){const m=fs.readFileSync(f,'utf8').match(/monde\/vues\/([a-z0-9-]+?)-1280/);if(!m)continue;const u=f.slice(dist.length).replace('index.html','');if(!(m[1] in PAGES)||!PAGES[m[1]]||!fs.existsSync(dist+PAGES[m[1]]+'index.html'))PAGES[m[1]]=u}
if(only[0]==='manquantes'){only.length=0;for(const n in PAGES)if(!fs.existsSync(`${out}/${n}${fmt==='large'?'':'-tall'}.png`))only.push(n);console.log(only.length,only.join(' '));if(!only.length)process.exit()}
const [W,H,D]=fmt==='large'?[1280,720,1.5]:[540,960,2];
const s=await serve(dist);const base=`http://127.0.0.1:${s.address().port}`;
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const [name,url] of Object.entries(PAGES)){ if(only.length&&!only.includes(name))continue; const t0=Date.now();
 const c=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:D});const p=await c.newPage();p.setDefaultTimeout(600000);p.on('pageerror',e=>console.log('PAGE',e.message));
 await p.addInitScript((D)=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,o){return g.call(this,t,o?{...o,failIfMajorPerformanceCaveat:false,preserveDrawingBuffer:true}:o)};window.__monde={keep:true,dpr:D,px:9e6,move:9e6,msaa:0}},D);
 await p.goto(base+url+'?apercu-theme=x&q=ultra',{waitUntil:'load'});
 if(name==='home-live')await p.evaluate(()=>{const f=document.querySelector('[data-film]');document.documentElement.style.scrollBehavior='auto';scrollTo(0,f.offsetTop+f.offsetHeight-innerHeight*1.02)});
 await p.waitForFunction(()=>window.sc37Monde?.ready,null,{timeout:300000});
 const u=await p.evaluate(async(N)=>{const d=window.sc37Monde,w=d.world;d.running=false;d.wake=()=>{};d.S.touched=true;Object.assign(d.S,{tint:5,smoke:.5,clear:100});
  await new Promise(r=>setTimeout(r,300));d.pick();d.apply();w.tweens.clear();for(let t=0;t<300&&w.wanted&&w.cars.current?.id!==w.wanted;t++)await new Promise(r=>setTimeout(r,100));
  d.apply();w.tweens.clear();w.fadeNow=0;w.fade.set(0);const n=d.scene(),h=d.shot(n.scene,n.k??0);w.place(h.p,h.l,h.fov,h);w.insideT=h.inside;w.snap();Object.assign(w.light,w.lightT);Object.assign(w.fx,w.fxT);
  const car=w.cars.current;if(car?.laying){const l=w.wantPaint;car.paintId=null;car.laying=null;w.paint(l.look,{sweep:false,key:l.id})}
  w.applyFx(true);w.step(.001);w.draw(false);w.step(.001);w.rested=1;for(let i=0;i<N;i++){w.draw(true);if(i%3===2)await new Promise(r=>setTimeout(r))}
  const cv=document.querySelector('.monde canvas');return [cv.width,cv.height,cv.toDataURL('image/png')]},+N);
 fs.writeFileSync(`${out}/${name}${fmt==='large'?'':'-tall'}.png`,Buffer.from(u[2].split(',')[1],'base64'));console.log(name,url,u[0]+'x'+u[1],((Date.now()-t0)/1000).toFixed(0)+' s');await c.close();}
await b.close();s.close();
