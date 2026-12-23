import { serve } from './srv.mjs'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const s=await serve('../site-v6/dist');const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:480,height:270}});
await p.addInitScript(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,o){return g.call(this,t,o?{...o,failIfMajorPerformanceCaveat:false}:o)};window.__monde={dpr:.3,msaa:0}});
await p.goto(`http://127.0.0.1:${s.address().port}/ciel-etoile/?apercu-theme=x&q=high`);await p.waitForFunction(()=>window.sc37Monde?.ready,null,{timeout:120000});
console.log(await p.evaluate(()=>{let P=null;sc37Monde.world.cars.current.group.traverse(o=>{if(o.isPoints&&!P)P=o});const a=P.geometry.attributes.position;const bins={};for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i);const k=(Math.round(x*25)/25).toFixed(2);(bins[k]||=[]).push([Math.abs(z),y])}
 return Object.entries(bins).sort((a,b)=>a[0]-b[0]).map(([k,l])=>{const f=(t)=>{const m=l.filter(t).map(v=>v[1]);return m.length?`${Math.min(...m).toFixed(3)}-${Math.max(...m).toFixed(3)} (${m.length})`:'-'};return `z ${k}  centre ${f(v=>v[0]<.08)}  côtés ${f(v=>v[0]>.15&&v[0]<.42)}`}).join('\n')}));
await b.close();s.close();
