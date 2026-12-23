// node page.mjs <dist> <path> <outdir> <w> <h> [stations: all | 0,1,2 | none] [scale] [samples]
import { serve } from './srv.mjs'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const require=createRequire('/opt/node22/lib/node_modules/'); let pw; try{pw=require('playwright')}catch{pw=(await import('playwright')).default}
const [dist,url,out,W='1440',H='900',st='all',scale='0.6',samples='3']=process.argv.slice(2);
fs.mkdirSync(out,{recursive:true});
const s=await serve(dist);const base=`http://127.0.0.1:${s.address().port}`;
const b=await pw.chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const touch=+W<700;
const c=await b.newContext({viewport:{width:+W,height:+H},deviceScaleFactor:1,hasTouch:touch,isMobile:touch});
const p=await c.newPage();
const errs=[];p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|GL Driver|swiftshader/i.test(m.text()))errs.push(m.text().slice(0,300))});p.on('pageerror',e=>errs.push('PAGE '+(e.stack||e).toString().slice(0,500)));
await p.addInitScript((sc)=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,o){return g.call(this,t,o?{...o,failIfMajorPerformanceCaveat:false,preserveDrawingBuffer:true}:o)};window.__monde={keep:true,dpr:sc,msaa:0};window.__test=true},+scale);
const t0=Date.now();
await p.goto(base+url+(url.includes('?')?'&':'?')+'q=high',{waitUntil:'load'});
await p.evaluate(()=>{const f=document.querySelector('[data-film]');if(f){document.documentElement.style.scrollBehavior='auto';scrollTo(0,f.offsetTop+f.offsetHeight-innerHeight*1.2)}});
const live=await p.waitForFunction(()=>window.sc37Monde?.ready||document.documentElement.classList.contains('monde-off'),null,{timeout:150000}).then(()=>true,()=>false);
console.log('prêt',live,((Date.now()-t0)/1000).toFixed(1)+' s',await p.evaluate(()=>document.documentElement.className));
const n=await p.evaluate(()=>window.sc37Monde?.stations.length||0);
const list=st==='all'?[...Array(n).keys()]:st==='none'?[]:st.split(',').map(Number);
await p.evaluate(()=>{const d=window.sc37Monde;if(!d)return;d.running=false;d.wake=()=>{};});
for(const i of list){
  const info=await p.evaluate(async([i,ns])=>{const d=window.sc37Monde;const w=d.world;
    const s=d.stations[i];d.measure();const mid=(i||document.querySelector('[data-film]'))?Math.max(s.top,s.top+(s.bottom-s.top)/2-innerHeight/2):0;
    document.documentElement.style.scrollBehavior='auto';scrollTo(0,mid);await new Promise(r=>setTimeout(r,120));
    d.pick();d.S.touched=true;const st=d.active;d.apply();
    await new Promise(r=>setTimeout(r,30));
    if(w.wanted&&w.cars.current?.id!==w.wanted){for(let t=0;t<200&&w.cars.current?.id!==w.wanted;t++)await new Promise(r=>setTimeout(r,100))}
    d.apply();w.tweens.clear();w.fadeNow=0;w.fade.set(0);w.cars.finish?.();const now=d.scene();const sh=d.shot(now.scene,now.k??0);w.place(sh.p,sh.l,sh.fov,sh);w.snap();Object.assign(w.light,w.lightT);Object.assign(w.fx,w.fxT);
    const car=w.cars.current;if(car?.laying){const l=w.wantPaint;car.paintId=null;car.laying=null;w.paint(l.look,{sweep:false,key:l.id})}
    w.applyFx(true);w.step(0.001);w.draw(false);w.step(0.001);
    w.rested=1;for(let k=0;k<ns;k++)w.draw(true);
    return {i,name:st.name,k:+(st.k||0).toFixed(2),side:document.documentElement.dataset.side,car:car?.id}},[i,+samples]);
  await p.waitForTimeout(150);
  await p.screenshot({path:`${out}/${String(i).padStart(2,'0')}.jpg`,type:'jpeg',quality:86});
  console.log(JSON.stringify(info));
}
if(errs.length)console.log('ERREURS',[...new Set(errs)].slice(0,12).join('\n'));
await b.close();s.close();
