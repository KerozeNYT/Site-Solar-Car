// node passage.mjs <dist> <outdir> <w> <h> <scale> : du film à l'atelier en direct
import { serve } from './srv.mjs'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [dist,out,W=1440,H=810,sc=.5]=process.argv.slice(2);fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
const s=await serve(dist);const base=`http://127.0.0.1:${s.address().port}`;
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const touch=+W<700;const c=await b.newContext({viewport:{width:+W,height:+H},hasTouch:touch,isMobile:touch});const p=await c.newPage();
p.on('pageerror',e=>console.log('PAGE',(e.stack||e).toString().slice(0,600)));p.on('console',m=>/error|warn/.test(m.type())&&/monde|film|router/.test(m.text())&&console.log(m.text().slice(0,300)));
await p.addInitScript((sc)=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,o){return g.call(this,t,o?{...o,failIfMajorPerformanceCaveat:false}:o)};window.__monde={dpr:sc,msaa:0}},+sc);
await p.goto(base+'/?apercu-theme=x&q=high',{waitUntil:'load'});
const go=(y)=>p.evaluate((y)=>{document.documentElement.style.scrollBehavior='auto';scrollTo(0,y)},y);
const m=await p.evaluate(()=>{const f=document.querySelector('[data-film]');return{end:f.getBoundingClientRect().bottom+scrollY,H:innerHeight,cls:f.className}});console.log(JSON.stringify(m));
await go(300);await p.waitForTimeout(1500);await go(m.end*.5);
await p.waitForFunction(()=>window.sc37Monde?.ready,null,{timeout:120000});console.log('atelier prêt');
await p.waitForFunction(()=>document.querySelector('[data-film]').classList.contains('is-ready'),null,{timeout:60000}).catch(()=>console.log('film pas prêt'));
let i=0;for(const f of [-2.2,-1.52,-1.4,-1.3,-1.2,-1.1,-1,-.6,-.2,.1]){await go(m.end+f*m.H);await p.waitForTimeout(i<2?2600:1500);
 await p.screenshot({path:`${out}/${i}.jpg`,type:'jpeg',quality:86});
 console.log(i,f,await p.evaluate(()=>{const d=window.sc37Monde;const st=document.querySelector('[data-stage]').style;return JSON.stringify({op:st.opacity,vis:st.visibility,scene:document.documentElement.dataset.scene,k:+(d.active?.k||0).toFixed(2),run:d.running,cov:d.covered(),scale:d.world.eng.scale})}));i++}
await b.close();s.close();
