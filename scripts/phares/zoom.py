import cv2, numpy as np, sys
from pathlib import Path
D=str(Path(__file__).resolve().parents[2]/'public/img/realisations')+'/'
def load(n): return cv2.imread(D+f'volvo-xc90-phares-{n}.webp')
def grid(im,x0,y0,x1,y1,k,step=50):
    c=im[y0:y1,x0:x1]; c=cv2.resize(c,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC)
    for x in range((x0+step-1)//step*step,x1,step):
        X=int((x-x0)*k); cv2.line(c,(X,0),(X,c.shape[0]),(0,255,255) if x%100==0 else (0,140,140),1); cv2.putText(c,str(x),(X+2,12),0,.42,(0,255,255),1)
    for y in range((y0+step-1)//step*step,y1,step):
        Y=int((y-y0)*k); cv2.line(c,(0,Y),(c.shape[1],Y),(0,255,255) if y%100==0 else (0,140,140),1); cv2.putText(c,str(y),(2,Y-2),0,.42,(0,255,255),1)
    return c
if __name__=='__main__':
    n,x0,y0,x1,y1,k,out=sys.argv[1:]
    cv2.imwrite(out,grid(load(n),int(x0),int(y0),int(x1),int(y1),float(k)))
