/**
 * The look of the workshop's space (booking/atelier.js): its style sheet and its one script,
 * served at /atelier/app.css and /atelier/app.js (cached for a year, the address carries their
 * fingerprint).
 *
 * The site's night garage under every page, as on www.solarcar37.fr (src/js/ambient.js): ceiling
 * tubes in perspective, their reflection on the wet floor, slow smoke, dust in the light, a light
 * that sweeps the room; the tubes take the colours of the site's seasonal look (content/themes.js).
 * Over it, smoked glass panels, gold and ivory, Geist and Instrument Serif.
 *
 * The script (progressive: every page works without it):
 *   - draws the garage (canvases, at idle time, never before the page is shown)
 *   - counts the figures up, keeps « il y a 5 min » and the progress of the appointment of the
 *     moment up to date
 *   - keeps the space live: /atelier/live every 30 s while the page is in sight (the badges, the
 *     page itself redrawn when something changed, unless something is being typed), and a toast
 *     for what just happened (a quote request, a client's message, a paid booking)
 * Written without template literals: it is itself held in one (String.raw).
 */

export const CSS = String.raw`@font-face{font-family:'Geist';src:url('/stats/f/geist.woff2') format('woff2-variations');font-weight:100 900;font-display:swap}
@font-face{font-family:'Geist Mono';src:url('/stats/f/geist-mono.woff2') format('woff2-variations');font-weight:100 900;font-display:swap}
@font-face{font-family:'Instrument Serif';src:url('/stats/f/serif.woff2') format('woff2');font-style:italic;font-weight:400;font-display:swap}
:root{color-scheme:dark;
  --bg:#050608;--glass:rgba(16,17,22,.58);--glass-2:rgba(24,25,31,.74);--line:rgba(255,255,255,.075);--line-2:rgba(255,255,255,.14);
  --gold:#e3c27a;--gold-2:#f1dca2;--gold-rgb:227,194,122;--gold-soft:rgba(227,194,122,.12);
  --text:#f3f0ea;--text-2:#c9c5bc;--dim:#8f8b83;
  --ok:#7fd49b;--err:#ff8a7a;--blue:#8fb8ff;--violet:#c7a8ff;--amber:#ffb067;--teal:#7fd8d2;
  --tube-rgb:236,242,255;--tube-rgb-2:236,242,255;
  --font:'Geist',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;--serif:'Instrument Serif',Georgia,serif;--mono:'Geist Mono',ui-monospace,Menlo,Consolas,monospace;
  --ease:cubic-bezier(.2,.75,.2,1);--r:22px;--rail:250px}
/* the site's seasonal looks: the tubes of the garage take their colours */
html[data-saison=neon]{--tube-rgb:255,92,190;--tube-rgb-2:82,240,255}
html[data-saison=noel]{--tube-rgb:255,228,190;--tube-rgb-2:255,120,120}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;background:var(--bg)}
body{margin:0;background:transparent;color:var(--text);font:15px/1.5 var(--font);-webkit-font-smoothing:antialiased;min-height:100vh;font-variant-numeric:tabular-nums}
a{color:var(--gold-2)}
::selection{background:rgba(var(--gold-rgb),.35)}
[hidden]{display:none!important}

/* ---------------------------------------------------------------- the garage */
.amb{position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none;contain:strict;max-width:100vw;
  background:radial-gradient(120% 60% at 50% -8%,rgba(150,160,180,.11),transparent 62%),radial-gradient(80% 50% at 50% 112%,rgba(var(--gold-rgb),.09),transparent 70%),radial-gradient(48% 38% at 6% 0,rgba(var(--gold-rgb),.08),transparent 70%),var(--bg)}
.amb__room{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity 1.6s ease}
.amb.is-on .amb__room{opacity:.46}
.amb.is-live .amb__room{animation:amb-tubes 7s ease-in-out infinite alternate}
.amb__haze{position:absolute;inset:0;opacity:0;transition:opacity 3s ease}
.amb.is-on .amb__haze{opacity:1}
.amb__smoke{position:absolute;left:-30%;top:0;width:160%;height:100%;opacity:.3;transform:translate3d(-7%,3%,0) scale(1.05)}
.amb__smoke--b{opacity:.22;transform:scaleX(-1) translate3d(-6%,-2%,0) scale(1.12)}
.amb.is-live .amb__smoke{animation:amb-smoke-a 26s ease-in-out infinite alternate,amb-breathe 9s ease-in-out infinite alternate}
.amb.is-live .amb__smoke--b{animation:amb-smoke-b 34s ease-in-out infinite alternate,amb-breathe 12s ease-in-out -4s infinite alternate}
.amb__dust{position:absolute;left:0;top:0;width:100%;height:200%;opacity:0;transition:opacity 2s ease}
.amb.is-live .amb__dust{opacity:.75;animation:amb-dust 46s linear infinite}
.amb__sweep{position:absolute;inset:-10% -70%;background:linear-gradient(102deg,transparent 44%,rgba(255,248,232,.045) 50%,transparent 56%);transform:translate3d(-60%,0,0);animation:amb-sweep 18s ease-in-out 4s infinite}
.amb__veil{position:absolute;inset:0;background:radial-gradient(120% 95% at 50% 38%,transparent 48%,rgba(0,0,0,.6)),linear-gradient(180deg,rgba(5,6,8,0) 55%,rgba(5,6,8,.55))}
@keyframes amb-tubes{from{opacity:.36}to{opacity:.5}}
@keyframes amb-breathe{from{opacity:.18}to{opacity:.38}}
@keyframes amb-smoke-a{from{transform:translate3d(-11%,4%,0) scale(1.05)}to{transform:translate3d(11%,-4%,0) scale(1.22)}}
@keyframes amb-smoke-b{from{transform:scaleX(-1) translate3d(-10%,-3%,0) scale(1.16)}to{transform:scaleX(-1) translate3d(12%,5%,0) scale(1.02)}}
@keyframes amb-dust{to{transform:translate3d(0,-50%,0)}}
@keyframes amb-sweep{0%{transform:translate3d(-60%,0,0)}55%,100%{transform:translate3d(60%,0,0)}}

/* ---------------------------------------------------------------- the frame: a rail on a wide screen, a dock on a phone */
.shell{display:grid;grid-template-columns:var(--rail) minmax(0,1fr);min-height:100vh}
.rail{position:sticky;top:0;height:100vh;display:flex;flex-direction:column;gap:4px;padding:22px 16px 18px;border-right:1px solid var(--line);background:linear-gradient(180deg,rgba(9,10,13,.9),rgba(9,10,13,.74));z-index:5}
.brand{display:flex;align-items:center;gap:12px;text-decoration:none;color:var(--text);flex:none}
.brand img{height:42px;width:auto;display:block}
.brand__tag{font:italic 400 24px/1 var(--serif);color:var(--gold);padding-left:12px;border-left:1px solid var(--line-2)}
.rail .brand{padding:2px 8px 18px;margin-bottom:6px;border-bottom:1px solid var(--line)}
.nav{display:grid;gap:2px}
.nav a{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:14px;color:var(--text-2);text-decoration:none;font-weight:600;font-size:14.5px;position:relative;transition:background .25s,color .25s}
.nav a:hover{background:rgba(255,255,255,.045);color:var(--text)}
.nav a[aria-current]{color:var(--gold-2);background:linear-gradient(90deg,rgba(var(--gold-rgb),.17),rgba(var(--gold-rgb),.03));box-shadow:inset 0 0 0 1px rgba(var(--gold-rgb),.2)}
.nav a[aria-current]::before{content:'';position:absolute;left:-16px;top:9px;bottom:9px;width:3px;border-radius:0 3px 3px 0;background:var(--gold);box-shadow:0 0 14px rgba(var(--gold-rgb),.9)}
.nav a[aria-current] .ico{stroke:var(--gold)}
.nav .badge{margin-left:auto}
.nav__sep{height:1px;background:var(--line);margin:10px 8px}
.rail__foot{margin-top:auto;display:grid;gap:12px;padding-top:14px}
.rail__foot .out{justify-self:start}
.live{display:inline-flex;align-items:center;gap:8px;font-size:12px;color:var(--dim);white-space:nowrap}
.live i{width:8px;height:8px;border-radius:50%;background:var(--ok);flex:none;box-shadow:0 0 0 0 rgba(127,212,155,.55);animation:ping 2.6s ease-out infinite}
.live.is-off i{background:var(--dim);animation:none}
@keyframes ping{0%{box-shadow:0 0 0 0 rgba(127,212,155,.55)}70%,100%{box-shadow:0 0 0 9px rgba(127,212,155,0)}}
.ico{width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.badge{min-width:20px;height:20px;padding:0 6px;border-radius:999px;background:linear-gradient(180deg,var(--gold-2),var(--gold));color:#0a0a0b;font-size:11.5px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 0 16px -2px rgba(var(--gold-rgb),.75)}
.out{color:var(--dim);display:inline-flex;align-items:center;gap:8px;padding:8px 10px;border-radius:12px;text-decoration:none;font-size:13px;font-weight:600}
.out:hover{color:var(--text);background:rgba(255,255,255,.05)}
/* « + Nouveau »: a menu that works without the script */
.pop{position:relative}
.pop>summary{list-style:none;cursor:pointer}.pop>summary::-webkit-details-marker{display:none}
.pop__menu{position:absolute;z-index:30;min-width:240px;padding:8px;border-radius:18px;background:rgba(18,19,24,.96);border:1px solid var(--line-2);box-shadow:0 30px 80px -20px rgba(0,0,0,.9),0 0 0 1px rgba(0,0,0,.4);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);animation:pop-in .22s var(--ease)}
.rail .pop__menu{left:0;right:0;bottom:calc(100% + 8px);max-height:calc(100vh - 150px);overflow-y:auto;overscroll-behavior:contain}
.top .pop__menu{right:0;top:calc(100% + 10px)}
.pop__menu a{display:flex;align-items:center;gap:12px;padding:11px 12px;border-radius:12px;color:var(--text);text-decoration:none;font-weight:600;font-size:14px}
.pop__menu a:hover{background:rgba(var(--gold-rgb),.1);color:var(--gold-2)}
.pop__menu a small{display:block;color:var(--dim);font-weight:500;font-size:12px}
.pop__menu .soon{opacity:.45;pointer-events:none}
@keyframes pop-in{from{opacity:0;transform:translateY(6px) scale(.98)}}
.newbtn{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;padding:12px 16px;border-radius:999px;font-weight:700;color:#0a0a0b;background:linear-gradient(180deg,var(--gold-2),var(--gold));box-shadow:0 10px 30px -12px rgba(var(--gold-rgb),.9),inset 0 1px 0 rgba(255,255,255,.5)}
.newbtn .ico{stroke-width:2.2}
.top,.dock{display:none}
main{width:100%;max-width:1240px;margin:0 auto;padding:30px clamp(18px,3vw,44px) 80px;min-width:0}
/* the first page shown: its blocks come up one after the other */
main>*{animation:first-in .5s var(--ease) both}
main>:nth-child(2){animation-delay:40ms}main>:nth-child(3){animation-delay:80ms}main>:nth-child(4){animation-delay:120ms}main>:nth-child(5){animation-delay:160ms}main>:nth-child(n+6){animation-delay:200ms}
@keyframes first-in{from{opacity:0;transform:translate3d(0,14px,0)}}@keyframes fadein{from{opacity:0}}
.no-rise main>*{animation:none}
main:focus{outline:0}

/* ---------------------------------------------------------------- pages without reloading (the script: « pages without reloading »)
   The page that leaves: a copy in a layer over the screen, moved away in depth (.leaving); the
   page that arrives: its blocks in view, one after the other (.nv, their rank in --i); the kind of
   movement in data-nv: in (deeper), out (back), left / right (a tab of the dock), up / down (a tab
   of the rail), same (in place). Only transforms and opacity: the graphics card does it all. */
.leaving{position:fixed;inset:0;z-index:4;overflow:hidden;pointer-events:none;perspective:1000px;perspective-origin:50% 45%;contain:strict}
.leaving main{animation:lv-same .16s ease-out both;will-change:transform,opacity;backface-visibility:hidden}
.leaving main>*,.leaving .nv{animation:none!important}
.leaving--in main{animation:lv-in .36s cubic-bezier(.3,0,.7,.55) both}
.leaving--out main{animation:lv-out .34s cubic-bezier(.3,0,.7,.55) both}
.leaving--left main{animation:lv-left .36s cubic-bezier(.3,0,.7,.55) both}
.leaving--right main{animation:lv-right .36s cubic-bezier(.3,0,.7,.55) both}
.leaving--up main{animation:lv-up .36s cubic-bezier(.3,0,.7,.55) both}
.leaving--down main{animation:lv-down .36s cubic-bezier(.3,0,.7,.55) both}
@keyframes lv-same{to{opacity:0}}
/* deeper: the page falls back into the room; back: it tips towards the viewer and drops */
@keyframes lv-in{58%{opacity:0}to{opacity:0;transform:translate3d(0,-2%,-460px) rotateX(9deg)}}
@keyframes lv-out{58%{opacity:0}to{opacity:0;transform:translate3d(0,9%,140px) rotateX(-13deg)}}
/* another tab of the dock: the page swings away like a panel of a carousel */
@keyframes lv-left{58%{opacity:0}to{opacity:0;transform:translate3d(36%,0,-280px) rotateY(-40deg)}}
@keyframes lv-right{58%{opacity:0}to{opacity:0;transform:translate3d(-36%,0,-280px) rotateY(40deg)}}
/* another tab of the rail: up or down, and back */
@keyframes lv-up{58%{opacity:0}to{opacity:0;transform:translate3d(0,12%,-260px) rotateX(-16deg)}}
@keyframes lv-down{58%{opacity:0}to{opacity:0;transform:translate3d(0,-12%,-260px) rotateX(16deg)}}
/* (a block arriving from the side must not widen the page: on a phone the whole screen would zoom out) */
main[data-nv]{overflow-x:clip}
main[data-nv] .nv{animation:nv-in .54s var(--ease) both;animation-delay:calc(50ms + var(--i,0)*26ms);will-change:transform,opacity;backface-visibility:hidden;transform-origin:50% 0}
main[data-nv=out] .nv{animation-name:nv-out;transform-origin:50% 100%}
main[data-nv=left] .nv{animation-name:nv-left;transform-origin:50% 50%}
main[data-nv=right] .nv{animation-name:nv-right;transform-origin:50% 50%}
main[data-nv=up] .nv{animation-name:nv-up;transform-origin:50% 100%}
main[data-nv=down] .nv{animation-name:nv-down}
main[data-nv=same] .nv{animation:nv-same .3s var(--ease) both;animation-delay:calc(var(--i,0)*14ms)}
/* each block flips up into place, one after the other (deeper), or comes forward from the back of the room (back) */
@keyframes nv-in{from{opacity:0;transform:perspective(900px) translate3d(0,46px,-40px) rotateX(-26deg)}45%{opacity:1}}
@keyframes nv-out{from{opacity:0;transform:perspective(900px) translate3d(0,-22px,-120px) rotateX(16deg)}45%{opacity:1}}
@keyframes nv-left{from{opacity:0;transform:perspective(900px) translate3d(-40%,0,-140px) rotateY(40deg)}45%{opacity:1}}
@keyframes nv-right{from{opacity:0;transform:perspective(900px) translate3d(40%,0,-140px) rotateY(-40deg)}45%{opacity:1}}
@keyframes nv-up{from{opacity:0;transform:perspective(900px) translate3d(0,-44px,-40px) rotateX(24deg)}45%{opacity:1}}
@keyframes nv-down{from{opacity:0;transform:perspective(900px) translate3d(0,50px,-40px) rotateX(-26deg)}45%{opacity:1}}
@keyframes nv-same{from{opacity:0;transform:translate3d(0,8px,0)}}
/* what is touched answers at once (its own light, not the grey flash of the browser) */
html{-webkit-tap-highlight-color:transparent}
a.q,a.fig,a.tile,a.hit,a.st,.chips a,.todo__t,.dayb,.calb,.slot{transition:transform .18s var(--ease),border-color .3s,background-color .2s,box-shadow .3s}
a.q:active,a.fig:active,a.tile:active,a.hit:active,a.st:active,.chips a:active,.dayb:active,button.calb:active,.slot:active{transform:scale(.975)}
/* a computer: the garage shifts a little with the pointer, and a warm light follows it on the floor */
.amb__room{transition:opacity 1.6s ease,transform 1.1s cubic-bezier(.2,.75,.2,1)}
.amb__light{position:absolute;left:0;top:0;width:720px;height:720px;margin:-360px 0 0 -360px;border-radius:50%;pointer-events:none;opacity:0;background:radial-gradient(circle,rgba(var(--gold-rgb),.2),rgba(var(--gold-rgb),.06) 42%,transparent 68%);transition:transform .32s cubic-bezier(.2,.75,.2,1),opacity .8s;will-change:transform}
.amb__light.is-on{opacity:1}
/* the thin line at the top while a page is on its way (when it takes a moment) */
.navline{position:fixed;left:0;right:0;top:0;height:2px;z-index:90;pointer-events:none;opacity:0;transform-origin:0 50%;transform:scaleX(0);background:linear-gradient(90deg,rgba(var(--gold-rgb),0),var(--gold) 40%,var(--gold-2));box-shadow:0 0 14px rgba(var(--gold-rgb),.9)}
.navline.is-on{opacity:1;animation:navline 2.6s cubic-bezier(.1,.7,.2,1) forwards}
.navline.is-done{transform:scaleX(1);opacity:0;transition:transform .16s ease-out,opacity .28s .1s}
@keyframes navline{to{transform:scaleX(.84)}}
[aria-busy=true]{opacity:.7;pointer-events:none}
/* the tab of the page shown: one marker, slid from the tab left to the tab touched */
.has-marker .rail .nav{position:relative}
.has-marker .rail .nav::before{content:'';position:absolute;left:0;right:0;top:0;height:var(--h,42px);border-radius:14px;background:linear-gradient(90deg,rgba(var(--gold-rgb),.17),rgba(var(--gold-rgb),.03));box-shadow:inset 0 0 0 1px rgba(var(--gold-rgb),.2);transform:translate3d(0,var(--y,0),0);transition:transform .46s cubic-bezier(.3,1.3,.4,1),height .3s,opacity .25s;opacity:0;pointer-events:none}
.has-marker .rail .nav::after{content:'';position:absolute;left:-16px;top:9px;width:3px;height:calc(var(--h,42px) - 18px);border-radius:0 3px 3px 0;background:var(--gold);box-shadow:0 0 14px rgba(var(--gold-rgb),.9);transform:translate3d(0,var(--y,0),0);transition:transform .46s cubic-bezier(.3,1.3,.4,1),opacity .25s;opacity:0;pointer-events:none}
.has-marker .rail .nav.has-at::before,.has-marker .rail .nav.has-at::after{opacity:1}
.has-marker .rail .nav a[aria-current]{background:none;box-shadow:none}
.has-marker .rail .nav a[aria-current]::before{display:none}
.nav a .ico,.dock a .ico{transition:transform .3s var(--ease)}
.nav a:active .ico,.dock a:active .ico{transform:scale(.86)}
@keyframes rise{from{opacity:0;transform:translate3d(0,14px,0)}}

@media (max-width:1000px){
  .shell{display:block}
  .rail{display:none}
  .top{position:sticky;top:0;z-index:20;display:flex;align-items:center;gap:12px;padding:10px 14px;padding-top:max(10px,env(safe-area-inset-top));background:rgba(7,8,10,.72);-webkit-backdrop-filter:blur(16px) saturate(1.2);backdrop-filter:blur(16px) saturate(1.2);border-bottom:1px solid var(--line)}
  .top .brand img{height:30px}.top .brand__tag{font-size:19px;padding-left:10px}
  .top .live{margin-left:auto}.top .live span{display:none}
  .top .newbtn{width:40px;height:40px;padding:0;border-radius:50%}
  .top .newbtn span{display:none}
  main{padding:20px 16px calc(170px + env(safe-area-inset-bottom))}
  .dock{position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:20;display:grid;grid-template-columns:repeat(5,1fr);padding:6px;border-radius:24px;background:rgba(12,13,17,.82);-webkit-backdrop-filter:blur(20px) saturate(1.3);backdrop-filter:blur(20px) saturate(1.3);border:1px solid var(--line-2);box-shadow:0 20px 50px -18px rgba(0,0,0,.95)}
  .dock a{display:flex;flex-direction:column;align-items:center;gap:3px;padding:7px 0 5px;color:var(--dim);text-decoration:none;font-size:10.5px;font-weight:650;position:relative;border-radius:18px;transition:color .2s,background .2s}
  .dock a[aria-current]{color:var(--gold-2);background:rgba(var(--gold-rgb),.1)}
  .has-marker .dock::before{content:'';position:absolute;top:6px;bottom:6px;left:6px;width:calc((100% - 12px)/5);border-radius:18px;background:rgba(var(--gold-rgb),.11);box-shadow:inset 0 0 0 1px rgba(var(--gold-rgb),.2),0 0 22px -6px rgba(var(--gold-rgb),.5);transform:translate3d(calc(var(--at,0)*100%),0,0);transition:transform .48s cubic-bezier(.3,1.35,.4,1),opacity .25s;opacity:0;pointer-events:none}
  .has-marker .dock.has-at::before{opacity:1}
  .has-marker .dock a[aria-current]{background:none}
  .dock a[aria-current] .ico{animation:tab-pop .45s var(--ease)}
  @keyframes tab-pop{40%{transform:translate3d(0,-3px,0) scale(1.14)}}
  .dock a[aria-current] .ico{stroke:var(--gold)}
  .dock .badge{position:absolute;top:1px;left:calc(50% + 4px);min-width:18px;height:18px;font-size:10.5px}
}

/* ---------------------------------------------------------------- type */
h1{font-size:clamp(28px,3.4vw,38px);line-height:1.12;font-weight:650;letter-spacing:-.02em;margin:2px 0 10px}
h1 em,h2 em,.serif{font:italic 400 1.14em/1 var(--serif);color:var(--gold);letter-spacing:0}
h2{font-size:16.5px;margin:0 0 14px;font-weight:650;display:flex;align-items:center;gap:9px;flex-wrap:wrap;letter-spacing:-.005em}
h2 .ico{color:var(--gold)}
h3{font-size:11px;margin:26px 0 12px;color:var(--dim);font-weight:700;letter-spacing:.16em;text-transform:uppercase;display:flex;align-items:center;gap:10px}
h3::after{content:'';flex:1;height:1px;background:linear-gradient(90deg,var(--line-2),transparent)}
.lead{color:var(--text-2);margin:0 0 24px;max-width:72ch}
.dim{color:var(--dim);font-size:12.5px}.empty{color:var(--dim)}
.right{margin-left:auto;font-size:13px;font-weight:600}
.err{color:var(--err)}

/* ---------------------------------------------------------------- panels */
.card{position:relative;background:linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,.012)),var(--glass);border:1px solid var(--line);border-radius:var(--r);padding:22px;margin:0 0 18px;box-shadow:inset 0 1px 0 rgba(255,255,255,.05),0 30px 60px -45px rgba(0,0,0,.95)}
.grid{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));margin:0 0 18px}.grid>.card{margin:0}
.figs{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin:0 0 18px}
.fig{position:relative;display:block;overflow:hidden;background:linear-gradient(180deg,rgba(255,255,255,.055),rgba(255,255,255,.012)),var(--glass);border:1px solid var(--line);border-radius:20px;padding:16px 18px;text-decoration:none;color:inherit;transition:transform .35s var(--ease),border-color .3s}
.fig b{display:block;font-size:28px;font-weight:650;color:var(--gold-2);line-height:1.2;letter-spacing:-.02em}
.fig span{color:var(--dim);font-size:13px}
a.fig:hover{border-color:rgba(var(--gold-rgb),.45);transform:translateY(-2px)}
.fig--hot{border-color:rgba(var(--gold-rgb),.5);box-shadow:0 14px 34px -22px rgba(var(--gold-rgb),.8)}

/* ---------------------------------------------------------------- forms and buttons */
label{display:block;font-size:13px;color:var(--dim);margin:0 0 6px}
input,select,textarea{width:100%;padding:12px 14px;border-radius:14px;border:1px solid var(--line-2);background:rgba(0,0,0,.38);color:var(--text);font:inherit;margin:0 0 12px;transition:border-color .2s,background .2s}
input:hover,select:hover,textarea:hover{border-color:rgba(255,255,255,.22)}
input:focus,select:focus,textarea:focus{outline:2px solid rgba(var(--gold-rgb),.55);outline-offset:1px;border-color:transparent;background:rgba(0,0,0,.5)}
input[type=file]{padding:8px;font-size:13px;color:var(--text-2)}
input[type=file]::file-selector-button{font:inherit;font-weight:700;border:0;border-radius:999px;padding:7px 13px;margin-right:10px;background:var(--gold-soft);color:var(--gold-2);box-shadow:inset 0 0 0 1px rgba(var(--gold-rgb),.45);cursor:pointer}
.attachlist{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:6px}
.attachlist li{display:flex;align-items:center;gap:10px;padding:6px 6px 6px 14px;border-radius:12px;background:rgba(0,0,0,.25);box-shadow:inset 0 0 0 1px var(--line-2);font-size:13.5px}
.attachlist b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;color:var(--text)}
.attachlist span{flex:none;color:var(--dim)}
.attachlist__x{flex:none;width:34px;height:34px;min-height:0;padding:0;border-radius:50%;background:transparent;color:var(--text-2);box-shadow:inset 0 0 0 1px var(--line-2);font-size:18px;line-height:1}
[data-attach-sum].is-bad{color:var(--err)}
textarea{min-height:110px;resize:vertical;line-height:1.55}
.row{display:grid;gap:0 14px;grid-template-columns:repeat(2,minmax(0,1fr))}.row3{display:grid;gap:0 14px;grid-template-columns:repeat(3,minmax(0,1fr))}
.checks{display:flex;gap:14px;flex-wrap:wrap;margin:0 0 14px}.checks label{display:flex;gap:9px;align-items:center;color:var(--text);margin:0;font-size:14px}.checks input{width:18px;height:18px;margin:0;accent-color:var(--gold)}
.btns{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
button,.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:0;border-radius:999px;padding:11px 20px;font:inherit;font-weight:700;cursor:pointer;background:linear-gradient(180deg,var(--gold-2),var(--gold));color:#0a0a0b;text-decoration:none;box-shadow:0 10px 26px -14px rgba(var(--gold-rgb),.85),inset 0 1px 0 rgba(255,255,255,.45);transition:transform .2s var(--ease),filter .2s,box-shadow .2s}
button:hover,.btn:hover{filter:brightness(1.07);transform:translateY(-1px)}
button:active,.btn:active{transform:translateY(0) scale(.98)}
button .ico,.btn .ico{width:18px;height:18px}
button.ghost,.btn.ghost{background:rgba(255,255,255,.02);color:var(--gold-2);box-shadow:inset 0 0 0 1px rgba(var(--gold-rgb),.42)}
button.ghost:hover,.btn.ghost:hover{background:rgba(var(--gold-rgb),.08)}
button.danger{background:transparent;color:var(--err);box-shadow:inset 0 0 0 1px var(--err)}
button.small,.btn.small{padding:7px 14px;font-size:13px}
@media (pointer:coarse){button.small,.btn.small{min-height:44px;padding:9px 16px;font-size:14px}.slot{min-height:44px;padding:11px 16px;font-size:14px}}
.danger-link{cursor:pointer;color:var(--err);font-weight:600;list-style:none;display:inline-flex;align-items:center;gap:8px}.danger-link::-webkit-details-marker{display:none}details[open] .danger-link{margin-bottom:8px}
.gmail p{margin:0 0 6px}.gmail p b{display:inline-flex;align-items:center;gap:8px}.gmail .btns form{margin:0}
.msg{position:relative;display:block;padding:13px 16px;border-radius:16px;margin:0 0 18px;font-weight:600;}
/* (the text flows as one paragraph, links and amounts inline; the icon in the margin) */
.msg:has(>.ico:first-child){padding-left:46px}.msg>.ico:first-child{position:absolute;left:16px;top:14px;width:18px;height:18px}
body[data-screen],html:has(body[data-screen]){overflow-x:hidden}
.msg--ok{background:rgba(127,212,155,.12);color:var(--ok);border:1px solid rgba(127,212,155,.28)}
.msg--err{background:rgba(255,138,122,.1);color:var(--err);border:1px solid rgba(255,138,122,.28)}
.msg--warn{background:rgba(255,176,103,.09);color:var(--amber);border:1px solid rgba(255,176,103,.3);font-weight:500}.msg--link{background:rgba(127,216,210,.09);color:var(--teal);border:1px solid rgba(127,216,210,.28);font-weight:500}.msg--link a{color:inherit}.msg .ico{flex:none}

/* ---------------------------------------------------------------- lists and tags */
table{width:100%;border-collapse:collapse}
th,td{text-align:left;padding:12px 8px;border-bottom:1px solid var(--line);vertical-align:top}
th{color:var(--dim);font-size:12px;font-weight:600}
tbody tr{transition:background .2s}tbody tr:hover{background:rgba(255,255,255,.025)}
td small,.dim{color:var(--dim);font-size:12.5px}td small{display:block}
.acts td{border-top:0;padding-top:0}tr:has(+ .acts) td{border-bottom:0}.n{text-align:right;white-space:nowrap}
.code{font-family:var(--mono);letter-spacing:.06em;color:var(--gold-2);white-space:nowrap}
.tag{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:700;border-radius:999px;padding:3px 10px;white-space:nowrap;--c:var(--dim);color:var(--c);background:color-mix(in srgb,var(--c) 14%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c) 22%,transparent)}
.tag--ok{--c:var(--ok)}.tag--gold{--c:var(--gold-2)}.tag--off{--c:var(--dim)}.tag--err{--c:var(--err)}.tag--new{--c:var(--blue)}.tag--reply{--c:var(--violet)}.tag--warn{--c:var(--amber)}.tag--link{--c:var(--teal)}
.tag--premium{--c:#f3d98e;background:linear-gradient(100deg,rgba(233,205,130,.22),rgba(233,205,130,.06) 60%,rgba(255,255,255,.12));letter-spacing:.08em;text-transform:uppercase;font-size:11px}
.lvl{display:inline-flex;align-items:center;gap:6px;font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--c);border:1px solid color-mix(in srgb,var(--c) 55%,transparent);border-radius:999px;padding:3px 10px;box-shadow:0 0 14px color-mix(in srgb,var(--c) 30%,transparent),inset 0 0 8px color-mix(in srgb,var(--c) 18%,transparent);white-space:nowrap}
.lvl::before{content:'';width:7px;height:7px;border-radius:50%;background:var(--c);box-shadow:0 0 8px var(--c)}
.giftdue{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;justify-content:space-between;border:1px solid color-mix(in srgb,var(--c,#e9cd82) 55%,transparent);background:color-mix(in srgb,var(--c,#e9cd82) 10%,transparent);border-radius:16px;padding:12px 14px;margin:0 0 12px}
.giftdue b{display:block}.giftdue small{color:var(--dim)}
.track{display:flex;gap:4px;margin:8px 0 2px}.track i{flex:1;height:5px;border-radius:9px;background:rgba(255,255,255,.08)}.track i.on{background:var(--c);box-shadow:0 0 10px var(--c)}
.list{list-style:none;margin:0;padding:0}.list li{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--line)}.list li:last-child{border:0}.list a{text-decoration:none}
.band{border:1px solid rgba(var(--gold-rgb),.45);border-radius:16px;padding:12px 14px;background:rgba(0,0,0,.3);margin:0 0 12px}
.search{display:flex;gap:8px}.search input{margin:0}
.theme{display:inline-block;font-size:11px;font-weight:700;border-radius:6px;padding:1px 6px;margin-right:4px;vertical-align:1px}.theme--classique{background:var(--gold-soft);color:var(--gold-2)}.theme--noel{background:#b3121b;color:#fff}.theme--neon{background:linear-gradient(90deg,#ff2e88,#ff8a3d);color:#14001f}.theme--nouvel-an{background:linear-gradient(90deg,#f6e3a6,#d4a943);color:#1a1408}
.big{font:800 26px/1.2 var(--mono);letter-spacing:.12em;color:var(--gold-2)}
.chips{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 18px}
.chips a{display:inline-flex;align-items:center;gap:8px;padding:8px 15px;border-radius:999px;border:1px solid var(--line-2);background:rgba(0,0,0,.25);color:var(--text-2);text-decoration:none;font-size:13.5px;font-weight:600;transition:border-color .2s,color .2s}
.chips a:hover{color:var(--text);border-color:rgba(255,255,255,.25)}
.chips a[aria-current]{background:var(--gold-soft);border-color:rgba(var(--gold-rgb),.5);color:var(--gold-2)}
.chips b{font-weight:700;color:var(--dim)}.chips i{width:7px;height:7px;border-radius:50%;background:var(--c,var(--dim))}

/* ---------------------------------------------------------------- the quotes */
.qlist{display:grid;gap:10px}.qacts{align-items:center;margin:-6px 0 16px}.qacts__h{margin:0}.qitem{display:grid;gap:10px}.qitem[hidden]{display:none}
/* « Rechercher » in the quotes (16 December 2026) */
.qsearch{position:relative;display:flex;align-items:center;margin:0 0 14px}.qsearch>.ico{position:absolute;left:16px;width:19px;height:19px;color:var(--dim);pointer-events:none}.qsearch input{width:100%;margin:0;padding-left:46px;padding-right:46px;border-radius:999px}.qsearch input::-webkit-search-cancel-button{display:none}.qsearch__x{position:absolute;right:8px;display:grid;place-items:center;width:34px;height:34px;border-radius:50%;color:var(--dim);text-decoration:none;font-size:15px}.qsearch__x:hover{color:var(--text);background:rgba(255,255,255,.06)}.qsearch__n{margin:-6px 0 14px}
.q{position:relative;display:grid;grid-template-columns:auto 1fr auto;gap:2px 16px;align-items:start;padding:16px 18px 16px 20px;border-radius:20px;border:1px solid var(--line);background:linear-gradient(180deg,rgba(255,255,255,.045),rgba(255,255,255,.01)),var(--glass);text-decoration:none;color:inherit;overflow:hidden;transition:transform .3s var(--ease),border-color .25s}
.q::before{content:'';position:absolute;left:0;top:14px;bottom:14px;width:3px;border-radius:0 3px 3px 0;background:var(--c,transparent)}
.q:hover{border-color:rgba(var(--gold-rgb),.45);transform:translateY(-1px)}
.q__n{font:italic 400 24px/1.1 var(--serif);color:var(--gold);min-width:52px}
.q__who{display:block;font-weight:650}.q__what{display:block;color:var(--text-2);font-size:13.5px}
.q__last{grid-column:2/4;color:var(--dim);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:4px}
.q__side{display:flex;flex-wrap:wrap;gap:5px 6px;justify-content:flex-end;align-items:center;text-align:right;max-width:220px}.q__side small{flex-basis:100%;color:var(--dim);font-size:12px}
.q--unread{border-color:rgba(var(--gold-rgb),.55);box-shadow:0 0 0 1px rgba(var(--gold-rgb),.16),0 16px 36px -24px rgba(var(--gold-rgb),.85)}.q--unread .q__last{color:var(--text)}
.q--nouveau{--c:var(--blue)}.q--envoye{--c:var(--gold)}.q--reponse{--c:var(--violet)}.q--lien{--c:var(--teal)}.q--valide{--c:var(--ok)}.q--sans_suite{--c:rgba(255,255,255,.18)}.q--remind{--c:var(--amber)}
.dot{width:8px;height:8px;border-radius:50%;background:var(--gold);display:inline-block;margin-right:7px;vertical-align:2px;box-shadow:0 0 10px rgba(var(--gold-rgb),.8)}
.crumb{display:inline-flex;align-items:center;gap:4px;color:var(--dim);text-decoration:none;font-size:14px;margin:0 0 12px}.crumb:hover{color:var(--text)}.crumb .ico{width:16px;height:16px}
.qhead{display:flex;flex-wrap:wrap;gap:12px 16px;align-items:center;margin:0 0 20px}.qhead h1{margin:0}.qhead .tag{font-size:13px;padding:5px 12px}
.avatar{width:46px;height:46px;flex:none;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 30% 25%,rgba(var(--gold-rgb),.35),rgba(var(--gold-rgb),.08));color:var(--gold-2);font-weight:700;border:1px solid rgba(var(--gold-rgb),.4);font-size:15px}
.avatar--s{width:36px;height:36px;font-size:12.5px}
.dgrid{display:grid;grid-template-columns:minmax(0,1fr) 310px;gap:18px;align-items:start}.dgrid>aside .card:last-child{margin:0}
.thread{display:flex;flex-direction:column;gap:14px;margin:0 0 18px}
.b{max-width:min(640px,88%);padding:13px 16px;border-radius:22px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere;}
.b--in{align-self:flex-start;background:rgba(28,29,35,.82);border:1px solid var(--line);border-bottom-left-radius:7px}
.b--out{align-self:flex-end;background:linear-gradient(180deg,rgba(241,220,162,.17),rgba(227,194,122,.08)),rgba(20,18,12,.6);border:1px solid rgba(var(--gold-rgb),.38);border-bottom-right-radius:7px}
.b__meta{display:block;font-size:12px;color:var(--dim);margin-top:8px;white-space:normal}.b--out .b__meta{text-align:right}
.note{align-self:center;max-width:92%;font-size:12.5px;color:var(--text-2);background:rgba(0,0,0,.35);border:1px solid var(--line);border-radius:999px;padding:6px 14px;text-align:center;margin:0}
.dask__head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.dask__head h2{margin:0}.dask__facts{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}.dask__facts span{font-size:12.5px;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.05);border:1px solid var(--line);color:var(--text-2)}.dask__msg{margin:0;padding:12px 14px;border-left:3px solid var(--gold);background:rgba(255,255,255,.04);border-radius:0 12px 12px 0;white-space:pre-wrap;font-size:15px;line-height:1.55;max-height:260px;overflow:auto}.dguess{display:flex;gap:10px;align-items:flex-start;font-weight:500;line-height:1.5}.dguess b{font-weight:700}.dfold>summary{cursor:pointer;font-weight:600;font-size:14px;padding:6px 0 10px;color:var(--text-2)}.qfold{margin:0 0 18px}.qfold>summary{cursor:pointer;list-style:none;padding:14px 18px;border-radius:16px;border:1px dashed var(--line-2);color:var(--text-2);font-weight:600}.qfold>summary::-webkit-details-marker{display:none}.qfold[open]>summary{margin-bottom:12px}
.files{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;white-space:normal}.files img{width:150px;height:112px;object-fit:cover;border-radius:14px;border:1px solid var(--line-2);display:block}
.file{display:inline-flex;align-items:center;gap:6px;padding:7px 11px;border-radius:12px;background:rgba(0,0,0,.3);border:1px solid var(--line-2);color:var(--text);text-decoration:none;font-size:13px}.file .ico{width:16px;height:16px}
.composer textarea{min-height:150px}.hint{font-size:12.5px;color:var(--dim);margin:10px 0 0}
.facts{margin:0;display:grid;gap:10px}.facts dt{font-size:12px;color:var(--dim)}.facts dd{margin:0;font-weight:600}

/* ---------------------------------------------------------------- home */
.hero{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:18px;align-items:stretch;margin:0 0 18px}
.hello{padding:8px 4px 0}
.hello h1{font-size:clamp(34px,4.6vw,54px);margin:0 0 6px}
.hello__date{color:var(--text-2);font-size:15px;margin:0 0 18px}
.hello__sum{display:flex;flex-wrap:wrap;gap:8px;margin:0}
.pill{display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:999px;font-size:13.5px;font-weight:650;text-decoration:none;color:var(--c,var(--text));background:color-mix(in srgb,var(--c,#fff) 11%,rgba(0,0,0,.35));border:1px solid color-mix(in srgb,var(--c,#fff) 26%,transparent);}
.pill i{width:7px;height:7px;border-radius:50%;background:var(--c,var(--ok));box-shadow:0 0 10px var(--c,var(--ok))}
.pill--calm{--c:var(--ok)}
.now{display:flex;flex-direction:column;justify-content:space-between;gap:14px;margin:0;overflow:hidden}
.now::after{content:'';position:absolute;inset:auto -30% -60% auto;width:70%;aspect-ratio:1;background:radial-gradient(circle,rgba(var(--gold-rgb),.16),transparent 65%);pointer-events:none}
.now__k{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:var(--gold)}
.now__k i{width:8px;height:8px;border-radius:50%;background:var(--gold);box-shadow:0 0 12px var(--gold);animation:ping-gold 2.4s ease-out infinite}
@keyframes ping-gold{0%{box-shadow:0 0 0 0 rgba(var(--gold-rgb),.6)}70%,100%{box-shadow:0 0 0 10px rgba(var(--gold-rgb),0)}}
.now__t{font-size:22px;font-weight:650;line-height:1.25;letter-spacing:-.01em;margin:0}
.now__t small{display:block;font-size:14px;font-weight:500;color:var(--text-2);margin-top:4px}
.now__when{display:flex;align-items:baseline;justify-content:space-between;gap:12px;color:var(--text-2);font-size:13.5px}
.now__when b{font:italic 400 30px/1 var(--serif);color:var(--gold-2)}
.bar{height:6px;border-radius:9px;background:rgba(255,255,255,.08);overflow:hidden}
.bar i{display:block;height:100%;width:0;border-radius:inherit;background:linear-gradient(90deg,var(--gold),var(--gold-2));box-shadow:0 0 16px rgba(var(--gold-rgb),.7);transition:width 1s var(--ease)}
.pipe{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px;margin:0 0 18px}
.st{position:relative;display:flex;flex-direction:column;gap:6px;padding:16px 16px 15px;border-radius:20px;text-decoration:none;color:inherit;overflow:hidden;background:linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,.01)),var(--glass);border:1px solid var(--line);transition:transform .35s var(--ease),border-color .3s,box-shadow .3s}
.st::before{content:'';position:absolute;inset:0 0 auto;height:2px;background:linear-gradient(90deg,transparent,var(--c),transparent);opacity:.5}
.st:hover{transform:translateY(-3px);border-color:color-mix(in srgb,var(--c) 50%,transparent)}
.st__k{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:650;color:var(--text-2)}
.st__k .ico{width:17px;height:17px;color:var(--c)}
.st b{font-size:38px;line-height:1;font-weight:650;letter-spacing:-.03em;color:var(--text)}
.st small{color:var(--dim);font-size:12px;line-height:1.35}
.st--hot{border-color:color-mix(in srgb,var(--c) 45%,transparent);box-shadow:0 18px 40px -26px var(--c),inset 0 0 40px -28px var(--c)}
.st--hot b{color:var(--c);text-shadow:0 0 22px color-mix(in srgb,var(--c) 55%,transparent)}
.st--hot::after{content:'';position:absolute;top:14px;right:14px;width:8px;height:8px;border-radius:50%;background:var(--c);box-shadow:0 0 10px var(--c);animation:blink 1.8s ease-in-out infinite}
@keyframes blink{50%{opacity:.25}}
.st--new{--c:var(--blue)}.st--reply{--c:var(--violet)}.st--sent{--c:var(--gold)}.st--remind{--c:var(--amber)}.st--won{--c:var(--ok)}.st--j7{--c:#f5b301}.tag--vu{background:rgba(244,114,182,.10);color:#f9a8d4;border:1px solid rgba(244,114,182,.28);font-size:11.5px}.tag--vu.is-on{background:rgba(244,114,182,.18);color:#fbcfe8;border-color:rgba(244,114,182,.55)}
.two{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:18px;margin:0 0 18px;align-items:start}.two>.card{margin:0}
.todo{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.recap--inv li{align-items:flex-start}.invline__f{display:grid;gap:6px;flex:1;min-width:0}.invline__f label{margin:0;font-size:12px;color:var(--dim)}.invline__f input{margin:0}.invline__f textarea{margin:0;min-height:54px}.recap--inv li>b{padding-top:22px}
.lastrdv__main{display:grid;grid-template-columns:auto minmax(0,1fr);gap:14px;align-items:center;padding:12px;border-radius:16px;text-decoration:none;color:inherit;background:rgba(0,0,0,.22);border:1px solid var(--line);transition:border-color .25s,background .25s}.lastrdv__main:hover{border-color:rgba(var(--gold-rgb),.42);background:rgba(var(--gold-rgb),.05)}.lastrdv__main b{display:block;font-size:17px}.lastrdv__main .dim{display:block;overflow-wrap:anywhere}.lastrdv__tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.lastrdv__before{margin:12px 0 0;font-size:13px}
.revrow{display:flex;align-items:center;gap:8px 10px;flex-wrap:wrap;padding:6px;border-radius:18px;background:rgba(0,0,0,.14);border:1px solid var(--line)}.revrow>a{flex:1 1 240px;min-width:0;background:none;border:0;padding:6px}.revrow>a:hover{transform:none;background:none}.revrow__b{margin:0 4px 0 auto;flex:0 0 auto;gap:6px}
@media (max-width:560px){.revrow__b{width:100%;margin:0}.revrow__b form{flex:1}.revrow__b button{width:100%}}
.todo a{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;padding:11px 12px;border-radius:16px;text-decoration:none;color:inherit;background:rgba(0,0,0,.22);border:1px solid var(--line);transition:border-color .25s,background .25s,transform .3s var(--ease)}
.todo a:hover{border-color:rgba(var(--gold-rgb),.42);background:rgba(var(--gold-rgb),.05);transform:translateX(3px)}
.todo b{display:block;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.todo span.dim{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.todo__side{display:grid;gap:5px;justify-items:end}.todo__side time{color:var(--dim);font-size:12px;white-space:nowrap}
.feed{list-style:none;margin:0;padding:0;position:relative}
.feed::before{content:'';position:absolute;left:17px;top:8px;bottom:8px;width:1px;background:linear-gradient(180deg,var(--line-2),transparent)}
.feed li{position:relative;display:grid;grid-template-columns:36px minmax(0,1fr);gap:10px;padding:7px 0}
.feed__i{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;color:var(--c);background:color-mix(in srgb,var(--c) 14%,rgba(10,11,14,.9));border:1px solid color-mix(in srgb,var(--c) 32%,transparent);position:relative;z-index:1}
.feed__i .ico{width:16px;height:16px}
.feed a{text-decoration:none;color:inherit;display:block;padding-top:1px}
.feed b{font-weight:650;font-size:14px}
.feed p{margin:1px 0 0;color:var(--text-2);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.feed time{color:var(--dim);font-size:12px}
.feed--demande{--c:var(--blue)}.feed--in{--c:var(--violet)}.feed--out{--c:var(--gold)}.feed--note{--c:var(--dim)}.feed--rdv{--c:var(--ok)}.feed--won{--c:var(--ok)}
.week{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px}
.day{min-height:132px;padding:12px 10px;border-radius:16px;background:rgba(0,0,0,.24);border:1px solid var(--line);display:flex;flex-direction:column;gap:6px}
.day__h{display:flex;align-items:baseline;gap:6px;font-size:12px;color:var(--dim);text-transform:capitalize;margin-bottom:2px}
.day__h b{font-size:20px;color:var(--text);font-weight:650}
.day--today{border-color:rgba(var(--gold-rgb),.5);background:linear-gradient(180deg,rgba(var(--gold-rgb),.1),rgba(0,0,0,.2))}
.day--today .day__h,.day--today .day__h b{color:var(--gold-2)}
.day--off{opacity:.55}
.ev{display:block;padding:6px 8px;border-radius:10px;font-size:12px;line-height:1.3;text-decoration:none;color:var(--text);background:rgba(143,184,255,.12);border-left:3px solid var(--blue);overflow:hidden}
.ev b{display:block;font-weight:700;font-size:11.5px;color:var(--blue)}
.ev span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ev--hold{background:repeating-linear-gradient(135deg,rgba(255,255,255,.05) 0 6px,transparent 6px 12px);border-left-color:var(--dim);color:var(--text-2)}.ev--hold b{color:var(--dim)}
.ev--online{background:rgba(var(--gold-rgb),.1);border-left-color:var(--gold)}.ev--online b{color:var(--gold-2)}
.ev--depot{background:transparent;border-left:3px dotted var(--dim);color:var(--text-2)}.ev--depot b{color:var(--dim)}
.day__none{color:rgba(255,255,255,.18);font-size:12px;margin:auto 0}
.month{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:0 0 18px}
.appqr{display:grid;grid-template-columns:150px 1fr;gap:18px;align-items:center;margin-top:14px}.appqr__code{background:#f6f3ec;border-radius:16px;padding:12px;box-shadow:0 0 0 1px rgba(227,194,122,.6),0 0 28px rgba(227,194,122,.25)}.appqr__code svg{display:block;width:100%;height:auto}.appqr p{margin:0 0 12px;line-height:1.5}
@media (max-width:560px){.appqr{grid-template-columns:1fr}.appqr__code{max-width:200px;justify-self:center}}
.tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px;margin:0 0 18px}
.tile{display:flex;gap:14px;align-items:flex-start;padding:18px;border-radius:20px;text-decoration:none;color:inherit;background:linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,.01)),var(--glass);border:1px solid var(--line);transition:transform .35s var(--ease),border-color .3s}
.tile:hover{transform:translateY(-2px);border-color:rgba(var(--gold-rgb),.45)}
.tile .ico{width:22px;height:22px;color:var(--gold);margin-top:2px}
.tile b{display:block;font-weight:650}.tile span{display:block;color:var(--dim);font-size:13px;margin-top:2px}

/* ---------------------------------------------------------------- Nouveau RDV */
.rdvgrid{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:18px;align-items:start}
.rdvgrid>aside{position:sticky;top:20px}
/* a long strip of days scrolls inside its panel: it never widens the page */
.rdvgrid>*,.slotbox,.pick{min-width:0}
.rdvgrid h3{margin-top:18px}
.xrow,.xhead{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1.6fr) 96px 110px;gap:8px}.xhead{margin:0 0 6px;font-size:12px;font-weight:600;color:var(--dim)}
.xrow input,.xrow select{margin-bottom:8px}
.slots__list{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px}
.slot{padding:7px 12px;font-size:13px;font-weight:650;border-radius:999px;background:rgba(0,0,0,.3);color:var(--text-2);box-shadow:inset 0 0 0 1px var(--line-2)}
.slot:hover{color:var(--text);box-shadow:inset 0 0 0 1px rgba(var(--gold-rgb),.5)}
.slot.is-on{background:linear-gradient(180deg,var(--gold-2),var(--gold));color:#0a0a0b;box-shadow:0 8px 20px -10px rgba(var(--gold-rgb),.9)}
.slots .dim{margin:0 0 10px}
.seg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0 0 16px}
.seg label{margin:0;cursor:pointer}
.seg label{position:relative}.seg input{position:absolute;left:0;top:0;width:1px;height:1px;margin:0;opacity:0;pointer-events:none}
.seg span{display:block;padding:12px 14px;border-radius:16px;border:1px solid var(--line-2);background:rgba(0,0,0,.28);transition:border-color .2s,background .2s}
.seg b{display:block;color:var(--text);font-size:14px}.seg b .ico{width:16px;height:16px;vertical-align:-3px;margin-right:3px}.seg small{color:var(--dim);font-size:12px}
.seg input:checked+span{border-color:rgba(var(--gold-rgb),.6);background:rgba(var(--gold-rgb),.1);box-shadow:inset 0 0 0 1px rgba(var(--gold-rgb),.3)}
.seg input:checked+span b{color:var(--gold-2)}
.seg input:focus-visible+span{outline:2px solid rgba(var(--gold-rgb),.6);outline-offset:2px}
.recap{list-style:none;margin:0;padding:0}
.recap li{display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px solid var(--line);font-size:14px}
.recap li small{display:block;color:var(--dim);font-size:12px}.recap li b{white-space:nowrap}
.recap__tot,.recap__due{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding-top:12px}
.recap__tot b{font-size:24px;color:var(--gold-2);letter-spacing:-.02em}
.recap__due{color:var(--text-2);font-size:14px;padding-top:6px}.recap__due b{color:var(--text)}
.recap--edit li{align-items:center}.recap--edit li>span{flex:1}.recap--edit form{margin:0}.recap--edit button{padding:6px 9px}
.recap--edit li.le{display:block;padding:0}.lineedit>summary{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:9px 0;cursor:pointer;list-style:none}.lineedit>summary::-webkit-details-marker{display:none}.lineedit>summary>span:first-child{flex:1}.lineedit .pen{display:inline-flex;padding:6px;border-radius:10px;color:var(--dim)}.lineedit[open] .pen,.lineedit>summary:hover .pen{color:var(--gold);background:var(--gold-soft)}.lineedit form{padding:2px 0 14px}.recap--edit .lineedit form button{padding:8px 12px}
.recap__left{margin-top:8px;padding:12px 14px;border-radius:14px;background:rgba(var(--gold-rgb),.08);border:1px solid rgba(var(--gold-rgb),.3)}.recap__left b{font-size:26px}
.seg--2{grid-template-columns:repeat(2,minmax(0,1fr))}
/* how the appointment was taken (three, always side by side); the payment (four) */
.seg__q{margin:0 0 8px;font-size:13px;font-weight:650;color:var(--text-2)}
.seg--4{grid-template-columns:repeat(4,minmax(0,1fr))}
/* the payment link's life, or the amount paid at the card terminal: after the payment chosen */
html.js #rdv:has([name=mode][value=tpe]:checked) .linkbox,html.js #rdv:has([name=mode][value=none]:checked) .linkbox,html.js #rdv:has([name=mode][value=virement]:checked) .linkbox,html.js #rdv:has([name=mode][value=cheque]:checked) .linkbox{display:none}
/* the deposit by bank transfer (14 December 2026): its delay, under the payment chosen */
.virbox{max-width:520px;margin:4px 0 12px}.virbox select{max-width:340px}html.js #rdv:not(:has([name=mode][value=virement]:checked)) .virbox{display:none}
/* the deposit by cheque (17 December 2026): what the client receives, under the payment chosen */
.chqbox{max-width:560px;margin:4px 0 12px}html.js #rdv:not(:has([name=mode][value=cheque]:checked)) .chqbox{display:none}
.seg--pay{grid-template-columns:repeat(3,minmax(0,1fr))}@media (max-width:640px){.seg--pay{grid-template-columns:repeat(2,minmax(0,1fr))}.seg--pay span{padding:10px 12px}}
.transfer{border-color:rgba(96,165,250,.45)}.transfer--late{border-color:rgba(245,158,11,.6)}.transfer .btns{margin-top:12px}
html.js #rdv:not(:has([name=mode][value=tpe]:checked)) .tpebox{display:none}
.depbox{margin:4px 0 6px}html.js #rdv:not(:has([name=mode][value=deposit]:checked)):not(:has([name=mode][value=plustard]:checked)):not(:has([name=mode][value=virement]:checked)):not(:has([name=mode][value=cheque]:checked)) .depbox{display:none}html.js #rdv:not(:has([name=acompte_choix][value=montant]:checked)) .depbox__amount{display:none}html.js #rdv:not(:has([name=mode][value=plustard]:checked)) .laterbox{display:none}html.js #rdv:has([name=mode][value=plustard]:checked) .linkbox{display:none}.seg--5{grid-template-columns:repeat(5,minmax(0,1fr))}@media (max-width:640px){.seg--5{grid-template-columns:repeat(2,minmax(0,1fr))}.seg--5 span{padding:10px 12px}}.laterbox{max-width:320px;margin:0 0 10px}.depbox__amount{max-width:260px}
/* the professionals: their cards, their logo on white */
.prolist{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:12px}
.pro{display:flex;gap:14px;align-items:center;padding:14px;border-radius:18px;border:1px solid var(--line-2);background:rgba(0,0,0,.28);color:inherit;text-decoration:none;min-width:0}
.pro:hover{border-color:rgba(var(--gold-rgb),.5)}.pro>span:last-child{min-width:0}.pro b{display:block;color:var(--text)}.pro small{display:block;color:var(--dim);font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pro__logo,.avatar--logo{width:60px;height:60px;border-radius:14px;background:#fff;display:grid;place-items:center;overflow:hidden;flex:none;color:#111}
.pro__logo img,.avatar--logo img{max-width:52px;max-height:52px;object-fit:contain}
.remise.remise--btn{grid-template-columns:minmax(0,1fr) auto}
/* the search: in the rail (« / » on a computer), a loupe in the top bar of a phone */
.railsearch{display:flex;align-items:center;gap:10px;margin:0 0 14px;padding:10px 12px;border-radius:14px;border:1px solid var(--line-2);background:rgba(0,0,0,.3);color:var(--dim);text-decoration:none;font-size:14px}.railsearch:hover{color:var(--text);border-color:rgba(var(--gold-rgb),.45)}.railsearch span{flex:1}.railsearch kbd{font:600 11px/1 inherit;padding:3px 6px;border-radius:6px;border:1px solid var(--line-2)}
.topsearch{display:grid;place-items:center;width:42px;height:42px;border-radius:50%;border:1px solid var(--line-2);color:var(--text);margin-left:auto}.topsearch .ico{width:19px;height:19px}
.searchbox{position:relative;margin:0 0 18px}.searchbox input{padding-left:46px;font-size:17px;height:54px;border-radius:16px}.searchbox .ico{position:absolute;left:16px;top:17px;width:20px;height:20px;color:var(--gold-2)}
/* the month's money on the home page */
.ca__head{display:flex;align-items:center;justify-content:space-between;gap:12px}.ca__head h2{margin:0}
.ca__big{display:flex;align-items:baseline;flex-wrap:wrap;gap:6px 14px;margin:14px 0 6px}.ca__big b{font-size:clamp(34px,7vw,46px);letter-spacing:-.03em;color:var(--gold-2);line-height:1}.ca__big span{color:var(--dim)}
.goal{margin:8px 0 4px}.goal__bar{height:10px;border-radius:6px;background:rgba(255,255,255,.07);overflow:hidden}.goal__bar i{display:block;height:100%;border-radius:6px;background:linear-gradient(90deg,rgba(var(--gold-rgb),.65),var(--gold-2));box-shadow:0 0 18px rgba(var(--gold-rgb),.45)}.goal span{display:block;margin-top:6px;font-size:13px;color:var(--dim)}
.kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:14px}.kpis>div{padding:12px;border-radius:14px;background:rgba(0,0,0,.28);border:1px solid var(--line)}.kpis small{display:block;color:var(--dim);font-size:12px}.kpis b{font-size:18px}.kpis .kpi__hint{margin-top:2px;font-size:11px;opacity:.8}
.plans__none{margin:6px 0 12px;font-size:12.5px}.plans:has(input:checked)+.plans__none{opacity:.55}
.plans label{display:flex;gap:10px;align-items:flex-start;line-height:1.45}.plans input{margin-top:3px}.plans b{color:var(--text)}
.credit__big{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:0 0 8px}.credit__big b{font-size:30px;color:var(--gold-2);font-variant-numeric:tabular-nums}.credit__big span{color:var(--dim);font-size:13px}.credit__big em{font-style:normal;color:var(--amber)}
.credit__list li.is-use b{color:var(--text-2)}.credit__list li.is-done{opacity:.5}.credit__do summary{list-style:none;cursor:pointer}.credit__do summary::-webkit-details-marker{display:none}.credit .btns{align-items:flex-start}
.dlines{display:grid;gap:8px}.dline[data-xhidden]{display:none}.dhead{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1.6fr) minmax(0,1.2fr) 64px 92px 84px 40px;gap:6px;margin:0 0 6px;font-size:12px;font-weight:600;color:var(--dim)}@media (max-width:760px){.dhead{display:none}}.dline{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1.6fr) minmax(0,1.2fr) 64px 92px 84px 40px;gap:6px;align-items:center}.dline__x{width:40px;height:40px;padding:0;min-height:0;justify-self:end;color:var(--dim)}.dline__x:hover{color:var(--err);border-color:rgba(255,138,122,.5)}.dline__x .ico{width:17px;height:17px}.dline.is-out{transition:opacity .18s,transform .18s;opacity:0;transform:translate3d(-12px,0,0)}.dline select,.dline input,.dline textarea{margin:0}.dline textarea[name=l_detail]{min-height:44px;resize:vertical;font-size:13px;line-height:1.35}.dline__tot{text-align:right;font-variant-numeric:tabular-nums;color:var(--gold-2);font-size:14px}
.dsum{display:flex;align-items:baseline;justify-content:flex-end;gap:12px;flex-wrap:wrap;margin:16px 0 14px;padding:12px 14px;border-radius:14px;background:rgba(var(--gold-rgb),.08);border:1px solid rgba(var(--gold-rgb),.3)}.dsum b{font-size:26px;color:var(--gold-2);font-variant-numeric:tabular-nums}.dsum small{color:var(--dim);width:100%;text-align:right}
.kindbox__pro{display:none}.kindbox:has(input[value=pro]:checked) .kindbox__pro{display:block}.dform:has(.kindbox input[value=pro]:checked) .kindbox__part{display:none}
.paper{background:#fff;color:#111;border-radius:16px;padding:22px;margin:0 0 18px;font-size:13px;line-height:1.45;box-shadow:0 20px 50px -30px rgba(0,0,0,.8)}.paper .dim{color:#6f6b63}
.paper__head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding-bottom:14px;border-bottom:2px solid #b8913a}.paper__head img{width:120px;height:auto}.paper__head div{text-align:right;display:flex;flex-direction:column}.paper__head b{font-size:26px;letter-spacing:.06em}.paper__head span{color:#b8913a;font-weight:700}.paper__head small{color:#6f6b63;font-size:11px}
.paper__who{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:16px 0}.paper__who>div{background:#f7f4ee;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:2px;min-width:0;overflow-wrap:anywhere}.paper__who small{color:#b8913a;font-weight:700;font-size:10px;letter-spacing:.1em}
.paper__lines{width:100%;border-collapse:collapse;margin:0 0 12px}.paper__lines th{background:#0b0c0f;color:#e9cd82;font-size:10px;letter-spacing:.08em;text-transform:uppercase;padding:8px;text-align:right}.paper__lines th:first-child{text-align:left;border-radius:6px 0 0 6px}.paper__lines th:last-child{border-radius:0 6px 6px 0}.paper__lines td{padding:9px 8px;border-bottom:1px solid #e6e1d8;text-align:right;vertical-align:top;color:#111}.paper__lines td:first-child{text-align:left}.paper__lines td small{display:block;color:#6f6b63;font-size:11px}
.paper__sum{margin:0 0 12px auto;max-width:280px;background:#fbf6ea;border:1px solid #ecdcb5;border-radius:10px;padding:12px}.paper__sum p{display:flex;justify-content:space-between;margin:0 0 4px}.paper__total{margin-top:6px!important;font-weight:800}.paper__total b{color:#b8913a;font-size:20px}.paper__sum small{display:block;text-align:right;color:#6f6b63;font-size:10.5px}
.paper__cond{margin:0 0 14px;padding-left:16px;color:#3b3833;font-size:12px}.paper__ok{border:1px solid #d9d2c5;border-radius:10px;padding:12px;min-height:70px;display:flex;flex-direction:column;gap:4px;margin-left:auto;max-width:280px}.paper__ok small{color:#b8913a;font-weight:700;font-size:10px;letter-spacing:.1em}.paper__ok span{color:#6f6b63;font-size:11px}
.mailprev__body{background:#fff;color:#111;border-radius:12px;padding:16px;font-size:14px;line-height:1.55}.mailprev__body p{margin:0 0 12px}.mailprev__body strong{font-weight:700;color:#000}.mailprev__file{display:inline-flex;align-items:center;gap:6px;margin:14px 0 0;padding:6px 10px;border-radius:8px;background:#f3efe6;font-size:12.5px}.mailprev__file .ico{width:15px;height:15px}.mailprev__btn{display:inline-block;margin-top:10px;background:#e9cd82;color:#0b0c0f;font-weight:800;padding:10px 18px;border-radius:999px}
@media (max-width:640px){.paper{padding:16px;font-size:12px}.paper__who{grid-template-columns:1fr}.paper__lines th:nth-child(3),.paper__lines td:nth-child(3){display:none}.paper__head b{font-size:20px}}
.dayrdv__co{font-size:13px;font-weight:600;color:var(--gold-2);text-transform:none;letter-spacing:0}
.msghead{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 0 6px}.msghead label{margin:0}
.drdv{margin:0 0 6px;padding:12px 14px 2px;border:1px solid rgba(var(--gold-rgb),.45);border-radius:14px;background:rgba(var(--gold-rgb),.05)}
.dmsgbox{position:relative}.dmsgbox textarea{transition:opacity .3s ease}.dmsgbox textarea.is-writing{opacity:.55}
.dmsgst{margin:-4px 0 12px;font-size:13px;color:var(--dim)}.dmsgst.is-busy{color:var(--gold);animation:dmsg-pulse 1.4s ease-in-out infinite}.dmsgst.is-done{color:var(--gold)}.dmsgst.is-warn{color:var(--amber)}
@keyframes dmsg-pulse{50%{opacity:.45}}
@media (prefers-reduced-motion:reduce){.dmsgst.is-busy{animation:none}}
.row.addr__city{grid-template-columns:minmax(90px,130px) minmax(0,1fr)}
.monthnav{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 16px}.monthnav b{font-size:17px;min-width:150px;text-align:center}.recettes td.neg{color:var(--red,#ff8a80)}.recettes tfoot td{border-top:1px solid var(--line-2);padding-top:12px}.show-s{display:none}
@media (max-width:640px){.recettes .show-s{display:block}}
.tiles__h{margin:22px 0 10px;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:var(--dim)}.pop__all{border-top:1px solid var(--line);margin-top:4px;padding-top:12px!important}
.pagehead{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:0 0 14px}.pagehead h1{margin-bottom:8px}
.devcta{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}.devcta h2{margin-bottom:4px}
@media (max-width:760px){.dline{grid-template-columns:1fr 1fr;padding:10px;border:1px solid var(--line);border-radius:14px}.dline select,.dline [name=l_label],.dline [name=l_detail]{grid-column:1/3}.dline__tot{grid-column:2/3;grid-row:5;text-align:right}.dline__x{grid-column:1/2;grid-row:5;justify-self:start}}
.impcols{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.impcol{display:flex;flex-direction:column;gap:3px;margin:0;padding:10px;border-radius:14px;border:1px solid var(--line);background:rgba(0,0,0,.22)}.impcol b{color:var(--text);font-size:14px;overflow-wrap:anywhere}.impcol small{color:var(--dim);font-size:12px;min-height:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.impcol select{margin-top:4px}
.imptable td small{display:block;color:var(--dim);font-size:12px}.imptable td .tag{white-space:nowrap}.implist{margin:14px 0 0;padding-left:18px;line-height:1.55}.implist li{margin:0 0 6px}
.cars__head{display:flex;align-items:baseline;justify-content:space-between;gap:10px}.cars__head h2{margin-bottom:10px}.cars__head .dim{font-size:12.5px}
.cars__list{list-style:none;margin:0;padding:0}.cars__list li{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--line)}
.cars__ico{display:grid;place-items:center;width:34px;height:34px;border-radius:11px;background:rgba(var(--gold-rgb),.1);flex:none}.cars__ico .ico{width:18px;height:18px;color:var(--gold-2)}
.cars__name{flex:1;min-width:0;font-size:14px;font-weight:600;color:var(--text);overflow-wrap:anywhere}.cars__name small{display:block;margin-top:2px;color:var(--dim);font-size:12px;font-weight:400}
.cars__plate{display:inline-block;margin:3px 0 0;padding:1px 7px;border-radius:6px;border:1px solid var(--line-2);font:600 12px/1.5 'Geist Mono',ui-monospace,monospace;letter-spacing:.04em;color:var(--text-2);white-space:nowrap}
.cars__btns{display:flex;gap:6px;flex:none}.cars__btns form{margin:0}
.cars__old{margin:16px 0 0;font-size:12px;font-weight:650;letter-spacing:.06em;text-transform:uppercase;color:var(--dim)}
.cars__list li.is-old .cars__ico,.cars__list li.is-old .cars__name{opacity:.45;filter:grayscale(1)}.cars__list li.is-old .cars__name>span{text-decoration:line-through;text-decoration-thickness:1px}
.addcar{margin-top:14px}.addcar summary{list-style:none;cursor:pointer}.addcar summary::-webkit-details-marker{display:none}.addcar[open] summary{margin-bottom:12px}
.addcar__link{margin:-4px 0 14px;font-size:13.5px}.addcar__link a{display:inline-flex;align-items:center;gap:5px;color:var(--gold-2);text-decoration:none;font-weight:600}.addcar__link .ico{width:16px;height:16px}
.ca__src{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:14px 0 0;font-size:12.5px;color:var(--dim)}.ca__src span{margin-right:4px}.ca__src i{font-style:normal;padding:4px 10px;border-radius:999px;border:1px solid var(--line-2);color:var(--text-2)}.ca__src i b{color:var(--gold-2);margin-left:2px}
.canalpick{margin:0 0 16px}.canalpick .seg{margin:0 0 8px}.canalpick .seg--net{margin:0}.canal-autre{display:none;margin:10px 0 0}.canalpick:has(input[value=autre]:checked) .canal-autre{display:block}
@media (max-width:640px){.canalpick .seg--net{grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.seg--net span{padding:10px 4px;text-align:center}.seg--net small{display:none}.seg--net b{font-size:12.5px}.seg--net b .ico{display:block;margin:0 auto 4px;width:20px;height:20px}}
.goalset{margin-top:12px}.goalset summary{cursor:pointer;color:var(--dim);font-size:13px}.goalset form{margin-top:8px;max-width:360px}
/* « Ma journée » */
.dayhead{display:flex;align-items:center;flex-wrap:wrap;gap:10px 12px;margin:0 0 18px}.dayhead>div{flex:1 1 auto;min-width:0}.dayhead h1{margin:0}.dayhead>a:first-child,.dayhead>a:nth-child(3){font-size:22px;width:44px;height:44px;padding:0;justify-content:center}
.daylist{display:grid;gap:12px;margin:0 0 18px}
.dayrdv{display:grid;grid-template-columns:72px minmax(0,1fr);gap:14px;padding:16px;border-radius:20px;border:1px solid var(--line-2);background:linear-gradient(180deg,rgba(255,255,255,.035),rgba(0,0,0,.25));position:relative;overflow:hidden}
.dayrdv::before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--line-2)}.dayrdv.stage--arrive::before,.dayrdv.stage--encours::before{background:var(--amber)}.dayrdv.stage--pret::before{background:var(--ok)}.dayrdv.stage--rendu{opacity:.72}.dayrdv.stage--rendu::before{background:var(--dim)}.dayrdv--depot::before{background:var(--blue)}
.dayrdv__time b{display:block;font-size:20px;color:var(--gold-2)}.dayrdv__time small{color:var(--dim)}
.dayrdv__main h3{margin:0 0 4px;font-size:17px;text-transform:none;letter-spacing:0;color:var(--text);display:flex;align-items:center;gap:8px;flex-wrap:wrap}.dayrdv__main h3 a{color:var(--text);text-decoration:none}.dayrdv__main p{margin:2px 0}.dayrdv__money{font-size:14px;margin-top:6px!important}.ok{color:var(--ok)}
.dayrdv__docs{margin-top:10px}
.stages{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:12px 0 0}.stage{padding:10px 6px;border-radius:12px;border:1px solid var(--line-2);background:rgba(0,0,0,.3);color:var(--text-2);font:inherit;font-weight:650;font-size:13px;cursor:pointer}.stage.is-on{background:linear-gradient(180deg,var(--gold-2),var(--gold));color:#141006;border-color:transparent;box-shadow:0 6px 20px -8px rgba(var(--gold-rgb),.7)}
.stagebar .stages{margin:0}
/* the papers and the photos of an appointment */
textarea:not([data-noemoji]):not([readonly]){padding-bottom:46px}input[data-emoji]{padding-right:50px}
.emo-fab{position:absolute;z-index:85;width:34px;height:34px;min-height:0;padding:0;margin:0;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:18px;line-height:1;background:rgba(255,255,255,.07);border:1px solid var(--line-2);box-shadow:none;color:inherit;transition:transform .15s var(--ease),background-color .2s,border-color .2s}
.emo-fab:hover,.emo-fab:focus-visible{background:rgba(var(--gold-rgb),.16);border-color:rgba(var(--gold-rgb),.45);transform:scale(1.07)}
.emo-pop{position:absolute;z-index:86;width:min(332px,calc(100vw - 16px));max-height:236px;overflow-y:auto;display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:2px;padding:8px;border-radius:16px;background:rgba(18,19,24,.97);border:1px solid var(--line-2);box-shadow:0 24px 60px -18px rgba(0,0,0,.9);animation:pop-in .18s var(--ease);overscroll-behavior:contain}
.emo-pop__e{all:unset;display:flex;align-items:center;justify-content:center;height:38px;border-radius:10px;font-size:22px;line-height:1;cursor:pointer;-webkit-tap-highlight-color:transparent}
.emo-pop__e:hover,.emo-pop__e:focus-visible{background:rgba(var(--gold-rgb),.16)}
.emo-pop__e.is-recent{background:rgba(255,255,255,.045)}
.linkbtn{display:inline;padding:0;margin:0;border:0;background:none;box-shadow:none;color:var(--gold-2);font:inherit;font-weight:600;text-decoration:underline;text-underline-offset:3px;cursor:pointer;min-height:0;border-radius:0}.linkbtn:hover{color:var(--gold);transform:none}
.paylist{list-style:none;margin:0;padding:0}.paylist li{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:4px 0;color:var(--dim);font-size:14px}.paylist__x{padding:4px 8px;min-height:0}.paylist__x svg{width:14px;height:14px}
.docs{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:12px 0;border-bottom:1px solid var(--line)}.docs small{display:block;color:var(--dim);font-size:12px}.docs .btns{margin:0}
.thumbs{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px;margin:6px 0 10px}.thumbs>p{grid-column:1/-1;margin:0}.thumb{position:relative;margin:0;aspect-ratio:1;border-radius:12px;overflow:hidden;background:rgba(0,0,0,.35)}.thumb img{width:100%;height:100%;object-fit:cover;display:block}.thumb form{position:absolute;right:4px;top:4px}.thumb button{padding:4px 6px;background:rgba(0,0,0,.55)}
.photoform{display:grid;gap:10px;margin-top:12px}
.fold>summary{list-style:none;cursor:pointer}.fold>summary::-webkit-details-marker{display:none}.fold>summary h2{margin:0}.fold[open]>summary{margin-bottom:14px}
.checks--grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 14px}.radios label{display:block}
.certgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 14px;margin-top:8px}
.certg label .tag{margin-left:4px;vertical-align:1px}.certg--front select{border-color:rgba(233,205,130,.35)}.certg__iris{margin-top:2px}
.confbox{display:grid;gap:4px;margin:14px 0 6px;padding:12px 14px;border-radius:12px;border:1px solid;font-size:14px;line-height:1.45;transition:background-color .2s,border-color .2s}.confbox b{font-size:15px}.confbox span{color:var(--dim)}
.confbox.is-ok{background:rgba(80,200,140,.08);border-color:rgba(80,200,140,.35)}.confbox.is-ok b{color:#6fd6a0}.confbox.is-bad{background:rgba(255,99,82,.08);border-color:rgba(255,99,82,.4)}.confbox.is-bad b{color:#ff8a7a}.confbox.is-open{background:rgba(255,190,92,.08);border-color:rgba(255,190,92,.4)}.confbox.is-open b{color:var(--amber)}
.waiver{border-color:rgba(255,99,82,.35)}.waiver h3{margin:14px 0 6px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--gold)}.waiver__l{margin:0;padding-left:18px;color:var(--dim);font-size:13.5px;line-height:1.5}.waiver__l li{margin:0 0 5px}.waiver__l--risk li::marker{color:#ff8a7a}
.waiver__ok{display:flex;gap:10px;align-items:flex-start;margin:14px 0 12px;padding:12px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid var(--line);font-size:14px}.waiver__ok input{margin-top:3px;width:18px;height:18px;flex:none}
.pdfopen,.pdfopen__h{display:none}@media (max-width:760px){.pdfview{display:none!important}.pdfopen{display:inline-flex;width:100%;justify-content:center;margin:4px 0 6px}.pdfopen__h{display:block;margin:0 0 12px}}
.pdfview{margin:0 0 12px;border-radius:14px;overflow:hidden;border:1px solid var(--line);background:#fff;height:min(78vh,960px)}.pdfview iframe{display:block;width:100%;height:100%;border:0}
.mailprev__row{display:flex;gap:10px;margin:0 0 6px;font-size:14px}.mailprev__row span{min-width:52px;color:var(--dim)}.mailprev__txt{margin:10px 0 4px;padding:12px 14px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid var(--line);font-size:14px;line-height:1.55}
.okc{color:#6fd6a0}.badc{color:#ff8a7a}
.now__day{align-self:flex-start;margin-top:12px}
/* « Client existant » of « Nouveau RDV » */
.pickbox{position:relative}.pickbox input{padding-left:42px}.pickbox .ico{position:absolute;left:14px;top:50%;transform:translateY(-50%);width:18px;height:18px;color:var(--gold-2)}
.pickres{display:grid;gap:6px;margin-top:8px}.pickres:empty{display:none}.pickres .hit{grid-template-columns:minmax(0,1fr)}
.picked-client{padding:12px 14px;border-radius:14px;background:rgba(127,212,155,.1);border:1px solid rgba(127,212,155,.35)}.picked-client b{color:var(--ok)}.picked-client small{display:block;margin:8px 0 6px;color:var(--dim)}.carchips{display:flex;flex-wrap:wrap;gap:6px}
/* the client file: the selection (type, silence, sorting), the pro tag */
.filters__row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.filters .checks{margin:10px 0}.tag--pro{background:rgba(110,160,255,.14);color:#9cc0ff;border-color:rgba(110,160,255,.4)}
@media (max-width:640px){.filters__row{grid-template-columns:minmax(0,1fr)}}
/* gestures: a quote card slid open, the page pulled down */
.qswipe{position:relative;border-radius:20px;overflow:hidden}.qswipe .q{position:relative;z-index:1;will-change:transform;background-color:#0f1014}
.qswipe__acts{position:absolute;right:0;top:0;bottom:0;display:flex;align-items:stretch;gap:6px;padding:6px;z-index:0}.qswipe__acts form{display:flex;margin:0}.qswipe__acts button{border:0;border-radius:14px;padding:0 14px;font:inherit;font-weight:700;font-size:13px;color:#0b0c0f;background:var(--c);min-width:76px}
@media (hover:hover){.qswipe__acts{display:none}}
.pulltip{position:fixed;left:50%;top:max(10px,env(safe-area-inset-top));z-index:70;padding:8px 14px;border-radius:999px;background:rgba(18,19,24,.94);border:1px solid var(--line-2);color:var(--text-2);font-size:13px;font-weight:650;transform:translate(-50%,0)}.pulltip.is-ready{color:var(--gold-2);border-color:rgba(var(--gold-rgb),.6)}
/* the agenda: colours by service; week as columns, month as a grid */
.kind--vitres{--k:#e3c27a}.kind--feux{--k:#ff6b6b}.kind--phares{--k:#6aa8ff}.kind--covering{--k:#3fd0b6}.kind--detailing{--k:#8fd65e}.kind--ciel{--k:#ff8fd8}.kind--depot{--k:#9aa0a6}.kind--autre{--k:#b48cff}.kind--agenda{--k:#7d8794}
.kbar{position:absolute;left:0;top:0;bottom:0;width:5px;display:flex;flex-direction:column}.kbar i{flex:1;background:var(--k)}.wblock:has(.kbar){border-left:0;padding-left:10px}.wblock__k,.chip__k{display:inline-flex;gap:3px;flex:none}.wblock__k{display:flex;margin-top:3px}.wblock__k i{width:9px;height:9px;border-radius:50%;background:var(--k)}.tl__b.has-k{padding-left:16px}
.legend{display:flex;flex-wrap:wrap;gap:8px 14px;margin:0 0 14px;font-size:12px;color:var(--text-2)}.kind{display:inline-flex;align-items:center;gap:6px}.kind i{width:10px;height:10px;border-radius:3px;background:var(--k)}
.wscroll{overflow-x:auto;margin:0 -2px;padding-bottom:6px}.week2{display:grid;grid-template-columns:48px repeat(7,minmax(118px,1fr));gap:6px;min-width:900px}
/* on a phone: three days on screen, swiped day by day, from today (the hours stay on the left) */
@media (max-width:640px){.wscroll{scroll-snap-type:x mandatory;scroll-padding-left:46px}.week2{min-width:0;grid-template-columns:40px repeat(7,calc((100vw - 32px - 40px - 18px) / 3))}.week2>.wcol{scroll-snap-align:start}.week2>.whours{position:sticky;left:0;z-index:2;background:var(--bg,#07080a)}}
.wcol,.whours{display:grid;grid-template-rows:auto 1fr;gap:6px}.whead{display:flex;flex-direction:column;align-items:center;justify-content:center;box-sizing:border-box;height:64px;padding:6px 4px;border-radius:12px;color:var(--text-2);text-decoration:none}.whead b{font-size:20px;color:var(--text)}.wcol.is-today .whead{background:rgba(var(--gold-rgb),.14);color:var(--gold-2)}.wcol.is-today .whead b{color:var(--gold-2)}
.wbody{position:relative;height:min(68vh,720px);border-radius:14px;background:rgba(0,0,0,.25);border:1px solid var(--line)}.whours .wbody{background:none;border:0}.whours .wbody span{position:absolute;right:4px;transform:translateY(-50%);font-size:11px;color:var(--dim)}
.wblock{position:absolute;left:4px;right:4px;padding:5px 7px;border-radius:9px;text-decoration:none;color:var(--text);background:color-mix(in srgb,var(--k) 22%,rgba(10,10,12,.9));border-left:3px solid var(--k);overflow:hidden;font-size:12px;line-height:1.25}.wblock b{display:block;font-size:12px}.wblock small{color:var(--text-2);font-size:11px}.wblock.is-done{opacity:.5}.wblock:hover{filter:brightness(1.25)}
.wnow{position:absolute;left:0;right:0;height:2px;background:var(--gold-2);box-shadow:0 0 10px var(--gold-2)}
.mgrid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}.mhead{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--dim);text-align:center;padding:4px 0}
.mcell{display:flex;flex-direction:column;gap:3px;min-height:104px;padding:7px;border-radius:12px;background:rgba(0,0,0,.25);border:1px solid var(--line);color:var(--text);text-decoration:none;overflow:hidden}.mcell b{font-size:14px}.mcell.is-out{opacity:.35}.mcell.is-today{border-color:rgba(var(--gold-rgb),.6);box-shadow:inset 0 0 0 1px rgba(var(--gold-rgb),.3)}.mcell:hover{border-color:rgba(var(--gold-rgb),.45)}
.chip{display:flex;align-items:center;gap:5px;font-size:11px;color:var(--text-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.chip i{flex:none;width:7px;height:7px;border-radius:50%;background:var(--k)}.chip__k{gap:2px}.mcell small{color:var(--dim);font-size:11px}
@media (max-width:640px){.mcell{min-height:64px;padding:5px}.chip{font-size:0;gap:0}.chip i{width:8px;height:8px}.mcell{flex-direction:row;flex-wrap:wrap;align-content:flex-start}.mcell b{width:100%}}
/* the office screen: no rail, no dock; the clock, the day, the cars */
@media (min-width:1001px){body[data-screen] .rail,body[data-screen] .top,body[data-screen] .dock{display:none}body[data-screen] .shell{display:block}body[data-screen] main{max-width:none;padding:26px 30px 30px}}
@media (max-width:1000px){body[data-screen] .scr__clock{font-size:46px}body[data-screen] .scr__head{flex-wrap:wrap;align-items:center}body[data-screen] .scr__wide,body[data-screen] .scr__head .eyebtn{display:none}}
.scr__head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin:0 0 20px}.scr__clock{margin:0;font-size:clamp(56px,7vw,104px);font-weight:800;letter-spacing:-.04em;line-height:.9;background:linear-gradient(180deg,#fff,var(--gold-2));-webkit-background-clip:text;background-clip:text;color:transparent}.scr__date{margin:8px 0 0;font-size:20px;color:var(--text-2)}
.scr__grid{display:grid;grid-template-columns:minmax(0,2.1fr) minmax(280px,1fr);gap:18px}.scr__main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;align-content:start}.scr__tlcard{grid-column:1/-1}.scr__side{display:grid;gap:18px;align-content:start}
.scr__car .now__k{margin-bottom:8px}.scr__who{margin:6px 0 2px;font-size:clamp(24px,2.6vw,36px);font-weight:750;letter-spacing:-.02em}.scr__veh{margin:0 0 4px;font-size:18px;color:var(--gold-2)}.scr__when{display:flex;justify-content:space-between;gap:12px;margin:12px 0 8px;font-size:16px}.scr__due{margin:12px 0 0}.scr__due b{font-size:22px;color:var(--gold-2)}
.scr__car.is-cur{border-color:rgba(var(--gold-rgb),.5);box-shadow:0 0 0 1px rgba(var(--gold-rgb),.25),0 30px 80px -40px rgba(var(--gold-rgb),.6)}
.tl{position:relative;height:min(58vh,620px);margin:8px 0 0 52px;border-left:1px solid var(--line-2)}.tl__h{position:absolute;left:-52px;transform:translateY(-50%);font-size:12px;color:var(--dim)}.tl__h::after{content:"";position:absolute;left:52px;width:calc(100vw);border-top:1px dashed rgba(255,255,255,.05);top:50%}
.tl__now{position:absolute;left:-6px;right:0;height:2px;background:var(--gold-2);box-shadow:0 0 14px var(--gold-2);z-index:2}.tl__now::before{content:"";position:absolute;left:0;top:-4px;width:10px;height:10px;border-radius:50%;background:var(--gold-2)}
.tl__b{position:absolute;left:12px;right:8px;padding:8px 12px;border-radius:12px;text-decoration:none;color:var(--text);background:linear-gradient(180deg,rgba(var(--gold-rgb),.16),rgba(var(--gold-rgb),.07));border:1px solid rgba(var(--gold-rgb),.35);overflow:hidden;z-index:1}.tl__b b{display:block;font-size:14px}.tl__b small{color:var(--text-2);font-size:12px}
.tl__b.stage--arrive,.tl__b.stage--encours{background:rgba(240,170,70,.14);border-color:rgba(240,170,70,.5)}.tl__b.stage--pret{background:rgba(127,212,155,.14);border-color:rgba(127,212,155,.5)}.tl__b.stage--rendu{opacity:.55}.tl__b.stage--depot{background:rgba(110,160,255,.1);border-color:rgba(110,160,255,.4)}
.tl__empty{position:absolute;left:16px;top:40%}
.scr__wait{display:flex;align-items:baseline;gap:12px;padding:10px 0;border-bottom:1px solid var(--line);text-decoration:none;color:var(--text)}.scr__wait b{font-size:30px;min-width:44px;color:var(--c)}.scr__big{margin:4px 0 2px;font-size:34px;font-weight:800;color:var(--gold-2);letter-spacing:-.02em}
@media (max-width:1000px){.scr__grid,.scr__main{grid-template-columns:minmax(0,1fr)}}
@media (max-width:640px){.kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.dayrdv{grid-template-columns:minmax(0,1fr);gap:6px}.dayrdv__time{display:flex;gap:8px;align-items:baseline}.checks--grid,.certgrid{grid-template-columns:minmax(0,1fr)}.stage{font-size:12px;padding:10px 2px}}
@media (min-width:1001px){.topsearch{display:none}}.remise--btn button{white-space:nowrap;padding-left:16px;padding-right:18px;border-radius:14px}
/* the companies found by name: one to choose */
.hits{display:grid;gap:8px;margin-top:14px}.hit{text-align:left;font:inherit;font-weight:400;width:100%;cursor:pointer;display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:12px;padding:12px 14px;border-radius:14px;border:1px solid var(--line-2);background:rgba(0,0,0,.28);color:inherit;text-decoration:none}
.hit:hover{border-color:rgba(var(--gold-rgb),.55)}.hit b{grid-column:1;color:var(--text)}.hit small{grid-column:1;color:var(--dim);font-size:12px}.hit__go{grid-column:2;grid-row:1/4;align-self:center;color:var(--gold-2);font-weight:700;font-size:13px}
/* the partnership agreement and its signatures; the signature pad */
.conv h3{font-size:14px;margin:16px 0 4px;color:var(--gold-2)}.conv p{margin:0;color:var(--text-2);font-size:14px}
.sigs{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:18px}.sigs>div{background:#fff;color:#111;border-radius:14px;padding:12px;min-height:110px}.sigs img{display:block;width:100%;height:70px;object-fit:contain}.sigs small{display:block;color:#555;font-size:11px}
.pad{display:block;width:100%;height:170px;background:#fff;border-radius:16px;touch-action:none;margin:6px 0 8px}
.canalfix{margin-top:16px;padding-top:14px;border-top:1px solid var(--line)}.canalfix .remise{grid-template-columns:minmax(0,1fr) auto}
.push__state{font-weight:650;margin:0 0 14px}
.remise{display:grid;grid-template-columns:minmax(0,1fr) 76px;gap:8px}
.notehead{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 6px}.notehead label{margin:0}
html:not(.js) #note-auto{display:none}
/* the slot: the agenda's free slots, as on the site's booking page, or a date and a time typed
   (without the script: the date and the time only) */
html:not(.js) .seg--mode,html:not(.js) .pick{display:none}
html.js .slotbox:has([name=creneau][value=agenda]:checked) .manual{display:none}
html.js .slotbox:has([name=creneau][value=libre]:checked) .pick{display:none}
.blocs{display:none}html.js .slotbox:has([name=creneau][value=blocs]:checked) .blocs{display:block}html.js .slotbox:has([name=creneau][value=blocs]:checked) .pick,html.js .slotbox:has([name=creneau][value=blocs]:checked) .manual{display:none}
.bloc{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) auto minmax(0,1fr) 40px;gap:6px;align-items:center;margin:0 0 6px}.bloc input{margin:0}.bloc>span{color:var(--dim)}.bloc__x{width:40px;height:40px;padding:0;min-height:0;color:var(--dim)}.bloc__x .ico{width:17px;height:17px}.blocs__sum{margin:6px 0 8px;font-weight:700;color:var(--gold-2);font-variant-numeric:tabular-nums}
@media (max-width:560px){.bloc{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr) 40px;padding:8px;border:1px solid var(--line);border-radius:14px}.bloc input[type=date]{grid-column:1/-1}}
.pick__nav{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 10px}
.pick__nav b{font-size:14px;font-weight:650;text-align:center}
.pick__nav button{width:38px;height:38px;padding:0;border-radius:50%;font-size:20px;line-height:1}
.pick__nav button:disabled{opacity:.3;cursor:default;transform:none}
.days{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(84px,1fr);gap:8px;overflow-x:auto;scroll-snap-type:x proximity;padding:2px 2px 8px;scrollbar-width:thin}
.dayb{display:flex;flex-direction:column;align-items:center;gap:1px;padding:10px 6px;border-radius:16px;background:rgba(0,0,0,.32);color:var(--text);box-shadow:inset 0 0 0 1px var(--line-2);scroll-snap-align:start;font-weight:500}
.dayb:hover{box-shadow:inset 0 0 0 1px rgba(var(--gold-rgb),.5);filter:none}
.dayb small{font-size:11.5px;color:var(--dim)}
.dayb b{font-size:22px;line-height:1.1;font-weight:650}
.dayb i{font-style:normal;font-size:11px;color:var(--ok);margin-top:4px;white-space:nowrap}
.dayb.is-on{background:linear-gradient(180deg,rgba(var(--gold-rgb),.24),rgba(var(--gold-rgb),.07));box-shadow:inset 0 0 0 1px rgba(var(--gold-rgb),.65),0 10px 24px -16px rgba(var(--gold-rgb),.9)}
.dayb.is-on b{color:var(--gold-2)}
.pick__day{margin:14px 0 4px;font-weight:650;font-size:15px}
.calm{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;text-align:center;max-width:460px}
.calm__dow{font-size:11.5px;font-weight:650;color:var(--dim);padding:2px 0}
.calb{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;aspect-ratio:1;max-height:58px;min-height:40px;padding:0;border-radius:14px;font-size:15px;font-variant-numeric:tabular-nums}
span.calb{color:var(--dim);opacity:.4}
button.calb{background:rgba(0,0,0,.32);color:var(--text);box-shadow:inset 0 0 0 1px rgba(var(--gold-rgb),.45);font-weight:650}
button.calb:hover{box-shadow:inset 0 0 0 1px rgba(var(--gold-rgb),.8);filter:none}
button.calb b{font-weight:650;line-height:1.1}
button.calb i{font-style:normal;font-size:9.5px;font-weight:600;color:var(--ok);line-height:1;white-space:nowrap}
button.calb.is-on{background:linear-gradient(180deg,var(--gold-2),var(--gold));color:#0a0a0b;box-shadow:0 8px 20px -10px rgba(var(--gold-rgb),.9)}
button.calb.is-on i{color:#0a0a0b}
.calm__status{margin:8px 0 0;font-size:12.5px}
@media (max-width:400px){button.calb i{display:none}}
.pick h4{font-size:11.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--dim);margin:12px 0 8px;font-weight:700}
.picked{display:flex;align-items:center;gap:8px;margin:14px 0 0;padding:11px 14px;border-radius:14px;background:rgba(127,212,155,.1);border:1px solid rgba(127,212,155,.3);color:var(--ok);font-weight:650;font-size:14px}
@media (max-width:1000px){.rdvgrid{grid-template-columns:minmax(0,1fr)}.rdvgrid>aside{position:static}}
.sstrip{display:grid;grid-template-columns:repeat(14,minmax(0,1fr));gap:6px}
.sd{display:flex;flex-direction:column;align-items:center;gap:2px;padding:7px 2px 8px;border-radius:12px;border:1px solid var(--line);background:rgba(0,0,0,.22);color:var(--text);text-decoration:none}
.sd small{font-size:10.5px;color:var(--dim);text-transform:capitalize}.sd b{font-size:15px;line-height:1.2}.sd.is-today small{color:var(--gold-2)}
.sd.is-on{border-color:rgba(var(--gold-rgb),.7);background:rgba(var(--gold-rgb),.12)}
.sd__dots{display:flex;gap:3px;margin-top:3px}.sd__dot{display:inline-block;width:7px;height:7px;border-radius:50%;box-sizing:border-box}
.sd__dot--mc{background:var(--ok)}.sd__dot--pub{background:rgba(127,212,155,.4)}.sd__dot--app{background:var(--gold-2)}.sd__dot--none{border:1.5px solid rgba(255,255,255,.28)}
.sleg{display:flex;flex-wrap:wrap;gap:4px 14px;margin:10px 0 14px;font-size:12px;color:var(--dim)}.sleg span{display:inline-flex;align-items:center;gap:6px}
.sday{display:grid;grid-template-columns:150px repeat(3,minmax(0,1fr));gap:10px;align-items:stretch;padding:10px;border-radius:16px;border:1px solid var(--line);background:rgba(0,0,0,.18)}
.sday__d{display:flex;flex-direction:column;gap:3px;justify-content:center}.sday__d b{font-size:15px}.sday__d small{color:var(--dim);font-size:12px}
.sday__st{font-size:11.5px;color:var(--violet)}.sday__st.is-zero{color:var(--dim)}.sday__story{font-size:12px;color:var(--text-2)}.sday__add{display:inline-flex;align-items:center;gap:4px;font-size:12px;color:var(--gold-2);text-decoration:none}.sday__add .ico{width:13px;height:13px}
.sday__s{display:flex;flex-direction:column;gap:6px;min-width:0}.sday__t{font-size:11px;font-weight:700;color:var(--dim);letter-spacing:.04em}
.sc{display:flex;gap:8px;align-items:center;min-width:0;padding:8px;border-radius:12px;border:1px solid var(--line-2);background:rgba(0,0,0,.25);color:var(--text);text-decoration:none;margin:0}
.sc img{width:38px;height:52px;object-fit:cover;border-radius:7px;flex:none;background:#000}
.sc>span{display:flex;flex-direction:column;gap:3px;min-width:0}.sc small a{color:var(--text-2)}.sc__go{flex-direction:row!important;flex-wrap:wrap;gap:6px!important}.sc b{font-size:12.5px;line-height:1.3;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.sc small{font-size:11.5px;color:var(--dim)}
.sc--mc{border-color:rgba(127,212,155,.3)}.sc--app{border-color:rgba(var(--gold-rgb),.35)}.sc--programme,.sc--publie{border-color:rgba(127,212,155,.35)}
.sc--empty{flex-direction:column;align-items:stretch;border-style:dashed;background:transparent}.sc--empty b{color:var(--dim)}
.film{padding:12px 0;border-top:1px solid var(--line)}.film:first-of-type{border-top:0;padding-top:0}.film__car{margin:0 0 6px}.film__k{margin:8px 0 4px;font-size:12px;font-weight:700;color:var(--gold-2);text-transform:uppercase;letter-spacing:.05em}
.film__shots{margin:0;padding-left:18px;line-height:1.5}.film__shots li{margin:0 0 4px}
.rushs{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:10px}.rush{display:flex;flex-direction:column;gap:4px;color:var(--text);text-decoration:none;min-width:0}
.rush img,.rush__ico{width:100%;aspect-ratio:9/16;max-height:190px;object-fit:cover;border-radius:12px;background:rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center}.rush small{font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ideas{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:14px}.ideas .card{margin:0}
.idea__k{margin:0 0 4px;font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--gold-2)}.idea h2{margin:0 0 8px}
.idea__hook{margin:0 0 10px;padding:10px 12px;border-radius:12px;background:rgba(var(--gold-rgb),.08);border-left:3px solid rgba(var(--gold-rgb),.6);font-weight:600}
.idea__beats{margin:0 0 10px;padding-left:20px;line-height:1.5}.idea__beats li{margin:0 0 4px}.idea__s{margin:0 0 10px;font-size:13px;color:var(--text-2)}
.idea__cap{margin:0 0 12px}.idea__cap summary{cursor:pointer;font-weight:600;color:var(--text-2)}.idea__cap p{font-size:13px;line-height:1.5;color:var(--text-2)}
.idea__plan{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.idea__plan input,.idea__plan select{width:auto;flex:1 1 130px;margin:0}
.trends__f{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;margin:14px 0 0}.trends__f p{margin:0;padding:10px 12px;border-radius:12px;background:rgba(0,0,0,.25);border:1px solid var(--line)}.trends__f b{display:block;font-size:13.5px}.trends__f span{font-size:12.5px;color:var(--dim)}
.soc__slots{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.soc__s{display:flex;flex-direction:column;gap:4px;padding:10px 12px;border-radius:14px;border:1px dashed rgba(255,255,255,.2);color:var(--text);text-decoration:none;min-width:0}
.soc__s small{font-size:11.5px;color:var(--dim)}.soc__s b{font-size:13px;line-height:1.3;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.soc__s:not(.soc__s--mc):not(.soc__s--pub):not(.soc__s--app) b{color:var(--dim);font-weight:600}
.soc__s--mc{border:1px solid rgba(127,212,155,.45);background:rgba(127,212,155,.07)}.soc__s--pub{border:1px solid rgba(127,212,155,.25);opacity:.75}.soc__s--app{border:1px solid rgba(var(--gold-rgb),.45);background:rgba(var(--gold-rgb),.06)}
.eyebtn{display:grid;place-items:center;width:42px;height:42px;flex:none;border-radius:50%;border:1px solid var(--line-2);background:transparent;color:var(--text);padding:0;margin-left:auto;cursor:pointer}.eyebtn .ico{width:19px;height:19px}.eyebtn+.topsearch{margin-left:0}
.eyebtn .ico+.ico,.eyebtn .eyebtn__on{display:none}.discret .eyebtn .ico:first-child,.discret .eyebtn .eyebtn__off{display:none}.discret .eyebtn .ico+.ico,.discret .eyebtn .eyebtn__on{display:inline}
.discret .eyebtn{border-color:rgba(var(--gold-rgb),.6);background:rgba(var(--gold-rgb),.14);color:var(--gold-2)}
.eyebtn--wide{width:100%;height:auto;margin:0 0 10px;display:flex;align-items:center;gap:10px;padding:11px 14px;border-radius:14px;font:inherit;font-size:14px;font-weight:600;color:var(--text);background:rgba(0,0,0,.3);text-align:left}.eyebtn--wide:hover{border-color:rgba(var(--gold-rgb),.45)}.eyebtn--wide .ico{width:18px;height:18px;flex:none}
.scr__head .eyebtn{margin:0}
.discret #objectif input[name=objectif],.discret #chiffres input:not([type=radio]),.discret #chiffres input::placeholder{color:transparent}
@media (max-width:700px){.goalform .btn{margin-top:12px}}
.discret .m{-webkit-user-select:none;user-select:none;letter-spacing:.08em;white-space:nowrap}
button>.m,.btn>.m,a.btn>.m{display:contents}
html.discret:not(.discret-ok) main{visibility:hidden;animation:discretShow 0s 1.5s forwards}@keyframes discretShow{to{visibility:visible}}
.offerbox{margin:6px 0 16px;padding:14px 16px 4px;border:1px solid rgba(var(--gold-rgb),.35);border-radius:16px;background:rgba(var(--gold-rgb),.05)}.offerbox legend{display:flex;align-items:center;gap:8px;padding:0 6px;font-weight:700;color:var(--gold-2)}.offerbox legend .ico{width:16px;height:16px}
.offercard__ok{display:flex;gap:8px;align-items:flex-start;margin:0 0 10px;color:var(--text)}.offercard__ok .ico{flex:none;width:18px;height:18px;color:var(--ok);margin-top:2px}.offercard details summary{cursor:pointer;margin:4px 0 10px}.offercard form+form{margin-top:10px}
/* (the next stage is no longer shown in gold: only the stage the car is at, 26 November 2026) */
.scr__over{color:var(--amber);font-weight:650}.bar.is-over i{background:linear-gradient(90deg,var(--amber),#ffcf9a)!important}
.quickpay{margin-top:12px}.quickpay>summary{list-style:none;cursor:pointer}.quickpay>summary::-webkit-details-marker{display:none}.quickpay[open]>summary{display:none}
.quickpay__f{padding:14px;border-radius:16px;border:1px solid rgba(var(--gold-rgb),.45);background:rgba(var(--gold-rgb),.06)}.quickpay__how{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:0 0 10px}.quickpay__how button{min-height:52px;font-size:15px}
.now__act{margin-top:12px}.now__act .stages{margin:0}
.xrow[data-xhidden]{display:none}[data-addrow]{margin:2px 0 4px}
html.js #rdv:has(select[name=pb_film] option[value=""]:checked) .pbcolor{visibility:hidden}
html.js #rdv:not(:has(select[name=vt_vehicule] option[value=tesla]:checked)) .rwrow,html.js #rdv:has(select[name=vt_formule] option[value=""]:checked) .rwrow,html.js #rdv:has(select[name=vt_formule] option[value=front]:checked) .rwrow,html.js #rdv:has(select[name=vt_formule] option[value=front-quarters]:checked) .rwrow{display:none}
#rdv-client.is-picked .kindbox,#rdv-client.is-picked>.row{display:none}.picked-client__edit{margin-top:10px}
.rdvbar{display:none}
@media (max-width:1000px){html.js .rdvbar{position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:30;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 10px 10px 18px;border-radius:20px;background:rgba(12,13,16,.92);border:1px solid rgba(var(--gold-rgb),.35);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);box-shadow:0 18px 40px -18px rgba(0,0,0,.9)}.rdvbar span{display:flex;flex-direction:column;line-height:1.15}.rdvbar small{font-size:11px;color:var(--dim)}.rdvbar b{font-size:19px;color:var(--gold-2)}.rdvbar button{min-height:46px}#rdv{padding-bottom:80px}}
.qhead__call{display:none!important;margin-left:auto}
.idea__more>summary{cursor:pointer;font-weight:600;color:var(--gold-2);margin:0 0 4px}.idea__more[open]>summary{margin-bottom:12px}
td a[href^="tel:"]{white-space:nowrap}
.rdvacts{margin:-6px 0 18px}
.only-s{display:none}@media (max-width:640px){.only-s{display:block}td>a>b{white-space:nowrap}}
.addbox{margin-top:14px}.addbox>summary{list-style:none;cursor:pointer}.addbox>summary::-webkit-details-marker{display:none}.addbox[open]>summary{margin-bottom:14px}
.mailprev__btn--ghost{background:transparent!important;border:1px solid #e9cd82;color:#e9cd82!important}
.mailprev__btn--slot{display:block!important;border-radius:12px!important;text-align:left}.mailprev__lbl{margin:16px 0 8px!important;font-size:12px;font-weight:700;letter-spacing:.14em;color:#9a7a2c;text-transform:uppercase}
.dslots__list{transition:opacity .2s}.dslots__list.is-busy{opacity:.5}.sldays{display:grid;gap:0;margin:0 0 10px}.slday{display:grid;grid-template-columns:104px minmax(0,1fr);gap:10px;align-items:start;padding:9px 0;border-top:1px solid var(--line)}.slday:first-child{border-top:0}.slday__d{font-weight:700;font-size:14px;padding-top:7px}.slday__t{display:flex;flex-wrap:wrap;gap:6px}
.slchip{position:relative;display:inline-flex;cursor:pointer;margin:0}.slchip input{position:absolute;opacity:0;width:1px;height:1px;margin:0}.slchip span{display:inline-block;padding:7px 12px;border:1px solid var(--line-2);border-radius:999px;font-size:14px;line-height:1.2;font-variant-numeric:tabular-nums;transition:background .15s,border-color .15s,color .15s}.slchip:hover span{border-color:var(--gold)}.slchip input:checked+span{background:var(--gold);border-color:var(--gold);color:#0b0c0f;font-weight:700}.slchip input:focus-visible+span{outline:2px solid var(--gold);outline-offset:2px}
@media (max-width:560px){.pris td:last-child{grid-column:2;grid-row:1}.appts thead{display:none}.appts tr{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:12px;row-gap:3px;padding:12px 2px;border-bottom:1px solid var(--line)}.appts td{display:block;padding:0;border:0;min-width:0}.appts td:first-child{grid-column:1;grid-row:1}.appts td:first-child small{display:inline;margin-left:6px}.appts td:first-child b{display:inline}.appts td.n{grid-column:2;grid-row:1/span 2;text-align:right;white-space:nowrap}.appts td.n small{white-space:normal;max-width:9.5em;margin-left:auto}.appts td:nth-child(2){grid-column:1;grid-row:2}.appts td.hide-s{display:none}}
.qpath h2{margin-bottom:12px}.qpath__grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.qpath__opt{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:12px;row-gap:3px;align-items:start;padding:14px;border:1px solid var(--line-2);border-radius:16px;text-decoration:none;color:inherit;transition:border-color .2s,background-color .2s,transform .18s var(--ease)}.qpath__opt:hover{border-color:var(--gold)}.qpath__opt:active{transform:scale(.98)}.qpath__opt b{font-size:16px;grid-column:2}.qpath__opt>span:last-child{grid-column:2;color:var(--dim);font-size:13px;line-height:1.4}.qpath__ico{grid-row:1/3;display:grid;place-items:center;width:40px;height:40px;border-radius:12px;background:rgba(var(--gold-rgb),.12);color:var(--gold)}.qpath__ico .ico{width:20px;height:20px}.qpath__opt--main{border-color:rgba(var(--gold-rgb),.55);background:rgba(var(--gold-rgb),.07)}@media (max-width:560px){.qpath__grid{grid-template-columns:1fr}.qpath__opt{padding:12px}.qpath__ico{width:36px;height:36px}}
.askfor{border:0;padding:0;margin:4px 0 12px;display:flex;flex-wrap:wrap;gap:6px}.askfor legend{padding:0;margin:0 0 8px;font-size:13px;color:var(--dim);width:100%}.askfor__c{position:relative;display:inline-flex;cursor:pointer;margin:0}.askfor__c input{position:absolute;opacity:0;width:1px;height:1px;margin:0}.askfor__c span{display:inline-block;padding:7px 12px;border:1px solid var(--line-2);border-radius:999px;font-size:14px;line-height:1.2;transition:background .15s,border-color .15s,color .15s}.askfor__c input:checked+span{background:var(--gold);border-color:var(--gold);color:#0b0c0f;font-weight:700}.askfor__c input:focus-visible+span{outline:2px solid var(--gold);outline-offset:2px}
.dslots.is-off .sldays,.dslots.is-off [data-slmorebtn]{opacity:.35;pointer-events:none}.dslots.is-closed .dslots__more,.dslots.is-off .dslots__more{display:none}.dslots.is-off [data-dslotson]{pointer-events:none}.dslots__st{margin:6px 0 0}.dslots__off{margin:10px 0 0}
@media (max-width:520px){.slday{grid-template-columns:1fr;gap:6px}.slday__d{padding-top:0}}
/* the office screen (« Tableau de bord »): the day at a glance, one page without scrolling on a computer */
.scr__car--solo{grid-column:1/-1}.scr__main>.card,.scr__side>.card{margin:0}.scr__side .scr__todo .todo__i{padding:6px 8px}
.scr__todo{flex:1;min-height:0}.scr__docs{margin-top:10px}.scr__docs .btn{flex:1}
.todo{list-style:none;margin:0;padding:0;display:grid;gap:6px}.todo__i{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:12px;background:rgba(0,0,0,.25);border-left:4px solid var(--violet)}
.todo__i--commande{border-left-color:#f3d25a}.todo__i--depot{border-left-color:var(--amber)}.todo__i span{flex:1;min-width:0}.todo__i.is-done span{text-decoration:line-through;color:var(--dim)}
.todo__t{flex:1;min-width:0;color:inherit;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.todo__t:hover{text-decoration:underline}.todo__i.is-done .todo__t{text-decoration:line-through;color:var(--dim)}
.notepop{display:none;position:fixed;inset:0;z-index:80;align-items:center;justify-content:center;padding:16px}.notepop:target{display:flex}.notepop__bg{position:absolute;inset:0;background:rgba(0,0,0,.62);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}.notepop__card{position:relative;width:100%;max-width:480px;max-height:calc(100vh - 32px);overflow:auto;margin:0;border-left:5px solid var(--violet)}.notepop__card--commande{border-left-color:#f3d25a}.notepop__card--hour{border-left-color:var(--gold)}.notepop__card--hour>.btn{width:100%;justify-content:center}
.tl__slot{position:absolute;left:0;right:0;z-index:0;border-radius:8px}.tl__slot:hover,.tl__slot:focus-visible{background:rgba(var(--gold-rgb),.07);outline:1px dashed rgba(var(--gold-rgb),.35);outline-offset:-1px}.tl__slot:hover::after{content:"+";position:absolute;right:10px;top:50%;transform:translateY(-50%);color:var(--gold);font-weight:700}.tl__empty{pointer-events:none}.notepop__card--depot{border-left-color:var(--amber)}
.notepop__k{display:flex;align-items:center;gap:10px;margin:0 0 10px;font-size:13px;font-weight:600;color:var(--text-2)}.notepop__k span{flex:1}.notepop__x{font-size:26px;line-height:1;color:var(--text-2);text-decoration:none;padding:0 4px}.notepop__t{margin:0 0 16px;font-size:20px;line-height:1.45;font-weight:600;white-space:pre-wrap;overflow-wrap:anywhere}.notepop .btns form{margin:0}.notepop__edit{margin-top:14px}.notepop__edit>summary{cursor:pointer;font-weight:600;font-size:14px;color:var(--text-2);padding:4px 0}.notepop__edit textarea{min-height:90px}
.secu{list-style:none;margin:0;padding:0;display:grid;gap:8px}.secu__d,.secu__e{display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--line)}.secu li:last-child{border-bottom:0}.secu__d>div,.secu__e>div{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.secu .dim{font-size:13px;overflow-wrap:anywhere}.secu form{margin:0}.secu__e>i{flex:none;width:10px;height:10px;border-radius:50%;background:var(--c)}
.qrel{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:-4px 0 6px;padding:10px 12px;border-radius:14px;border:1px dashed rgba(255,176,103,.45);background:rgba(255,176,103,.06)}.qrel>span{flex:1 1 auto;font-size:13px;font-weight:600;color:var(--amber);display:inline-flex;align-items:center;gap:6px}.qrel form{margin:0}.relbox .qrel{margin:0;background:transparent}
.thumb__g{position:absolute;left:4px;bottom:4px;display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:999px;background:rgba(0,0,0,.65);font-size:11.5px;font-weight:700;color:var(--ok)}.thumb__g .ico{width:13px;height:13px}.thumb form.thumb__gf{right:auto;top:auto;left:4px;bottom:4px}.thumb .thumb__gb{min-height:0!important;padding:4px 9px!important;font-size:12px!important;background:var(--gold)!important;color:#0b0c0f!important}
.instant{border-color:rgba(255,176,103,.35)}.instant__big{font-size:22px;color:var(--gold)}
.qrel-next{display:flex;align-items:center;gap:6px;margin:-4px 0 8px;padding:0 6px;font-size:12.5px;color:var(--dim)}.qrel-next .ico{width:14px;height:14px;flex:none}
.todo__i form{margin:0;display:flex}.todo__tick{width:26px;height:26px;min-height:0!important;padding:0!important;border-radius:8px;background:transparent;border:1.5px solid var(--line-2);color:var(--ok);font-weight:800;box-shadow:none}.todo__x{min-height:0!important;padding:0 6px!important;background:transparent;color:var(--dim);box-shadow:none;font-size:18px}
.notef{display:grid;gap:10px;padding:14px;margin-top:8px;border-radius:16px;border:1px solid var(--line-2);background:rgba(12,13,16,.96);min-width:300px}.scr__add{position:relative}.scr__add[open]>.notef{position:absolute;right:0;top:100%;z-index:30;width:340px}
.notef__k{text-align:center}.notef__k--note{border-color:rgba(199,168,255,.45)!important}.notef__k--commande{border-color:rgba(243,210,90,.5)!important}.notef__k--depot{border-color:rgba(255,176,103,.5)!important}
.mini{list-style:none;margin:0;padding:0;display:grid;gap:6px}.mini__i{display:flex;flex-direction:column;gap:1px;padding:6px 0;border-bottom:1px solid var(--line)}.mini__i:last-child{border-bottom:0}.mini__i b{font-size:14px}.mini__i span{font-size:13px;color:var(--dim)}.mini__i a{color:var(--text);text-decoration:none}
.mini__i--note b{color:var(--violet)}.mini__i--commande b{color:#f3d25a}.mini__i--depot b{color:var(--amber)}
.tl__b{min-height:26px;box-sizing:border-box}.tl__b b,.tl__b small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tl__b--note{background:rgba(199,168,255,.14);border-color:rgba(199,168,255,.55)}.tl__b--commande{background:rgba(243,210,90,.14);border-color:rgba(243,210,90,.55)}.tl__b--depot{background:rgba(255,176,103,.14);border-color:rgba(255,176,103,.55)}.tl__b--agenda{background:rgba(255,255,255,.06);border-color:var(--line-2)}
.legend--mini{display:inline-flex;gap:10px;margin-left:auto;font-size:11.5px;font-weight:500}.kind--note i{background:var(--violet)}.kind--commande i{background:#f3d25a}.kind--depot i{background:var(--amber)}
@media (min-width:1001px){body[data-screen] main{height:100vh;box-sizing:border-box;display:flex;flex-direction:column;padding:18px 22px 18px}body[data-screen] .scr{flex:1;min-height:0;display:flex;flex-direction:column}body[data-screen] .scr__head{margin:0 0 14px}body[data-screen] .scr__clock{font-size:clamp(44px,5vw,78px)}
body[data-screen] .scr__car--solo{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);column-gap:26px;align-content:start}body[data-screen] .scr__car--solo>*{grid-column:1}body[data-screen] .scr__car--solo>.scr__acts{grid-column:2;grid-row:1/span 9;align-self:center}body[data-screen] .scr__car--solo .scr__who{font-size:clamp(26px,2.4vw,36px)}body[data-screen] .scr__acts .stages{margin-top:0}
body[data-screen] .scr__grid{flex:1;min-height:0}body[data-screen] .scr__main{min-height:0;grid-template-rows:auto minmax(0,1fr)}body[data-screen] .scr__tlcard{min-height:0}body[data-screen] .scr__side{min-height:0;overflow:auto;gap:14px}
body[data-screen] .scr__tlcard{display:flex;flex-direction:column}body[data-screen] .card{padding:16px 18px}body[data-screen] .card h2{margin-bottom:8px}body[data-screen] .scr__wait{padding:6px 0}body[data-screen] .scr__wait b{font-size:24px}body[data-screen] .scr__big{font-size:28px}body[data-screen] .scr__tlcard .tl{flex:1;height:auto;min-height:0}body[data-screen] .msg{margin:0 0 10px}}
@media (max-width:1000px){.scr__add[open]>.notef{position:static;width:auto}.legend--mini{display:none}}
.dacompte{margin-top:14px;align-items:end}.dacompte__res{display:flex;flex-direction:column;gap:2px;padding:0 0 16px}.dacompte__res span{font-size:12px;color:var(--dim)}.dacompte__res b{font-size:18px;color:var(--gold-2)}.dacompte__res small{font-size:12px;color:var(--dim)}
.seg--6{grid-template-columns:repeat(6,minmax(0,1fr))}.seg--6 span{padding:10px 8px;text-align:center}.seg--6 b{font-size:12.5px}
@media (max-width:760px){.soc__slots{grid-template-columns:minmax(0,1fr);gap:6px}.soc__s{flex-direction:row;align-items:baseline;gap:10px}.soc__s small{flex:none;width:92px}.sstrip{grid-template-columns:repeat(7,minmax(0,1fr))}.sday{grid-template-columns:minmax(0,1fr)}.sday__d{flex-direction:row;align-items:baseline;gap:10px;flex-wrap:wrap}.seg--6{grid-template-columns:repeat(3,minmax(0,1fr))}.ideas{grid-template-columns:minmax(0,1fr)}}
@media (max-width:640px){.xhead{display:none}.xrow{grid-template-columns:repeat(2,minmax(0,1fr));padding-bottom:8px;border-bottom:1px solid var(--line);margin-bottom:8px}.xrow [name=x_preset],.xrow [name=x_label]{grid-column:1/3}.seg{grid-template-columns:minmax(0,1fr)}.seg--2,.seg--4{grid-template-columns:repeat(2,minmax(0,1fr))}.seg--3{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.seg--2 span,.seg--4 span{padding:10px 12px}.seg--3 span{padding:10px 8px}.seg--3 b{font-size:13px}.seg--3 small{font-size:11px}.days{grid-auto-columns:76px;margin:0 -17px;padding:2px 17px 8px}}

/* ---------------------------------------------------------------- toasts */
.toasts{position:fixed;right:22px;bottom:22px;z-index:60;display:grid;gap:10px;width:min(380px,calc(100vw - 32px))}
.toast{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;align-items:center;padding:14px 16px;border-radius:18px;text-decoration:none;color:var(--text);background:rgba(18,19,24,.94);border:1px solid color-mix(in srgb,var(--c,var(--gold)) 45%,transparent);box-shadow:0 24px 60px -18px rgba(0,0,0,.95),0 0 30px -12px var(--c,var(--gold));-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);animation:toast-in .5s var(--ease)}
.toast i{grid-row:span 2;width:10px;height:10px;border-radius:50%;background:var(--c,var(--gold));box-shadow:0 0 12px var(--c,var(--gold))}
.toast b{font-size:14px}.toast span{grid-column:2;color:var(--text-2);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.toast.is-out{opacity:0;transform:translateY(8px);transition:opacity .5s,transform .5s}
.prog{list-style:none;margin:0;padding:0}.prog li+li{border-top:1px solid var(--line)}.prog a{display:grid;grid-template-columns:minmax(0,170px) minmax(0,1fr);gap:2px 16px;align-items:baseline;padding:11px 0;color:var(--text);text-decoration:none}.prog time{color:var(--gold);font-weight:700;font-size:14px;white-space:nowrap}.prog span{min-width:0}.prog small{grid-column:2;color:var(--dim);font-size:13px}
@media (max-width:640px){.prog a{grid-template-columns:minmax(0,1fr)}.prog small{grid-column:1}}
.sheet{position:fixed;inset:0;z-index:1000;display:flex;flex-direction:column;background:#0b0c0f;animation:toast-in .3s var(--ease)}.sheet__bar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:calc(10px + env(safe-area-inset-top)) 16px 10px;border-bottom:1px solid var(--line)}.sheet__bar b{font-size:14px;color:var(--text-2)}.sheet__frame{flex:1;width:100%;border:0;background:#f4f2ee}.has-sheet,.has-sheet body{overflow:hidden}.is-busy,.is-busy *{cursor:progress}
.invrow{padding:12px 0;border-top:1px solid var(--line)}.invrow__top{display:grid;grid-template-columns:minmax(0,1fr) 76px 130px;gap:10px}.invrow textarea{min-height:44px;margin-top:6px}.invtot{margin:8px 0 0;font-size:22px;font-weight:800;color:var(--gold)}
@media (max-width:640px){.invrow__top{grid-template-columns:minmax(0,1fr) 64px 110px}}
.toast--note{pointer-events:none}.toast--note span{white-space:normal}
tr.is-leaving{opacity:.25;pointer-events:none;transition:opacity .2s}
@keyframes toast-in{from{opacity:0;transform:translateY(16px) scale(.97)}}
.fresh{position:fixed;left:50%;top:18px;z-index:55;transform:translateX(-50%);padding:9px 16px;font-size:13px}

/* ---------------------------------------------------------------- sign-in */
.login{max-width:430px;margin:12vh auto 0;padding:0 16px}
.login__card{text-align:center;padding:34px 26px}
.login__logo{width:min(260px,70%);height:auto;margin:0 auto 12px;display:block}
.login form{text-align:left}.login .lead{text-align:center;margin-left:auto;margin-right:auto}

@media (max-width:1100px){.pipe{grid-template-columns:repeat(3,minmax(0,1fr))}.hero,.two{grid-template-columns:minmax(0,1fr)}}
@media (max-width:900px){.dgrid{grid-template-columns:minmax(0,1fr)}.qhead__call{display:inline-flex!important}
  .week{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;margin:0 -22px;padding:0 22px 4px;scrollbar-width:none}.week::-webkit-scrollbar{display:none}.day{flex:0 0 46%;scroll-snap-align:start}}
.hide-l{display:none}
@media (max-width:640px){.row,.row3{grid-template-columns:minmax(0,1fr)}.hide-s{display:none}.hide-l{display:block}th,td{padding:10px 6px}.card{padding:17px;border-radius:20px}
  .q{grid-template-columns:minmax(0,1fr);padding:14px 14px 14px 18px}.q__n{display:none}.q__last{grid-column:1/-1}.q__side{justify-content:flex-start;text-align:left;max-width:none;margin-top:6px}.q__side small{flex-basis:auto}
  .chips--scroll{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-left:-16px;margin-right:-16px;padding:0 16px 2px}.chips--scroll::-webkit-scrollbar{display:none}.chips--scroll a{flex:none}.b{max-width:94%}
  .pipe{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;margin:0 -16px 18px;padding:2px 16px 6px;scrollbar-width:none}.pipe::-webkit-scrollbar{display:none}.st{flex:0 0 42%;scroll-snap-align:start}
  .week{margin:0 -17px;padding:0 17px 4px}.day{flex:0 0 64%}
  .toasts{left:16px;right:16px;bottom:calc(92px + env(safe-area-inset-bottom));width:auto}}
/* no blur behind the panels (26 November 2026): each one blurred the moving garage again at every
   frame of a scroll, 15 frames a second on a computer; a denser smoked glass instead, on every
   screen. Only the frame keeps a blur (the top bar and the dock of a phone, the menus, the toasts) */
:root{--glass:rgba(15,16,20,.82)}.b--in{background:rgba(28,29,35,.94)}
@media (max-width:1000px){:root{--glass:rgba(15,16,20,.86)}}
@media (prefers-reduced-motion:reduce){*,::before,::after{animation:none!important;transition:none!important}}

.pushbox{display:grid;gap:18px;grid-template-columns:minmax(0,1fr)}
@media (min-width:860px){.pushbox{grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);align-items:start}}
.pushprev{position:relative;border-radius:30px;padding:56px 14px 22px;min-height:250px;background:radial-gradient(120% 80% at 20% 0%,#3a3f55 0%,#16181f 55%,#0b0c10 100%);border:1px solid rgba(255,255,255,.08);overflow:hidden;box-shadow:0 30px 60px -30px rgba(0,0,0,.6)}
.pushprev__time{position:absolute;top:14px;left:0;right:0;text-align:center;color:rgba(255,255,255,.9);font:300 38px/1 var(--font,system-ui);letter-spacing:-.02em}
.pushprev__n{margin-top:40px;display:grid;grid-template-columns:38px minmax(0,1fr);gap:10px;padding:12px;border-radius:20px;background:rgba(245,245,247,.16);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);color:#fff;animation:pushIn .6s cubic-bezier(.2,.8,.2,1) both}
.pushprev__n img{width:38px;height:38px;border-radius:9px}
.pushprev__n b{display:flex;justify-content:space-between;gap:8px;font-size:13.5px}
.pushprev__n b small{font-weight:400;opacity:.6;font-size:12px}
.pushprev__n p{margin:2px 0 0;font-size:13.5px;line-height:1.35;overflow-wrap:anywhere}
.pushprev__n p:first-of-type{font-weight:600}
@keyframes pushIn{from{transform:translateY(-16px) scale(.96);opacity:0}}
.pushtpls{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}
.pushauto label{align-items:flex-start}
.pushauto small{display:block;color:var(--dim);font-size:12.5px;margin-top:2px}

/* ---------------------------------------------------------------- « Ma société » (22 December 2026) */
/* (the rail holds one more place: on a low screen its places scroll, « Nouveau » stays in sight) */
.rail .nav{flex:0 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;margin:0 -16px;padding:0 16px;scrollbar-width:none}.rail .nav::-webkit-scrollbar{display:none}.rail__foot{flex:none}.has-marker .rail .nav::before{left:16px;right:16px}.has-marker .rail .nav::after{left:0}
@media (min-width:1001px) and (max-height:920px){.nav a{padding:6px 12px;font-size:14px}.nav__sep{margin:5px 8px}.rail .brand{padding-bottom:12px}.rail{padding-top:16px;padding-bottom:12px}}
/* (an amount hidden by « Masquer les chiffres » is a span of its own: it keeps its figure's look) */
.fig b span,.ca__big b span{color:inherit;font-size:inherit}.figs--eur{grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}.figs--eur .fig b{font-size:clamp(18px,1.7vw,22px);white-space:nowrap}
.ca__head{flex-wrap:wrap}.ca__head h2{flex-wrap:nowrap}.ca__head .btn{white-space:nowrap}
.soc .ca__head{margin-bottom:14px}
.ca__big--s{margin:16px 0 0}.ca__big--s b{font-size:20px;letter-spacing:-.01em}
details.more{margin:12px 0}details.more>summary{cursor:pointer;color:var(--gold-2);font-size:13.5px;font-weight:600;padding:6px 0}details.more[open]>summary{margin-bottom:12px}
form.inline{display:inline-flex;margin:0}
.tscroll{overflow-x:auto}td .warn{color:var(--amber)}td form.inline button{white-space:nowrap}
.yearnav{display:flex;align-items:center;gap:4px}.yearnav a{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;text-decoration:none;font-size:20px;color:var(--text-2)}.yearnav a:hover{background:rgba(255,255,255,.07)}.yearnav b{min-width:46px;text-align:center}
.setup{display:flex;gap:14px;align-items:center;padding:14px 18px;margin:0 0 18px;border-radius:18px;border:1px solid rgba(var(--gold-rgb),.4);background:rgba(var(--gold-rgb),.09);text-decoration:none;color:var(--text)}.setup .ico{color:var(--gold);width:24px;height:24px}.setup>span>b{display:block}.setup>span>span{color:var(--text-2);font-size:13.5px}

/* the dials: a car's dashboard */
.cockpit{overflow:hidden;background:radial-gradient(90% 120% at 50% 0,rgba(var(--gold-rgb),.09),transparent 60%),linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,.012)),var(--glass)}
.dials{display:grid;grid-template-columns:minmax(0,1.35fr) repeat(2,minmax(0,1fr));gap:10px clamp(10px,3vw,40px);align-items:end;max-width:900px;margin:10px auto 4px}
.dial{--on:var(--gold);display:block;text-align:center;color:inherit;text-decoration:none;border-radius:20px;min-width:0}
.dial svg{display:block;width:100%;height:auto;overflow:visible}
.dial path{fill:none;stroke-linecap:round}
.dial .dial__bg{stroke:rgba(255,255,255,.07);stroke-width:7}
.dial .dial__red{stroke:rgba(255,110,96,.42);stroke-width:7;stroke-linecap:butt}
.dial .dial__on{stroke:var(--on);stroke-width:7;filter:drop-shadow(0 0 7px color-mix(in srgb,var(--on) 60%,transparent));animation:dial-arc 1.5s var(--ease) both}
.dial .dial__t{stroke:rgba(255,255,255,.2);stroke-width:1.3}.dial .dial__t.is-main{stroke:rgba(255,255,255,.55);stroke-width:2}.dial .dial__t.is-red{stroke:#ff7a6c}
.dial .dial__n{transform-origin:100px 100px;animation:dial-needle 1.5s var(--ease) both}.dial .dial__n path{fill:#ff5b4a;filter:drop-shadow(0 0 5px rgba(255,91,74,.75))}
.dial__hub{fill:#15161b;stroke:rgba(255,255,255,.22);stroke-width:1.5}
.dial__r{display:block;margin-top:-20.5%}.dial__r>b{display:block;font-size:clamp(19px,2.3vw,27px);line-height:1.05;letter-spacing:-.03em;font-weight:700;white-space:nowrap}.dial__r>small{display:block;margin-top:3px;color:var(--dim);font-size:12px}
.dial--big .dial__r>b{font-size:clamp(30px,4.3vw,46px);color:var(--gold-2)}.dial--big .dial__r>small{font-size:13px}
.dial__s{display:block;margin-top:8px;font-size:12.5px;color:var(--text-2);line-height:1.35}
.dial--s{--on:var(--ok)}.dial--ok{--on:var(--blue)}.dial--soon,.dial--near{--on:var(--amber)}.dial--over,.dial--bad{--on:var(--err)}.dial--bad .dial__r>b,.dial--over .dial__r>b{color:var(--err)}
a.dial:hover .dial__r>small{color:var(--text)}
@keyframes dial-needle{from{transform:rotate(-120deg)}}@keyframes dial-arc{from{stroke-dasharray:0 100}}
.no-rise .dial .dial__n,.no-rise .dial .dial__on{animation:none}
.flow{display:flex;align-items:stretch;gap:10px;margin:18px 0 0}.flow>i{align-self:center;font-style:normal;color:var(--dim);font-size:18px}.flow>div{flex:1;min-width:0;padding:12px 14px;border-radius:14px;background:rgba(0,0,0,.28);border:1px solid var(--line)}.flow small{display:block;color:var(--dim);font-size:12px}.flow b{font-size:18px;white-space:nowrap}
.flow .flow__net{background:rgba(127,212,155,.09);border-color:rgba(127,212,155,.35)}.flow__net b{color:var(--ok)}.flow .flow__net.is-neg{background:rgba(255,138,122,.08);border-color:rgba(255,138,122,.35)}.flow__net.is-neg b{color:var(--err)}

/* what deserves a look */
.adv{list-style:none;margin:0;padding:0;display:grid;gap:8px}.adv a{display:flex;align-items:center;gap:14px;padding:12px 14px;border-radius:16px;border:1px solid var(--line);background:rgba(0,0,0,.24);text-decoration:none;color:var(--text);transition:border-color .2s,background .2s}.adv a:hover{border-color:var(--line-2);background:rgba(255,255,255,.04)}
.adv .ico{width:22px;height:22px;color:var(--ac,var(--gold))}.adv a>span{flex:1;min-width:0}.adv a>span>b{display:block}.adv a>span>span{display:block;color:var(--text-2);font-size:13.5px;margin-top:1px}.adv em{font-style:normal;font-size:13px;font-weight:650;color:var(--gold-2);white-space:nowrap}
.adv--warn{--ac:var(--amber)}.adv--err{--ac:var(--err)}.adv--ok{--ac:var(--ok)}.adv--info{--ac:var(--blue)}

/* month by month (the two colours checked for every sight: dataviz, dark) */
.k{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:7px;flex:none}.k--in,.mch__b--in{background:#c08a2e}.k--out,.mch__b--out{background:#5b8def}.k--next,.mch__b--next{background:repeating-linear-gradient(135deg,rgba(192,138,46,.75) 0 2px,rgba(192,138,46,.2) 2px 5px)}
.mch__k{display:flex;flex-wrap:wrap;gap:6px 18px;margin:-4px 0 18px;font-size:12.5px;color:var(--text-2)}.mch__k>span{display:inline-flex;align-items:center}
.mch{position:relative;height:250px;padding-left:66px}
.mch__grid{position:absolute;inset:0 0 24px 0}.mch__grid>span{position:absolute;left:66px;right:0;border-top:1px solid var(--line)}.mch__grid>span:first-child{border-color:var(--line-2)}.mch__grid em{position:absolute;right:calc(100% + 10px);top:-9px;font-style:normal;font-size:11.5px;color:var(--dim);white-space:nowrap}
.mch__cols{position:relative;display:grid;grid-template-columns:repeat(12,minmax(0,1fr));height:100%}
.mch__m{position:relative;display:flex;flex-direction:column;text-decoration:none;color:var(--dim);border-radius:10px;outline-offset:-2px}.mch__m:hover,.mch__m:focus-visible,.mch__m.is-on{background:rgba(255,255,255,.045);color:var(--text)}
.mch__bars{position:relative;flex:1}.mch__b{position:absolute;bottom:0;width:min(16px,34%);border-radius:4px 4px 0 0}.mch__b--in,.mch__b--next{right:calc(50% + 1px)}.mch__b--out{left:calc(50% + 1px)}
.mch__l{height:24px;display:block;text-align:center;font-size:12px;line-height:26px}.mch__l em{font-style:normal}.mch__m.is-now .mch__l{color:var(--gold-2);font-weight:700}
.mch__tip{position:absolute;z-index:6;bottom:calc(100% - 40px);left:50%;transform:translateX(-50%);display:none;min-width:200px;padding:10px 12px;border-radius:12px;background:#1b1c22;border:1px solid var(--line-2);box-shadow:0 18px 40px -16px #000;font-size:12.5px;color:var(--text);text-align:left;pointer-events:none}.mch__tip>b,.mch__tip>span{display:flex;gap:5px;align-items:center;white-space:nowrap;margin-top:3px}.mch__tip>b{margin:0 0 4px;font-size:13px}
.mch__m:hover .mch__tip,.mch__m:focus-visible .mch__tip,.mch__m.is-on .mch__tip{display:block}.mch__m:nth-child(-n+3) .mch__tip{left:0;transform:none}.mch__m:nth-child(n+10) .mch__tip{left:auto;right:0;transform:none}
.mch__t{margin-top:12px}.mch__t summary{cursor:pointer;color:var(--dim);font-size:13px}

/* bars on a line: what an hour brings, the weeks, the categories */
.hb{list-style:none;margin:0;padding:0;display:grid;gap:4px}.hb li>a,.hb li>span{display:grid;grid-template-columns:minmax(0,150px) minmax(0,1fr) minmax(62px,auto);gap:12px;align-items:center;padding:8px;border-radius:12px;text-decoration:none;color:var(--text);font-size:14px}.hb li>a:hover{background:rgba(255,255,255,.045)}
.hb__l{min-width:0;font-weight:600}.hb__l small{display:block;color:var(--dim);font-size:12px;font-weight:500}.hb__t{height:9px;border-radius:0 4px 4px 0;background:rgba(255,255,255,.06);overflow:hidden}.hb__t i{display:block;height:100%;min-width:2px;background:#c08a2e;border-radius:0 4px 4px 0}.hb__t i.is-ok{background:var(--ok)}.hb__t i.is-low{background:var(--amber)}.hb li b{text-align:right;white-space:nowrap}.hb li b small{color:var(--dim);font-weight:500}
.plan{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:0 0 12px}.plan>div{padding:12px 14px;border-radius:14px;background:rgba(0,0,0,.28);border:1px solid var(--line)}.plan b{display:block;font-size:20px;color:var(--gold-2)}.plan small{color:var(--dim);font-size:12.5px;line-height:1.35;display:block}
.goalform{margin-top:14px;align-items:end;grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto}.goalform input{margin:0}

/* the deadlines */
.echs{list-style:none;margin:0;padding:0}.ech{display:grid;grid-template-columns:50px minmax(0,1fr) auto;gap:4px 14px;align-items:center;padding:12px 0;border-bottom:1px solid var(--line)}.ech:last-child{border:0}.ech__d{display:grid;place-items:center;height:50px;border-radius:14px;background:rgba(0,0,0,.3);border:1px solid var(--line-2)}.ech__d b{font-size:18px;line-height:1}.ech__d small{font-size:10.5px;text-transform:uppercase;letter-spacing:.05em;color:var(--dim)}.ech__t{font-weight:650}.ech__t a{color:var(--text);text-decoration:none}.ech__t a:hover{color:var(--gold-2)}.ech__t small{display:block;font-weight:500;color:var(--dim);font-size:12.5px}.ech__n{grid-column:2/-1;grid-row:2;margin:0;color:var(--text-2);font-size:13px;max-width:70ch}.ech__f{display:flex;gap:6px;margin:0;grid-column:3;grid-row:1}
.ech--soon .ech__d{border-color:rgba(255,176,103,.6);background:rgba(255,176,103,.1)}.ech--soon .ech__t small{color:var(--amber)}.ech--late .ech__d{border-color:rgba(255,138,122,.6);background:rgba(255,138,122,.12)}.ech--late .ech__t small{color:var(--err)}

/* the URSSAF */
.declare{border-color:rgba(var(--gold-rgb),.4)}.declare h2{font-size:24px;margin:10px 0 2px}.declare__by{margin:0 0 14px;color:var(--text-2)}.declare__n{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:2px 12px;margin:0 0 10px;padding:14px 16px;border-radius:16px;background:rgba(var(--gold-rgb),.09);border:1px solid rgba(var(--gold-rgb),.3)}.declare__n small{grid-column:1/-1;color:var(--text-2);font-size:12.5px}.declare__n b{font-size:32px;letter-spacing:-.03em;color:var(--gold-2);line-height:1.1}
.declare--late{border-color:rgba(255,138,122,.5)}.declare--late .now__k{color:var(--err)}.declare--ok{border-color:rgba(127,212,155,.35)}.declare--ok .now__k{color:var(--ok)}.declare--ok .now__k i{background:var(--ok);box-shadow:0 0 12px var(--ok);animation:none}
.steps{margin:0;padding:0 0 0 20px;display:grid;gap:12px;color:var(--text-2);font-size:14px}.steps b{color:var(--text)}.steps .declare__n{margin:8px 0 0 -20px}.steps .declare__n b{font-size:26px;color:var(--gold-2)}.card>.plan+.msg+.steps,.dim+.steps{margin-top:16px}
.pays{list-style:none;margin:0 0 16px;padding:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.pays li{padding:10px 12px;border-radius:14px;background:rgba(0,0,0,.28);border:1px solid var(--line);min-width:0}.pays small{display:block;color:var(--dim);font-size:12px}.pays b{font-size:15px;white-space:nowrap}.pays em{display:block;font-style:normal;font-size:11px;color:var(--ok)}.pays .is-past{opacity:.5}.pays .is-next{border-color:rgba(var(--gold-rgb),.6);background:rgba(var(--gold-rgb),.1)}@media (max-width:640px){.pays{grid-template-columns:repeat(3,minmax(0,1fr))}}
.mens{list-style:none;margin:0 0 14px;padding:0}.mens li{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0 10px 12px;border-bottom:1px solid var(--line);border-left:3px solid var(--line-2)}.mens li:last-child{border-bottom:0}.mens b{display:block;font-size:16px;white-space:nowrap}.mens small{color:var(--text-2);font-size:12.5px}.mens form{margin:0}.mens .is-ok{border-left-color:var(--ok)}.mens .is-ok b{color:var(--ok)}.mens .is-next{border-left-color:var(--gold)}.mens .is-late{border-left-color:var(--err)}.mens .is-late small{color:var(--err)}.grant{margin:16px 0 0;padding:16px;border-radius:16px;border:1px solid var(--line-2);background:rgba(0,0,0,.24)}.grant h3{margin:0 0 4px;font-size:17px;text-transform:none;letter-spacing:0;color:var(--text)}
.seuils{list-style:none;margin:0;padding:0;display:grid;gap:20px}.seuil__h{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}.seuil__h>span{color:var(--text-2)}.seuil p{margin:6px 0 0;color:var(--dim);font-size:13px}.seuil__b{position:relative;height:12px;margin:8px 0 0;border-radius:6px;background:rgba(255,255,255,.07)}.seuil__b i{display:block;height:100%;border-radius:6px;background:var(--sc,var(--blue))}.seuil__b u{position:absolute;top:-4px;bottom:-4px;width:2px;background:var(--text)}.seuil__b em{position:absolute;top:50%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;border:2px solid var(--sc,var(--blue));background:#121318}
.seuil--soon,.seuil--near{--sc:var(--amber)}.seuil--over{--sc:var(--err)}.seuil--over p{color:var(--err)}.seuil--soon p,.seuil--near p{color:var(--amber)}

/* the expenses */
input.quick{font-size:20px;padding:16px 18px;border-radius:16px}.ticketread{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin:4px 0 12px}.ticketread .hint{margin:0;flex:1;min-width:200px}
.expsearch{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;margin:0 0 10px}.expsearch input{margin:0}
.exps{list-style:none;margin:0;padding:0}.exps a{display:flex;align-items:center;gap:14px;padding:12px 6px;border-bottom:1px solid var(--line);text-decoration:none;color:var(--text);border-radius:10px}.exps li:last-child a{border:0}.exps a:hover{background:rgba(255,255,255,.04)}.exps .ico{color:var(--gold)}.exps a>span:not(.tag){flex:1;min-width:0}.exps a>span>b,.exps a>span>.dim{display:block}.exp__n{white-space:nowrap}
.ticket{display:block;max-width:100%;max-height:560px;border-radius:14px;border:1px solid var(--line-2)}.recap li.is-off{opacity:.55}

/* the stock */
.stks{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:18px;margin:0 0 18px;align-items:start}.stks>.card{margin:0}.stk__h{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}.stk__h h2{margin:0}.stk>.dim{margin:2px 0 10px}.stk__n>b{font-size:34px;letter-spacing:-.03em;color:var(--gold-2);line-height:1}.stk__n>span{color:var(--text-2)}.stk__b{position:relative;height:10px;margin:10px 0 14px;border-radius:5px;background:rgba(255,255,255,.07)}.stk__b i{display:block;height:100%;border-radius:5px;background:var(--ok)}.stk__b u{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--text-2)}.stk--low{border-color:rgba(255,176,103,.45)}.stk--low .stk__b i{background:var(--amber)}.stk--low .stk__n>b{color:var(--amber)}.stk__f button{width:100%}

/* what a code takes off, as it is typed */
.osum{margin:2px 0 16px;font-size:13.5px;color:var(--ok)}.osum.is-bad{color:var(--err)}.composer .cardchips,.offercard .cardchips{display:flex;flex-wrap:wrap;gap:6px;margin:-6px 0 12px}

/* « Dernier jour » of a promotion: one e-mail to read, to send or to pass */
.lastday{position:relative}.lastday__enter{position:absolute;width:1px;height:1px;padding:0;margin:0;overflow:hidden;clip-path:inset(50%);border:0;opacity:0;pointer-events:none}.lastday .recap li>span:last-child{text-align:right;overflow-wrap:anywhere}.lastday .recap li>span:first-child{color:var(--dim);white-space:nowrap}.lastday .fold>summary .ico{width:18px;height:18px;vertical-align:-4px}.lastday__go{margin:16px 0}.lastday__mail{display:block;width:100%;height:900px;border:1px solid var(--line-2);border-radius:14px;background:#050608}

/* the clients to contact again */
.rels{list-style:none;margin:0;padding:0}.rel{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:8px 18px;align-items:center;padding:12px 0;border-bottom:1px solid var(--line)}.rel:last-child{border:0}.rel__w a{color:var(--text);text-decoration:none}.rel__w a:hover{color:var(--gold-2)}.rel__w small{display:block;color:var(--dim);font-size:12.5px}.rel__v{font-weight:650;text-align:right;white-space:nowrap}.rel__v small{display:block;color:var(--dim);font-weight:500;font-size:11.5px}.rel .btns{margin:0;flex-wrap:nowrap}

/* the day in a few full screens */
body:has(.brief) .rail,body:has(.brief) .top,body:has(.brief) .dock{display:none}body:has(.brief) .shell{grid-template-columns:minmax(0,1fr)}body:has(.brief) main{max-width:none;padding:0}
.brief{position:relative;height:100vh;height:100dvh;display:flex;flex-direction:column}.brief__top{position:absolute;z-index:2;left:0;right:0;top:0;padding:calc(14px + env(safe-area-inset-top)) clamp(16px,4vw,44px) 0}.brief__p{display:flex;gap:6px}.brief__p i{flex:1;height:3px;border-radius:2px;background:rgba(255,255,255,.18);transition:background .3s}.brief__p i.is-on{background:var(--gold)}.brief__a{display:flex;justify-content:flex-end;gap:8px;margin-top:14px}
.brief__v{flex:1;display:flex;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;outline:0}.brief__v::-webkit-scrollbar{display:none}
.brief__s{flex:0 0 100%;scroll-snap-align:start;scroll-snap-stop:always;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding:110px clamp(24px,10vw,160px) calc(60px + env(safe-area-inset-bottom));overflow-y:auto}.brief__k{margin:0;color:var(--gold);font-weight:700;letter-spacing:.02em;font-size:clamp(15px,1.6vw,20px)}.brief__s h1{font-size:clamp(40px,8vw,104px);letter-spacing:-.045em;line-height:1;margin:12px 0 22px;text-wrap:balance}.brief__h{font-size:clamp(16px,1.7vw,22px);color:var(--text-2);max-width:60ch;margin:0 0 26px;width:100%}.brief__h p{margin:0}
.brl{list-style:none;margin:0;padding:0}.brl li{display:grid;grid-template-columns:minmax(84px,auto) minmax(0,1fr);gap:16px;padding:12px 0;border-bottom:1px solid var(--line-2)}.brl li>b{color:var(--gold-2);white-space:nowrap}.brl li>span{color:var(--text)}.brl small{display:block;color:var(--dim);font-size:.8em}
@media (max-width:760px){.dials{grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 14px;align-items:start}.dial--big{grid-column:1/-1;max-width:330px;width:100%;margin:0 auto}.dial--big .dial__r>b{font-size:42px}.dial__r>b{font-size:19px}
  .flow{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.flow>i{display:none}.flow>div{padding:10px 12px}.flow b{font-size:17px}
  .adv a{flex-wrap:wrap;align-items:flex-start}.adv em{flex-basis:100%;padding-left:36px}
  .mch{height:220px;padding-left:46px}.mch__grid>span{left:46px}.mch__grid em{right:calc(100% + 6px);font-size:10.5px}.mch__l em{display:none}.mch__b{width:36%}
  .hb li>a,.hb li>span{grid-template-columns:minmax(0,1fr) auto;gap:6px 12px}.hb__t{grid-row:2;grid-column:1/-1}
  .goalform{grid-template-columns:repeat(2,minmax(0,1fr))}.goalform__b{grid-column:1/-1}.goalform__b button{width:100%}
  .rel{grid-template-columns:minmax(0,1fr) auto}.rel .btns{grid-column:1/-1}.ech{grid-template-columns:50px minmax(0,1fr)}.ech__f{grid-column:2;grid-row:3;margin-top:6px}.exps a{gap:10px}}
`;

