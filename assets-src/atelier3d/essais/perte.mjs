// node perte.mjs <dist> <page> <sortie> : la carte graphique est reprise puis rendue (téléphone en veille)
import { serve } from './srv.mjs'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [dist,url,out]=process.argv.slice(2);const s=await serve(dist);
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:{width:1100,height:640}});const p=await c.newPage();p.on('pageerror',e=>console.log('PAGE',String(e).slice(0,300)));
await p.addInitScript(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,o){const x=g.call(this,t,o?{...o,failIfMajorPerformanceCaveat:false,preserveDrawingBuffer:true}:o);if(/webgl/.test(t)&&this.classList?.contains('monde__canvas'))window.__gl=x;return x};window.__monde={keep:true,dpr:.6,msaa:0};window.__test=true});
await p.goto(`http://127.0.0.1:${s.address().port}${url}?apercu-theme=x&q=high`,{waitUntil:'load'});await p.waitForFunction(()=>window.sc37Monde?.ready,null,{timeout:120000});await p.waitForTimeout(4000);
await p.screenshot({path:out+'-1.jpg',type:'jpeg',quality:82});
await p.evaluate(()=>{window.__ext=window.__gl.getExtension('WEBGL_lose_context');window.__ext.loseContext()});await p.waitForTimeout(1200);
console.log('perdue',await p.evaluate(()=>document.documentElement.className));await p.screenshot({path:out+'-2.jpg',type:'jpeg',quality:82});
await p.evaluate(()=>window.__ext.restoreContext());await p.waitForTimeout(6000);
console.log('rendue',await p.evaluate(()=>[document.documentElement.className,window.sc37Monde.running]));await p.screenshot({path:out+'-3.jpg',type:'jpeg',quality:82});await b.close();s.close();
