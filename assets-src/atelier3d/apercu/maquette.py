# L'aperçu privé du site entier : une page index.html, les autres pages à côté (p/*.txt), les fichiers en adresses
# relatives. python3 maquette.py <sortie>. Rien d'inutile ni de secret : clé Google Maps, mesure d'audience et publicités retirées.
import re, os, shutil, sys, json, glob, html as H
S='/tmp/claude-0/s/314360225672/scratchpad'; D=f'{S}/site-v6/dist'; O=sys.argv[1]
DIRS='assets|models|img|stills|map|monde|video'
shutil.rmtree(O, ignore_errors=True); os.makedirs(f'{O}/p')
SKIP=re.compile(r'^/(appli|design|fiche-google)/|^/reservation/confirmee/')
pages={}
for d,_,fs in os.walk(D):
    if 'index.html' in fs:
        u='/'+os.path.relpath(d,D).replace(os.sep,'/')+'/' if d!=D else '/'
        if not SKIP.match(u): pages[u]=f'{d}/index.html'
slug=lambda p: 'p-'+(p.strip('/').replace('/','--') or 'accueil')
used=set()
def rel(t):
    t=re.sub(r'''(--[\w-]+:\s*url\((?:&quot;|["'])?)/(%s)/'''%DIRS, r'\1../\2/', t)  # lues depuis la feuille de style
    t=re.sub(r'''(["'`(,\s]|&quot;)/(%s)/'''%DIRS, r'\1\2/', t)
    t=re.sub(r'models/([\w-]+)\.glb', r'models/\1.bin', t)
    return t
DROP=re.compile(r'(img/realisations/[\w-]+-320\.webp|img/film/(?!hero-(?:noir|violet)-)[\w-]+-1600\.webp|monde/vues/[\w-]+-1280\.webp|monde/vues/[\w-]+-tall-720\.webp|img/vitres/[\w-]+-1600\.webp)')
have=lambda u: os.path.exists(f'{D}/{u}')
def big(m): # une seule taille par photo : la grande
    u=m.group(0); b=u.replace('-960.webp','-1280.webp') if 'realisations' in u else u.replace('-960.webp','-2560.webp')
    return b if have(b) else u
def thin(m):
    c=[x.strip() for x in m.group(2).split(',')]; k=[x for x in c if not DROP.search(x)]
    k=[x for x in k if not (re.search(r'-960\.webp',x) and big(re.match(r'\S+',x))!=re.match(r'\S+',x).group(0))]
    if len(k)>1: k=[x for x in k if '-tall-720.webp' not in x] or k
    return m.group(1)+', '.join(k or c)+'"'
def note(t):
    for m in re.finditer(r'(?<![\w/-])((?:%s)/[\w./@-]+\.\w+)'%DIRS, t): used.add(m.group(1))
