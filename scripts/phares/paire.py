"""The aligned pair, true to the camera: one perspective change for the whole « before » photo; only the border strip of
the plastic (60 px, less than 10 px of movement) is then brought onto the outline of the « after » photo."""
import cv2, numpy as np
from recale import A,B,CB,CA,nearest
import homog
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def pair(vis,wi,wc,strip=60):
    H=homog.fit(vis,wi,wc); E=CB[::4]; m=homog.ap(H,E); d=nearest(m,CA)-m; n=len(E); s=np.arange(n); s=np.minimum(s,n-s)*np.hypot(*np.diff(CB,axis=0).T).mean()*4
    k=np.exp(-(s/26)**2/2); k/=k.sum(); d=np.stack([np.fft.irfft(np.fft.rfft(d[:,i])*np.fft.rfft(k),n) for i in(0,1)],1)
    h,w=B.shape[:2]; Y,X=np.mgrid[0:h,0:w].astype(np.float64); F=homog.ap(H,np.c_[X.ravel(),Y.ravel()]).reshape(h,w,2)
    seed=np.full((h,w),255,np.uint8); idx=np.zeros((h,w),int)
    for i,(x,y) in enumerate(E): x,y=int(np.clip(round(x),0,w-1)),int(np.clip(round(y),0,h-1)); seed[y,x]=0; idx[y,x]=i
    dist,lab=cv2.distanceTransformWithLabels(seed,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); of=np.zeros(lab.max()+1,int); of[lab[seed==0]]=idx[seed==0]
    move=np.stack([cv2.GaussianBlur(np.float32(d[of[lab],i]),(0,0),7) for i in(0,1)],-1); F+=move*(1-sm(6,strip,dist))[...,None]
    print('border strip: moved by median %.1f, at most %.1f px'%(np.median(np.hypot(*d.T)[vis(E)]),np.hypot(*d.T)[vis(E)].max()))
    r=nearest(m+d,CA)-(m+d); print('outline after it, in the « before » photo: max %.1f px'%np.hypot(*r.T)[vis(E)].max())
    F=np.float32(F); return cv2.remap(A,F[...,0],F[...,1],cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE)
if __name__=='__main__':
    cv2.imwrite('avant-tel.png',pair(lambda p:p[:,0]>640,.02,.02)); cv2.imwrite('avant-pc.png',pair(lambda p:p[:,0]>0,.2,.1))
