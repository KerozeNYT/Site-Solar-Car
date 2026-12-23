// node bas.mjs <dist> <sortie> <LxH,LxH…> <pages…> : ouverture des pages dans des fenêtres basses (ce qui passe sous le menu, sort en bas ou se chevauche)
import { serve } from './srv.mjs'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [dist,out,sizes,...pages]=process.argv.slice(2);fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
const s=await serve(dist);const base=`http://127.0.0.1:${s.address().port}`;
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const jobs=[];for(const z of sizes.split(','))for(const u of pages)jobs.push([z,u]);let bad=0;
async function run([z,u]){const [w,h]=z.split('x').map(Number);const touch=w<700;
 const c=await b.newContext({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(String(e).slice(0,200)));
 await c.route(/googleapis|workers\.dev|openstreetmap/,r=>r.abort());
 await p.addInitScript(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,o){return g.call(this,t,o?{...o,failIfMajorPerformanceCaveat:false,preserveDrawingBuffer:true}:o)};window.__monde={keep:true,dpr:.3,msaa:0};window.__test=true});
 await p.goto(base+u+(u.includes('?')?'&':'?')+'apercu-theme=x&q=high',{waitUntil:'load'});
 if(u!=='/')await p.waitForFunction(()=>window.sc37Monde?.ready,null,{timeout:60000}).catch(()=>{});
 await p.waitForTimeout(u==='/'?1500:900);
 const r=await p.evaluate(()=>{const H=innerHeight,W=innerWidth;const vis=e=>{if(!e)return null;const q=e.getBoundingClientRect(),k=getComputedStyle(e);if(!q.width||!q.height||k.visibility==='hidden'||+k.opacity<.05)return null;let a=e;while(a){if(+getComputedStyle(a).opacity<.05)return null;a=a.parentElement}return q};
  const head=document.querySelector('.site-header__inner,.site-header');const hb=vis(head)?.bottom??0;const o=[];
  const hero=document.querySelector('main .film .chapter.is-active, main .service-hero, main .page-intro[data-hero], main [data-hero]')||document.querySelector('main section');
  const film=document.querySelector('.film .film__chapter.is-active,.film .chapter');const zone=film&&vis(film)?film:hero;
  const name=e=>(e.className?.baseVal??e.className??'').toString().split(' ')[0]||e.tagName;
  const items=[...zone.querySelectorAll('h1,h2,p,a,button,li,ol')].filter(e=>vis(e)&&!e.closest('.hud,.film__tabs'));
  let top=1e9,bot=0,right=0;for(const e of items){const q=vis(e);if(q.top>H*1.05)continue;if(q.top<hb-1&&q.bottom>0)o.push('sous le menu '+name(e)+' '+Math.round(q.top)+'<'+Math.round(hb));top=Math.min(top,q.top);bot=Math.max(bot,q.bottom);if(q.bottom>H+1&&q.top<H)o.push('coupé en bas '+name(e)+' '+Math.round(q.bottom)+'>'+H)}
  const others=['.hud__dock','.hud__console','.service-hero__media','.film__tabs li','.film__skip','.hud__credit','.whatsapp-float','.wa'];
  const boxes=others.flatMap(s=>[...document.querySelectorAll(s)].map(e=>[s,vis(e)]).filter(x=>x[1]));
  const hit=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>3&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>3;
  for(const [s,q] of boxes){if(s!=='.hud__credit'&&q.bottom>H+1&&q.top<H)o.push('coupé en bas '+s);if(q.top<hb-1&&s!=='.film__tabs li')o.push('sous le menu '+s);for(const e of items){const r=e.getBoundingClientRect();const t=e.matches('p,h1,h2')?(()=>{const g=document.createRange();g.selectNodeContents(e);return g.getBoundingClientRect()})():r;if(hit(q,t)&&!e.closest(s)){o.push(s+' sur '+name(e));break}}}
  for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++)if(boxes[i][0]!==boxes[j][0]&&hit(boxes[i][1],boxes[j][1]))o.push(boxes[i][0]+' × '+boxes[j][0]);
  return {o:[...new Set(o)],top:Math.round(top),bot:Math.round(bot),H,sw:document.documentElement.scrollWidth}});
 if(r.sw>w)r.o.push('large '+r.sw);if(er.length)r.o.push(...er);if(r.o.length)bad++;console.log(z,u,r.o.length?r.o.slice(0,7).join(' ; '):'ok');
 await p.screenshot({path:`${out}/${z}-${u.replace(/\W+/g,'_')||'accueil'}.jpg`,type:'jpeg',quality:80});await c.close()}
await Promise.all([0,1,2].map(async()=>{while(jobs.length)await run(jobs.shift()).catch(e=>console.log('échec',String(e).slice(0,160)))}));
console.log('à revoir :',bad);await b.close();s.close();