LIVE='https://www.solarcar37.fr'
def page(t):
    # un seul format d'image dans l'aperçu : WebP (l'AVIF du site a la même qualité, en plus léger)
    t=re.sub(r'<source media="\(max-aspect-ratio: 1/1\)" srcset="/monde/vues/[\w-]+-tall-720\.webp">','',t)
    t=re.sub(r'((?:monde/vues|img/film)/[\w-]+)\.avif',r'\1.webp',t).replace(' type="image/avif"','')
    # l'allumage de l'atelier : à chaque ouverture de l'aperçu (sur le site : une fois par visite)
    t=t.replace("sessionStorage.getItem('eveil')||",'').replace("sessionStorage.setItem('eveil','1')",'')
    t=re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>\n?','',t)
    t=re.sub(r'<link rel="(?:canonical|manifest|icon|apple-touch-icon|alternate)"[^>]*>\n?','',t)
    t=re.sub(r'<meta (?:property="og:|name="twitter:)[^>]*>\n?','',t)
    t=re.sub(r'<meta name="robots"[^>]*>','<meta name="robots" content="noindex">',t)
    t=re.sub(r'<script type="(?:application/ld\+json|speculationrules)">.*?</script>\n?','',t,flags=re.S)
    t=re.sub(r'<script>\(function\(d,T\)\{.*?</script>\n?','',t,flags=re.S)   # look de saison : aspect habituel
    t=re.sub(r'<script>\(function\(d\)\{try\{if\(/\\/\(reservation.*?</script>\n?','',t,flags=re.S) # bandeau
    t=re.sub(r' data-rating(?=[ >])| data-(?:key|place|stats|ads)="[^"]*"','',t)
    # la carte interactive est un autre site : l'aperçu ne peut pas la montrer
    t=re.sub(r'<iframe[^>]*openstreetmap[^>]*></iframe>','<p class="ap-carte">Ici, la carte interactive du site en ligne. Un aperçu privé ne peut pas l’afficher.</p>',t)
    def link(m):
        p=re.match(r'[^?#]*',m.group(2)).group(0)
        if p in pages or p.split('/')[1] in DIRS.split('|'): return m.group(0)
        return f'{m.group(1)}href="{LIVE}{m.group(2)}" target="_blank" rel="noopener"'
    t=re.sub(r'(<a\b[^>]*?)href="(/[^"/][^"]*)"',link,t)
    t=rel(t); t=re.sub(r'((?:srcset|data-[\w-]*srcset)=")([^"]*)"',thin,t)
    t=re.sub(r'(<img[^>]*?src="monde/vues/[\w-]+)-1280\.webp',r'\1-1920.webp',t); t=re.sub(r'(rel="preload"[^>]*href="monde/vues/[\w-]+)-1280\.webp',r'\1-1920.webp',t); t=re.sub(r'(rel="preload"[^>]*href="monde/vues/[\w-]+-tall)-720\.webp',r'\1-1080.webp',t); t=re.sub(r'(rel="preload"[^>]*href="img/film/[\w-]+)-1600\.webp',r'\1-2560.webp',t); t=re.sub(r'(src="img/film/(?!hero-(?:noir|violet)-)[\w-]+)-1600\.webp',r'\1-2560.webp',t); t=re.sub(r'(src="img/realisations/[\w-]+)-320\.webp',r'\1-960.webp',t); t=re.sub(r'(src="img/vitres/[\w-]+)-1600\.webp',r'\1-960.webp',t)
    t=re.sub(r'img/(?:realisations|film)/[\w-]+-960\.webp',big,t); t=re.sub(r'(img/film/(?!hero-(?:noir|violet)-)[\w-]+-tall)-720\.webp',r'\1-1080.webp',t)
    # 256 Mio au plus par aperçu : le film en 4K, en 1440p et en 720 debout ; les autres tailles y renvoient
    t=re.sub(r'(?:,\s*)?&quot;video/accueil-v6-(?:mobile-1080|1080p)\.mp4&quot;:\s*\d','',t).replace('{,','{')
    t=t.replace('accueil-v6-1080p.mp4','accueil-v6-1440p.mp4').replace('accueil-v6-mobile-1080.mp4','accueil-v6-mobile-720.mp4')
    note(t); return t
os.makedirs(f'{O}/assets/chunks'); os.makedirs(f'{O}/assets/files')
for f in glob.glob(f'{D}/assets/*.js')+glob.glob(f'{D}/assets/chunks/*.js'):
    n=os.path.relpath(f,D)
    if 'appli' in os.path.basename(f): continue
    t=open(f).read()
    t=t.replace('/assets/chunks/', './' if '/chunks/' in f else './chunks/').replace('-1600.webp','-960.webp') if 'tint-simple' in f else t.replace('/assets/chunks/', './' if '/chunks/' in f else './chunks/')
    t=rel(t); t=re.sub(r'img/realisations/[\w-]+-960\.webp',big,t); note(t)
    if 'AIza' in t: sys.exit('clé trouvée dans '+n)
    open(f'{O}/{n}','w').write(t)
for f in glob.glob(f'{D}/assets/styles*.css'):
    t=open(f).read(); t=re.sub(r'url\((["\']?)/assets/files/',r'url(\1files/',t); t=re.sub(r'url\((["\']?)/(%s)/'%DIRS,r'url(\1../\2/',t)
    for m in re.finditer(r'\.\./((?:%s)/[\w./@-]+)'%DIRS,t): used.add(m.group(1))
    for m in re.finditer(r'url\(["\']?files/([\w.-]+)',t): used.add('assets/files/'+m.group(1))
    open(f'{O}/{os.path.relpath(f,D)}','w').write(t)
out={u:page(open(f).read()) for u,f in pages.items()}
import subprocess
m=glob.glob(f'{O}/assets/main-*.js')[0]; css=glob.glob(f'{O}/assets/styles-*.css')[0]
subprocess.run([f'{S}/site-v6/node_modules/.bin/esbuild',m,'--bundle','--format=esm','--minify','--target=es2022',f'--outfile={O}/assets/site.js','--log-level=error'],check=True)
shutil.rmtree(f'{O}/assets/chunks'); os.remove(m); os.rename(css,f'{O}/assets/site.css')
names=lambda t: re.sub(r'assets/main-\w+\.js','assets/site.js',re.sub(r'assets/styles-\w+\.css','assets/site.css',t))
out={u:re.sub(r'<link rel="modulepreload"[^>]*>\n?','',names(t)) for u,t in out.items()}
light={}
for u,t in out.items():
    ti=re.search(r'<title>.*?</title>',t,re.S).group(0); body=re.search(r'<body[^>]*>',t).group(0)
    st=re.search(r'<picture class="monde__still">.*?</picture>',t,re.S); a=t.index('<main id="contenu"'); b=t.index('</main>',a)+7
    light[slug(u)]=f'<!doctype html><html lang="fr"><head>{ti}</head>{body}{st.group(0) if st else ""}{t[a:b]}</body></html>'
