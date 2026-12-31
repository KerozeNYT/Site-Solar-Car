"""Lays the « before » photo on the « after » one: a thin-plate warp through physical points of the
headlight (read by eye, then refined by correlation) and through its whole outline."""
import cv2, numpy as np
from zoom import load
A=load('avant'); B=load('apres')
CA=np.load('contour-avant.npy'); CB=np.load('contour-apres.npy')
# physical points read on the zoomed pictures: before -> after
LM=np.float64([
 [203.5,571,189,613],[418,502,414,538],[166.5,630,150,660],[260,633,251,661],[440,674,446,699],[436,732,447,762],
 [540,650,555,661],[552,651,567,662],[560,646,572,655],[665,555,680,560],[610,540,617,560],[541,543,545,569],
 [706,519,715,535],[1005,597,1060,590],[1087,635,1167,627],[1075,695,1160,699],[1147,615,1230,602],
 [1225,341,1215,325],[344,536,336.5,572.5],[495,616,501.5,637]])
def tps_fit(P,Q,lam=0.0,w=None):
    n=len(P); c=P.mean(0); s=P.std()
    X=(P-c)/s; d=((X[:,None]-X[None])**2).sum(-1); K=.5*d*np.log(d+1e-12)
    L=np.zeros((n+3,n+3)); L[:n,:n]=K+np.eye(n)*lam*(1 if w is None else 1/np.asarray(w)[:,None]*np.eye(n)); L[:n,n]=1; L[:n,n+1:]=X; L[n:,:n]=L[:n,n:].T
    Y=np.zeros((n+3,2)); Y[:n]=Q; W=np.linalg.solve(L,Y); return X,W,c,s
def tps_map(T,Z):
    X,W,c,s=T; z=(np.asarray(Z,float)-c)/s; out=[]
    for i in range(0,len(z),20000):
        q=z[i:i+20000]; d=((q[:,None]-X[None])**2).sum(-1); K=.5*d*np.log(d+1e-12)
        out.append(K@W[:-3]+W[-3]+q@W[-2:])
    return np.concatenate(out)
def nearest(q,C):
    """nearest point of the closed curve C (segments)"""
    a=C; b=np.roll(C,-1,0); ab=b-a; out=[]
    for p in q:
        t=np.clip(((p-a)*ab).sum(1)/np.maximum((ab**2).sum(1),1e-9),0,1); r=a+ab*t[:,None]; k=((r-p)**2).sum(1).argmin(); out.append(r[k])
    return np.array(out)
def corners(C):
    """the two sharp corners of the outline: bottom left, bottom right"""
    k=25; t1=C-np.roll(C,k,0); t2=np.roll(C,-k,0)-C; ang=np.abs(np.angle((t1[:,0]+1j*t1[:,1])*(t2[:,0]-1j*t2[:,1])))
    l=np.where((C[:,0]<200)&(C[:,1]>650))[0]; r=np.where((C[:,0]>1120)&(C[:,1]>600))[0]
    return C[l[ang[l].argmax()]],C[r[ang[r].argmax()]]
if __name__=='__main__':
    ca,cb=corners(CA),corners(CB); print('corners',ca,cb)
    P=np.vstack([LM[:,:2],ca]); Q=np.vstack([LM[:,2:],cb])
    H,_=cv2.findHomography(P,Q,0); r=cv2.perspectiveTransform(P[None],H)[0]-Q; print('homography residual',np.hypot(*r.T).round(1))
    idx=np.arange(0,len(CA),14); E=CA[idx]
    T=tps_fit(P,Q,1e-3)
    for it in range(12):
        q=tps_map(T,E); n=nearest(q,CB); e=np.hypot(*(n-q).T)
        T=tps_fit(np.vstack([P,E]),np.vstack([Q,n]),1e-4)
        if it in(0,1,3,11): print(it,'outline gap median %.2f max %.2f'%(np.median(e),e.max()))
    q=tps_map(T,CA); d=np.hypot(*(nearest(q,CB)-q).T); print('all outline points: median %.2f p95 %.2f max %.2f px'%(np.median(d),np.percentile(d,95),d.max()))
    np.savez('t0.npz',P=np.vstack([P,E]),Q=np.vstack([Q,n]))
