"""The road, drawn: wet asphalt lit by one headlight. render(W,H,...) works in css pixels x scale."""
import cv2, numpy as np, sys
rng=np.random.default_rng(37)
def G(s,im):
    p=int(s*4)+2; return cv2.GaussianBlur(np.pad(np.float32(im),p,mode='wrap'),(0,0),s)[p:-p,p:-p]
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
N=2048; MM=.62                                   # one texel = 0.62 mm; the tile covers 1.27 m
def stones(n,lo,hi):
    p=rng.random((n,2))*N; im=np.full((N+256,N+256),255,np.uint8); I=[]
    for k,(x,y) in enumerate(p):
        for ox in(-N,0,N):
            for oy in(-N,0,N):
                u,v=int(x+ox)+128,int(y+oy)+128
                if 0<=u<N+256 and 0<=v<N+256: im[v,u]=0; I.append((v,u,k))
    d,l=cv2.distanceTransformWithLabels(im,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
    m=np.zeros(l.max()+1,np.int32); 
    for v,u,k in I: m[l[v,u]]=k
    k=m[l][128:-128,128:-128]; d=d[128:-128,128:-128]
    # broken stones: a flat top cut by a random tilt, sides that fall to the next one (cells of the diagram: angular outlines)
    yy,xx=np.mgrid[0:N,0:N].astype(np.float32); px=p[k,0].astype(np.float32); py=p[k,1].astype(np.float32)
    dx=(xx-px+N/2)%N-N/2; dy=(yy-py+N/2)%N-N/2; r=(lo+(hi-lo)*rng.random(n)**1.6)[k]; hh=(.40+.60*rng.random(n))[k]
    th=rng.random((n,2))*2-1; tilt=(th[k,0]*dx+th[k,1]*dy)/r*.42; ang=np.arctan2(dy,dx); q=1+.16*np.cos(3*ang+6.28*rng.random(n)[k])+.10*np.cos(5*ang+6.28*rng.random(n)[k])
    e=np.clip(1-(d/(r*q))**2,0,1); top=np.minimum(np.sqrt(e),.72)/.72
    return np.float32(np.clip(top*hh*(1+tilt),0,1.4)),k
def tile():
    big,ka=stones(15000,5.5,12.5); mid,kb=stones(52000,2.6,5.6); r=np.random.default_rng(11)
    sand=G(.9,r.normal(0,1,(N,N)).astype(np.float32)); sand/=sand.std()
    h=np.maximum(big,mid*.62); h=G(.8,h)*4.6+sand*.16+G(9,r.normal(0,1,(N,N)).astype(np.float32))*9
    def tone(n): v=r.random(n); return np.where(v<.62,.34+.36*r.random(n),np.where(v<.92,.75+.45*r.random(n),1.35+.75*r.random(n)))
    alb=np.where(big>mid*.62,tone(15000)[ka],tone(52000)[kb]*.9)*sm(.02,.30,np.maximum(big,mid*.62)); alb=G(.8,alb.astype(np.float32)+.10)+sand*.05
    return h.astype(np.float32),np.clip(alb,.04,2.2).astype(np.float32)
def tex(im,u,v): return cv2.remap(im,np.float32(np.mod(u,N)),np.float32(np.mod(v,N)),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
def noise(shape,s,seed):
    r=np.random.default_rng(seed).normal(0,1,(shape[0]//8+2,shape[1]//8+2)).astype(np.float32); r=cv2.GaussianBlur(r,(0,0),s/8); r=cv2.resize(r,shape[::-1],interpolation=cv2.INTER_CUBIC); return (r-r.mean())/r.std()
def srgb(q): return np.where(q<.0031308,q*12.92,1.055*np.maximum(q,1e-6)**(1/2.4)-.055)
def lin(c): return np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4)
def render(W,H,scale,base,zf,zn,photo,pbox,lamp,h=1.3,ss=3,spread=(.62,.62),gain=2.0,refl=1.0,seed=5,far=(.30,1.0),hot=1.0,sides=(0,0),expo=1.0,near=1.6,glint=1.0,edge_pow=4.5,cx=None,amb_=1.0,bump=.62,foot_h=None,dry=0.0,pool=(0,.2),still=.86,dark=0.0,poolx=None):
    """W x H css pixels under the photo. photo: linear RGB, pbox: its (x, width, height) in css pixels, lamp: (x, height above the base line)"""
    ht,alb=T; w,hh=int(round(W*scale)),int(round(H*scale)); yh=-(zn*H)/(zf-zn); hf=-zf*yh; f=hf/h; cx=W/2 if cx is None else cx
    ys=(np.arange(hh*ss)+.5)/(scale*ss); xs=(np.arange(w*ss)+.5)/(scale*ss); X_,Y_=[a.astype(np.float32) for a in np.meshgrid(xs,ys)]
    Z=hf/(Y_-yh); X=(X_-cx)*Z/f; k=1000/MM; u=X*k; v=-Z*k; e=1.4
    nx=(tex(ht,u-e,v)-tex(ht,u+e,v))/(2*e)*bump; nz=-(tex(ht,u,v-e)-tex(ht,u,v+e))/(2*e)*bump; a=.10+.62*tex(alb,u,v)
    lx,ly=lamp
    wet=np.clip(.60-dry+.55*np.exp(-((X_-lx)/(70+.12*W))**2-((Y_-.24*H)/(.20*H))**2)+.34*noise(X.shape,120*scale*ss,seed)+.14*noise(X.shape,26*scale*ss,seed+4),.05,1.3); wet=np.clip(wet+pool[0]*(sm(*poolx,X_) if poolx else 1)*np.exp(-(np.maximum(Y_,0)/(pool[1]*H))**2)*(1+.35*noise(X.shape,60*scale*ss,seed+9)),.05,1.6); film=sm(.55,1.1,wet)*still
    n=np.stack([nx*(1-film),np.ones_like(nx),nz*(1-film)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)
    xl=(lx-cx)*zf/f; hl=ly*zf/f; L=np.stack([xl-X,np.full_like(X,hl),zf+.05-Z],-1); d=np.linalg.norm(L,axis=-1); l=L/d[...,None]
    V=np.stack([-X,np.full_like(X,h),-Z],-1); V/=np.linalg.norm(V,axis=-1,keepdims=True)
    q=(X_-lx)/(Y_+ly); cone=np.exp(-np.abs(q/np.where(q<0,spread[0],spread[1]))**edge_pow); core=np.exp(-(q/(spread[0]*.55))**2); fade=(1-sm(far[0]*H,far[1]*H,Y_))**1.2
    ripple=1+.09*np.sin(q*21)*np.exp(-np.abs(q)*1.5)+.05*np.sin(q*47+1)
    foot=np.exp(-Y_/(foot_h or .085*W)); beam=cone*ripple*((.34+.95*core)*fade*(1.1/(.35+d))**1.3+foot*(.35+1.5*core)*near); nl=np.clip((n*l).sum(-1),0,1)
    half=l+V; half/=np.linalg.norm(half,axis=-1,keepdims=True); nh=np.clip((n*half).sum(-1),0,1); fres=.03+.97*(1-np.clip((V*n).sum(-1),0,1))**5
    glare=(nh**500*2.2*(.25+film)+nh**70*.30)*np.clip(wet,0,1.2)*(1.1+7*fres)*(1.3/(.5+d))*fade*hot*np.clip(cone*1.2,0,1)
    spark=nh**140*(1-film)*np.clip(wet-.15,0,1)*cone*fade*glint*1.6
    glare=glare+spark
    dif=a**1.2*nl*beam*gain
    # the wet road also mirrors the photo that stands on it
    r=2*(n*V).sum(-1,keepdims=True)*n-V; t=(zf-Z)/np.maximum(r[...,2],.05); px=cx+(X+r[...,0]*t)*f/zf; py=r[...,1]*t*f/zf
    x0,pw,ph=pbox; ih,iw=photo.shape[:2]; mu=(px-x0)/pw*iw; mv=ih-py/ph*ih; P=photo
    m=np.stack([cv2.remap(P[...,c],np.float32(mu),np.float32(mv),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=0) for c in range(3)],-1)
    soft=sm(0,18,mu)*sm(0,18,iw-mu)*sm(0,.25*ih,mv)*(r[...,2]>.05); mir=m*(fres*(.35+.95*film)*soft*refl*(1-sm(.35*H,.8*H,Y_)))[...,None]*6.5
    warm=np.float32([1,.955,.86]); wcol=np.float32([1,.985,.94]); damp=((1-.30*np.clip(wet,0,1))*(1-dark*film/still))[...,None]
    amb=(a*(.6+.4*n[...,1])*1.7*amb_)[...,None]*np.float32([.0060,.0070,.0092])*sm(0,.12*H,Y_)[...,None]
    q=(dif[...,None]*warm*damp+glare[...,None]*wcol+mir)*expo+amb
    q=q.reshape(hh,ss,w,ss,3).mean((1,3)); q=1-np.exp(-q*1.35); y=(np.arange(hh)+.5)/hh; x=(np.arange(w)+.5)/w
    edge=(1-sm(.80,1,y))[:,None]*(sm(-.001,sides[0],x) if sides[0] else np.ones(w))[None]*(sm(-.001,sides[1],1-x) if sides[1] else np.ones(w))[None]
    return srgb(q)*edge[...,None]+np.float32([7,8,10])/255*(1-edge[...,None])
T=tile()