json.dump(light,open(f'{O}/pages.json','w'),ensure_ascii=False,separators=(',',':'))
os.rmdir(f'{O}/p')
known={slug(u):u for u in pages}
boot='''<script>(function(){var P=%s,K={},cur='/',seen={},k;for(k in P)K[P[k]]=k;
var h=location.hash.slice(1),start=P[h]&&P[h]!=='/'?h:'';if(h)history.replaceState(null,'',location.pathname+location.search);
var F=window.fetch,all;function pages(){return all||(all=F('pages.json').then(function(r){return r.json()}))}
window.fetch=function(u,o){if(typeof u==='string'&&u.slice(0,2)==='p/')return pages().then(function(m){return new Response(m[u.slice(2)],{headers:{'content-type':'text/html'}})});return F.apply(window,arguments)};
addEventListener('load',function(){setTimeout(pages,2500)});
window.__asset=function(u){return u.replace(/\\.mp4\\.p1$/,'-p1.mp4').replace(/\\.mp4\\.p(\\d)$/,'-p$1.bin')};
window.__apercu={plain:/^$/,resolve:function(p){return 'p/'+(K[p]||'p-accueil')},
toPath:function(u,raw){if(raw!==undefined){var m=/^\\/[^?#]*/.exec(raw||'');return m&&K[m[0]]?m[0]:''}var s=u.hash.slice(1);if(!s)return cur='/';if(P[s])return cur=P[s];return seen[s]||cur},
push:function(p){cur=p;history.pushState({y:0},'',p==='/'?location.pathname+location.search:'#'+K[p])}};
addEventListener('hashchange',function(){var s=location.hash.slice(1);if(s&&!P[s])seen[s]=cur});
if(start){var t=setInterval(function(){if(document.documentElement.classList.contains('monde-js')){clearInterval(t);location.hash=start}},60)}})()</script>'''%json.dumps(known,ensure_ascii=False,separators=(',',':'))
badge='''<style>.ap{position:fixed;z-index:60;left:14px;bottom:5px;font:500 11px/1.45 system-ui,sans-serif;color:rgba(255,255,255,.66);text-shadow:0 1px 3px #000}.ap summary{cursor:pointer;list-style:none;padding:3px 0}.ap summary::-webkit-details-marker{display:none}.ap summary::after{content:' ⓘ';opacity:.8}.ap div{position:absolute;left:0;bottom:26px;width:290px;padding:12px 14px;border-radius:14px;background:rgba(10,9,14,.94);box-shadow:0 0 0 1px rgba(255,255,255,.14),0 20px 50px -10px #000;text-shadow:none;font-size:12px;color:#d9d6e2}.ap b{color:#f1d488;font-weight:600}.ap button{margin-top:8px;padding:7px 12px;border:0;border-radius:99px;background:#e2bd63;color:#17120a;font:600 12px system-ui;cursor:pointer}.ap-carte{display:grid;place-items:center;min-height:200px;margin:0;padding:24px;text-align:center;color:#a9a6b5}@media (max-width:980px){.ap{left:14px;top:62px;bottom:auto}.ap div{top:26px;bottom:auto}.is-visiting .ap{display:none}}</style>'''
info='''<details class="ap"><summary>Aperçu privé, pas en ligne</summary><div></div></details>
<script>(function(){var d=document.querySelector('.ap'),o=d.querySelector('div'),H=document.documentElement,T=[],last=0,best=0;
var calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
function carte(){try{var g=window.sc37Monde.world.eng.renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return e?String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)):''}catch(x){return ''}}
function tic(t){var m=window.sc37Monde;if(m&&m.running){if(last&&t-last<400)T.push(t-last);last=t;if(T.length>=45){T.sort(function(a,b){return a-b});best=Math.round(1000/T[22]);T=[]}}else last=0;requestAnimationFrame(tic)}
requestAnimationFrame(tic);
function dire(){var m=window.sc37Monde,L=[],c=document.querySelector('.monde__canvas'),f=document.querySelector('[data-film] canvas.tour__video--hd')||document.querySelector('[data-film] canvas.tour__video');
if(m&&H.classList.contains('monde-live'))L.push('<b>3D : en direct</b>, qualité '+({ultra:'la plus haute',high:'haute',mobile:'téléphone',lite:'légère'}[m.world.eng.tierName]||m.world.eng.tierName)+(c?', '+c.width+' × '+c.height:''));
else if(calm&&!window.__anime)L.push('<b>Film et 3D coupés</b> : cet appareil demande moins d’animations.');
else if(H.classList.contains('monde-off'))L.push('<b>3D coupée</b> : l’accélération graphique du navigateur est désactivée ou indisponible.');
else L.push('<b>3D</b> : elle démarre après le film, ou sur les autres pages.');
if(best)L.push('Fluidité pendant un mouvement : <b>'+best+' images par seconde</b>');
if(f)L.push('Film affiché : '+f.width+' × '+f.height);
L.push('Écran : '+innerWidth+' × '+innerHeight+(devicePixelRatio>1?' (densité '+Math.round(devicePixelRatio*100)/100+')':''));
var g=carte();if(g)L.push('Carte graphique : '+g.replace(/[<>&]/g,''));
if(calm&&!window.__anime)L.push('<button type="button">Voir la version animée</button>');
o.innerHTML=L.join('<br>');var b=o.querySelector('button');if(b)b.onclick=function(){try{sessionStorage.setItem('anime','1')}catch(e){}location.reload()}}
setInterval(function(){if(d.open)dire()},700);d.addEventListener('toggle',function(){if(d.open)dire()});if(calm&&!window.__anime){d.open=true}})()</script>'''
anime='''<script>(function(){try{if(sessionStorage.getItem('anime')!=='1')return}catch(e){return}window.__anime=true;var mm=window.matchMedia;window.matchMedia=function(q){var r=mm.call(window,q);if(!/prefers-reduced-motion/.test(q))return r;var n=function(){};return{matches:false,media:q,addEventListener:n,removeEventListener:n,addListener:n,removeListener:n}};addEventListener('load',function(){[].forEach.call(document.styleSheets,function(s){try{for(var i=s.cssRules.length-1;i>=0;i--)if(/prefers-reduced-motion:\\s*reduce/.test(s.cssRules[i].conditionText||''))s.deleteRule(i)}catch(e){}})})})()</script>'''
i=out['/']
i=i.replace('</title>','</title>\n<meta name="claude:search" content="Aperçu privé d’un site d’atelier automobile, entièrement en 3D : un film qui avance au défilement, puis un atelier au plafond d’hexagones lumineux qui vit en temps réel derrière toutes les pages. On change la teinte des vitres, la couleur de la voiture, l’éclairage, et on se promène librement autour de la voiture.">',1)
i=re.sub(r'<title>.*?</title>','<title>Maquette : le site dans l’atelier 3D</title>',i,count=1)
assert i.count('<meta charset="utf-8">')==1
i=i.replace('<meta charset="utf-8">','<meta charset="utf-8">\n'+anime,1)
i=i.replace('</head>',boot+badge+'\n</head>',1).replace('</body>',info+'\n</body>',1)
open(f'{O}/index.html','w').write(i)
miss=[]
def put(src,dst):
    os.makedirs(os.path.dirname(dst),exist_ok=True); shutil.copy(src,dst)
