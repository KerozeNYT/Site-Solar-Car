"""Final warp: outline (tight), physical points and inner curves read at 2.5x to 7x (softer), local correlation (softer still)."""
import cv2, numpy as np
from recale import A,B,CA,CB,LM,nearest
from recale2 import warp,edges
from corrige_lib import spline
MORE=np.float64([
 [533,513,518.3,545.8],[675,460.5,672,482],[677,398,669,414],[810,538.5,833,550],[1006,579,1057,578],[882,567,908,573],[930,558,962,561],
 [793,555,816,564],[860,585,896,588],[914,579,950,579],[1027,612,1090,605],[1057,622,1120,617.5],[919,290.4,916,287]])
CURVES=[ # (before, after)
 ('bord du panneau',[[268,415],[259,430],[245,460],[232,485],[222,515],[212.5,542],[203.5,571]],[[272,415],[265,425],[252,447],[240,475],[230,497],[222.5,510],[211,545],[200,580],[189,613]]),
 ('jonc gauche',[[426,412.5],[430,430],[434,445],[440,462.5],[447.5,477.5],[461,490],[475,505],[500,520],[525,527.5],[550,530.5],[575,527.5],[595,521]],[[416,420],[417.5,445],[421,465],[427.5,482.5],[437.5,500],[452.5,517.5],[467.5,532.5],[485,546],[505,554],[522.5,557],[540,558],[562.5,555],[582.5,549],[600,539]]),
 ('cercle gauche',[[399,405],[400,435],[405,460],[412.5,482.5],[420,500]],[[386,435],[387.5,450],[391,472.5],[399,500],[407.5,522.5],[414,537.5]]),
 ('bas du cercle gauche',[[455,517.5],[477.5,535],[500,546],[530,552],[560,551],[585,545],[602.5,536]],[[442.5,547.5],[467.5,564],[492.5,575],[520,580],[550,579],[575,572.5],[605,557.5]]),
 ('cercle droit',[[919,290.4],[956,299.6],[993,316],[1030,338.5],[1067,368],[1093,399.6],[1106,429],[1112.6,462.6],[1112,492]],[[916,287],[948,294],[992,308],[1036,330],[1072,356],[1104,382],[1126,410],[1140,442],[1148.8,478],[1150,510]]),
 ('orange droite',[[1235,355],[1236,375],[1235.5,400],[1234,425],[1231,445]],[[1236,350],[1244,370],[1250,395],[1253,420],[1254.5,445],[1254,470],[1252,495]]),
 ('orange haut',[[1180,369],[1190,361],[1200,354],[1210,348],[1220,345]],[[1180,349],[1190,341],[1200,334],[1210,330],[1218,328]]),
 ('orange bas',[[832.5,742.5],[860,730],[910,712.5],[960,692.5],[1010,670],[1050,647.5],[1075,630]],[[900,752.5],[925,737.5],[960,725],[1010,705],[1060,677.5],[1100,647.5],[1117.5,622.5]]),
 ('panneau bas',[[260,633],[300,650],[350,665],[400,674],[440,675],[480,668],[520,655],[540,650]],[[251,661],[290,676],[340,690],[390,698],[440,698],[490,690],[530,672],[555,661]]),
]
def fit(P,Q,lam):
    n=len(P); c=P.mean(0); s=P.std(); X=(P-c)/s; d=((X[:,None]-X[None])**2).sum(-1); K=.5*d*np.log(d+1e-12)
    L=np.zeros((n+3,n+3)); L[:n,:n]=K+np.diag(lam); L[:n,n]=1; L[:n,n+1:]=X; L[n:,:n]=L[:n,n:].T
    Y=np.zeros((n+3,2)); Y[:n]=Q; return X,np.linalg.solve(L,Y),c,s
def ev(T,Z):
    X,W,c,s=T; z=(np.asarray(Z,float)-c)/s; out=[]
    for i in range(0,len(z),20000):
        q=z[i:i+20000]; d=((q[:,None]-X[None])**2).sum(-1); out.append(.5*d*np.log(d+1e-12)@W[:-3]+W[-3]+q@W[-2:])
    return np.concatenate(out)
def field(T,w,h,st=8,m0=3):
    gx,gy=np.meshgrid(np.arange(-m0*st,w+(m0+1)*st,st),np.arange(-m0*st,h+(m0+1)*st,st)); m=ev(T,np.c_[gx.ravel(),gy.ravel()]).reshape(*gx.shape,2).astype(np.float32)
    X,Y=np.meshgrid(np.arange(w,dtype=np.float32)/st+m0,np.arange(h,dtype=np.float32)/st+m0); return cv2.remap(m,X,Y,cv2.INTER_CUBIC)