export const JS = String.raw`(function () {
  'use strict';
  var d = document, w = window;
  d.documentElement.classList.add('js');
  var reduce = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var idle = function (fn) { return 'requestIdleCallback' in w ? w.requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 200); };

  // ------------------------------------------------------------ a page set up: the first one, then
  // each page brought without reloading (« pages without reloading », below). onPage(fn): what a
  // page needs (its forms, its pads…), looked for again in each new page; every(fn, ms): a clock
  // of the page, stopped when the page leaves
  var PAGE = [], clocks = [];
  function onPage(fn) { PAGE.push(fn); }
  // a price agreed and its code (« Prix convenu, code promo, créneau en ligne »): what the client
  // pays, worked out as it is typed; a code touched fills the field; the button « J'accepte »,
  // which the code needs, ticked with it; a code refused holds the message back
  onPage(function () {
    Array.prototype.forEach.call(d.querySelectorAll('[data-ocodein]'), function (inp) {
      var form = inp.form, out = form.querySelector('[data-osum]'), t, seq = 0, bad = false;
      if (!out) return;
      var val = function (n) { var x = form.querySelector('[name=' + n + ']'); return x ? x.value : ''; };
      var say = function (text, wrong) {
        out.textContent = text || '';
        out.hidden = !text;
        out.classList.toggle('is-bad', !!wrong);
        bad = !!wrong;
        inp.setAttribute('aria-invalid', bad ? 'true' : 'false');
      };
      var chips = function () {
        var c = inp.value.trim().toUpperCase();
        Array.prototype.forEach.call(form.querySelectorAll('[data-ocode]'), function (x) {
          x.classList.toggle('is-on', x.getAttribute('data-ocode') === c);
          x.setAttribute('aria-pressed', x.getAttribute('data-ocode') === c ? 'true' : 'false');
        });
      };
      var check = function (wait) {
        clearTimeout(t);
        chips();
        var n = ++seq;
        if (!inp.value.trim()) return say('');
        t = setTimeout(function () {
          var q = 'c=' + encodeURIComponent(inp.value) + '&montant=' + encodeURIComponent(val('montant')) + '&label=' + encodeURIComponent(val('offre_label') || val('prestation')) + '&acompte=' + encodeURIComponent(val('offre_acompte') || val('acompte'));
          fetch(inp.getAttribute('data-ocodein') + '?' + q, { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) {
            if (n === seq) say(j.text, !j.ok);
          }).catch(function () { if (n === seq) say(''); });
        }, wait);
      };
      form.addEventListener('input', function (e) {
        if (!/^(montant|offre_code|code|offre_label|prestation|offre_acompte|acompte)$/.test(e.target.name || '')) return;
        if (e.target === inp && inp.value.trim()) {
          var yes = form.querySelector('[name=accepter]');
          if (yes && !yes.checked) yes.checked = true;
        }
        check(350);
      });
      form.addEventListener('click', function (e) {
        var k = e.target.closest && e.target.closest('[data-ocode]');
        if (!k) return;
        inp.value = k.classList.contains('is-on') ? '' : k.getAttribute('data-ocode');
        inp.dispatchEvent(new Event('input', { bubbles: true }));
      });
      form.addEventListener('submit', function (e) {
        if (!bad || !inp.value.trim() || (e.submitter && e.submitter.hasAttribute('formaction'))) return;
        e.preventDefault();
        inp.focus();
        inp.scrollIntoView({ block: 'center' });
      });
      if (inp.value.trim()) check(0);
    });
  });
  // an e-mail shown in its frame (« Dernier jour »): the frame as tall as the e-mail, no scroll in it
  onPage(function () {
    Array.prototype.forEach.call(d.querySelectorAll('iframe[data-fit]'), function (fr) {
      var fit = function () {
        try {
          var b = fr.contentDocument && fr.contentDocument.body;
          if (b && b.scrollHeight > 200) fr.style.height = (b.scrollHeight + 4) + 'px';
        } catch (e) {}
      };
      fr.addEventListener('load', function () { fit(); setTimeout(fit, 600); });
      fit();
      w.addEventListener('resize', fit);
    });
  });
  // « Rechercher » in the quotes (16 December 2026): the list narrowed as it is typed (accents and
  // capitals aside); « Entrée » searches all the requests on the server
  onPage(function () {
    var form = d.querySelector('[data-qsearch]');
    if (!form) return;
    var input = form.querySelector('input[name=q]'), none = d.querySelector('[data-qsearch-none]');
    var items = d.querySelectorAll('.qitem[data-find]');
    var fold = function (t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
    var start = input.value;
    input.addEventListener('input', function () {
      var v = fold(input.value).trim(), words = v.split(/\s+/).filter(Boolean), digits = v.replace(/\D/g, '').replace(/^0+/, ''), shown = 0;
      // (the server's search on the page already: typing again narrows it)
      Array.prototype.forEach.call(items, function (it) {
        var t = it.getAttribute('data-find');
        var ok = !words.length || words.every(function (w) { return t.indexOf(w) !== -1; }) || (digits.length >= 4 && t.indexOf(digits) !== -1);
        it.hidden = !ok;
        if (ok) shown++;
      });
      if (none) none.hidden = !(v && !shown && v !== fold(start));
    });
  });
  // a quote opened: the phone's notification « … regarde son devis » taken away too (15 December 2026)
  onPage(function () {
    var m = location.pathname.match(/^\/atelier\/devis\/(\d+)$/);
    if (!m || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.getRegistration('/atelier/').then(function (reg) { return reg && reg.getNotifications ? reg.getNotifications({ tag: 'vu-' + m[1] }) : []; }).then(function (list) { (list || []).forEach(function (n) { n.close(); }); }).catch(function () {});
  });
  // « Appli clients »: the notification written, seen as it will show on a phone's lock screen
  onPage(function () {
    var f = d.querySelector('[data-pushform]');
    if (!f) return;
    var t = f.querySelector('[name=titre]'), m = f.querySelector('[name=message]');
    // (the preview beside the form, in the same box)
    var box = f.closest('.pushbox') || d;
    var pt = box.querySelector('[data-pushprev-t]'), pm = box.querySelector('[data-pushprev-m]'), n = f.querySelector('[data-pushcount]');
    if (!t || !m || !pt || !pm) return;
    var name = f.getAttribute('data-first') || 'Léa';
    var fill = function (s) { return String(s || '').replace(/\{pr[ée]nom\}/gi, name).replace(/\s+([,.])/g, '$1').replace(/\s{2,}/g, ' ').trim(); };
    var draw = function () {
      pt.textContent = fill(t.value) || 'Le titre de votre message';
      pm.textContent = fill(m.value) || 'Votre message, en une ou deux phrases.';
      if (n) n.textContent = (m.value || '').length + ' / 180';
    };
    t.addEventListener('input', draw);
    m.addEventListener('input', draw);
    f.querySelectorAll('[data-pushtpl]').forEach(function (b) {
      b.addEventListener('click', function () {
        t.value = b.getAttribute('data-t');
        m.value = b.getAttribute('data-m');
        var u = f.querySelector('[name=ecran]');
        if (u && b.getAttribute('data-u')) u.value = b.getAttribute('data-u');
        draw();
        t.focus();
      });
    });
    draw();
  });
  function every(fn, ms) { clocks.push(setInterval(fn, ms)); }
  function setupPage(fresh) {
    clocks.forEach(clearInterval); clocks = [];
    PAGE.forEach(function (fn) { try { fn(fresh !== false); } catch (e) { if (w.console) console.error(e); } });
  }

  // ------------------------------------------------------------ the garage (as src/js/ambient.js)
  function drawGarage(c) {
    var dpr = Math.min(w.devicePixelRatio || 1, 2), W = w.innerWidth, H = w.innerHeight;
    c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    var g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    var vx = W / 2, vy = H * 0.36, f = Math.max(W, H * 1.2) * 0.62, ceil = 1, z0 = (f * ceil) / vy;
    var px = function (X, z) { return vx + (f * X) / z; };
    var pyC = function (z) { return vy - (f * ceil) / z; };
    var pyF = function (z) { return vy + (f * ceil * 1.6) / z; };
    var quad = function (x1a, x1b, y1, x2a, x2b, y2) { g.beginPath(); g.moveTo(x1a, y1); g.lineTo(x1b, y1); g.lineTo(x2b, y2); g.lineTo(x2a, y2); g.closePath(); g.fill(); };
    var css = getComputedStyle(d.documentElement);
    var tube1 = css.getPropertyValue('--tube-rgb').trim() || '236, 242, 255';
    var tube2 = css.getPropertyValue('--tube-rgb-2').trim() || tube1;
    var rows = [-4.5, -3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5, 4.5];
    for (var r = 0; r < rows.length; r++) {
      var X = rows[r] * 0.62, rgb = r % 2 ? tube2 : tube1;
      for (var z = z0 * 0.8; z < 16; z += 2.4) {
        var z1 = z, z2 = z + 1.65, fade = Math.pow(Math.max(0, 1 - z / 15), 1.4);
        var layers = [[0.11, 0.05], [0.045, 0.16], [0.014, 0.9]];
        for (var k = 0; k < layers.length; k++) {
          var hw = layers[k][0], a = layers[k][1];
          g.fillStyle = 'rgba(' + rgb + ', ' + (a * fade).toFixed(3) + ')';
          quad(px(X - hw, z1), px(X + hw, z1), pyC(z1), px(X - hw, z2), px(X + hw, z2), pyC(z2));
          g.fillStyle = 'rgba(' + rgb + ', ' + (a * fade * 0.16).toFixed(3) + ')';
          quad(px(X - hw * 2.2, z1), px(X + hw * 2.2, z1), pyF(z1), px(X - hw * 2.2, z2), px(X + hw * 2.2, z2), pyF(z2));
        }
      }
    }
  }
  function noise2(seed) {
    var N = 256, perm = new Uint8Array(N * 2), val = new Float32Array(N), s = seed * 9301 + 49297, i, j, t;
    var rnd = function () { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    for (i = 0; i < N; i++) { perm[i] = i; val[i] = rnd(); }
    for (i = N - 1; i > 0; i--) { j = Math.floor(rnd() * (i + 1)); t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
    for (i = 0; i < N; i++) perm[N + i] = perm[i];
    var at = function (x, y) { return val[perm[(perm[x & 255] + y) & 511]]; };
    return function (x, y) {
      var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      var a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), e = at(xi + 1, yi + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v;
    };
  }
  function smoke(seed) {
    var w0 = 200, h0 = 112, n = noise2(seed);
    var fbm = function (x, y) { var sum = 0, amp = 0.5; for (var o = 0; o < 5; o++) { sum += amp * n(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 3.7; amp *= 0.5; } return sum; };
    var c = d.createElement('canvas'); c.width = w0; c.height = h0;
    var g = c.getContext('2d'), img = g.createImageData(w0, h0), px = img.data;
    for (var y = 0; y < h0; y++) {
      var fy = y / h0;
      var profile = Math.max(Math.exp(-Math.pow(fy - 0.72, 2) / 0.05), 0.55 * Math.exp(-Math.pow(fy - 0.22, 2) / 0.02));
      for (var x = 0; x < w0; x++) {
        var fx = x / w0;
        var wx = fbm(fx * 3 + 5.2, fy * 4 + 1.3), wy = fbm(fx * 3 + 1.7, fy * 4 + 9.2);
        var v = fbm(fx * 2.6 + wx * 1.6, fy * 5.2 + wy * 1.2);
        var a = Math.min(1, Math.max(0, (v - 0.42) * 2.6)) * profile;
        var edge = Math.min(1, fx * 6, (1 - fx) * 6), i = (y * w0 + x) * 4;
        px[i] = 206; px[i + 1] = 212; px[i + 2] = 222; px[i + 3] = Math.round(a * edge * 255);
      }
    }
    g.putImageData(img, 0, 0);
    c.className = 'amb__smoke';
    return c;
  }
  function drawDust(c) {
    var W = w.innerWidth, H = w.innerHeight; c.width = W; c.height = H * 2;
    var g = c.getContext('2d'), s = 11;
    var rnd = function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
    var n = Math.round((W * H) / 7000);
    for (var i = 0; i < n; i++) {
      var x = rnd() * W, y = rnd() * H, r = 0.5 + rnd() * rnd() * 1.6, a = 0.08 + rnd() * 0.3;
      for (var k = 0; k < 2; k++) {
        var dy = k * H, grad = g.createRadialGradient(x, y + dy, 0, x, y + dy, r * 2.4);
        grad.addColorStop(0, 'rgba(255, 244, 222, ' + a.toFixed(3) + ')');
        grad.addColorStop(1, 'rgba(255, 244, 222, 0)');
        g.fillStyle = grad; g.fillRect(x - r * 2.4, y + dy - r * 2.4, r * 4.8, r * 4.8);
      }
    }
  }
  function backdrop() {
    var host = d.querySelector('.amb');
    if (!host || host.getAttribute('data-on')) return;
    host.setAttribute('data-on', '1');
    var room = d.createElement('canvas');
    room.className = 'amb__room';
    drawGarage(room);
    host.insertBefore(room, host.firstChild);
    var t = 0, lastW = w.innerWidth;
    w.addEventListener('resize', function () {
      // the phone's address bar coming and going changes only the height: not redrawn for that
      if (Math.abs(w.innerWidth - lastW) < 2 && !t) return;
      clearTimeout(t);
      t = setTimeout(function () { t = 0; lastW = w.innerWidth; drawGarage(room); }, 250);
    }, { passive: true });
    requestAnimationFrame(function () { host.classList.add('is-on'); });
    idle(function () {
      var haze = host.querySelector('.amb__haze');
      haze.appendChild(smoke(7));
      idle(function () {
        var b = smoke(23); b.className += ' amb__smoke--b'; haze.appendChild(b);
        var dust = d.createElement('canvas'); dust.className = 'amb__dust'; drawDust(dust);
        haze.parentNode.insertBefore(dust, haze.nextSibling);
        if (!reduce) host.classList.add('is-live');
      });
    });
  }

  // ------------------------------------------------------------ discreet mode: every amount in
  // euros wrapped (.m) and replaced by ••• while the mode is on (on this device), for clients
  // around: nothing of it shows, not even how many digits
  (function () {
    var root = d.documentElement, KEY = 'sc-discret';
    var RE = /(?:[−+-]\s?)?\d{1,3}(?:[ \u00a0\u202f]\d{3})*(?:,\d{1,2})?[ \u00a0\u202f]?€/g;
    var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, OPTION: 1, TITLE: 1, NOSCRIPT: 1 };
    var on = function () { return root.classList.contains('discret'); };
    function hide(el) {
      if (!el.hasAttribute('data-v')) el.setAttribute('data-v', el.textContent);
      if (el.textContent !== '•••') el.textContent = '•••';
    }
    function unhide(el) {
      if (!el.hasAttribute('data-v')) return;
      el.textContent = el.getAttribute('data-v');
      el.removeAttribute('data-v');
    }
    function wrap(node) {
      if (!node || node.nodeType === 3 ? !node.parentNode : node.nodeType !== 1) return;
      var list = [];
      if (node.nodeType === 3) list.push(node);
      else {
        var w = d.createTreeWalker(node, NodeFilter.SHOW_TEXT, null), t;
        while ((t = w.nextNode())) if (t.nodeValue.indexOf('€') >= 0) list.push(t);
      }
      list.forEach(function (t) {
        var p = t.parentNode, s = t.nodeValue;
        if (!p || s.indexOf('€') < 0 || SKIP[p.nodeName] || (p.closest && p.closest('.m'))) return;
        RE.lastIndex = 0;
        if (!RE.test(s)) return;
        if (p.namespaceURI === 'http://www.w3.org/2000/svg') { p.classList.add('m'); if (on()) hide(p); return; }
        RE.lastIndex = 0;
        var frag = d.createDocumentFragment(), last = 0, m;
        while ((m = RE.exec(s))) {
          if (m.index > last) frag.appendChild(d.createTextNode(s.slice(last, m.index)));
          var span = d.createElement('span');
          span.className = 'm';
          span.textContent = m[0];
          if (on()) hide(span);
          frag.appendChild(span);
          last = m.index + m[0].length;
        }
        if (last < s.length) frag.appendChild(d.createTextNode(s.slice(last)));
        p.replaceChild(frag, t);
      });
    }
    function show(yes) {
      root.classList.toggle('discret', yes);
      Array.prototype.forEach.call(d.querySelectorAll('.m'), yes ? hide : unhide);
      Array.prototype.forEach.call(d.querySelectorAll('[data-discret]'), function (b) {
        b.setAttribute('aria-pressed', yes ? 'true' : 'false');
        if (!b.classList.contains('eyebtn--wide')) { b.setAttribute('aria-label', yes ? 'Afficher les chiffres' : 'Masquer les chiffres'); b.title = yes ? 'Afficher les chiffres' : 'Masquer les chiffres'; }
      });
    }
    wrap(d.body);
    show(on());
    root.classList.add('discret-ok');
    // the parts of the page that change (live refresh, totals…): wrapped in turn
    if (window.MutationObserver) new MutationObserver(function (recs) {
      recs.forEach(function (r) { Array.prototype.forEach.call(r.addedNodes, wrap); });
    }).observe(d.body, { childList: true, subtree: true });
    d.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-discret]');
      if (!b) return;
      e.preventDefault();
      var yes = !on();
      try { if (yes) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch (err) {}
      show(yes);
    });
  })();

  // ------------------------------------------------------------ figures, times
  var nf = new Intl.NumberFormat('fr-FR');
  var euro = function (v, dec) { return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: dec, maximumFractionDigits: dec }).format(v); };
  function countUp(root, animate) {
    var els = root.querySelectorAll('[data-n]');
    Array.prototype.forEach.call(els, function (el) {
      var end = Number(el.getAttribute('data-n')) || 0, eur = el.hasAttribute('data-eur');
      var dec = eur && Math.round(end) !== end ? 2 : 0;
      var fmt = function (v) { return eur ? euro(v, dec) : nf.format(Math.round(v)); };
      if (!animate || reduce || !end) { el.textContent = fmt(end); return; }
      var t0 = performance.now(), dur = 1100;
      el.textContent = fmt(0);
      var step = function (t) {
        var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(dec ? Math.round(end * e * 100) / 100 : Math.round(end * e));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }
  function ago(ms) {
    var s = Math.round((Date.now() - ms) / 1000);
    if (s < 50) return 'à l’instant';
    var m = Math.round(s / 60); if (m < 60) return 'il y a ' + m + ' min';
    var j = -daysTo(ms), h = Math.round(m / 60);
    if (j < 1) return 'il y a ' + h + ' h';
    if (j === 1) return 'hier'; if (j < 7) return 'il y a ' + j + ' j';
    return new Date(ms).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }).replace(/(^| )1(?= [a-zéû])/, '$11er');
  }
  // the calendar days between today and a moment (not the hours: Thursday is « après-demain » on Tuesday)
  // (the days of the workshop, in Paris, whatever the phone's own time zone)
  var parisDay = (function () {
    try { var f = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }); f.format(0); return function (ms) { return Date.parse(f.format(new Date(ms)) + 'T12:00:00Z'); }; } catch (e) { return function (ms) { var x = new Date(ms); x.setHours(12, 0, 0, 0); return x.getTime(); }; }
  })();
  function daysTo(ms) {
    return Math.round((parisDay(ms) - parisDay(Date.now())) / 86400000);
  }
  function until(ms) {
    var m = Math.round((ms - Date.now()) / 60000);
    if (m <= 0) return 'maintenant';
    var j = daysTo(ms);
    if (j === 1) return 'demain';
    if (j === 2) return 'après-demain';
    if (j > 2) return 'dans ' + j + ' jours';
    if (m < 60) return 'dans ' + m + ' min';
    var h = Math.floor(m / 60), r = m % 60;
    return 'dans ' + h + ' h' + (r ? ' ' + (r < 10 ? '0' : '') + r : '');
  }
  function tick() {
    Array.prototype.forEach.call(d.querySelectorAll('[data-ago]'), function (el) { el.textContent = ago(Number(el.getAttribute('data-ago'))); });
    Array.prototype.forEach.call(d.querySelectorAll('[data-until]'), function (el) { el.textContent = until(Number(el.getAttribute('data-until'))); });
    Array.prototype.forEach.call(d.querySelectorAll('[data-span]'), function (el) {
      var p = el.getAttribute('data-span').split('-'), a = Number(p[0]), b = Number(p[1]);
      var x = Math.max(0, Math.min(1, (Date.now() - a) / (b - a)));
      el.style.width = (x * 100).toFixed(1) + '%';
    });
  }

  // ------------------------------------------------------------ live
  var V = null, busy = false, off = false, pending = false;
  var KEY = 'sc37-atelier-vu';
  var seen = function () { try { return Number(localStorage.getItem(KEY)) || 0; } catch (e) { return -1; } };
  var setSeen = function (v) { try { localStorage.setItem(KEY, String(v)); } catch (e) {} };
  function label(ok, text) {
    Array.prototype.forEach.call(d.querySelectorAll('[data-live-label]'), function (el) {
      el.classList.toggle('is-off', !ok);
      var s = el.querySelector('span');
      if (s) s.textContent = text;
    });
  }
  function who(e) { return [e.first, e.last].filter(Boolean).join(' ') || 'Un client'; }
  // a soft two-note chime with each toast, once switched on on this device (« Son » of the office screen)
  var audio = null;
  function soundOn() { try { return localStorage.getItem('sc37-son') === '1'; } catch (e) { return false; } }
  function chime() {
    if (!soundOn() || !window.AudioContext) return;
    try {
      audio = audio || new AudioContext();
      [[880, 0], [1320, 0.16]].forEach(function (n) {
        var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + n[1];
        o.type = 'sine'; o.frequency.value = n[0];
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
        o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + 1);
      });
    } catch (e) {}
  }
  // the office screen: full screen, the sound, the clock, the line of « now » on the day
  onPage(function () {
    var full = d.querySelector('[data-fullscreen]'), son = d.querySelector('[data-son]');
    if (full) full.addEventListener('click', function () { var el = d.documentElement; if (d.fullscreenElement) d.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen(); });
    if (son) {
      var paint = function () { son.textContent = soundOn() ? '🔔 Son activé' : '🔕 Son coupé'; son.setAttribute('aria-pressed', soundOn() ? 'true' : 'false'); };
      paint();
      son.addEventListener('click', function () { try { localStorage.setItem('sc37-son', soundOn() ? '0' : '1'); } catch (e) {} paint(); if (soundOn()) chime(); });
    }
    var clock = d.querySelector('[data-clock]'), tl = d.querySelector('[data-day-from]');
    function tick() {
      var now = new Date();
      if (clock) clock.textContent = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }).replace(':', ' h ');
      if (tl) {
        var a = +tl.getAttribute('data-day-from'), b = +tl.getAttribute('data-day-to'), line = tl.querySelector('.tl__now');
        var p = (Date.now() - a) / (b - a);
        if (line) { line.style.top = Math.max(0, Math.min(100, p * 100)) + '%'; line.hidden = p < 0 || p > 1; }
      }
    }
    if (clock || tl) { tick(); every(tick, 15000); }
  });
  function toast(e) {
    var t = { demande: ['Nouvelle demande de devis', 'var(--blue)'], 'in': ['Message de ' + (e.first || 'un client'), 'var(--violet)'], rdv: ['Rendez-vous réservé et payé', 'var(--ok)'], note: ['Devis n°' + e.request, 'var(--ok)'] }[e.kind];
    if (!t || (e.kind === 'note' && !/accept/i.test(e.text || ''))) return;
    var box = d.querySelector('.toasts');
    if (!box) { box = d.createElement('div'); box.className = 'toasts'; box.setAttribute('aria-live', 'polite'); d.body.appendChild(box); }
    var a = d.createElement('a');
    a.className = 'toast';
    a.style.setProperty('--c', t[1]);
    a.href = e.request ? '/atelier/devis/' + e.request : e.client ? '/atelier/clients/' + e.client : '/atelier';
    var i = d.createElement('i'), b = d.createElement('b'), s = d.createElement('span');
    b.textContent = t[0];
    s.textContent = e.kind === 'demande' ? who(e) + (e.text ? ' · ' + e.text : '') : e.kind === 'rdv' ? who(e) : (e.text || '').replace(/\s+/g, ' ');
    a.appendChild(i); a.appendChild(b); a.appendChild(s);
    box.appendChild(a);
    chime();
    setTimeout(function () { a.classList.add('is-out'); }, 8000);
    setTimeout(function () { a.remove(); }, 8600);
  }
  // ------------------------------------------------------------ previews over the page
  // an e-mail seen before it leaves (« Voir l'e-mail », « Aperçu de l'e-mail ») shown over the page,
  // « Fermer » at the top — not in a new window: in the app put on a phone's home screen, a new
  // window has no way back but to close the app (1 December 2026)
  var PREVIEW = /\/(apercu|email)$/;
  function sheetClose() {
    var b = d.querySelector('.sheet');
    if (b) b.remove();
    d.documentElement.classList.remove('has-sheet');
  }
  function sheetShow(html) {
    sheetClose();
    var box = d.createElement('div');
    box.className = 'sheet';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Aperçu de l’e-mail');
    var bar = d.createElement('div');
    bar.className = 'sheet__bar';
    var t = d.createElement('b');
    t.textContent = 'Aperçu · rien n’est envoyé';
    var x = d.createElement('button');
    x.type = 'button';
    x.className = 'small';
    x.textContent = 'Fermer';
    x.addEventListener('click', sheetClose);
    bar.appendChild(t);
    bar.appendChild(x);
    // (no script runs in it, no window opens from it)
    var fr = d.createElement('iframe');
    fr.className = 'sheet__frame';
    fr.setAttribute('sandbox', '');
    fr.setAttribute('title', 'Aperçu de l’e-mail');
    fr.srcdoc = html;
    box.appendChild(bar);
    box.appendChild(fr);
    d.body.appendChild(box);
    d.documentElement.classList.add('has-sheet');
    try { x.focus({ preventScroll: true }); } catch (e) {}
  }
  function sheetFrom(url, init, fallback) {
    d.documentElement.classList.add('is-busy');
    fetch(url, Object.assign({ credentials: 'same-origin', cache: 'no-store' }, init || {}))
      .then(function (r) {
        if (!r.ok || (r.headers.get('content-type') || '').indexOf('text/html') < 0) throw 0;
        return r.text();
      })
      .then(function (html) { d.documentElement.classList.remove('is-busy'); sheetShow(html); })
      .catch(function () { d.documentElement.classList.remove('is-busy'); fallback(); });
  }
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && d.querySelector('.sheet')) sheetClose(); });
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[target="_blank"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || !w.fetch) return;
    var u;
    try { u = new URL(a.href, location.href); } catch (err) { return; }
    if (u.origin !== location.origin || u.pathname.indexOf('/atelier/') !== 0 || !PREVIEW.test(u.pathname)) return;
    e.preventDefault();
    sheetFrom(u.pathname + u.search, null, function () { location.href = u.href; });
  }, true);
  d.addEventListener('submit', function (e) {
    var f = e.target, sub = e.submitter || null;
    if (!f || f.tagName !== 'FORM' || e.defaultPrevented || !w.fetch || !w.FormData) return;
    if (((sub && sub.getAttribute('formtarget')) || f.getAttribute('target')) !== '_blank') return;
    if (((sub && sub.getAttribute('formmethod')) || f.getAttribute('method') || 'get').toLowerCase() !== 'post') return;
    var u;
    try { u = new URL((sub && sub.getAttribute('formaction')) || f.getAttribute('action') || location.href, location.href); } catch (err) { return; }
    if (u.origin !== location.origin || u.pathname.indexOf('/atelier/') !== 0) return;
    var data = new FormData(f);
    if (sub && sub.name) data.append(sub.name, sub.value);
    // the attachments stay on the page: only their names go, listed in the preview
    Array.prototype.forEach.call(f.querySelectorAll('input[type=file][data-attach]'), function (i) {
      data.delete(i.name);
      Array.prototype.forEach.call(i.files || [], function (x) { data.append(i.name + '_noms', x.name + '|' + x.size); });
    });
    var multi = (f.getAttribute('enctype') || '').toLowerCase() === 'multipart/form-data';
    e.preventDefault();
    sheetFrom(u.pathname + u.search, { method: 'POST', body: multi ? data : new URLSearchParams(data) }, function () { notice('Aperçu indisponible', 'Réessayez dans un instant.', true); });
  }, true);

  // a short word after an action done without leaving the page
  function notice(title, text, bad) {
    var box = d.querySelector('.toasts');
    if (!box) { box = d.createElement('div'); box.className = 'toasts'; box.setAttribute('aria-live', 'polite'); d.body.appendChild(box); }
    Array.prototype.forEach.call(box.querySelectorAll('.toast--note'), function (x) { x.remove(); });
    var a = d.createElement('div');
    a.className = 'toast toast--note';
    a.setAttribute('role', bad ? 'alert' : 'status');
    a.style.setProperty('--c', bad ? 'var(--err)' : 'var(--ok)');
    var i = d.createElement('i'), b = d.createElement('b'), s = d.createElement('span');
    b.textContent = title || (bad ? 'Pas fait' : 'C’est fait');
    s.textContent = text;
    a.appendChild(i); a.appendChild(b); a.appendChild(s);
    box.appendChild(a);
    setTimeout(function () { a.classList.add('is-out'); }, 3500);
    setTimeout(function () { a.remove(); }, 4100);
  }
  function editing() {
    var a = d.activeElement;
    return (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) || d.querySelector('form[data-dirty]');
  }
  function freshPill() {
    if (d.querySelector('.fresh')) return;
    var b = d.createElement('button');
    b.className = 'fresh small';
    b.type = 'button';
    b.textContent = 'Du nouveau : actualiser';
    b.onclick = function () { b.remove(); refresh(true); };
    d.body.appendChild(b);
  }
  function refresh(force) {
    if (!force && editing()) { pending = true; freshPill(); return; }
    fetch(location.pathname + location.search, { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { if (!r.ok || r.redirected) throw 0; return r.text(); })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var m = doc.querySelector('main'), main = d.querySelector('main');
        if (!m || !main) return;
        d.body.classList.add('no-rise');
        var y = w.scrollY;
        // (redrawn by itself just after a form: its message « … envoyé », « Enregistré » kept a few
        // seconds more, not wiped — 1 December 2026)
        var flash = m.querySelector(':scope > p.msg[role]') ? [] : Array.prototype.filter.call(main.children, function (x) { return x.matches('p.msg[role]'); });
        main.innerHTML = m.innerHTML;
        for (var fi = flash.length - 1; fi >= 0; fi--) main.insertBefore(flash[fi], main.firstChild);
        w.scrollTo(0, y);
        boot(main, false);
        setupPage(false);
        pending = false;
      })
      .catch(function () {});
  }
  function apply(j) {
    label(true, 'En direct · ' + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }));
    Array.prototype.forEach.call(d.querySelectorAll('[data-badge]'), function (el) { el.textContent = j.badge; el.hidden = !j.badge; });
    d.title = d.title.replace(/^\(\d+\) /, '');
    if (j.badge) d.title = '(' + j.badge + ') ' + d.title;
    var s = seen(), max = s, ev = j.events || [];
    for (var i = 0; i < ev.length; i++) if (ev[i].at > max) max = ev[i].at;
    if (s > 0) ev.filter(function (e) { return e.at > s; }).slice(0, 3).reverse().forEach(toast);
    if (max > s && s !== -1) setSeen(max);
    // something happened: the pages kept for a quick return are no longer true
    if (V !== null && j.v !== V) forget();
    if (V !== null && j.v !== V && d.body.hasAttribute('data-refresh')) refresh(false);
    V = j.v;
  }
  function poll(force) {
    if (busy || off || (d.hidden && !force)) return;
    busy = true;
    fetch('/atelier/live', { headers: { accept: 'application/json' }, credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) {
        if (r.status === 401) { off = true; label(false, 'Session expirée'); throw 0; }
        if (!r.ok) throw 0;
        return r.json();
      })
      .then(apply)
      .catch(function () { if (!off) label(false, 'Hors ligne'); })
      .then(function () { busy = false; });
  }

  // ------------------------------------------------------------ « Nouveau RDV »: price and free slots as the form is filled
  function rdvForm() {
    var form = d.getElementById('rdv');
    if (!form) return;
    var recap = d.getElementById('recap'), slots = d.getElementById('slots'), t = 0, lastSlots = '';
    var presets = JSON.parse(form.getAttribute('data-presets') || '{}');
    var prices = JSON.parse(form.getAttribute('data-prices') || '{}');
    var el = function (n) { return form.elements[n]; };
    function mark() {
      Array.prototype.forEach.call(slots.querySelectorAll('.slot'), function (b) { b.classList.toggle('is-on', b.getAttribute('data-t') === el('heure').value); });
    }
    function say(text) { slots.innerHTML = ''; var p = d.createElement('p'); p.className = 'dim'; p.textContent = text; slots.appendChild(p); }
    function loadSlots() {
      var date = el('date').value, m = Number(form.getAttribute('data-minutes')) || 0;
      if (!date) return;
      if (!m) { say('Choisissez d’abord les prestations : les créneaux libres dépendent de la durée.'); return; }
      var key = date + '/' + m;
      if (key === lastSlots) return;
      lastSlots = key;
      say('Lecture de vos agendas…');
      fetch('/atelier/creneaux?date=' + encodeURIComponent(date) + '&minutes=' + m, { credentials: 'same-origin', cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (j.error) return say(j.error);
          if (!j.times.length) return say('Aucun créneau libre ce jour-là pour cette durée. Tapez l’heure vous-même si besoin (et cochez « Garder ce créneau »).');
          say('Créneaux libres ce jour-là :');
          var box = d.createElement('div');
          box.className = 'slots__list';
          j.times.forEach(function (tm) {
            var b = d.createElement('button');
            var e = j.ends && j.ends[tm];
            b.type = 'button'; b.className = 'slot'; b.textContent = tm.replace(/^0/, '').replace(':', ' h ') + (e ? (e.slice(0, 10) === date ? ' – ' : ' → ' + new Date(e.slice(0, 10) + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', timeZone: 'UTC' }) + ' ') + e.slice(11).replace(/^0/, '').replace(':', ' h ') : '');
            b.setAttribute('data-t', tm);
            b.onclick = function () { el('heure').value = tm; mark(); clearTimeout(t); t = setTimeout(price, 50); };
            box.appendChild(b);
          });
          slots.appendChild(box);
          mark();
        })
        .catch(function () { say('Agenda indisponible : tapez l’heure vous-même.'); });
    }
    // the agenda's free slots as a calendar, one month at a time (as on the site's booking page):
    // the days with a free slot to touch, the others greyed (past, closed or full), then that day's
    // times under the calendar
    var pick = d.getElementById('pick'), today = pick ? pick.getAttribute('data-today') : '';
    var pMonth = today.slice(0, 7), pKey = '', pDays = [], pSel = '', pReq = 0;
    var fmt = function (date, o) { return new Date(date + 'T12:00:00Z').toLocaleDateString('fr-FR', Object.assign({ timeZone: 'UTC' }, o)).replace(/(^| )1(?= [a-zéû])/, '$11er'); };
    var hm = function (tm) { return tm.replace(/^0/, '').replace(':', ' h '); };
    var p2 = function (n) { return (n < 10 ? '0' : '') + n; };
    var monthAdd = function (m, n) { var y = Number(m.slice(0, 4)), mo = Number(m.slice(5, 7)) - 1 + n; y += Math.floor(mo / 12); mo = ((mo % 12) + 12) % 12; return y + '-' + p2(mo + 1); };
    var inMonth = function (m) { return new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0)).getUTCDate(); };
    // how far the calendar looks ahead by itself for a first free day (months)
    var AHEAD = 6;
    // a start and its end (« 8 h 00 – 15 h 00 », or « → mar. 9 h 00 » the next day)
    var span = function (date, tm, ends) {
      var e = ends && ends[tm];
      if (!e) return hm(tm);
      var ed = e.slice(0, 10), et = e.slice(11);
      return hm(tm) + (ed === date ? ' – ' + hm(et) : ' → ' + new Date(ed + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', timeZone: 'UTC' }) + ' ' + hm(et));
    };
    var cap = function (t) { return t.charAt(0).toUpperCase() + t.slice(1); };
    function pickSay(text) { pick.innerHTML = ''; var p = d.createElement('p'); p.className = 'dim'; p.textContent = text; pick.appendChild(p); }
    // a date already in the form (an appointment moved, a form sent back): its month first
    if (pick && el('date').value && el('date').value >= today) pMonth = el('date').value.slice(0, 7);
    function loadDays(force, advance) {
      if (!pick) return;
      var m = Number(form.getAttribute('data-minutes')) || 0;
      if (!m) { pKey = ''; pickSay('Choisissez d’abord les prestations : les créneaux libres dépendent de la durée.'); return; }
      var key = pMonth + '/' + m;
      if (key === pKey && !force) return;
      pKey = key;
      var id = ++pReq, from = pMonth + '-01' < today ? today : pMonth + '-01';
      var n = inMonth(pMonth) - Number(from.slice(8)) + 1;
      pDays = null;
      renderPick();
      fetch('/atelier/creneaux?from=' + from + '&days=' + n + '&minutes=' + m, { credentials: 'same-origin', cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (id !== pReq) return;
          if (j.error) return pickSay(j.error);
          pDays = (j.days || []).filter(function (x) { return x.times && x.times.length; });
          // the first month with a free day, when the calendar opens
          if (advance !== false && !pDays.length && pMonth < monthAdd(today.slice(0, 7), AHEAD)) { pMonth = monthAdd(pMonth, 1); return loadDays(true, true); }
          var has = function (date) { return pDays.some(function (x) { return x.date === date; }); };
          if (!has(pSel)) pSel = has(el('date').value) ? el('date').value : '';
          renderPick();
        })
        .catch(function () { if (id === pReq) pickSay('Agenda indisponible : passez en « Date et heure au choix ».'); });
    }
    function button(text, cls, label) {
      var b = d.createElement('button');
      b.type = 'button';
      if (cls) b.className = cls;
      b.textContent = text;
      if (label) b.setAttribute('aria-label', label);
      return b;
    }
    function renderPick() {
      pick.innerHTML = '';
      var nav = d.createElement('div');
      nav.className = 'pick__nav';
      var prev = button('‹', 'ghost', 'Mois précédent'), next = button('›', 'ghost', 'Mois suivant');
      prev.disabled = pMonth <= today.slice(0, 7);
      prev.onclick = function () { pMonth = monthAdd(pMonth, -1); loadDays(false, false); };
      next.onclick = function () { pMonth = monthAdd(pMonth, 1); loadDays(false, false); };
      var lab = d.createElement('b');
      lab.textContent = cap(fmt(pMonth + '-15', { month: 'long', year: 'numeric' }));
      nav.appendChild(prev); nav.appendChild(lab); nav.appendChild(next);
      pick.appendChild(nav);
      var grid = d.createElement('div');
      grid.className = 'calm';
      ['L', 'M', 'M', 'J', 'V', 'S', 'D'].forEach(function (x) { var s = d.createElement('span'); s.className = 'calm__dow'; s.textContent = x; grid.appendChild(s); });
      var lead = (new Date(Date.UTC(Number(pMonth.slice(0, 4)), Number(pMonth.slice(5, 7)) - 1, 1)).getUTCDay() + 6) % 7;
      for (var i = 0; i < lead; i++) grid.appendChild(d.createElement('span'));
      var byDate = {};
      (pDays || []).forEach(function (x) { byDate[x.date] = x; });
      for (var dd = 1; dd <= inMonth(pMonth); dd++) {
        var date = pMonth + '-' + p2(dd), x = byDate[date];
        if (x) {
          var b = button('', 'calb' + (date === pSel ? ' is-on' : ''), cap(fmt(date, { weekday: 'long', day: 'numeric', month: 'long' })) + ', ' + x.times.length + ' créneau' + (x.times.length > 1 ? 'x' : ''));
          var num = d.createElement('b'); num.textContent = String(dd);
          var cnt = d.createElement('i'); cnt.textContent = x.times.length > 1 ? x.times.length + ' libres' : '1 libre';
          b.appendChild(num); b.appendChild(cnt);
          b.onclick = (function (dt) { return function () { pSel = dt; renderPick(); var t2 = pick.querySelector('.pick__day'); if (t2 && t2.scrollIntoView) t2.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }; })(date);
          grid.appendChild(b);
        } else {
          var off = d.createElement('span');
          off.className = 'calb is-off';
          off.textContent = String(dd);
          grid.appendChild(off);
        }
      }
      pick.appendChild(grid);
      var info = d.createElement('p');
      info.className = 'dim calm__status';
      info.textContent = pDays === null ? 'Lecture de vos agendas…' : pDays.length ? pDays.length + ' jour' + (pDays.length > 1 ? 's' : '') + ' avec des créneaux libres pour cette durée. Les jours grisés sont complets ou fermés.' : 'Aucun créneau libre ce mois-ci pour cette durée : voyez le mois suivant, ou passez en « Date et heure au choix ».';
      pick.appendChild(info);
      var day = byDate[pSel];
      if (day) {
        var title = d.createElement('p');
        title.className = 'pick__day';
        title.textContent = cap(fmt(day.date, { weekday: 'long', day: 'numeric', month: 'long' }));
        pick.appendChild(title);
        [['Matin', function (t) { return t < '12:00'; }], ['Après-midi', function (t) { return t >= '12:00'; }]].forEach(function (g) {
          var ts = day.times.filter(g[1]);
          if (!ts.length) return;
          var h = d.createElement('h4');
          h.textContent = g[0];
          pick.appendChild(h);
          var box = d.createElement('div');
          box.className = 'slots__list';
          ts.forEach(function (tm) {
            var s = button(span(day.date, tm, day.ends), 'slot' + (el('date').value === day.date && el('heure').value === tm ? ' is-on' : ''));
            s.onclick = function () { el('date').value = day.date; el('heure').value = tm; lastSlots = ''; renderPick(); clearTimeout(t); t = setTimeout(price, 50); };
            box.appendChild(s);
          });
          pick.appendChild(box);
        });
      }
      if (el('date').value && el('heure').value) {
        var ok = d.createElement('p');
        ok.className = 'picked';
        ok.textContent = '✓ Créneau choisi : ' + fmt(el('date').value, { weekday: 'long', day: 'numeric', month: 'long' }) + ' à ' + hm(el('heure').value);
        pick.appendChild(ok);
      }
    }
    function price() {
      fetch('/atelier/rdv/prix', { method: 'POST', body: new FormData(form), credentials: 'same-origin' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          if (!j) return;
          recap.innerHTML = j.html;
          var bt = d.querySelector('[data-bartotal]'), tt = recap.querySelector('.recap__tot b');
          if (bt) bt.textContent = tt ? tt.textContent : '—';
          var note = el('note');
          if (note && note.hasAttribute('data-auto') && j.draft != null) note.value = j.draft;
          if (String(j.minutes) !== form.getAttribute('data-minutes')) { form.setAttribute('data-minutes', String(j.minutes)); lastSlots = ''; }
          loadSlots();
          loadDays();
        })
        .catch(function () {});
    }
    function relabel() {
      var p = prices[el('vt_vehicule').value] || {};
      Array.prototype.forEach.call(el('vt_formule').options, function (o) {
        if (o.value && p[o.value] != null) o.textContent = o.textContent.replace(/ · .*$/, '') + ' · ' + euro(p[o.value], 0);
      });
    }
    form.addEventListener('change', function (e) {
      var x = e.target;
      // « Joindre le devis »: checked for a deposit by transfer or by cheque, unless ticked or unticked by hand
      if (x.hasAttribute('data-joinquote')) x.setAttribute('data-touched', '1');
      if (x.name === 'mode') { var jq = form.querySelector('[data-joinquote]'); if (jq && !jq.hasAttribute('data-touched')) jq.checked = x.value === 'virement' || x.value === 'cheque'; }
      if (x.hasAttribute('data-preset')) {
        var row = x.parentNode, o = presets[x.value];
        if (o) {
          row.querySelector('[name=x_label]').value = o.label;
          row.querySelector('[name=x_prix]').value = o.price == null ? '' : String(o.price).replace('.', ',');
          row.querySelector('[name=x_min]').value = o.minutes;
          if (o.price == null || !o.label) row.querySelector(o.label ? '[name=x_prix]' : '[name=x_label]').focus();
        }
      }
      if (x.name === 'vt_vehicule') relabel();
      if (x.name === 'heure') { mark(); clearTimeout(t); t = setTimeout(price, 120); return; }
      if (x.name === 'creneau') { if (x.value === 'agenda') { if (pDays && pDays.length) renderPick(); else loadDays(true); } return; }
      clearTimeout(t); t = setTimeout(price, 120);
    });
    form.addEventListener('input', function (e) {
      // the note written by hand: no longer redrafted
      if (e.target.name === 'note') { e.target.removeAttribute('data-auto'); return; }
      if (e.target.name === 'heure' || e.target.tagName === 'SELECT') return;
      clearTimeout(t); t = setTimeout(price, 400);
    });
    // « Message automatique »: the note drafted again from the form
    var redo = d.getElementById('note-auto');
    if (redo) redo.onclick = function () { el('note').setAttribute('data-auto', '1'); price(); };
    loadSlots();
    loadDays();
    // prefilled (from a quote, a client): the total, the summary and the message shown at once
    var bt0 = d.querySelector('[data-bartotal]');
    if (bt0 && bt0.textContent === '—' && Array.prototype.some.call(form.querySelectorAll('[name=x_prix], [name=vt_formule], [name=feux]'), function (x) { return x.value; })) price();
  }
  // « Trouver la société »: the public directory read from this browser (the server's shared
  // addresses are rate-limited there); a SIRET fills the card, a name lists the companies; when the
  // browser cannot reach it, the form goes to the server as before
  onPage(function () {
    var f = d.querySelector('form[data-annuaire]');
    if (!f || !window.fetch) return;
    var LEGAL = JSON.parse(f.getAttribute('data-legal') || '{}'), NAF = JSON.parse(f.getAttribute('data-naf') || '{}');
    var out = f.querySelector('[data-annuaire-msg]');
    var API = 'https://recherche-entreprises.api.gouv.fr/search?';
    function ask(params) {
      params.page = '1';
      return fetch(API + new URLSearchParams(params), { headers: { accept: 'application/json' } }).then(function (r) { if (!r.ok) throw new Error('annuaire ' + r.status); return r.json(); }).then(function (j) { return j.results || []; });
    }
    function company(r, id) {
      var list = r.matching_etablissements || [], et = null, i;
      for (i = 0; i < list.length; i++) if (id && list[i].siret === id) et = list[i];
      if (!et && !id && list.length) et = list[0];
      et = et || r.siege || {};
      var naf = et.activite_principale || r.activite_principale || '';
      var name = r.nom_raison_sociale || r.nom_complet || '';
      var brand = ((et.liste_enseignes || (r.siege && r.siege.liste_enseignes) || [])[0]) || '';
      return {
        name: brand && name && brand.toUpperCase() !== name.toUpperCase() ? brand + ' (' + name + ')' : brand || name,
        legal: LEGAL[r.nature_juridique] || '',
        address: et.adresse || (r.siege && r.siege.adresse) || '',
        activity: NAF[naf] ? NAF[naf] + ' (' + naf + ')' : naf,
        siret: et.siret || (id && id.length === 14 ? id : (r.siege && r.siege.siret) || '')
      };
    }
    function fill(c) {
      var map = { name: c.name, legal: c.legal, address: c.address, activity: c.activity, siret: c.siret };
      Object.keys(map).forEach(function (k) { var el = d.getElementById('p-' + k); if (el && map[k]) el.value = map[k]; });
      out.textContent = '✓ ' + c.name + ' : fiche remplie. Complétez le contact et le logo, puis « Enregistrer ».';
      var first = d.getElementById('p-contact');
      if (first) first.focus();
    }
    function list(cs, q) {
      var old = f.querySelector('.hits');
      if (old) old.remove();
      var box = d.createElement('div');
      box.className = 'hits';
      cs.forEach(function (c) {
        var b = d.createElement('button');
        b.type = 'button';
        b.className = 'hit';
        [['b', c.name], ['small', c.address], ['small', 'SIRET ' + c.siret + (c.activity ? ' · ' + c.activity : '')], ['span', 'Choisir']].forEach(function (x, i) { var e = d.createElement(x[0]); e.textContent = x[1]; if (i === 3) e.className = 'hit__go'; b.appendChild(e); });
        b.addEventListener('click', function () { box.remove(); fill(c); });
        box.appendChild(b);
      });
      f.appendChild(box);
      out.textContent = cs.length + (cs.length > 1 ? ' sociétés' : ' société') + ' pour « ' + q + ' » : touchez la bonne.';
    }
    f.addEventListener('submit', function (e) {
      var q = (f.elements.q.value || '').trim(), id = q.replace(/[\s.]/g, '');
      var byNumber = /^\d{9}$|^\d{14}$/.test(id);
      if (!byNumber && q.replace(/\d/g, '').trim().length < 2) return;
      e.preventDefault();
      out.textContent = 'Recherche dans l’annuaire…';
      var go = byNumber
        ? ask({ q: id, per_page: '1' }).then(function (rs) { return rs.map(function (r) { return company(r, id); }); })
        : ask({ q: q, per_page: '8', departement: '37', etat_administratif: 'A' }).catch(function () { return []; }).then(function (rs) { return rs.length ? rs : ask({ q: q, per_page: '8', etat_administratif: 'A' }); }).then(function (rs) { return rs.map(function (r) { return company(r, ''); }); });
      go.then(function (cs) {
        if (!cs.length) { out.textContent = byNumber ? 'Aucune entreprise pour ce numéro : vérifiez le SIRET (14 chiffres) ou le SIREN (9).' : 'Aucune société trouvée pour « ' + q + ' » : essayez un autre mot du nom, ou le SIRET.'; return; }
        if (byNumber) fill(cs[0]); else list(cs, q);
      }).catch(function () { out.textContent = 'Recherche par le serveur…'; f.submit(); });
    });
  });
  // the signature pads (an agreement countersigned, a check-in signed by the client, the workshop's
  // signature for the certificates): drawn with a finger or the mouse; « pad--opt » may stay empty
  onPage(function () { Array.prototype.forEach.call(d.querySelectorAll('canvas.pad'), function (cv) {
    var x = null, w = 0, h = 0, dirty = false, last = null;
    function setup() {
      if (x || !cv.clientWidth) return;
      var r = window.devicePixelRatio || 1;
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w * r; cv.height = h * r;
      x = cv.getContext('2d'); x.scale(r, r); x.lineWidth = 2.4; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#111';
    }
    setup();
    var fold = cv.closest('details');
    if (fold) fold.addEventListener('toggle', setup);
    function at(e) { var b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
    cv.addEventListener('pointerdown', function (e) { setup(); last = at(e); try { cv.setPointerCapture(e.pointerId); } catch (err) {} e.preventDefault(); });
    cv.addEventListener('pointermove', function (e) { if (!last || !x) return; var q = at(e); x.beginPath(); x.moveTo(last[0], last[1]); x.lineTo(q[0], q[1]); x.stroke(); last = q; dirty = true; e.preventDefault(); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (k) { cv.addEventListener(k, function () { last = null; }); });
    var f = cv.closest('form'), clr = cv.parentNode.querySelector('[data-clear]') || f.querySelector('[data-clear]');
    if (clr) clr.addEventListener('click', function () { if (x) x.clearRect(0, 0, w, h); dirty = false; });
    f.addEventListener('submit', function (e) {
      var out = f.querySelector('[name=' + (cv.getAttribute('data-out') || 'image') + ']');
      if (dirty) { out.value = cv.toDataURL('image/png'); return; }
      if (cv.classList.contains('pad--opt')) return;
      e.preventDefault(); alert('Signez dans le cadre blanc.');
    });
  }); });
  // photos: made lighter in the browser before they leave (1600 px, JPEG): a phone's photo of
  // 4 MB goes as 300 KB
  onPage(function () { Array.prototype.forEach.call(d.querySelectorAll('input[type=file][data-compress]'), function (inp) {
    if (!window.DataTransfer || !window.createImageBitmap) return;
    var busy = false;
    inp.addEventListener('change', function () {
      var files = Array.prototype.slice.call(inp.files || []);
      if (!files.length || busy) return;
      busy = true;
      var form = inp.closest('form'), btns = form.querySelectorAll('button');
      Array.prototype.forEach.call(btns, function (b) { b.disabled = true; });
      Promise.all(files.map(function (file) {
        if (!/^image\//.test(file.type)) return Promise.resolve(null);
        return createImageBitmap(file).then(function (img) {
          var k = Math.min(1, 1600 / Math.max(img.width, img.height));
          var c = d.createElement('canvas');
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          return new Promise(function (ok) { c.toBlob(function (bl) { ok(bl ? new File([bl], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file); }, 'image/jpeg', 0.82); });
        }).catch(function () { return file; });
      })).then(function (out) {
        var dt = new DataTransfer();
        out.forEach(function (f) { if (f) dt.items.add(f); });
        inp.files = dt.files;
      }).finally(function () { busy = false; Array.prototype.forEach.call(btns, function (b) { b.disabled = false; }); });
    });
  }); });
  // « Écrire » (a client's card): attachments added in several goes (a browser keeps only its last
  // choice), listed with their weight, one taken off with ×; past 25 MB together (Gmail's limit)
  // or with a type Gmail refuses, the form is not sent
  onPage(function () { Array.prototype.forEach.call(d.querySelectorAll('input[type=file][data-attach]'), function (inp) {
    var form = inp.closest('form'), list = form.querySelector('[data-attach-list]'), sum = form.querySelector('[data-attach-sum]');
    var max = Number(inp.getAttribute('data-max')) || 0, blocked = (inp.getAttribute('data-blocked') || '').split(' ');
    var first = sum ? sum.textContent : '', kept = Array.prototype.slice.call(inp.files || []);
    function mo(n) { return n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' Mo' : Math.max(1, Math.round(n / 1024)) + ' Ko'; }
    function put(files) {
      kept = files;
      try { var dt = new DataTransfer(); files.forEach(function (f) { dt.items.add(f); }); inp.files = dt.files; } catch (err) { kept = Array.prototype.slice.call(inp.files || []); }
      show();
    }
    function show() {
      var total = 0, bad = '';
      list.textContent = '';
      kept.forEach(function (f, n) {
        total += f.size;
        var m = /\.([a-z0-9_]+)$/i.exec(f.name), ext = m ? m[1].toLowerCase() : '';
        if (ext && blocked.indexOf(ext) >= 0 && !bad) bad = 'Gmail refuse les fichiers .' + ext + ' (« ' + f.name + ' ») : retirez-le.';
        var li = d.createElement('li'), b = d.createElement('b'), s = d.createElement('span'), x = d.createElement('button');
        b.textContent = f.name; s.textContent = mo(f.size);
        x.type = 'button'; x.className = 'attachlist__x'; x.textContent = '×'; x.setAttribute('aria-label', 'Retirer ' + f.name);
        x.addEventListener('click', function () { put(kept.filter(function (g, i) { return i !== n; })); });
        li.appendChild(b); li.appendChild(s); li.appendChild(x);
        list.appendChild(li);
      });
      list.hidden = !kept.length;
      if (!bad && max && total > max) bad = 'Trop lourd : ' + mo(total) + ' pour 25 Mo au plus (la limite de Gmail). Retirez un fichier.';
      inp.setCustomValidity(bad);
      if (sum) { sum.textContent = bad || (kept.length ? kept.length + ' fichier' + (kept.length > 1 ? 's' : '') + ' · ' + mo(total) + ' sur 25 Mo' : first); sum.classList.toggle('is-bad', !!bad); }
    }
    inp.addEventListener('change', function () {
      var all = kept.slice();
      Array.prototype.forEach.call(inp.files || [], function (f) {
        if (!all.some(function (g) { return g.name === f.name && g.size === f.size && g.lastModified === f.lastModified; })) all.push(f);
      });
      put(all);
    });
    // a heavy sending takes a while from a phone: said under the field until it is done
    form.addEventListener('submit', function (e) {
      var sub = e.submitter || null;
      if (!kept.length || !sum || (sub && sub.getAttribute('formtarget'))) return;
      sum.textContent = 'Envoi en cours (' + mo(kept.reduce(function (a, f) { return a + f.size; }, 0)) + ') : gardez la page ouverte, cela peut prendre un moment.';
      if (sub && window.MutationObserver) {
        var watch = new MutationObserver(function () { if (!sub.hasAttribute('aria-busy')) { watch.disconnect(); show(); } });
        watch.observe(sub, { attributes: true, attributeFilter: ['aria-busy'] });
      }
    });
    if (kept.length) show();
  }); });
  // gestures on a phone: a quote card slid to the left shows its statuses; the page pulled down
  // from its top is reloaded
  if ('ontouchstart' in window) {
    onPage(function () { Array.prototype.forEach.call(d.querySelectorAll('[data-swipe]'), function (row) {
      var card = row.querySelector('.q'), acts = row.querySelector('.qswipe__acts'), x0 = 0, y0 = 0, dx = 0, on = false, open = false, lock = '';
      if (!card || !acts) return;
      function set(v, anim) { card.style.transition = anim ? 'transform .25s' : 'none'; card.style.transform = v ? 'translateX(' + v + 'px)' : ''; }
      card.addEventListener('touchstart', function (e) { var t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; dx = 0; on = true; lock = ''; }, { passive: true });
      card.addEventListener('touchmove', function (e) {
        if (!on) return;
        var t = e.touches[0], mx = t.clientX - x0, my = t.clientY - y0;
        if (!lock) lock = Math.abs(mx) > Math.abs(my) + 4 ? 'x' : Math.abs(my) > 8 ? 'y' : '';
        if (lock !== 'x') return;
        e.preventDefault();
        dx = Math.max(-acts.offsetWidth - 20, Math.min(0, mx + (open ? -acts.offsetWidth : 0)));
        set(dx);
      }, { passive: false });
      card.addEventListener('touchend', function () {
        if (!on) return;
        on = false;
        if (lock !== 'x') return;
        open = dx < -acts.offsetWidth / 2;
        set(open ? -acts.offsetWidth : 0, true);
      });
      card.addEventListener('click', function (e) { if (open || lock === 'x') { e.preventDefault(); if (open && lock !== 'x') { open = false; set(0, true); } } });
    }); });
    (function () {
      var y0 = -1, pull = 0, tip = null;
      d.addEventListener('touchstart', function (e) { y0 = window.scrollY <= 0 && !e.target.closest('input,textarea,select,canvas,[data-swipe]') ? e.touches[0].clientY : -1; pull = 0; }, { passive: true });
      d.addEventListener('touchmove', function (e) {
        if (y0 < 0) return;
        pull = e.touches[0].clientY - y0;
        if (pull <= 0) return;
        if (!tip) { tip = d.createElement('div'); tip.className = 'pulltip'; d.body.appendChild(tip); }
        tip.style.transform = 'translate(-50%,' + Math.min(90, pull / 2) + 'px)';
        tip.textContent = pull > 120 ? '↻ Relâcher pour actualiser' : '↓ Tirer pour actualiser';
        tip.classList.toggle('is-ready', pull > 120);
      }, { passive: true });
      d.addEventListener('touchend', function () {
        if (y0 < 0) return;
        if (tip) { if (pull > 120) { tip.textContent = '↻ Actualisation…'; var gone = tip; tip = null; setTimeout(function () { gone.remove(); }, 900); reload(); } else { tip.remove(); tip = null; } }
        y0 = -1;
      });
    })();
  }
  // a quote written: a service of the catalogue fills its line; the lines and the total follow
  onPage(function () {
    var form = d.querySelector('[data-devis]');
    if (!form) return;
    var cat = {};
    try { cat = JSON.parse(form.getAttribute('data-catalog') || '{}'); } catch (e) {}
    var num = function (v) { var n = parseFloat(String(v || '').replace(/\s|€/g, '').replace(',', '.')); return isFinite(n) ? n : 0; };
    var money = function (n) { return n.toLocaleString('fr-FR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €'; };
    var sum = function () {
      var gross = 0;
      form.querySelectorAll('.dline').forEach(function (row) {
        var label = row.querySelector('[name=l_label]').value.trim();
        var t = num(row.querySelector('[name=l_qty]').value || '1') * num(row.querySelector('[name=l_unit]').value);
        row.querySelector('[data-dtot]').textContent = label && t ? money(t) : '';
        if (label) gross += t;
      });
      var v = num(form.querySelector('[name=remise]').value);
      var off = form.querySelector('[name=remise_type]').value === 'amount' ? Math.min(gross, v) : gross * Math.min(100, v) / 100;
      off = Math.round(off * 100) / 100;
      // a promotion code: on the lines of its services (window tint, lights), else on all
      var code = form.querySelector('[data-dcode]'), codeOff = 0, codeName = '';
      if (code && code.value) {
        var o = code.selectedOptions[0], svc = (o.getAttribute('data-svc') || '').split(',').filter(Boolean), base = 0;
        form.querySelectorAll('.dline').forEach(function (row) {
          var label = row.querySelector('[name=l_label]').value.trim();
          var kind = /vitres? teint|pare-brise/i.test(label) ? 'tint' : /feux/i.test(label) ? 'lights' : 'other';
          if (label && (!svc.length || svc.indexOf(kind) >= 0)) base += num(row.querySelector('[name=l_qty]').value || '1') * num(row.querySelector('[name=l_unit]').value);
        });
        var pct = num(o.getAttribute('data-pct')), amt = num(o.getAttribute('data-amt'));
        codeOff = o.hasAttribute('data-fixed') ? num(o.getAttribute('data-fixed')) : pct ? base * pct / 100 : Math.min(base, amt);
        codeOff = Math.round(Math.min(gross, codeOff) * 100) / 100;
        codeName = code.value === 'autre' ? o.getAttribute('data-name') || '' : code.value;
      }
      var allOff = Math.round(Math.min(gross, off + codeOff) * 100) / 100;
      var net = Math.round((gross - allOff) * 100) / 100;
      form.querySelector('[data-dtotal]').textContent = money(net);
      form.querySelector('[data-dgross]').textContent = allOff ? money(gross) + (codeOff ? ' − ' + money(codeOff) + ' (code ' + codeName + ')' : '') + (off ? ' − ' + money(off) + ' de remise' : '') : '';
      // a gift card: under the total (what is left to pay); another card: its sum checked when saved
      var card = form.querySelector('[data-dcard]'), other = form.querySelector('[data-dcardother]'), giftBox = form.querySelector('[data-dgift]');
      if (card && other) other.hidden = card.value !== 'autre';
      if (card && giftBox) {
        var ga = card.value ? num(card.selectedOptions[0].getAttribute('data-amount')) : 0;
        giftBox.textContent = !card.value ? '' : card.value === 'autre' && !ga ? 'Carte cadeau : son montant est vérifié à l’enregistrement' : 'Carte cadeau − ' + money(Math.min(ga, net)) + ' · reste à payer ' + money(Math.round((net - Math.min(ga, net)) * 100) / 100);
      }
      off = allOff;
      // the deposit: a percentage or an amount (empty: the usual percentage)
      var dep = form.querySelector('[data-ddep]');
      if (dep) {
        var total = Math.round((gross - off) * 100) / 100, a = form.querySelector('[name=acompte]'), raw = a.value.trim();
        var d = form.querySelector('[name=acompte_type]').value === 'amount' && raw ? num(raw) : total * Math.min(100, raw ? num(raw) : num(a.getAttribute('placeholder'))) / 100;
        d = Math.round(Math.max(0, Math.min(total, d)) * 100) / 100;
        dep.textContent = money(d);
        form.querySelector('[data-drest]').textContent = 'reste ' + money(Math.round((total - d) * 100) / 100) + ' à l’atelier';
      }
    };
    form.addEventListener('change', function (e) {
      var s = e.target.closest('[data-dpreset]');
      if (s && cat[s.value]) {
        var row = s.closest('.dline'), x = cat[s.value];
        row.querySelector('[name=l_label]').value = x.label;
        row.querySelector('[name=l_detail]').value = x.detail || '';
        if (x.unit !== '' && x.unit !== null) row.querySelector('[name=l_unit]').value = String(x.unit).replace('.', ',');
        if (!row.querySelector('[name=l_qty]').value) row.querySelector('[name=l_qty]').value = '1';
      }
      sum();
    });
    form.addEventListener('input', sum);
    // « Un autre code (le taper)… »: checked as it is typed, its discount in the total at once
    var codeSel = form.querySelector('[data-dcode]'), codeIn = form.querySelector('[data-dcodeother]'), codeMsg = form.querySelector('[data-dcodemsg]'), codeT, codeN = 0;
    if (codeSel && codeIn && codeMsg) {
      var free = codeSel.querySelector('option[value=autre]');
      var rule = function (j) {
        ['pct', 'amt', 'svc'].forEach(function (k) { free.removeAttribute('data-' + k); });
        free.setAttribute('data-name', (j && j.code) || '');
        if (j && j.ok) {
          free.setAttribute('data-pct', j.percent);
          free.setAttribute('data-amt', j.amount);
          free.setAttribute('data-svc', j.services.join(','));
        }
        codeMsg.textContent = (j && j.text) || '';
        codeMsg.hidden = !codeMsg.textContent || codeSel.value !== 'autre';
        codeMsg.classList.toggle('is-bad', !!j && !j.ok);
        sum();
      };
      codeSel.addEventListener('change', function () {
        codeIn.hidden = codeSel.value !== 'autre';
        codeMsg.hidden = codeSel.value !== 'autre' || !codeMsg.textContent;
        if (codeSel.value === 'autre') codeIn.focus();
      });
      codeIn.addEventListener('input', function () {
        clearTimeout(codeT);
        var n = ++codeN;
        if (!codeIn.value.trim()) return rule(null);
        codeT = setTimeout(function () {
          fetch(codeIn.getAttribute('data-dcodeother') + '?c=' + encodeURIComponent(codeIn.value), { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) { if (n === codeN) rule(j); }).catch(function () {});
        }, 350);
      });
    }
    sum();
    // the message, while untouched: written again from the lines, the time, the deposit — by Claude
    // for the client when the workshop has its key (data-dai: a few seconds, said under the
    // message), else from the lines at once. Written for the client and not ready yet when the page
    // opened (data-dpending): asked for at once. Typed into meanwhile: what comes back is dropped.
    var msg = form.querySelector('[data-dmsg]'), auto = form.querySelector('[name=msg_auto]'), aiIn = form.querySelector('[name=msg_ai]'), st = form.querySelector('[data-dmsgst]'), mt, seq = 0;
    var ai = !!msg && msg.hasAttribute('data-dai'), whoFor = msg ? msg.getAttribute('data-dwho') || 'le client' : '';
    var same = function () { return msg && auto && msg.value.replace(/\r/g, '').trim() === auto.value.replace(/\r/g, '').trim(); };
    var say = function (t, kind) {
      if (!st) return;
      st.textContent = t || '';
      st.hidden = !t;
      st.className = 'dmsgst' + (kind ? ' is-' + kind : '');
    };
    // (the fields the message does not speak of: no new message for them)
    var speaks = function (el) { return !el || !el.name || /^(l_|remise|acompte|duree|civilite|accepter|apres|rdv_date|rdv_heure)/.test(el.name); };
    // « RDV fixé + acompte »: its date and time shown with it only
    var drdv = form.querySelector('[data-drdv]');
    if (drdv) form.addEventListener('change', function (e) {
      if (e.target.name === 'apres') drdv.hidden = e.target.value !== 'rdv';
    });
    var rewrite = function (e, now) {
      if (!msg || !same() || (e && (e.target === msg || !speaks(e.target)))) return;
      clearTimeout(mt);
      mt = setTimeout(function () {
        var n = ++seq;
        if (ai) {
          say('✍️ Rédaction du message pour ' + whoFor + '…', 'busy');
          msg.classList.add('is-writing');
        }
        fetch(msg.getAttribute('data-dmsg'), { method: 'POST', body: new FormData(form), credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) {
          if (n !== seq) return;
          msg.classList.remove('is-writing');
          if (j && j.stale) return say('Les prestations ont changé : relisez le message, les prix y sont cités.', 'warn');
          if (!j || !j.ok) return say('');
          if (!same()) return say(ai ? 'Vous avez modifié le message : il est gardé tel quel.' : '');
          msg.value = j.message;
          auto.value = j.message;
          if (aiIn) aiIn.value = j.ai || '';
          say(j.ai ? '✨ Message écrit pour ' + whoFor + ', d’après sa demande : relisez-le, ajustez si besoin.' : '', 'done');
        }).catch(function () {
          if (n !== seq) return;
          msg.classList.remove('is-writing');
          say('');
        });
      }, now ? 0 : ai ? 1200 : 450);
    };
    form.addEventListener('change', rewrite);
    form.addEventListener('input', rewrite);
    if (msg && msg.hasAttribute('data-dpending')) rewrite(null, true);
    // « Rendez-vous proposés »: the next free slots for the quote's length, asked for once the page is
    // open and again when its lines or its time change; 4 ticked at most
    var sl = form.querySelector('[data-dslots]');
    if (sl) {
      var slist = sl.querySelector('[data-dslotlist]'), sst = sl.querySelector('[data-dslotst]'), sseq = 0, stt;
      var on = form.querySelector('[data-dslotson]');
      var ticked = function () { return slist.querySelectorAll('input[name=creneau]:checked').length; };
      var count = function () {
        var n = ticked();
        if (!slist.querySelector('input[name=creneau]')) return (sst.textContent = '');
        sst.textContent = n ? n + (n > 1 ? ' créneaux proposés' : ' créneau proposé') + ' dans l’e-mail, vérifiés encore à l’envoi.' : 'Aucun créneau coché : le client choisira lui-même dans l’agenda (bouton « Je choisis mon créneau »).';
      };
      // (« Devis seul » or « RDV fixé + acompte »: no slot proposed)
      var off = function () {
        var cur = form.querySelector('[name=apres]:checked'), no = !!cur && cur.value !== 'reserver';
        sl.classList.toggle('is-off', no);
        var w = sl.querySelector('.dslots__off');
        w.hidden = !no;
        if (no) w.textContent = cur.value === 'rdv' ? '« RDV fixé + acompte » : le rendez-vous est celui que vous fixez, aucun autre créneau dans l’e-mail.' : '« Devis seul » : aucun créneau ni bouton de réservation dans l’e-mail.';
      };
      var loadSlots = function () {
        var n = ++sseq;
        slist.classList.add('is-busy');
        fetch(sl.getAttribute('data-dslots'), { method: 'POST', body: new FormData(form), credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) {
          if (n !== sseq) return;
          slist.classList.remove('is-busy');
          if (!j || !j.ok) { slist.innerHTML = '<p class="dim" style="margin:0"></p>'; slist.firstChild.textContent = (j && j.error) || 'Agenda indisponible : les créneaux libres seront proposés à l’envoi.'; return; }
          slist.innerHTML = j.html;
          var m = sl.querySelector('[data-dslotmin]');
          if (m && j.label) m.textContent = j.label;
          count();
        }).catch(function () {
          if (n !== sseq) return;
          slist.classList.remove('is-busy');
          sst.textContent = 'Agenda injoignable pour le moment : les créneaux libres seront proposés à l’envoi.';
        });
      };
      form.addEventListener('change', function (e) {
        var t = e.target;
        if (t.name === 'creneau') {
          if (t.checked && ticked() > 4) { t.checked = false; sst.textContent = '4 créneaux au plus : décochez-en un d’abord.'; return; }
          return count();
        }
        if (t.name === 'apres') return off();
        if (t === on) { sl.classList.toggle('is-closed', !on.checked); if (on.checked) loadSlots(); return; }
        if (/^(l_|duree)/.test(t.name || '') && (!on || on.checked)) { clearTimeout(stt); stt = setTimeout(loadSlots, 700); }
      });
      // (a line taken off: its time too)
      form.addEventListener('input', function (e) {
        if (e.target.name === 'l_label' && !e.target.value && (!on || on.checked)) { clearTimeout(stt); stt = setTimeout(loadSlots, 700); }
      });
      slist.addEventListener('click', function (e) {
        var b = e.target.closest('[data-slmorebtn]');
        if (!b) return;
        slist.querySelectorAll('[data-slmore]').forEach(function (x) { x.hidden = false; });
        b.remove();
      });
      off();
      // (the slots asked for only when the workshop proposes some)
      if (!on || on.checked) loadSlots();
    }
  });
  // « Blocs au choix » (Nouveau RDV, 28 November 2026): a big job spread by hand; the hours placed
  // against the hours planned; the first block is the appointment's date and time
  onPage(function () {
    var box = d.querySelector('[data-blocs]');
    if (!box) return;
    var form = box.closest('form'), list = box.querySelector('[data-bloc-list]'), sum = box.querySelector('[data-bloc-sum]');
    var mins = function (t) { var p = String(t || '').split(':'); return p.length === 2 ? Number(p[0]) * 60 + Number(p[1]) : NaN; };
    var fmtH = function (m) { var h = Math.floor(m / 60), r = m % 60; return h + ' h' + (r ? ' ' + (r < 10 ? '0' : '') + r : ''); };
    var on = function () { var r = form.querySelector('[name=creneau][value=blocs]'); return !!r && r.checked; };
    var rows = function () { return Array.prototype.slice.call(list.querySelectorAll('.bloc')); };
    var val = function (row, n) { return row.querySelector('[name=' + n + ']').value; };
    var update = function () {
      var total = 0, first = '';
      rows().forEach(function (row) {
        var dd = val(row, 'bloc_date'), a = mins(val(row, 'bloc_de')), z = mins(val(row, 'bloc_a'));
        if (dd && z > a) { total += z - a; var k = dd + ' ' + val(row, 'bloc_de'); if (!first || k < first) first = k; }
      });
      var want = Number(form.getAttribute('data-minutes')) || 0;
      sum.textContent = fmtH(total) + ' placées' + (want ? ' sur ' + fmtH(want) + ' prévues' + (total < want ? ' · reste ' + fmtH(want - total) + ' à placer' : total > want ? ' · ' + fmtH(total - want) + ' de plus' : ' ✓') : '');
      if (on() && first) {
        var dt = d.getElementById('r-date'), hr = d.getElementById('r-heure');
        if (dt) dt.value = first.slice(0, 10);
        if (hr) hr.value = first.slice(11);
      }
    };
    var nextDay = function (dd) {
      var x = new Date((dd || new Date().toISOString().slice(0, 10)) + 'T12:00:00Z');
      do { x.setUTCDate(x.getUTCDate() + 1); } while (x.getUTCDay() === 0 || x.getUTCDay() === 6);
      return x.toISOString().slice(0, 10);
    };
    var add = function (dd, a, z) {
      var last = rows().slice(-1)[0], row = last.cloneNode(true);
      row.querySelector('[name=bloc_date]').value = dd;
      row.querySelector('[name=bloc_de]').value = a;
      row.querySelector('[name=bloc_a]').value = z;
      list.appendChild(row);
    };
    box.addEventListener('click', function (e) {
      var t = e.target.closest('button');
      if (!t) return;
      var all = rows(), last = all[all.length - 1];
      if (t.hasAttribute('data-bloc-add')) {
        // after a morning: the afternoon of the same day; else the next working day, same hours
        if (mins(val(last, 'bloc_a')) <= 12 * 60) add(val(last, 'bloc_date'), '13:00', '17:00');
        else add(nextDay(val(last, 'bloc_date')), val(last, 'bloc_de') || '08:00', val(last, 'bloc_a') || '12:00');
      } else if (t.hasAttribute('data-bloc-day')) {
        var nd = nextDay(val(last, 'bloc_date'));
        add(nd, '08:00', '12:00');
        add(nd, '13:00', '17:00');
      } else if (t.hasAttribute('data-bloc-del')) {
        var row = t.closest('.bloc');
        if (all.length > 1) row.remove();
        else row.querySelectorAll('input').forEach(function (x) { x.value = ''; });
      } else return;
      update();
    });
    box.addEventListener('input', update);
    form.addEventListener('change', function (e) { if (e.target.name === 'creneau') update(); });
    if (w.MutationObserver) new MutationObserver(update).observe(form, { attributes: true, attributeFilter: ['data-minutes'] });
    update();
  });
  // « Avis Google à demander »: three at first, the others on demand
  d.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-revmorebtn]');
    if (!b) return;
    var box = b.closest('section');
    if (box) Array.prototype.forEach.call(box.querySelectorAll('[data-revmore]'), function (x) { x.hidden = false; });
    b.remove();
  });
  // « Il me manque des infos »: down to the answer, the message ready to type
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-qpath-reply]');
    if (!a) return;
    var box = d.getElementById('repondre'), t = d.getElementById('q-msg');
    if (!box) return;
    e.preventDefault();
    box.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    if (t) setTimeout(function () { t.focus({ preventScroll: true }); var n = t.value.length; try { t.setSelectionRange(n, n); } catch (x) {} }, reduce ? 0 : 450);
  });
  // a note opened on the screen: Échap closes it
  d.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && /^#(note|heure)-/.test(location.hash)) location.hash = 'ferme';
  });
  // smileys (26 November 2026): in every field where one writes to a client or for oneself (the
  // messages, the notes, the captions, the subject of an appointment), a 😊 in its corner while it
  // is being written; touched, a grid of smileys, the latest used first; one touched goes where
  // the cursor is, the field keeps the focus (the phone's keyboard stays open). Not in the fields
  // printed only on a PDF (data-noemoji: its fonts have no smileys, they are left out there).
  (function () {
    var LIST = ['😊', '🙂', '😉', '😁', '😄', '😅', '😂', '🤩', '😍', '🥰', '😎', '🤔', '😮', '🙏', '👍', '👌', '🤝', '💪', '👏', '🙌', '👋', '✌️', '✨', '🔥', '⭐', '🌟', '💯', '✅', '❌', '⚠️', '❗', '❓', '📅', '⏰', '🕗', '📍', '📞', '📧', '💬', '📸', '🎬', '🚗', '🚙', '🏎️', '🚐', '🛻', '🏍️', '🔧', '🛠️', '🧽', '💧', '🖤', '🤍', '❤️', '💛', '🧡', '💙', '🎁', '🎉', '🎄', '❄️', '☀️', '🌙', '💶', '💳', '🧾', '🏆', '🤞'];
    var KEY = 'sc-emo', fab = null, pop = null, field = null, hideT = 0;
    var ok = function (el) { return !!el && !el.readOnly && !el.disabled && !el.hasAttribute('data-noemoji') && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && el.hasAttribute('data-emoji'))); };
    var recent = function () { try { return JSON.parse(localStorage.getItem(KEY) || '[]').filter(function (x) { return LIST.indexOf(x) >= 0; }).slice(0, 8); } catch (e) { return []; } };
    var remember = function (x) { try { var r = recent().filter(function (y) { return y !== x; }); r.unshift(x); localStorage.setItem(KEY, JSON.stringify(r.slice(0, 8))); } catch (e) {} };
    function hide() {
      if (fab) fab.hidden = true;
      if (pop) pop.hidden = true;
      field = null;
    }
    function place() {
      if (!field || !fab) return;
      if (!field.isConnected) return hide();
      var r = field.getBoundingClientRect();
      if (!r.width) return hide();
      var ta = field.tagName === 'TEXTAREA';
      fab.style.top = (r.top + w.scrollY + (ta ? r.height - 40 : (r.height - 34) / 2)) + 'px';
      fab.style.left = (r.left + w.scrollX + r.width - 41) + 'px';
      if (!pop.hidden) {
        var ph = pop.offsetHeight, pw = pop.offsetWidth;
        var below = r.bottom + 8 + ph < w.innerHeight || r.top - 8 - ph < 0;
        pop.style.top = ((below ? r.bottom + 8 : r.top - 8 - ph) + w.scrollY) + 'px';
        pop.style.left = (Math.max(8, Math.min(w.innerWidth - pw - 8, r.right - pw)) + w.scrollX) + 'px';
      }
    }
    function insert(t) {
      var el = field;
      if (!el) return;
      if (el.maxLength > 0 && el.value.length + t.length > el.maxLength) return;
      var a = typeof el.selectionStart === 'number' ? el.selectionStart : el.value.length;
      var b = typeof el.selectionEnd === 'number' ? el.selectionEnd : a;
      el.value = el.value.slice(0, a) + t + el.value.slice(b);
      try { el.setSelectionRange(a + t.length, a + t.length); } catch (e) {}
      if (d.activeElement !== el) { try { el.focus({ preventScroll: true }); } catch (e) {} }
      el.dispatchEvent(new Event('input', { bubbles: true }));
      remember(t);
    }
    function draw() {
      pop.textContent = '';
      var r = recent();
      r.concat(LIST.filter(function (x) { return r.indexOf(x) < 0; })).forEach(function (x, i) {
        var b = d.createElement('button');
        b.type = 'button';
        b.className = 'emo-pop__e' + (i < r.length ? ' is-recent' : '');
        b.textContent = x;
        b.setAttribute('aria-label', 'Insérer ' + x);
        pop.appendChild(b);
      });
    }
    function make() {
      fab = d.createElement('button');
      fab.type = 'button';
      fab.className = 'emo-fab';
      fab.hidden = true;
      fab.textContent = '😊';
      fab.title = 'Ajouter un smiley';
      fab.setAttribute('aria-label', 'Ajouter un smiley');
      pop = d.createElement('div');
      pop.className = 'emo-pop';
      pop.hidden = true;
      pop.setAttribute('role', 'dialog');
      pop.setAttribute('aria-label', 'Smileys');
      d.body.appendChild(fab);
      d.body.appendChild(pop);
      // pressed without taking the focus from the field: the cursor stays where it was
      [fab, pop].forEach(function (el) {
        el.addEventListener('pointerdown', function (e) { e.preventDefault(); });
        el.addEventListener('mousedown', function (e) { e.preventDefault(); });
      });
      fab.addEventListener('click', function () {
        if (pop.hidden) { draw(); pop.hidden = false; place(); } else pop.hidden = true;
      });
      pop.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('.emo-pop__e');
        if (b) insert(b.textContent);
      });
    }
    d.addEventListener('focusin', function (e) {
      var el = e.target;
      if (fab && (el === fab || pop.contains(el))) return;
      if (!ok(el)) return;
      clearTimeout(hideT);
      if (!fab) make();
      if (field !== el) pop.hidden = true;
      field = el;
      fab.hidden = false;
      place();
    });
    d.addEventListener('focusout', function (e) {
      if (e.target !== field) return;
      var to = e.relatedTarget;
      if (to && fab && (to === fab || pop.contains(to))) return;
      clearTimeout(hideT);
      hideT = setTimeout(function () { if (field && d.activeElement !== field) hide(); }, 160);
    });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && pop && !pop.hidden) { pop.hidden = true; e.stopPropagation(); }
    }, true);
    d.addEventListener('input', function (e) { if (e.target === field) place(); });
    w.addEventListener('scroll', place, { passive: true });
    w.addEventListener('resize', place, { passive: true });
  })();
  // a form sent once: a second tap while the page loads (« Espèces » twice…) does nothing; the
  // forms that send themselves (fetch) are left alone (their handler stopped the default first)
  d.addEventListener('submit', function (e) {
    var f = e.target;
    if (e.defaultPrevented || !f || String(f.method).toLowerCase() !== 'post' || f.target === '_blank') return;
    if (f.getAttribute('data-sent')) return e.preventDefault();
    f.setAttribute('data-sent', '1');
    setTimeout(function () { f.removeAttribute('data-sent'); }, 8000);
  });
  window.addEventListener('pageshow', function () {
    d.querySelectorAll('form[data-sent]').forEach(function (f) { f.removeAttribute('data-sent'); });
  });
  // a button that acts at once (« Envoyer le devis »): asked once more
  d.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-confirm]');
    if (b && !window.confirm(b.getAttribute('data-confirm'))) e.preventDefault();
  });
  // the import of a client file: a column changed, the preview follows
  d.addEventListener('change', function (e) {
    var s = e.target.closest && e.target.closest('[data-autosubmit]');
    if (s && s.form) { if (s.form.requestSubmit) s.form.requestSubmit(); else s.form.submit(); }
  });
  // the client card: « + Ajouter un autre véhicule » opens the form of its cars, ready to type
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-addcar]');
    var box = d.getElementById('ajout-vehicule');
    if (!a || !box) return;
    e.preventDefault();
    box.open = true;
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(function () { var i = box.querySelector('input'); if (i) i.focus({ preventScroll: true }); }, 350);
  });
  // « Nouvelle facture » (9 December 2026): a service of the catalogue fills in its price and its
  // words; the total follows what is typed
  onPage(function () {
    var f = d.querySelector('form[data-invcat]');
    if (!f) return;
    var cat = {};
    try { cat = JSON.parse(f.getAttribute('data-invcat') || '{}'); } catch (e) {}
    var num = function (v) { var n = parseFloat(String(v || '').replace(/\s|€/g, '').replace(',', '.')); return isFinite(n) ? n : 0; };
    var out = f.querySelector('[data-invtot]');
    function total() {
      var t = 0;
      Array.prototype.forEach.call(f.querySelectorAll('.invrow'), function (r) {
        var l = r.querySelector('[name="l_label"]'), q = r.querySelector('[name="l_qty"]'), u = r.querySelector('[name="l_unit"]');
        if (l && l.value.trim()) t += (num(q && q.value) || 1) * num(u && u.value);
      });
      var rem = f.querySelector('[name="remise"]');
      t = Math.max(0, t - Math.min(t, num(rem && rem.value)));
      if (out) out.textContent = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(Math.round(t * 100) / 100);
    }
    f.addEventListener('input', total);
    f.addEventListener('change', function (e) {
      var el = e.target;
      if (!el || el.name !== 'l_label') return;
      var c = cat[el.value.trim()], row = el.closest('.invrow');
      if (!c || !row) return;
      var u = row.querySelector('[name="l_unit"]'), dt = row.querySelector('[name="l_detail"]');
      if (u && !u.value && c.unit !== '' && c.unit != null) u.value = String(c.unit).replace('.', ',');
      if (dt && !dt.value && c.detail) dt.value = c.detail;
      total();
    });
  });
  // « Nouveau RDV »: a gift card of the client, or a promotion code going on, touched: the field
  // filled (the recap follows); touched again: emptied (10 December 2026)
  var CHIPS = [['[data-cardchips]', 'data-card', 'r-carte'], ['[data-codechips]', 'data-code', 'r-code']];
  function chipsMark(box, attr, v) {
    Array.prototype.forEach.call(d.querySelectorAll(box + ' [' + attr + ']'), function (x) { x.classList.toggle('is-on', !!v && x.getAttribute(attr) === v); x.setAttribute('aria-pressed', !!v && x.getAttribute(attr) === v ? 'true' : 'false'); });
  }
  d.addEventListener('click', function (e) {
    CHIPS.forEach(function (c) {
      var k = e.target.closest && e.target.closest(c[0] + ' [' + c[1] + ']');
      if (!k) return;
      var inp = d.getElementById(c[2]);
      if (!inp) return;
      inp.value = k.classList.contains('is-on') ? '' : k.getAttribute(c[1]);
      chipsMark(c[0], c[1], inp.value);
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      inp.dispatchEvent(new Event('change', { bubbles: true }));
    });
  });
  // (typed by hand: the chip of the same code lit)
  d.addEventListener('input', function (e) {
    CHIPS.forEach(function (c) { if (e.target && e.target.id === c[2]) chipsMark(c[0], c[1], e.target.value.trim().toUpperCase()); });
  });
  /** the client's active gift cards under « Carte cadeau »: one touch fills it in */
  function giftChips(list) {
    var chips = d.querySelector('[data-cardchips]');
    if (!chips) return;
    chips.textContent = '';
    if (!(list || []).length) return;
    var hp = d.createElement('p'); hp.className = 'hint'; hp.style.margin = '6px 0 4px'; hp.textContent = 'Ses cartes actives (touchez pour l’utiliser) :'; chips.appendChild(hp);
    var cur = (d.getElementById('r-carte') || {}).value || '';
    list.forEach(function (g) {
      var k = d.createElement('button'); k.type = 'button'; k.className = 'slot' + (cur.toUpperCase() === g.code ? ' is-on' : ''); k.setAttribute('data-card', g.code); k.setAttribute('aria-pressed', cur.toUpperCase() === g.code ? 'true' : 'false');
      k.textContent = g.code + ' · ' + new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(g.balance);
      chips.appendChild(k);
    });
  }
  // a client typed by hand: its gift cards found by its e-mail
  d.addEventListener('change', function (e) {
    var m = e.target;
    if (!m || m.id !== 'r-email' || !d.querySelector('[data-cardchips]')) return;
    var v = m.value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return;
    fetch('/atelier/rdv/clients?q=' + encodeURIComponent(v), { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) {
      if (m.value.trim().toLowerCase() !== v) return;
      var c = (j.clients || []).filter(function (x) { return String(x.email || '').toLowerCase() === v; })[0];
      giftChips(c ? c.gifts : []);
    }).catch(function () {});
  });
  // « Dépôt de véhicule »: a client of the file, its name, phone and car filled in
  onPage(function () {
    var q = d.querySelector('[data-depotpick]'), out = d.querySelector('[data-depotres]'), t;
    if (!q || !out) return;
    function set(id, v) { var el = d.getElementById(id); if (el && v != null) el.value = v; }
    q.addEventListener('input', function () {
      clearTimeout(t);
      var v = q.value.trim();
      if (v.length < 2) { out.textContent = ''; return; }
      t = setTimeout(function () {
        fetch('/atelier/rdv/clients?q=' + encodeURIComponent(v), { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) {
          if (q.value.trim() !== v) return;
          out.textContent = '';
          (j.clients || []).forEach(function (c) {
            var a = d.createElement('button'); a.type = 'button'; a.className = 'hit';
            var b = d.createElement('b'); b.textContent = [c.first, c.last].filter(Boolean).join(' ') || c.email; a.appendChild(b);
            var sm = d.createElement('small'); sm.textContent = [c.phone, (c.cars[0] || {}).label].filter(Boolean).join(' · '); a.appendChild(sm);
            a.addEventListener('click', function () {
              var car = c.cars[0] || {};
              set('p-client', [c.first, c.last].filter(Boolean).join(' '));
              set('p-tel', c.phone || '');
              set('p-mail', c.email || '');
              set('p-veh', [car.make, car.model].filter(Boolean).join(' ') || car.label || '');
              set('p-plaque', car.plate || c.plate || '');
              // (« Nouvelle facture »: the first and last names apart, the company, the client's card)
              set('p-prenom', c.first || '');
              set('p-nom', c.last || '');
              set('p-societe', c.company || '');
              set('p-clientid', c.id || '');
              out.textContent = '';
              var ok = d.createElement('p'); ok.className = 'picked-client'; var bb = d.createElement('b'); bb.textContent = '✓ ' + b.textContent; ok.appendChild(bb); out.appendChild(ok);
              q.value = '';
            });
            out.appendChild(a);
          });
          if (!(j.clients || []).length) { var e0 = d.createElement('p'); e0.className = 'dim'; e0.textContent = 'Aucun client trouvé : tapez-le ci-dessous.'; out.appendChild(e0); }
        }).catch(function () {});
      }, 220);
    });
  });
  // the week on a phone: today's column first on screen
  onPage(function () {
    var sc = d.querySelector('.wscroll'), t = sc && sc.querySelector('.wcol.is-today');
    if (!sc || !t || innerWidth > 640) return;
    sc.scrollLeft = t.offsetLeft - 46;
  });
  // a link to a folded section (« Déplacer », « Annuler »): opened, then shown
  function openAt(id) {
    var t = id && d.getElementById(id);
    if (!t || t.tagName !== 'DETAILS') return;
    t.open = true;
    t.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-opendetails]');
    if (!a) return;
    e.preventDefault();
    openAt(a.getAttribute('href').slice(1));
  });
  onPage(function (fresh) { if (fresh && location.hash) openAt(location.hash.slice(1)); });
  // the quote's editor: one line, the next one on demand
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-addline]');
    if (!a) return;
    var next = d.querySelector('.dline[data-xhidden]');
    if (next) { next.removeAttribute('data-xhidden'); var s0 = next.querySelector('select'); if (s0) s0.focus(); }
    if (!d.querySelector('.dline[data-xhidden]')) a.hidden = true;
  });
  // a line taken off the quote: emptied (the server keeps only the lines with a designation), put
  // back at the end of the hidden ones; the last line left is only emptied; the total and the
  // message follow
  d.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-delline]');
    if (!b) return;
    var row = b.closest('.dline'), box = row && row.parentNode;
    if (!row || !box) return;
    var clear = function () {
      var sel = row.querySelector('[name=l_preset]'), q = row.querySelector('[name=l_qty]');
      if (sel) sel.value = '';
      ['l_label', 'l_detail', 'l_unit'].forEach(function (k) { var el = row.querySelector('[name=' + k + ']'); if (el) el.value = ''; });
      if (q) q.value = '1';
      var t = row.querySelector('[data-dtot]');
      if (t) t.textContent = '';
    };
    var shown = box.querySelectorAll('.dline:not([data-xhidden])').length;
    var done = function () {
      clear();
      if (shown > 1) {
        row.classList.remove('is-out');
        row.setAttribute('data-xhidden', '');
        box.appendChild(row);
        var add = d.querySelector('[data-addline]');
        if (add) add.hidden = false;
      }
      var f = box.closest('form');
      if (f) f.setAttribute('data-dirty', '1');
      var lab = row.querySelector('[name=l_label]');
      if (lab) lab.dispatchEvent(new Event('input', { bubbles: true }));
    };
    if (shown > 1 && !reduce) { row.classList.add('is-out'); setTimeout(done, 180); } else done();
  });
  // « Nouveau RDV »: one row of « Autre prestation », the next one on demand
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-addrow]');
    if (!a) return;
    var next = d.querySelector('.xrow[data-xhidden]');
    if (next) { next.removeAttribute('data-xhidden'); var s0 = next.querySelector('select'); if (s0) s0.focus(); }
    if (!d.querySelector('.xrow[data-xhidden]')) a.hidden = true;
  });
  // « Rendez-vous pris… »: the last one chosen on this device, ready (téléphone, Instagram…)
  onPage(function () {
    var f = d.getElementById('rdv');
    if (!f || f.querySelector('input[name=canal]:checked')) return;
    var last = '';
    try { last = localStorage.getItem('sc-canal') || ''; } catch (e) {}
    var r = last && f.querySelector('input[name=canal][value="' + last.replace(/[^a-z]/g, '') + '"]');
    if (r) r.checked = true;
    f.addEventListener('submit', function () {
      var c = f.querySelector('input[name=canal]:checked');
      try { if (c) localStorage.setItem('sc-canal', c.value); } catch (e) {}
    });
  });
  // « Nouveau RDV »: an existing client picked, the form filled (and the price redrawn); a pro
  // opens the form filled with its card and its code
  onPage(function () {
    var q = d.querySelector('[data-clientpick]'), out = d.querySelector('[data-pickres]'), t;
    if (!q || !out) return;
    function set(id, v) { var el = d.getElementById(id); if (el && v != null) el.value = v; }
    function fillCar(c) { set('r-marque', c.make || ''); set('r-modele', c.model || ''); set('r-annee', c.year || ''); if (c.plate) set('r-plaque', c.plate); }
    function chosen(c) {
      set('r-prenom', c.first || ''); set('r-nom', c.last || ''); set('r-tel', c.phone || ''); set('r-email', c.email || '');
      // a professional client: « Professionnel » and its company (the RDV, the quote)
      var kind = d.querySelector('input[name=type][value=' + (c.company || c.ctype === 'pro' ? 'pro' : 'part') + ']');
      if (kind) kind.checked = true;
      set('r-societe', c.company || '');
      set('r-plaque', c.plate || '');
      if (c.cars.length) fillCar(c.cars[0]);
      out.textContent = '';
      var p = d.createElement('div'); p.className = 'picked-client';
      var b = d.createElement('b'); b.textContent = '✓ ' + [c.first, c.last].filter(Boolean).join(' '); p.appendChild(b);
      if (c.cars.length > 1) {
        var s = d.createElement('small'); s.textContent = 'Quel véhicule ?'; p.appendChild(s);
        var row = d.createElement('div'); row.className = 'carchips';
        c.cars.forEach(function (car, i) {
          var k = d.createElement('button'); k.type = 'button'; k.className = 'slot' + (i ? '' : ' is-on'); k.textContent = car.label;
          k.addEventListener('click', function () { fillCar(car); Array.prototype.forEach.call(row.children, function (x) { x.classList.toggle('is-on', x === k); }); var m = d.getElementById('r-prenom'); if (m) m.dispatchEvent(new Event('input', { bubbles: true })); });
          row.appendChild(k);
        });
        p.appendChild(row);
      }
      var who = d.createElement('small');
      who.textContent = [c.phone, c.email].filter(Boolean).join(' · ') || 'Pas de téléphone ni d’e-mail : complétez la fiche.';
      p.insertBefore(who, p.children[1] || null);
      var ed = d.createElement('button'); ed.type = 'button'; ed.className = 'ghost small picked-client__edit'; ed.textContent = 'Modifier la fiche';
      ed.addEventListener('click', function () { var sec = d.getElementById('rdv-client'); if (sec) sec.classList.remove('is-picked'); ed.remove(); });
      p.appendChild(ed);
      out.appendChild(p);
      var sec = d.getElementById('rdv-client');
      if (sec) sec.classList.add('is-picked');
      // (its active gift cards, under « Carte cadeau »: one touch fills it in — 9 December 2026)
      giftChips(c.gifts);
      q.value = '';
      var m = d.getElementById('r-prenom');
      if (m) m.dispatchEvent(new Event('input', { bubbles: true }));
    }
    q.addEventListener('input', function (e) {
      e.stopPropagation();
      clearTimeout(t);
      var v = q.value.trim();
      if (v.length < 2) { out.textContent = ''; return; }
      t = setTimeout(function () {
        fetch('/atelier/rdv/clients?q=' + encodeURIComponent(v), { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) {
          if (q.value.trim() !== v) return;
          out.textContent = '';
          if (!j.clients.length && !j.pros.length) { var e0 = d.createElement('p'); e0.className = 'dim'; e0.textContent = 'Aucun client trouvé : remplissez un nouveau client ci-dessous.'; out.appendChild(e0); return; }
          j.clients.forEach(function (c) {
            var a = d.createElement('button'); a.type = 'button'; a.className = 'hit';
            var b = d.createElement('b'); b.textContent = [c.first, c.last].filter(Boolean).join(' ') || c.email; a.appendChild(b);
            var sm = d.createElement('small'); sm.textContent = [c.phone, c.email].filter(Boolean).join(' · '); a.appendChild(sm);
            if (c.cars.length) { var s2 = d.createElement('small'); s2.textContent = c.cars.map(function (x) { return x.label; }).join(' · '); a.appendChild(s2); }
            a.addEventListener('click', function () { chosen(c); });
            out.appendChild(a);
          });
          j.pros.forEach(function (p) {
            var a = d.createElement('a'); a.className = 'hit'; a.href = (q.getAttribute('data-pro-href') || '/atelier/rdv/nouveau?pro=') + p.id;
            var b = d.createElement('b'); b.textContent = p.name + ' (pro)'; a.appendChild(b);
            var sm = d.createElement('small'); sm.textContent = [p.contact, p.code ? 'code ' + p.code : ''].filter(Boolean).join(' · '); a.appendChild(sm);
            out.appendChild(a);
          });
        }).catch(function () {});
      }, 200);
    });
    q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var first = out.querySelector('.hit'); if (first) first.click(); } });
  });
  // the certificate: the whole rear in one go
  onPage(function () {
    var rear = d.querySelector('[data-rear]');
    if (rear) rear.addEventListener('change', function () { if (!rear.value) return; Array.prototype.forEach.call(d.querySelectorAll('[data-rearwin]'), function (s) { s.value = rear.value; }); });
    // the tint certificate: the law at the front as the shades change (the waiver shown, its box
    // required), the colour of an iridescent windscreen
    var cf = d.querySelector('[data-cert]');
    if (cf) {
      var min = Number(cf.getAttribute('data-min')) || 70;
      var vlt = function (v) { return !v ? null : v === 'athermique' ? 70 : v === 'irise' ? 76 : Number(v); };
      var law = function () {
        var front = Array.prototype.map.call(cf.querySelectorAll('[data-front]'), function (s) { return vlt(s.value); }).filter(function (n) { return n != null; });
        var m = String((cf.querySelector('[data-measure]') || {}).value || '').replace(',', '.').replace('%', '').trim();
        if (!(Number(m) >= 0 && Number(m) <= 100)) m = ''; // unreadable: no measure, as the server reads it
        var low = front.some(function (n) { return n < min; }) || (front.length && m !== '' && Number(m) < min);
        var box = cf.querySelector('[data-conf]'), wv = cf.querySelector('[data-waiver]'), ack = cf.querySelector('[data-ack]'), ws = cf.querySelector('[data-windshield]'), ir = cf.querySelector('[data-iris]');
        if (box) {
          var open = front.length && !low && m === '';
          box.className = 'confbox ' + (low ? 'is-bad' : open ? 'is-open' : 'is-ok');
          box.querySelector('[data-conf-t]').textContent = !front.length ? 'Avant non teinté : conforme' : low ? 'Non conforme à l’avant' : open ? 'Avant à mesurer' : 'Mesuré, conforme à l’avant';
          box.querySelector('[data-conf-s]').textContent = open ? box.getAttribute('data-open-s') : low ? 'Sous le seuil légal de ' + min + ' % : la décharge ci-dessous est à lire et à faire accepter au client avant la pose.' : 'Pare-brise et vitres avant : ' + min + ' % de lumière au minimum, vitre et film ensemble (R316-3). À l’arrière, la teinte est libre.';
        }
        if (wv) wv.hidden = !low;
        if (ack) ack.required = !!low;
        if (ws && ir) ir.hidden = ws.value !== 'irise';
      };
      cf.addEventListener('change', law);
      cf.addEventListener('input', function (e) { if (e.target.hasAttribute('data-measure')) law(); });
    }
  });
  // moving an appointment: the free start times of the day chosen, one tap to take one
  onPage(function () {
    var f = d.querySelector('form[data-move]');
    if (!f) return;
    var out = f.querySelector('[data-move-slots]'), date = f.elements.date, time = f.elements.heure;
    function load() {
      if (!date.value) return;
      out.textContent = 'Créneaux libres…';
      fetch('/atelier/creneaux?date=' + date.value + '&minutes=' + (f.getAttribute('data-minutes') || 120), { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) {
        out.textContent = '';
        var times = (j && j.times) || [];
        if (!times.length) { out.textContent = (j && j.error) || 'Aucun créneau libre ce jour-là : tapez l’heure vous-même.'; return; }
        times.forEach(function (t) {
          var b = d.createElement('button');
          b.type = 'button'; b.className = 'slot' + (t === time.value ? ' is-on' : ''); b.textContent = t.replace(':', ' h ');
          b.addEventListener('click', function () { time.value = t; Array.prototype.forEach.call(out.querySelectorAll('.slot'), function (x) { x.classList.toggle('is-on', x === b); }); });
          out.appendChild(b);
        });
      }).catch(function () { out.textContent = 'Agenda indisponible : tapez l’heure vous-même.'; });
    }
    date.addEventListener('change', load);
    var fold = f.closest('details');
    if (fold) fold.addEventListener('toggle', function () { if (fold.open && !out.childNodes.length) load(); });
  });
  // the search: results as you type; « / » opens it from any page of a computer
  onPage(function () {
    var q = d.querySelector('[data-search]'), out = d.querySelector('[data-search-out]'), t;
    if (q && out) q.addEventListener('input', function () {
      clearTimeout(t);
      t = setTimeout(function () {
        var v = q.value.trim();
        if (v.length < 2) return;
        fetch('/atelier/recherche?json=1&q=' + encodeURIComponent(v), { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) {
          if (q.value.trim() !== v) return;
          out.textContent = '';
          if (!j.groups.length) { var p = d.createElement('p'); p.className = 'empty'; p.textContent = 'Rien trouvé pour « ' + v + ' ».'; out.appendChild(p); return; }
          j.groups.forEach(function (g) {
            var h = d.createElement('h3'); h.textContent = g[0]; out.appendChild(h);
            var box = d.createElement('div'); box.className = 'hits';
            g[1].forEach(function (it) {
              var a = d.createElement('a'); a.className = 'hit'; a.href = it[0];
              var b = d.createElement('b'); b.textContent = it[1]; a.appendChild(b);
              var s = d.createElement('small'); s.textContent = it[2]; a.appendChild(s);
              box.appendChild(a);
            });
            out.appendChild(box);
          });
          history.replaceState(history.state, '', '/atelier/recherche?q=' + encodeURIComponent(v));
        }).catch(function () {});
      }, 180);
    });
  });
  d.addEventListener('keydown', function (e) {
    var el = e.target, q = d.querySelector('[data-search]');
    if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable) return;
    e.preventDefault();
    if (q) q.focus(); else go('/atelier/recherche');
  });
  // « Ajouter une prestation » to an appointment: the preset fills the line, the price after discount shown
  onPage(function () {
    var form = d.getElementById('ajout');
    if (!form) return;
    var presets = JSON.parse(form.getAttribute('data-presets') || '{}');
    var net = d.getElementById('a-net');
    var num = function (v) { return Number(String(v || '').replace(/\s/g, '').replace(',', '.')); };
    var show = function () {
      var p = num(form.elements.prix.value), r = num(form.elements.remise.value) || 0;
      net.textContent = p >= 0 && form.elements.prix.value ? 'Ajouté au total : ' + euro(Math.round(p * (1 - Math.min(100, Math.max(0, r)) / 100) * 100) / 100, 2) : '';
    };
    form.addEventListener('input', show);
    form.addEventListener('change', function (e) {
      if (!e.target.hasAttribute('data-preset')) return;
      var o = presets[e.target.value];
      if (!o) return;
      form.elements.label.value = o.label;
      form.elements.prix.value = o.price == null ? '' : String(o.price).replace('.', ',');
      form.elements.minutes.value = o.minutes || '';
      if (form.elements.detail) form.elements.detail.value = o.detail || '';
      if (form.elements.kind) form.elements.kind.value = o.kind || '';
      (o.label && o.price != null ? form.elements.prix : form.elements.label).focus();
      show();
    });
  });
  // a line of an appointment replaced from the catalogue (11 December 2026): the label, the detail
  // and the price filled in, to check before « Enregistrer »
  d.addEventListener('change', function (e) {
    var sel = e.target;
    if (!sel.hasAttribute || !sel.hasAttribute('data-preset')) return;
    var form = sel.closest('form[data-lineform]'), list = sel.closest('[data-presets]');
    if (!form || !list) return;
    var o = JSON.parse(list.getAttribute('data-presets') || '{}')[sel.value];
    if (!o) return;
    form.elements.label.value = o.label || '';
    form.elements.detail.value = o.detail || '';
    form.elements.prix.value = o.price == null ? '' : String(o.price).replace('.', ',');
    form.elements.kind.value = o.kind || '';
    (o.label && o.price != null ? form.elements.prix : form.elements.label).focus();
  });
  // a link to copy (the payment link of an appointment)
  d.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-copy]');
    if (!b) return;
    var text = b.getAttribute('data-copy'), label = b.getAttribute('data-label') || b.textContent, done = function () { b.setAttribute('data-label', label); b.textContent = 'Copié ✓'; setTimeout(function () { b.textContent = label; }, 2500); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done).catch(function () {});
  });
  d.addEventListener('focusin', function (e) { if (e.target.hasAttribute && e.target.hasAttribute('data-select')) e.target.select(); });

  // ------------------------------------------------------------ notifications on this device (booking/push.js)
  function pushSetup() {
    var box = d.querySelector('[data-push]');
    if (!box) return;
    var key = box.getAttribute('data-push');
    var state = box.querySelector('[data-push-state]'), on = box.querySelector('[data-push-on]'), off = box.querySelector('[data-push-off]'), test = box.querySelector('[data-push-test]');
    var say = function (t) { state.textContent = t; };
    var ua = navigator.userAgent;
    var ios = /iPhone|iPad|iPod/.test(ua);
    var standalone = navigator.standalone || (w.matchMedia && w.matchMedia('(display-mode: standalone)').matches);
    if (!('serviceWorker' in navigator) || !('PushManager' in w) || !('Notification' in w)) {
      say(ios && !standalone ? 'Sur iPhone : ajoutez d’abord l’espace à l’écran d’accueil (Safari → Partager → « Sur l’écran d’accueil »), puis ouvrez-le depuis son icône.' : 'Ce navigateur ne gère pas les notifications : essayez Chrome, Edge, Firefox ou Safari à jour.');
      on.hidden = true;
      return;
    }
    var label = ios ? 'iPhone' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'PC Windows' : 'Ordinateur';
    var bytes = function (s) { var p = s.replace(/-/g, '+').replace(/_/g, '/'); var raw = atob(p + '==='.slice((p.length + 3) % 4)); var out = new Uint8Array(raw.length); for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i); return out; };
    var post = function (path, body) { return fetch(path, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) }).then(function (r) { return r.json(); }); };
    function show(sub) {
      on.hidden = !!sub;
      off.hidden = test.hidden = !sub;
      say(sub ? '✓ Activées sur cet appareil (' + label + ').' : Notification.permission === 'denied' ? 'Bloquées par ce navigateur : autorisez les notifications pour ce site dans ses réglages, puis réessayez.' : 'Pas encore activées sur cet appareil.');
    }
    navigator.serviceWorker.register('/atelier/sw.js', { scope: '/atelier/' }).catch(function () {});
    navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); }).then(show).catch(function () {});
    on.onclick = function () {
      say('Activation…');
      Notification.requestPermission().then(function (perm) {
        if (perm !== 'granted') return show(null);
        return navigator.serviceWorker.ready
          .then(function (reg) { return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) }); })
          .then(function (sub) {
            var j = sub.toJSON();
            return post('/atelier/push/abonner', { endpoint: j.endpoint, keys: j.keys, label: label }).then(function (r) {
              if (!r.ok) throw new Error(r.error || 'refusé');
              show(sub);
              return post('/atelier/push/test');
            });
          });
      }).catch(function (e) { say('Activation impossible : ' + (e && e.message ? e.message : 'réessayez')); });
    };
    test.onclick = function () {
      say('Envoi de l’essai…');
      post('/atelier/push/test').then(function (r) { say(r.sent ? '✓ Essai envoyé à ' + r.sent + ' appareil' + (r.sent > 1 ? 's' : '') + '.' : 'L’essai n’est pas parti : désactivez puis réactivez.'); });
    };
    off.onclick = function () {
      navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (sub) {
        if (!sub) return show(null);
        return post('/atelier/push/desabonner', { endpoint: sub.endpoint }).then(function () { return sub.unsubscribe(); }).then(function () { show(null); });
      });
    };
  }

  // ------------------------------------------------------------ start
  function boot(root, first) { countUp(root, first); tick(); }
  onPage(rdvForm);
  onPage(pushSetup);
  // a message shown once: not again when the page is redrawn or reloaded
  onPage(function () {
    if (!/[?&](ok|err)=/.test(location.search) || !w.history.replaceState) return;
    var u = new URL(location.href);
    u.searchParams.delete('ok'); u.searchParams.delete('err');
    history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    var flash = d.querySelector('.msg--ok');
    if (flash) setTimeout(function () { if (!flash.isConnected) return; flash.style.transition = 'opacity .6s'; flash.style.opacity = '0'; setTimeout(function () { flash.remove(); }, 700); }, 6000);
  });
  backdrop();
  boot(d, true);
  setInterval(tick, 20000);
  // menus: closed by a click elsewhere or Escape
  d.addEventListener('click', function (e) { Array.prototype.forEach.call(d.querySelectorAll('details.pop[open]'), function (x) { if (!x.contains(e.target)) x.open = false; }); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') Array.prototype.forEach.call(d.querySelectorAll('details.pop[open]'), function (x) { x.open = false; }); });
  // a form being filled is never redrawn under the fingers
  d.addEventListener('input', function (e) { if (e.target.form) e.target.form.setAttribute('data-dirty', '1'); });
  if (d.body.hasAttribute('data-live')) {
    setTimeout(function () { poll(true); }, 1200);
    setInterval(poll, 30000);
    d.addEventListener('visibilitychange', function () { if (!d.hidden) poll(true); });
    d.addEventListener('focusout', function () { if (pending) setTimeout(function () { if (pending && !editing()) refresh(false); }, 400); });
  }
  // ------------------------------------------------------------ pages without reloading
  // (26 November 2026) A link or a form of the space no longer loads a whole new document: the
  // page asked for is fetched (as soon as the finger touches the link), its <main> takes the place
  // of the one shown, with a movement in depth; the frame (the rail, the top bar, the dock, the
  // garage behind) never leaves the screen. A page seen a moment ago is shown at once on return,
  // then brought up to date behind. Anything unusual (a file, another kind of page, a new version
  // of the space, an old browser) falls back to a plain load: every page still works without this.
  // Switched off on a device with localStorage « sc-nav » = « off ».
  var go = function (url) { location.href = url; }, reload = function () { location.reload(); }, forget = function () {};
  // « Affichage sur cet appareil » (Plus d'outils): the pages chained, or loaded one by one
  var navOff = function () { try { return localStorage.getItem('sc-nav') === 'off'; } catch (e) { return false; } };
  onPage(function () {
    var st = d.querySelector('[data-navstate]'), b = d.querySelector('[data-navswitch]');
    if (!st || !b) return;
    st.textContent = navOff() ? 'Pages enchaînées et transitions 3D : désactivées sur cet appareil.' : 'Pages enchaînées et transitions 3D : activées.';
    b.textContent = navOff() ? 'Réactiver sur cet appareil' : 'Désactiver sur cet appareil';
    b.onclick = function () { try { if (navOff()) localStorage.removeItem('sc-nav'); else localStorage.setItem('sc-nav', 'off'); } catch (e) {} location.reload(); };
  });
  (function () {
    var main = d.querySelector('main'), root = d.documentElement;
    if (!main || !d.body.hasAttribute('data-live') || !w.history || !history.pushState || !w.DOMParser || !w.fetch || !w.URL || !w.FormData) return;
    try { if (localStorage.getItem('sc-nav') === 'off') return; } catch (e) {}
    var touch = 'ontouchstart' in w;
    // (a block arriving from the side is clipped by its page; a browser that cannot: no sideways move)
    var sideways = !!(w.CSS && CSS.supports && CSS.supports('overflow-x', 'clip'));
    var KEEP = 4 * 60000, EARLY = 20000;
    var kept = {}, early = {}, ys = {}, turn = 0, bar = null, barT = 0;
    var keyOf = function (u) { return u.pathname + u.search; };
    var here = function () { return location.pathname + location.search; };
    var shown = here();
    var index = (history.state && history.state.i) || 0;
    function assetsOf(doc) {
      var l = doc.querySelector('link[rel=stylesheet][href*="/atelier/app.css"]'), s = doc.querySelector('script[src*="/atelier/app.js"]');
      return (l ? l.getAttribute('href') : '') + '|' + (s ? s.getAttribute('src') : '');
    }
    var ASSETS = assetsOf(d);
    try { history.scrollRestoration = 'manual'; } catch (e) {}
    history.replaceState({ nav: 1, i: index }, '');

    // a page of the space this script can bring (not a file, the sign-in, the statistics' own page)
    function inside(href) {
      var u;
      try { u = new URL(href, location.href); } catch (e) { return null; }
      if (u.origin !== location.origin || !/^\/atelier(\/|$)/.test(u.pathname)) return null;
      if (/^\/atelier\/(connexion|deconnexion|stats|sw\.js|app\.|discret\.js|manifest|gmail\/connexion|fichier\/|icone|logo)/.test(u.pathname)) return null;
      if (/\.(pdf|csv|png|jpe?g|webp|zip|xlsx?|json|txt)$/i.test(u.pathname) || /\/(photo|logo|pdf|export|email|apercu-email)(\/|$)/.test(u.pathname)) return null;
      return u;
    }
    function hard(url) { if (url === location.href) location.reload(); else location.href = url; }

    // the thin line at the top while a page is on its way (only when it takes a moment)
    function busy(on) {
      clearTimeout(barT);
      if (on) {
        barT = setTimeout(function () {
          if (!bar) { bar = d.createElement('div'); bar.className = 'navline'; bar.setAttribute('aria-hidden', 'true'); d.body.appendChild(bar); }
          bar.className = 'navline is-on';
        }, 130);
      } else if (bar && bar.className !== 'navline') {
        bar.className = 'navline is-done';
        barT = setTimeout(function () { if (bar) bar.className = 'navline'; }, 420);
      }
    }

    function ask(url, init) {
      return fetch(url, init || { credentials: 'same-origin', cache: 'no-store' }).then(function (r) {
        if (r.status === 401) return { gone: true };
        if (!/text\/html/.test(r.headers.get('content-type') || '')) return { other: true, url: r.url, status: r.status, ok: r.ok };
        return r.text().then(function (html) { return { html: html, url: r.url, status: r.status, ok: r.ok }; });
      });
    }
    // asked for a little early (the finger is on the link): the answer is there at the click
    function prepare(u) {
      var k = keyOf(u), e = early[k];
      if (e && Date.now() - e.at < EARLY) return e.p;
      var p = ask(u.pathname + u.search);
      early[k] = { p: p, at: Date.now() };
      p.catch(function () { delete early[k]; });
      return p;
    }

    // the tabs of the frame: the one of the page shown, its marker slid to it
    function tabs(doc) {
      Array.prototype.forEach.call(d.querySelectorAll('.nav a, .dock a'), function (a) {
        var b = doc.querySelector((a.closest('.dock') ? '.dock' : '.nav') + ' a[href="' + a.getAttribute('href') + '"]');
        if (b && b.hasAttribute('aria-current')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
      marker();
    }
    function marker() {
      var dock = d.querySelector('.dock'), nav = d.querySelector('.rail .nav'), a, i;
      if (dock) {
        a = dock.querySelector('a[aria-current]');
        i = a ? Array.prototype.indexOf.call(dock.children, a) : -1;
        dock.style.setProperty('--at', String(Math.max(0, i)));
        dock.classList.toggle('has-at', i >= 0);
      }
      if (nav) {
        a = nav.querySelector('a[aria-current]');
        if (a) { nav.style.setProperty('--y', a.offsetTop + 'px'); nav.style.setProperty('--h', a.offsetHeight + 'px'); }
        nav.classList.toggle('has-at', !!a);
      }
      root.classList.add('has-marker');
    }
    // the tab touched lights up at once (its page follows)
    function press(a) {
      var box = a.closest('.dock, .nav');
      if (!box) return;
      Array.prototype.forEach.call(box.querySelectorAll('a[aria-current]'), function (x) { x.removeAttribute('aria-current'); });
      a.setAttribute('aria-current', 'page');
      marker();
    }
    function tabIndex(sel) {
      var box = d.querySelector(sel), a = box && box.querySelector('a[aria-current]');
      return a ? Array.prototype.indexOf.call(box.querySelectorAll('a'), a) : -1;
    }

    // how the page arrives: beside (another tab), deeper, back, or in place
    function kindOf(u, from) {
      var cur = location.pathname, to = u.pathname;
      if (from && from.closest && from.closest('.dock, .rail .nav')) {
        var box = from.closest('.dock, .nav'), list = box.querySelectorAll('a'), was = box.querySelector('a[aria-current]');
        var a = Array.prototype.indexOf.call(list, was), b = Array.prototype.indexOf.call(list, from);
        if (a < 0 || a === b) return to === cur ? 'same' : 'in';
        return box.classList.contains('dock') && sideways ? (b > a ? 'right' : 'left') : (b > a ? 'down' : 'up');
      }
      if (from && from.classList && from.classList.contains('crumb')) return 'out';
      if (to === cur) return 'same';
      if (cur.indexOf(to + '/') === 0) return 'out';
      return 'in';
    }

    // the page that leaves: a copy of it, as it was seen, in a layer over the new one, moved away
    function leave(kind) {
      var r = main.getBoundingClientRect();
      if (!r.width) return;
      var ghost = d.createElement('div'), copy = main.cloneNode(true);
      ghost.className = 'leaving leaving--' + kind;
      ghost.setAttribute('aria-hidden', 'true');
      copy.removeAttribute('id'); copy.removeAttribute('data-nv'); copy.removeAttribute('tabindex');
      copy.style.cssText = 'position:absolute;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;max-width:none;margin:0;min-height:' + r.height + 'px;transform-origin:50% ' + Math.round(w.innerHeight * 0.45 - r.top) + 'px';
      room(kind);
      Array.prototype.forEach.call(copy.querySelectorAll('[id]'), function (x) { x.removeAttribute('id'); });
      ghost.appendChild(copy);
      d.body.appendChild(ghost);
      var done = function () { ghost.remove(); };
      ghost.addEventListener('animationend', function (e) { if (e.target === copy) done(); });
      setTimeout(done, 700);
    }
    // the garage follows: a step forward when the page goes deeper, back, or aside
    var roomA = null;
    function room(kind) {
      var el = d.querySelector('.amb__room');
      if (!el || !el.animate || kind === 'same' || kind === 'none') return;
      var mid = { 'in': 'scale(1.07)', out: 'scale(.955)', left: 'translate3d(2.2%,0,0) scale(1.03)', right: 'translate3d(-2.2%,0,0) scale(1.03)', up: 'translate3d(0,1.6%,0) scale(1.03)', down: 'translate3d(0,-1.6%,0) scale(1.03)' }[kind];
      if (!mid) return;
      if (roomA) roomA.cancel();
      roomA = el.animate([{ transform: 'none' }, { transform: mid, offset: 0.4 }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.2,.75,.2,1)' });
    }
    // the page that arrives: its blocks in view, one after the other
    function arrive(kind) {
      var list = [], top = w.innerHeight;
      var take = function (el, depth) {
        if (list.length >= 16 || el.nodeType !== 1) return;
        var cs = el.classList;
        if (depth < 3 && cs && (cs.contains('scr') || cs.contains('scr__grid') || cs.contains('scr__side') || cs.contains('grid') || cs.contains('figs') || cs.contains('rdvgrid') || cs.contains('home'))) { Array.prototype.forEach.call(el.children, function (c) { take(c, depth + 1); }); return; }
        var r = el.getBoundingClientRect();
        if (r.height && r.top < top && r.bottom > 0) list.push(el);
      };
      Array.prototype.forEach.call(main.children, function (c) { take(c, 0); });
      main.setAttribute('data-nv', kind);
      list.forEach(function (el, i) { el.style.setProperty('--i', String(Math.min(i, 9))); el.classList.add('nv'); });
      setTimeout(function () {
        list.forEach(function (el) { el.classList.remove('nv'); el.style.removeProperty('--i'); });
        if (main.getAttribute('data-nv') === kind) main.removeAttribute('data-nv');
      }, 1150);
    }

    // the content of a page put in place of the one shown ({ html, url }); false when it cannot be
    function put(res, o) {
      var u = inside(res.url), doc = res.html ? new DOMParser().parseFromString(res.html, 'text/html') : null;
      var m = doc && doc.querySelector('main');
      if (!u || !m || !doc.body.hasAttribute('data-live') || assetsOf(doc) !== ASSETS) return false;
      var kind = reduce || d.hidden ? 'none' : o.kind || 'same';
      if (kind !== 'none' && !o.quiet) leave(kind);
      clocks.forEach(clearInterval); clocks = [];
      Array.prototype.forEach.call(d.querySelectorAll('details.pop[open]'), function (x) { x.open = false; });
      var pill = d.querySelector('.fresh');
      if (pill) pill.remove();
      pending = false;
      var frag = d.createDocumentFragment();
      while (m.firstChild) frag.appendChild(d.adoptNode(m.firstChild));
      main.textContent = '';
      main.appendChild(frag);
      var n = d.querySelector('[data-badge]'), nb = doc.querySelector('[data-badge]');
      if (nb) Array.prototype.forEach.call(d.querySelectorAll('[data-badge]'), function (el) { el.textContent = nb.textContent; el.hidden = nb.hasAttribute('hidden'); });
      d.title = (n && !n.hidden && Number(n.textContent) ? '(' + n.textContent + ') ' : '') + doc.title;
      ['data-refresh', 'data-screen'].forEach(function (k) { if (doc.body.hasAttribute(k)) d.body.setAttribute(k, ''); else d.body.removeAttribute(k); });
      var season = doc.documentElement.getAttribute('data-saison');
      if (season) root.setAttribute('data-saison', season); else root.removeAttribute('data-saison');
      d.body.classList.add('no-rise');
      tabs(doc);
      return { u: u, kind: kind };
    }
    // a page shown: res { html, url }, o { push, kind, y, quiet (the same page redrawn) }
    function show(res, o) {
      if (res.gone) { location.href = '/atelier/connexion'; return false; }
      if (res.other) { hard(res.url); return false; }
      var was = w.scrollY;
      var done = put(res, o);
      if (!done) { hard(res.url); return false; }
      var u = done.u, k = keyOf(u);
      if (!o.quiet) {
        if (o.push && k !== shown) { ys[index] = was; index++; history.pushState({ nav: 1, i: index }, '', k + u.hash); }
        else if (o.push !== null) history.replaceState({ nav: 1, i: index }, '', k + u.hash);
        shown = k;
        w.scrollTo(0, o.y || 0);
      } else w.scrollTo(0, was);
      boot(main, !o.quiet);
      setupPage(!o.quiet);
      if (!o.quiet && done.kind !== 'none') arrive(done.kind);
      if (!o.quiet && u.hash) { var t = d.getElementById(u.hash.slice(1)); if (t) { try { location.replace(u.hash); } catch (e) {} } }
      // (the search opens ready to type)
      if (!o.quiet) { main.setAttribute('tabindex', '-1'); var field = main.querySelector('[data-search][autofocus]'); try { (field && !field.value ? field : main).focus({ preventScroll: true }); } catch (e) {} }
      // kept for a quick return (a page with a message of its own, or an error, is not)
      if (!o.kept && !/[?&](ok|err)=/.test(u.search) && res.ok !== false) {
        kept[k] = { html: res.html, at: Date.now() };
        var ks = Object.keys(kept);
        if (ks.length > 30) delete kept[ks.sort(function (x, y) { return kept[x].at - kept[y].at; })[0]];
      }
      return true;
    }
    function body(html) { var a = html.indexOf('<main'), b = html.lastIndexOf('</main>'); return a < 0 || b < 0 ? html : html.slice(a, b); }

    // to a page: shown at once when it was seen a moment ago (then brought up to date), else as
    // soon as it comes
    function navigate(u, o) {
      var k = keyOf(u), my = ++turn, old = kept[k], now = Date.now();
      var e = early[k], net = e && now - e.at < EARLY ? e.p : ask(k);
      delete early[k];
      // (a page where one writes — a quote, an appointment, a certificate — is never shown from memory)
      var first = old && now - old.at < KEEP && !o.fresh && !/<textarea|id="rdv"|data-devis|data-cert|class="pad/.test(old.html);
      if (first) first = show({ html: old.html, url: location.origin + k + u.hash }, { push: o.push, kind: o.kind, y: o.y, kept: true });
      if (!first) busy(true);
      net.then(function (res) {
        if (my !== turn) return;
        busy(false);
        if (!first) return show(res, o);
        // shown from memory: the fresh one takes its place, quietly, when something changed
        if (res.html && body(res.html) !== body(old.html)) {
          kept[k] = { html: res.html, at: Date.now() };
          if (!editing()) show(res, { quiet: true });
        } else if (res.html && kept[k]) kept[k].at = Date.now();
        else if (res.gone || res.other) show(res, o);
      }).catch(function () {
        if (my !== turn) return;
        busy(false);
        if (!first) hard(u.href);
      });
    }
    go = function (url) { var u = inside(url); if (u) navigate(u, { push: true, kind: 'in' }); else location.href = url; };
    reload = function () {
      var my = ++turn;
      busy(true);
      ask(here()).then(function (res) { if (my !== turn) return; busy(false); if (res.html) show(res, { quiet: true }); else show(res, {}); }).catch(function () { busy(false); });
    };
    forget = function () { kept = {}; early = {}; };

    // the links
    d.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.target || a.hasAttribute('download') || a.hasAttribute('data-plain')) return;
      var href = a.getAttribute('href');
      if (!href || href.charAt(0) === '#') return;
      var u = inside(a.href);
      if (!u) return;
      // the same page, another anchor: the browser's own
      if (keyOf(u) === here() && u.hash) return;
      e.preventDefault();
      var kind = kindOf(u, a);
      press(a);
      if (a.blur) a.blur();
      navigate(u, { push: true, kind: kind });
    });
    // asked for as soon as the link is pressed (a mouse), or touched without sliding (a finger: a
    // discussion is not asked for early, reading it marks it read)
    function aim(e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.target || a.hasAttribute('download') || a.hasAttribute('data-plain')) return null;
      var href = a.getAttribute('href'), u = href && href.charAt(0) !== '#' ? inside(a.href) : null;
      return u && keyOf(u) !== here() ? u : null;
    }
    var tt = 0, aimed = null;
    d.addEventListener('mousedown', function (e) { if (e.button) return; var u = aim(e); if (u) prepare(u); }, { passive: true });
    if (touch) {
      d.addEventListener('touchstart', function (e) {
        var u = aim(e);
        clearTimeout(tt);
        aimed = null;
        if (!u || /^\/atelier\/devis\/\d+$/.test(u.pathname)) return;
        aimed = u;
        tt = setTimeout(function () { aimed = null; prepare(u); }, 70);
      }, { passive: true });
      // the finger slides: a scroll, nothing asked; lifted at once: a tap, asked now (the click follows)
      d.addEventListener('touchmove', function () { clearTimeout(tt); aimed = null; }, { passive: true });
      d.addEventListener('touchend', function () { clearTimeout(tt); if (aimed) prepare(aimed); aimed = null; }, { passive: true });
    } else {
      var ht = 0;
      d.addEventListener('mouseover', function (e) {
        var a = e.target.closest && e.target.closest('.nav a, .crumb');
        clearTimeout(ht);
        if (!a) return;
        var u = inside(a.href);
        if (u && keyOf(u) !== here()) ht = setTimeout(function () { prepare(u); }, 90);
      }, { passive: true });
    }

    // the forms: sent from here, the page that answers put in place (its message with it)
    function fail(f, text) {
      f.removeAttribute('data-sent');
      var p = d.createElement('p');
      p.className = 'msg msg--err';
      p.setAttribute('role', 'alert');
      p.textContent = text;
      main.insertBefore(p, main.firstChild);
      w.scrollTo(0, 0);
    }
    // a list where one takes someone off or puts them back (« Retirer » in a campaign's batch,
    // 1 December 2026): the row fades at once, then the page is redrawn where it was — the rows
    // around in the same place on the screen, a list opened stays open — and its message comes as
    // a toast, instead of a jump to the top of the list
    function holdPlace(f, sub) {
      var row = sub && sub.closest && sub.closest('tr');
      if (!row) return null;
      var near = row.nextElementSibling || row.previousElementSibling, sec = f.closest('[id]');
      var key = function (tr) { var b = tr && tr.querySelector('button[name="client"]'); return b ? b.value : ''; };
      var who = row.querySelector('b');
      row.classList.add('is-leaving');
      return { sec: sec ? sec.id : '', self: key(row), selfTop: row.getBoundingClientRect().top, near: key(near), nearTop: near ? (row.nextElementSibling ? row : near).getBoundingClientRect().top : 0, who: who ? who.textContent.trim() : '' };
    }
    function putBack(res, st) {
      if (!show(res, { quiet: true })) return;
      var said = null;
      Array.prototype.slice.call(main.children).forEach(function (x) {
        if (!x.classList.contains('msg')) return;
        if (!said) said = { text: x.textContent.trim(), bad: x.classList.contains('msg--err') };
        x.remove();
      });
      var find = function (v) {
        if (!v) return null;
        var box = st.sec ? d.getElementById(st.sec) : main, b = box && box.querySelector('button[name="client"][value="' + v + '"]');
        return b ? b.closest('tr') : null;
      };
      var tr = find(st.self), top = st.selfTop;
      if (!tr) { tr = find(st.near); top = st.nearTop; }
      if (tr) {
        var dt = tr.closest('details');
        if (dt) dt.open = true;
        w.scrollBy(0, tr.getBoundingClientRect().top - top);
      }
      if (said) notice(st.who, said.text, said.bad);
    }
    // (the button that sends a form counts — « Espèces », « Prêt » —: an older browser does not
    // say which one, so the last one pressed is remembered; not known for sure: a plain send)
    var knows = w.SubmitEvent && 'submitter' in w.SubmitEvent.prototype, pressed = null, pressedAt = 0;
    d.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button, input[type=submit], input[type=image]');
      if (b && b.form && (b.type || 'submit') === 'submit') { pressed = b; pressedAt = Date.now(); }
    }, true);
    d.addEventListener('submit', function (e) {
      var f = e.target, sub = knows ? e.submitter || null : pressed && pressed.form === f && Date.now() - pressedAt < 1500 ? pressed : null;
      if (!knows && !sub && f && f.querySelector && f.querySelector('button[name], input[type=submit][name]')) return;
      if (e.defaultPrevented || !f || f.tagName !== 'FORM' || f.getAttribute('target') || f.hasAttribute('data-plain') || (sub && sub.getAttribute('formtarget'))) return;
      var u = inside((sub && sub.getAttribute('formaction')) || f.getAttribute('action') || location.href);
      if (!u) return;
      var method = ((sub && sub.getAttribute('formmethod')) || f.getAttribute('method') || 'get').toLowerCase();
      var data = new FormData(f);
      if (sub && sub.name) data.append(sub.name, sub.value);
      e.preventDefault();
      if (method !== 'post') {
        u.search = new URLSearchParams(data).toString();
        f.removeAttribute('data-sent');
        return navigate(u, { push: true, kind: 'same', fresh: true });
      }
      var multi = (f.getAttribute('enctype') || '').toLowerCase() === 'multipart/form-data';
      var my = ++turn, from = location.pathname;
      var stay = f.hasAttribute('data-stay') ? holdPlace(f, sub) : null;
      busy(true);
      if (sub) sub.setAttribute('aria-busy', 'true');
      ask(u.pathname + u.search, { method: 'POST', body: multi ? data : new URLSearchParams(data), credentials: 'same-origin' }).then(function (res) {
        busy(false);
        if (sub) sub.removeAttribute('aria-busy');
        forget();
        if (res.gone) { location.href = '/atelier/connexion'; return; }
        if (my !== turn) return;
        if (res.other) return res.ok ? hard(res.url) : fail(f, 'L’envoi n’a pas abouti (erreur ' + res.status + ') : réessayez.');
        var to = inside(res.url);
        if (!to || !/<main[\s>]/.test(res.html) || !/data-live/.test(res.html)) return res.ok ? hard(res.url) : fail(f, (res.html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200) || 'L’envoi n’a pas abouti') + ' (erreur ' + res.status + ').');
        if (stay && to.pathname === from) { putBack(res, stay); poll(true); return; }
        var kind = to.pathname === from ? 'same' : from.indexOf(to.pathname + '/') === 0 ? 'out' : 'in';
        show(res, { push: keyOf(to) !== here() && to.pathname !== from, kind: kind });
        poll(true);
      }).catch(function () {
        busy(false);
        if (sub) sub.removeAttribute('aria-busy');
        fail(f, 'Connexion perdue : rien n’a été envoyé, réessayez.');
      });
    });

    // back and forward
    w.addEventListener('popstate', function (e) {
      if (here() === shown) return;
      var u = inside(location.href);
      if (!u) return location.reload();
      var to = e.state && typeof e.state.i === 'number' ? e.state.i : 0;
      ys[index] = w.scrollY;
      var kind = touch ? 'none' : to < index ? 'out' : 'in';
      index = to;
      navigate(u, { push: null, kind: kind, y: ys[to] || 0 });
    });
    w.addEventListener('pageshow', function (e) { if (e.persisted) reload(); });
    // a computer (a mouse): the garage shifts a little with the pointer, the light of the pointer
    // follows it over the panels
    if (!touch && !reduce && w.matchMedia && w.matchMedia('(hover: hover)').matches) {
      var px = 0, light = null;
      d.addEventListener('pointermove', function (e) {
        var now = Date.now();
        if (now - px < 60) return;
        px = now;
        var amb = d.querySelector('.amb'), el = amb && amb.querySelector('.amb__room');
        if (!amb) return;
        if (!light) { light = d.createElement('div'); light.className = 'amb__light'; amb.insertBefore(light, amb.querySelector('.amb__veil')); }
        light.style.transform = 'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0)';
        light.classList.add('is-on');
        if (el) el.style.transform = 'translate3d(' + ((0.5 - e.clientX / w.innerWidth) * 22).toFixed(1) + 'px,' + ((0.5 - e.clientY / w.innerHeight) * 14).toFixed(1) + 'px,0) scale(1.03)';
      }, { passive: true });
      d.addEventListener('pointerleave', function () { if (light) light.classList.remove('is-on'); });
    }
    w.addEventListener('resize', function () { marker(); }, { passive: true });
    marker();
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(marker);
  })();
  // ------------------------------------------------------------ « Ma société » (22 December 2026)
  // an expense: the photo of the receipt read on demand, the form filled, checked by the workshop
  onPage(function () {
    var f = d.querySelector('[data-expense]');
    if (!f) return;
    var file = f.querySelector('[name=ticket]'), box = f.querySelector('[data-ticket]'), go = f.querySelector('[data-ticket-go]'), say = f.querySelector('[data-ticket-say]'), more = f.querySelector('[data-expense-more]');
    var set = function (n, v) { var el = f.querySelector('[name=' + n + ']'); if (el && v) el.value = v; };
    if (!box || !file || !w.fetch) return;
    file.addEventListener('change', function () { box.hidden = !(file.files && file.files.length); });
    go.addEventListener('click', function () {
      if (!file.files || !file.files.length) return;
      var body = new FormData();
      body.append('ticket', file.files[0]);
      go.disabled = true;
      say.textContent = 'Lecture du ticket…';
      fetch('/atelier/depenses/lire', { method: 'POST', body: body, credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j.ok) { say.textContent = j.error || 'Ticket pas lu : remplissez à la main.'; if (more) more.open = true; return; }
        set('montant', String(j.amount).replace('.', ','));
        set('label', j.label); set('supplier', j.supplier); set('cat', j.cat); set('date', j.date);
        if (more) more.open = true;
        say.textContent = j.sure ? 'Ticket lu : vérifiez, puis enregistrez.' : 'Ticket lu, mais le total est peu net : vérifiez-le bien.';
      }).catch(function () { say.textContent = 'Ticket pas lu : remplissez à la main.'; if (more) more.open = true; }).finally(function () { go.disabled = false; });
    });
  });
  // the places of a section, side by side on a phone: the one open brought into sight
  onPage(function () {
    var a = d.querySelector('.chips--scroll a[aria-current]');
    if (!a) return;
    var nav = a.parentNode;
    if (nav.scrollWidth > nav.clientWidth) nav.scrollLeft = Math.max(0, a.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2);
  });
  // what is open on a wide screen starts folded on a phone
  onPage(function () {
    if (w.matchMedia && w.matchMedia('(max-width: 700px)').matches) Array.prototype.forEach.call(d.querySelectorAll('details[data-wide]'), function (x) { x.open = false; });
  });
  // the months: on a phone, a first touch shows the figures, a second one opens the month
  onPage(function () {
    var cols = d.querySelectorAll('.mch__m');
    if (!cols.length || !w.matchMedia || !w.matchMedia('(hover: none)').matches) return;
    Array.prototype.forEach.call(cols, function (a) {
      a.addEventListener('click', function (e) {
        if (a.classList.contains('is-on')) return;
        e.preventDefault();
        Array.prototype.forEach.call(cols, function (x) { x.classList.toggle('is-on', x === a); });
      });
    });
  });
  // the briefing: the bars at the top, the arrows, read aloud by the device's French voice
  onPage(function () {
    var box = d.querySelector('[data-brief]');
    if (!box) return;
    var view = box.querySelector('.brief__v'), slides = box.querySelectorAll('.brief__s'), bars = box.querySelectorAll('.brief__p i'), btn = box.querySelector('[data-brief-say]');
    var at = 0, talking = false, synth = w.speechSynthesis;
    var mark = function () { at = Math.max(0, Math.min(slides.length - 1, Math.round(view.scrollLeft / (view.clientWidth || 1)))); Array.prototype.forEach.call(bars, function (b, i) { b.classList.toggle('is-on', i <= at); }); };
    var to = function (i) { if (i < 0 || i >= slides.length) return; view.scrollTo({ left: i * view.clientWidth, behavior: reduce ? 'auto' : 'smooth' }); };
    view.addEventListener('scroll', mark, { passive: true });
    mark();
    if (view.focus) view.focus({ preventScroll: true });
    view.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); to(at + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); to(at - 1); }
    });
    // (a computer: a click beside the text goes on, on the left quarter goes back)
    view.addEventListener('click', function (e) { if (e.target.closest('a,button') || String(w.getSelection && w.getSelection())) return; to(at + (e.clientX < view.clientWidth / 4 ? -1 : 1)); });
    if (!btn || !synth || !w.SpeechSynthesisUtterance) return;
    btn.hidden = false;
    var label = btn.querySelector('span');
    var stop = function () { talking = false; synth.cancel(); label.textContent = 'Écouter'; };
    var speak = function (i) {
      if (!talking || !d.contains(box)) { synth.cancel(); return; }
      if (i >= slides.length) { stop(); return; }
      to(i);
      var u = new w.SpeechSynthesisUtterance(slides[i].getAttribute('data-say') || '');
      u.lang = 'fr-FR';
      var fr = (synth.getVoices() || []).filter(function (v) { return /^fr/i.test(v.lang); })[0];
      if (fr) u.voice = fr;
      u.onend = function () { if (talking) setTimeout(function () { speak(i + 1); }, 350); };
      u.onerror = function () { stop(); };
      synth.speak(u);
    };
    btn.addEventListener('click', function () { if (talking) { stop(); return; } talking = true; label.textContent = 'Arrêter'; synth.cancel(); speak(at); });
    box.addEventListener('click', function (e) { if (e.target.closest('a')) stop(); });
    w.addEventListener('pagehide', stop, { once: true });
    w.addEventListener('popstate', stop, { once: true });
  });
  // the first page: all it needs (every onPage above is known by now)
  setupPage();
})();
`;

/** a short fingerprint of a text (FNV-1a), for the addresses of the files: a new version is a new address */
/** run before the page is drawn: the amounts hidden at once on a device in discreet mode */
export const EARLY_JS = "try{if(localStorage.getItem('sc-discret')==='1')document.documentElement.classList.add('discret')}catch(e){}";

export function fingerprint(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}
export const CSS_V = fingerprint(CSS);
export const JS_V = fingerprint(JS);
export const EARLY_V = fingerprint(EARLY_JS);