keep=lambda d,fs:[f for f in fs if f.endswith('.avif') or DROP.search(os.path.relpath(os.path.join(d,f),D)) or ('/vitres' in d and not re.search(r'-34-\w+-960\.webp$|petite-citadine-profil-\w+-960\.webp$',f))]
for d in ('monde','img/partners','img/vitres'): shutil.copytree(f'{D}/{d}',f'{O}/{d}',dirs_exist_ok=True,ignore=keep)
for f in glob.glob(f'{D}/models/*.glb'): put(f,f'{O}/models/{os.path.basename(f)[:-4]}.bin')
for u in sorted(used):
    if u.startswith(('models/','monde/','assets/chunks','assets/main','assets/styles')): continue
    if u.startswith('video/'):
        for q in glob.glob(f'{D}/{u}*'):
            n=os.path.basename(q); n=re.sub(r'\.mp4\.p1$','-p1.mp4',n); n=re.sub(r'\.mp4\.p(\d)$',r'-p\1.bin',n); put(q,f'{O}/video/{n}')
        continue
    if os.path.isfile(f'{D}/{u}'): put(f'{D}/{u}',f'{O}/{u}')
    else: miss.append(u)
n=0; big=0
for d,_,fs in os.walk(O):
    for f in fs:
        n+=1; z=os.path.getsize(f'{d}/{f}'); big+=z
        if z>32*2**20: print('TROP GROS',f,z)
print(len(pages),'pages',n,'fichiers',round(big/2**20,1),'Mio ; absents :',miss[:20])
t=''.join(out.values())+i
for w in ('AIza','data-key','data-stats','fbq','ChIJ'): print(w, t.count(w))
