// node reel.mjs <dist> <chemin> <sortie.jpg> <w> <h> <échelle> <secondes> [défilement] [js] : une page telle qu'elle vit, sans rien forcer
import { serve } from './srv.mjs'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [dist,path,out,W=1440,H=810,sc=.5,sec=4,y=0,js='']=process.argv.slice(2);
const s=await serve(dist);const base=`http://127.0.0.1:${s.address().port}`;
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const touch=+W<900;const c=await b.newContext({viewport:{width:+W,height:+H},hasTouch:touch,isMobile:touch});const p=await c.newPage();
p.on('pageerror',e=>console.log('PAGE',(e.stack||e).toString().slice(0,600)));
await p.addInitScript((sc)=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,o){return g.call(this,t,o?{...o,failIfMajorPerformanceCaveat:false}:o)};window.__monde={dpr:sc,msaa:0}},+sc);
await p.goto(base+path,{waitUntil:'load'});if(+y)await p.evaluate((y)=>scrollTo(0,y<0?document.body.scrollHeight:y),+y);
await p.waitForFunction(()=>window.sc37Monde?.ready,null,{timeout:120000});await p.waitForTimeout(sec*1000);
if(js){console.log(JSON.stringify(await p.evaluate(js)));await p.waitForTimeout(sec*1000)}
await p.screenshot({path:out,type:'jpeg',quality:86});
console.log(await p.evaluate(()=>JSON.stringify({scene:document.documentElement.dataset.scene,at:document.documentElement.dataset.at,run:sc37Monde.running,paint:sc37Monde.world.paintKey||'',car:sc37Monde.world.cars.current?.id,cls:document.documentElement.className})));
await b.close();s.close();
