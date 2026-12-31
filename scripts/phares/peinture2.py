import numpy as np, cv2, route, os, sys
from PIL import Image
ht,alb=route.T; H=(ht-ht.min())/(ht.max()-ht.min())
def seam(a,b=90):
    for ax in(0,1):
        a=np.moveaxis(a,ax,0); t=np.linspace(0,1,b)[:,None]; t=t*t*(3-2*t); m=a[:-b].copy(); m[:b]=m[:b]*t+a[-b:]*(1-t); a=np.moveaxis(m,0,ax)
    return a
def make(n,th,w=256,lev=(1,.62,.28),b1=26,b2=7,k=.5):
    h=seam(H[:n,:n]); n=h.shape[0]; rng=np.random.default_rng(4)
    def blot(s): g=rng.normal(0,1,(n,n)); f=np.fft.fft2(g); q=np.fft.fftfreq(n)[:,None]**2+np.fft.fftfreq(n)[None]**2; g=np.real(np.fft.ifft2(f*np.exp(-2*(np.pi*s)**2*q))); return g/g.std()
    wear=.5+.20*blot(b1*n/500)+.16*blot(b2*n/500); lo,hi=np.percentile(h,[6,94]); r=np.clip((h-lo)/(hi-lo),0,1); r=r*(1-k)+k*np.clip(.5+.23*blot(1.1*n/500),0,1)
    a=1-.72*np.clip((r*.60+wear*.66-th)/.12,0,1); g=cv2.resize(np.float32(a),(w,w),interpolation=cv2.INTER_AREA); g=np.where(g>.8,lev[0],np.where(g>.5,lev[1],lev[2]))
    j=Image.fromarray(np.dstack([np.full((w,w,3),255,np.uint8),np.uint8(g*255)])); j.save('p.webp',lossless=True,quality=100,method=6); return j,os.path.getsize('p.webp'),a.mean().round(3)
if __name__=='__main__':
    out=[]
    for a in((1000,.86),(1000,.86,256,(1,.62,.28),30,5,.25),(1300,.85,256,(1,.6,.25),34,8,.35)):
        j,s,m=make(*a); print(a,s,m); v=np.array(j)[...,3:]/255.; out.append(np.uint8(np.full((256,256,3),60)*(1-v)+np.float32([248,243,232])*v)); j.save('paint%d.webp'%len(out),lossless=True,quality=100,method=6)
    Image.fromarray(np.hstack(out)).resize((1536,512),Image.LANCZOS).save('essai-p.png')
