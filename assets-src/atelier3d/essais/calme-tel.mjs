// node calme.mjs <dist> <préfixe> <pages…> : le site pour un visiteur qui a demandé « moins d'animations »
import { serve } from './srv.mjs'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [dist,out,...pages]=process.argv.slice(2);const s=await serve(dist);
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:{width:+(process.env.L||390),height:+(process.env.H||664)},deviceScaleFactor:1.5,isMobile:true,hasTouch:true,reducedMotion:'reduce'});await c.route(/googleapis|workers\.dev|openstreetmap/,r=>r.abort());let n=0;
await c.addInitScript(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,o){return g.call(this,t,o?{...o,failIfMajorPerformanceCaveat:false,preserveDrawingBuffer:true}:o)};window.__monde={keep:true,dpr:.5,msaa:0};window.__test=true});
for(const u of pages){const p=await c.newPage();p.on('pageerror',e=>console.log('PAGE',String(e).slice(0,250)));await p.goto(`http://127.0.0.1:${s.address().port}${u}?apercu-theme=x&q=high`,{waitUntil:'load'});
 await p.waitForTimeout(1500);const H=await p.evaluate(()=>document.documentElement.scrollHeight);
 for(const k of [0,.25,.6]){await p.evaluate(y=>scrollTo({top:y,behavior:'instant'}),k*H);await p.waitForTimeout(2600);
  const r=await p.evaluate(()=>({cls:document.documentElement.className,sc:window.sc37Monde?.active?.name,run:window.sc37Monde?.running,anim:document.getAnimations().filter(a=>a.playState==='running'&&a.effect?.getComputedTiming().iterations===Infinity).length,cache:[...document.querySelectorAll('main h2,main p')].filter(e=>{const q=e.getBoundingClientRect();if(q.bottom<0||q.top>innerHeight||!q.height)return false;let o=1,a=e;while(a){o*=+getComputedStyle(a).opacity;a=a.parentElement}return o<.6}).length}));
  console.log(u,k,JSON.stringify(r));await p.screenshot({path:`${out}-${n++}.jpg`,type:'jpeg',quality:80})}
 await p.close()}
await b.close();s.close();
