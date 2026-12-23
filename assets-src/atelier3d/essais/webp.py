# webp.py : les images fixes utilisées par le site, compressées pour le web
from PIL import Image
import glob,os,re
S='/tmp/claude-0/s/314360225672/scratchpad/'; O=S+'site-v6/public/monde/vues/'
used=set()
for f in glob.glob(S+'site-v6/dist/**/index.html',recursive=True)+[S+'site-v6/dist/404.html']: used|=set(re.findall(r'monde/vues/([a-z0-9-]+?)-1280',open(f).read()))
n=0;miss=[]
for v in sorted(used):
    for t in ('','-tall'):
        p=f'{S}ptest/out/vues/{v}{t}.png'
        if not os.path.exists(p): miss.append(v+t); continue
        a,b=(f'{O}{v}-tall-1080.webp',f'{O}{v}-tall-720.webp') if t else (f'{O}{v}-1920.webp',f'{O}{v}-1280.webp')
        if os.path.exists(a) and os.path.getmtime(a)>os.path.getmtime(p): continue
        i=Image.open(p).convert('RGB'); i.save(a,quality=84,method=6); i.resize((720,1280) if t else (1280,720),Image.LANCZOS).save(b,quality=80,method=6); n+=1
old=[f for f in glob.glob(O+'*.webp') if re.sub(r'-(1920|1280|tall-1080|tall-720)\.webp$','',os.path.basename(f)) not in used]
print(len(used),'vues utilisées,',n,'converties, manquantes :',miss,', en trop :',[os.path.basename(f) for f in old],', total',round(sum(os.path.getsize(f) for f in glob.glob(O+'*.webp'))/2**20,1),'Mio')
