import numpy as np
def spline(P,step=.8):
    P=np.float64(P); d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; t=np.arange(0,d[-1],step)
    # natural cubic through the points
    out=[]
    for k in (0,1):
        n=len(d); h=np.diff(d); A=np.eye(n); r=np.zeros(n)
        for i in range(1,n-1): A[i,i-1:i+2]=[h[i-1],2*(h[i-1]+h[i]),h[i]]; r[i]=6*((P[i+1,k]-P[i,k])/h[i]-(P[i,k]-P[i-1,k])/h[i-1])
        m=np.linalg.solve(A,r); i=np.clip(np.searchsorted(d,t,'right')-1,0,n-2); u=t-d[i]
        out.append(P[i,k]+u*((P[i+1,k]-P[i,k])/h[i]-h[i]*(2*m[i]+m[i+1])/6)+u*u*m[i]/2+u**3*(m[i+1]-m[i])/(6*h[i]))
    return np.c_[out[0],out[1]]