def near_open(q,C):
    a,b=C[:-1],C[1:]; ab=b-a; R=[];ok=[]
    for p in q:
        t=((p-a)*ab).sum(1)/(ab**2).sum(1); tc=np.clip(t,0,1); r=a+ab*tc[:,None]; k=((r-p)**2).sum(1).argmin(); R.append(r[k]); ok.append(not((k==0 and t[0]<0)or(k==len(a)-1 and t[-1]>1)))
    return np.array(R),np.array(ok)
LO,LP,LC,LM_=3e-4,4e-3,1.2e-2,1.2e-2
def solve(P,Q,lp,iters=8):
    E=CB[::14]; cs=[(spline(b,8),spline(a,2)) for _,a,b in CURVES]
    T=fit(P,Q,np.full(len(P),1e-3))
    for _ in range(iters):
        ps,qs,ls=[P,E],[Q,nearest(ev(T,E),CA)],[lp,np.full(len(E),LO)]
        for after,before in cs:
            n,ok=near_open(ev(T,after),before); ps.append(after[ok]); qs.append(n[ok]); ls.append(np.full(ok.sum(),LC))
        T=fit(np.vstack(ps),np.vstack(qs),np.concatenate(ls))
    return T
if __name__=='__main__':
    h,w=B.shape[:2]; L=np.vstack([LM,[136.7,713,115,766],[1163,668,1249,674],MORE]); P,Q=L[:,2:].copy(),L[:,:2].copy()
    mask=cv2.fillPoly(np.zeros((h,w),np.uint8),[np.int32(CB)],255); inner=cv2.erode(mask,np.ones((19,19))); eb=edges(B)
    pts,src,lp=P,Q,np.full(len(P),LP)
    for turn,(R,win,thr) in enumerate([(9,31,.45),(6,27,.48),(4,25,.5)]):
        T=solve(pts,src,lp); F=field(T,w,h); ew=edges(warp(A,F))
        st=np.minimum(cv2.cornerMinEigenVal(ew,21),cv2.cornerMinEigenVal(eb,21)); st[inner==0]=0; s=st.copy(); G=[]; k=win//2
        for _ in range(420):
            y,x=np.unravel_index(s.argmax(),s.shape)
            if s[y,x]<=st.max()*2e-3: break
            cv2.circle(s,(int(x),int(y)),16,0,-1)
            if x-k-R<0 or y-k-R<0 or x+k+R>=w or y+k+R>=h: continue
            c=cv2.matchTemplate(eb[y-k-R:y+k+R+1,x-k-R:x+k+R+1],ew[y-k:y+k+1,x-k:x+k+1],cv2.TM_CCOEFF_NORMED); _,mx,_,(i,j)=cv2.minMaxLoc(c)
            c2=c.copy(); cv2.circle(c2,(i,j),5,-1,-1)
            if mx<thr or mx-c2.max()<.05 or i in(0,2*R) or j in(0,2*R): continue
            G.append((x,y,i-R,j-R,mx))
        G=np.array(G,float); keep=[]
        for g in G:
            d=np.hypot(*(G[:,:2]-g[:2]).T); nb=G[np.argsort(d)[1:8]]; keep.append(np.hypot(*(g[2:4]-np.median(nb[:,2:4],0)))<max(2,.35*R))
        G=G[np.array(keep)]; pts=np.vstack([P,G[:,:2]+G[:,2:4]]); src=np.vstack([Q,F[G[:,1].astype(int),G[:,0].astype(int)]]); lp=np.r_[np.full(len(P),LP),np.full(len(G),LM_)]
        print(turn,'local matches kept',len(G),'move median %.2f p90 %.2f'%(np.median(np.hypot(*G[:,2:4].T)),np.percentile(np.hypot(*G[:,2:4].T),90)))
    T=solve(pts,src,lp); F=field(T,w,h); W=warp(A,F); np.save('F.npy',F); cv2.imwrite('avant-recale.png',W)
    r=np.hypot(*(ev(T,P)-Q).T); print('landmarks residual px: median %.1f max %.1f'%(np.median(r),r.max()),r.round(1))
    for (n,a,b) in CURVES:
        q,ok=near_open(ev(T,spline(b,4)),spline(a,2)); d=np.hypot(*(q-ev(T,spline(b,4))).T)[ok]; print('  %-22s median %.1f max %.1f'%(n,np.median(d),d.max()))
    # no fold: the warp keeps its orientation everywhere in the lens
    fx=np.gradient(F[...,0]);fy=np.gradient(F[...,1]); J=fx[1]*fy[0]-fx[0]*fy[1]; Jm=np.where(mask>0,J,1); ji=np.unravel_index(Jm.argmin(),J.shape); print('smallest at',ji[::-1]); print('area ratio in the lens: %.2f … %.2f'%(J[mask>0].min(),J[mask>0].max()))
