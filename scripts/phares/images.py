import cv2, numpy as np, os, sys
from PIL import Image
from pathlib import Path
IMG=str(Path(__file__).resolve().parents[2]/'public/img')
OUT=IMG+'/scenes/'
P=IMG+'/realisations/volvo-xc90-phares-'
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
rgb=lambda im:np.uint8(np.clip(im[...,::-1],0,1)*255+.5)
def save(name,im,q,qw,size=None,qa=60):
    j=Image.fromarray(im)
    if size: j=j.resize(size,Image.LANCZOS)
    kw=dict(alpha_quality=qa) if im.shape[2]==4 else {}
    j.save(OUT+name+'.avif',quality=q,speed=1,**kw); j.save(OUT+name+'.webp',quality=qw,method=6,**kw)
    print('%-22s %4dx%-4d avif %6d  webp %6d'%(name,*j.size,os.path.getsize(OUT+name+'.avif'),os.path.getsize(OUT+name+'.webp')))
# the two crops, in the photo of 1280 x 960: phones (the right half of the lens), then the whole headlight
TEL,PC=(660,80,1280,880),(0,60,1280,900)
def photos():
    B=cv2.imread(P+'apres.webp').astype(np.float32)/255; C=np.load('contour-apres.npy')
    m=cv2.fillPoly(np.zeros((960,1280),np.uint8),[np.int32(np.round(C*16))],255,cv2.LINE_AA,4); a=sm(.4,5,cv2.distanceTransform(np.uint8(m>127),cv2.DIST_L2,5))
    for n,(x0,y0,x1,y1),q in(('tel',TEL,(58,72,46,64)),('pc',PC,(54,70,45,64))):
        W=cv2.imread('avant-'+n+'.png').astype(np.float32)/255; k=np.float32(a>.02)[...,None]; o=cv2.GaussianBlur(W*k,(0,0),30)/(cv2.GaussianBlur(k,(0,0),30)[...,None]+1e-3); o=cv2.GaussianBlur(np.clip(o,0,1),(0,0),6); W=W*k+o*(1-k); L=np.dstack([W[...,::-1],a]); L=np.uint8(np.clip(L,0,1)*255+.5)
        save('phares-apres-'+n,rgb(B[y0:y1,x0:x1]),q[0],q[1]); save('phares-avant-'+n,np.ascontiguousarray(L[y0:y1,x0:x1]),q[2],q[3])
def road(which=('tel','pc')):
    import route
    B=cv2.imread(P+'apres.webp').astype(np.float32)[...,::-1]/255
    def shot(box,s=.5): x0,y0,x1,y1=box; c=B[y0:y1,x0:x1]; c=cv2.resize(cv2.GaussianBlur(c,(0,0),2.2),None,fx=s,fy=s,interpolation=cv2.INTER_AREA); return route.lin(c).astype(np.float32)
    k=390/620; kp=1032/1220
    # tel: 390 x 660 under a photo as wide as the screen. pc: 2151 x 560, the photo takes its 1032 on the right (css/scenes/phares.css: 150 u)
    set_=dict(tel=((390,660,2,0,2.2,.80,shot((660,80,1280,825)),(0,390,745*k),((914-660)*k,(825-447)*k)),dict(h=.90,spread=(.42,.56),far=(.10,.76),gain=1.8,refl=2.1,hot=.9,expo=.34,near=1.5,edge_pow=8,foot_h=22,amb_=.6,pool=(1.1,.30),still=.955,dark=.68)),
              pc=((2151,560,2400/2151,0,1.6,.70,shot((60,140,1280,800)),(1119,1032,660*kp),(1119+(914-60)*kp,150)),dict(h=.70,cx=1431,spread=(4.5,1.35),far=(.10,.80),gain=2.9,refl=2.3,hot=1.3,expo=.34,near=1.7,edge_pow=8,foot_h=26,amb_=.6,pool=(1.0,.42),poolx=(1400,1800),still=.965,dark=.68,dry=.10)))
    # (what is not under the photo is lit from it)
    for n in which:
        a,kw=set_[n]; im=np.uint8(np.clip(route.render(*a,**kw),0,1)*255+.5); Image.fromarray(im).save('route-'+n+'.png'); pack(n)
def pack(n,exts=('avif','webp')):
    """the last lines are the colour of the page; then the best quality that holds in the budget (bytes, AVIF and WebP), by halves"""
    im=Image.open('route-'+n+'.png').convert('RGB'); im=im.crop((0,0,im.width,im.height-4)); w,ba,bw=dict(tel=(702,22800,30000),pc=(2400,40000,52000))[n]
    im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS); size=lambda f: os.path.getsize(f)
    for ext in exts:
        f=OUT+'phares-route-'+n+'.'+ext; most,kw,a,b=(ba,dict(speed=4),14,50) if ext=='avif' else (bw,dict(method=4),4,60)
        while b-a>1:
            q=(a+b)//2; im.save(f,quality=q,**kw); a,b=(q,b) if size(f)<=most else (a,q)
        im.save(f,quality=a,**(dict(speed=3) if ext=='avif' else dict(method=6))); print(n,im.size,ext,a,size(f),flush=True)
if __name__=='__main__':
    for f in sys.argv[1:] or('photos',): globals()[f]()
