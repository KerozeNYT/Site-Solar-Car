"""Only what a camera does: one perspective change for the whole photo. Fitted on the outline that is seen (and lightly on the parts inside)."""
import cv2, numpy as np
from recale import A,B,CA,CB,LM,nearest
from recale3 import CURVES,MORE,near_open
from corrige_lib import spline
def homog(P,Q,w):
    def nrm(p): c=p.mean(0); s=np.sqrt(2)/np.hypot(*(p-c).T).mean(); return np.array([[s,0,-s*c[0]],[0,s,-s*c[1]],[0,0,1]])
    Tp,Tq=nrm(P),nrm(Q); p=np.c_[P,np.ones(len(P))]@Tp.T; q=np.c_[Q,np.ones(len(Q))]@Tq.T; z=np.zeros_like(p); w=np.sqrt(w)[:,None]
    M=np.vstack([np.hstack([p,z,-p*q[:,:1]])*w,np.hstack([z,p,-p*q[:,1:2]])*w]); h=np.linalg.svd(M)[2][-1].reshape(3,3); H=np.linalg.inv(Tq)@h@Tp; return H/H[2,2]
ap=lambda H,p:(lambda r:r[:,:2]/r[:,2:])(np.c_[p,np.ones(len(p))]@H.T)
def fit(vis,win=.02,wcurve=.02):
    E=CB[::4]; we=np.where(vis(E),1,.03); L=np.vstack([LM,[136.7,713,115,766],[1163,668,1249,674],MORE]); P,Q=L[:,2:],L[:,:2]; wl=np.where(vis(P),win,win*.1)*3
    cs=[(spline(b,8),spline(a,2)) for _,a,b in CURVES]; H=homog(P,Q,wl)
    for _ in range(80):
        n=nearest(ap(H,E),CA); ps,qs,ws=[P,E],[Q,n],[wl,we]
        for a,b in cs:
            m,ok=near_open(ap(H,a),b); ps.append(a[ok]); qs.append(m[ok]); ws.append(np.where(vis(a[ok]),wcurve,wcurve*.1))
        H=homog(np.vstack(ps),np.vstack(qs),np.concatenate(ws))
    d=np.hypot(*(nearest(ap(H,E),CA)-ap(H,E)).T); v=vis(E); r=np.hypot(*(ap(H,P)-Q).T); vp=vis(P)
    print('outline seen: median %.1f p90 %.1f max %.1f px | whole: median %.1f max %.1f | inside points seen: median %.1f max %.1f'%(np.median(d[v]),np.percentile(d[v],90),d[v].max(),np.median(d),d.max(),np.median(r[vp]),r[vp].max()))
    i=np.argsort(np.where(v,d,0))[-1]; print('   worst seen at',E[i].round()); return H
if __name__=='__main__':
    for n,v in(('phone x>676',lambda p:p[:,0]>676),('whole',lambda p:p[:,0]>0)):
        for wi,wc in((.02,.02),(.2,.1),(1,1)): print(n,wi,wc); H=fit(v,wi,wc)
