"""Backward warp (after -> before), refined by local correlation of the edges."""
import cv2, numpy as np
from recale import *
LMs=np.vstack([LM,[136.7,713,115,766],[1163,668,1249,674]])
def field(T,w,h,st=8,m0=3):
    gx,gy=np.meshgrid(np.arange(-m0*st,w+(m0+1)*st,st),np.arange(-m0*st,h+(m0+1)*st,st)); m=tps_map(T,np.c_[gx.ravel(),gy.ravel()]).reshape(*gx.shape,2).astype(np.float32)
    # bicubic upsampling of a smooth field (a margin all around: no border effect)
    X,Y=np.meshgrid(np.arange(w,dtype=np.float32)/st+m0,np.arange(h,dtype=np.float32)/st+m0)
    return cv2.remap(m,X,Y,cv2.INTER_CUBIC)
def warp(im,F): return cv2.remap(im,F[...,0].astype(np.float32),F[...,1].astype(np.float32),cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE)
def edges(im):
    g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(np.float32); g=np.log1p(g)
    g=cv2.GaussianBlur(g,(0,0),1.2); gx=cv2.Sobel(g,cv2.CV_32F,1,0,ksize=3); gy=cv2.Sobel(g,cv2.CV_32F,0,1,ksize=3); m=np.hypot(gx,gy)
    return m/(cv2.GaussianBlur(m,(0,0),12)+.02)
def outline_fit(P,Q,lam=1e-4,iters=6,wl=1.0):
    """P: points of the after photo, Q: the same in the before one"""
    E=CB[::14]; T=tps_fit(P,Q,1e-3)
    for _ in range(iters):
        n=nearest(tps_map(T,E),CA); T=tps_fit(np.vstack([P,E]),np.vstack([Q,n]),lam)
    return T
if __name__=='__main__':
    h,w=B.shape[:2]; P,Q=LMs[:,2:].copy(),LMs[:,:2].copy()
    mask=cv2.fillPoly(np.zeros((h,w),np.uint8),[np.int32(CB)],255); inner=cv2.erode(mask,np.ones((19,19)))
    eb=edges(B)
    pts=P.copy(); src=Q.copy()
    for turn,(R,win,thr) in enumerate([(16,33,.42),(9,29,.45),(6,25,.48),(4,25,.5)]):
        T=outline_fit(pts,src); F=field(T,w,h); W=warp(A,F); ew=edges(W)
        # places with structure in both
        st=np.minimum(cv2.cornerMinEigenVal(ew,21),cv2.cornerMinEigenVal(eb,21)); st[inner==0]=0
        cand=[]; s=st.copy()
        for _ in range(420):
            y,x=np.unravel_index(s.argmax(),s.shape)
            if s[y,x]<=st.max()*2e-3: break
            cand.append((x,y)); cv2.circle(s,(int(x),int(y)),16,0,-1)
        good=[]
        k=win//2
        for x,y in cand:
            if x-k-R<0 or y-k-R<0 or x+k+R>=w or y+k+R>=h: continue
            t=ew[y-k:y+k+1,x-k:x+k+1]; r=eb[y-k-R:y+k+R+1,x-k-R:x+k+R+1]
            c=cv2.matchTemplate(r,t,cv2.TM_CCOEFF_NORMED); _,mx,_,(mxx,mxy)=cv2.minMaxLoc(c)
            c2=c.copy(); cv2.circle(c2,(mxx,mxy),5,-1,-1)
            if mx<thr or mx-c2.max()<.05 or mxx in(0,2*R) or mxy in(0,2*R): continue
            # sub-pixel peak
            def sub(a,b,d): q=a-2*b+d; return 0 if abs(q)<1e-9 else .5*(a-d)/q
            dx=mxx-R+sub(c[mxy,mxx-1],mx,c[mxy,mxx+1]); dy=mxy-R+sub(c[mxy-1,mxx],mx,c[mxy+1,mxx])
            good.append((x,y,dx,dy,mx))
        G=np.array(good)
        # agree with the neighbours (robust): median of the nearest
        keep=[]
        for i,g in enumerate(G):
            d=np.hypot(*(G[:,:2]-g[:2]).T); nb=G[np.argsort(d)[1:8]]; med=np.median(nb[:,2:4],0); keep.append(np.hypot(*(g[2:4]-med))<max(2.0,.35*R))
        G=G[np.array(keep)]
        # the point of the before photo shown at (x,y) belongs at (x+dx,y+dy) in the after photo
        s_=F[G[:,1].astype(int),G[:,0].astype(int)]
        pts=np.vstack([P,G[:,:2]+G[:,2:4]]); src=np.vstack([Q,s_])
        print(turn,'candidates',len(cand),'kept',len(G),'median move %.2f p90 %.2f'%(np.median(np.hypot(*G[:,2:4].T)),np.percentile(np.hypot(*G[:,2:4].T),90)))
    T=outline_fit(pts,src,lam=2e-4); F=field(T,w,h); W=warp(A,F)
    np.save('F.npy',F); cv2.imwrite('avant-recale.png',W)
    r=tps_map(T,P)-Q; print('hand landmarks residual',np.hypot(*r.T).round(1))
    # control pictures
    dam=np.where(((np.indices((h,w))//64).sum(0)%2)[...,None]==1,W,B); cv2.imwrite('ctl-damier.png',dam)
    v=B.copy()
    for x,y,dx,dy,_ in G: cv2.arrowedLine(v,(int(x),int(y)),(int(x+dx*6),int(y+dy*6)),(0,255,0),1,cv2.LINE_AA); cv2.circle(v,(int(x),int(y)),2,(0,0,255),-1)
    cv2.imwrite('ctl-points.png',v)
