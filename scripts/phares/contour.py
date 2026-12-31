"""Outline of the lens (plastic against the black rubber) in each photo: a rough polygon, then the
strongest edge along the normals, kept smooth (dynamic programming)."""
import cv2, numpy as np
from zoom import load
ROUGH={
'avant':[[200,464],[225,430],[250,403],[300,363],[350,339],[400,325],[450,319],[500,318],[550,317],[600,315],[650,310],[700,298],[750,275],[800,248],[850,224],[900,209],[950,202],[1000,200],[1050,201],[1100,208],[1150,222],[1200,248],[1230,276],[1250,310],[1262,350],[1264,400],[1258,445],[1245,490],[1228,545],[1208,590],[1190,632],[1172,664],[1140,690],[1100,703],[1050,716],[1000,726],[950,733],[900,740],[850,745],[800,748],[700,748],[600,746],[500,742],[400,736],[300,729],[200,724],[145,721],[133,712],[136,690],[146,655],[156,620],[166,585],[176,545],[187,500]],
'apres':[[190,500],[205,460],[225,425],[250,398],[300,362],[350,342],[400,330],[450,325],[500,323],[550,320],[600,314],[650,306],[700,291],[750,268],[800,245],[850,228],[900,216],[950,210],[1000,208],[1050,210],[1100,218],[1140,235],[1180,260],[1215,290],[1240,325],[1258,370],[1268,420],[1272,480],[1268,540],[1262,600],[1255,650],[1245,680],[1200,703],[1150,718],[1100,729],[1050,739],[1000,748],[950,755],[900,761],[850,765],[800,768],[700,771],[600,772],[500,773],[400,773],[300,773],[200,773],[125,774],[111,765],[113,745],[120,715],[130,675],[141,640],[152,600],[165,560],[178,525]]}
def dense(P,n=1400):
    P=np.float64(P); P=np.vstack([P,P[:1]])
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; t=np.linspace(0,d[-1],n,endpoint=False)
    return np.c_[np.interp(t,d,P[:,0]),np.interp(t,d,P[:,1])]
def smooth(C,s):
    k=cv2.getGaussianKernel(int(s*6)|1,s).ravel(); m=len(k)//2
    return np.c_[[np.convolve(np.r_[C[-m:,i],C[:,i],C[:m,i]],k,'valid') for i in (0,1)]].T
def normals(C):
    T=np.roll(C,-3,0)-np.roll(C,3,0); T/=np.hypot(*T.T)[:,None]; return np.c_[-T[:,1],T[:,0]]   # clockwise on screen: inwards
def snap(n,R=11,sub=.5,lam=3.0,C=None):
    im=load(n); L=cv2.GaussianBlur(cv2.cvtColor(im,cv2.COLOR_BGR2LAB)[...,0].astype(np.float32),(0,0),1.0)
    C=smooth(dense(ROUGH[n]),7) if C is None else C; N=normals(C)
    r=np.arange(-R,R+sub/2,sub); X=(C[:,None,0]+N[:,None,0]*r).astype(np.float32); Y=(C[:,None,1]+N[:,None,1]*r).astype(np.float32)
    V=cv2.remap(L,X,Y,cv2.INTER_LINEAR); G=np.gradient(V,axis=1)/sub   # dark outside, light inside: positive
    return C,N,r,V,G
def dp(G,r,lam):
    n,m=G.shape; cost=-G; D=np.zeros_like(G); B=np.zeros(G.shape,int); D[0]=cost[0]
    pen=lam*np.abs(np.arange(-2,3))**2
    for i in range(1,n):
        best=np.full(m,1e9); arg=np.zeros(m,int)
        for k,p in zip(range(-2,3),pen):
            s=np.full(m,1e9); 
            if k<0: s[-k:]=D[i-1][:k]
            elif k>0: s[:-k]=D[i-1][k:]
            else: s=D[i-1].copy()
            s=s+p; b=s<best; best[b]=s[b]; arg[b]=k
        D[i]=best+cost[i]; B[i]=arg
    j=int(D[-1].argmin()); out=np.zeros(n,int)
    for i in range(n-1,-1,-1): out[i]=j; j=int(np.clip(j+B[i][j],0,m-1))
    return out
def trace(n,show=True):
    C,N,r,V,G=snap(n)
    j=dp(np.clip(G,0,14),r,2.0); P=C+N*r[j][:,None]; P=smooth(P,2.5)
    return P
if __name__=='__main__':
    for n in ('avant','apres'):
        P=trace(n); np.save(f'contour-{n}.npy',P); im=load(n)
        big=cv2.resize(im,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC)
        cv2.polylines(big,[np.int32((P+.25)*2)],True,(0,255,0),1,cv2.LINE_AA)
        cv2.imwrite(f'contour-{n}.png',big)
        print(n,P.min(0).round(1),P.max(0).round(1))
