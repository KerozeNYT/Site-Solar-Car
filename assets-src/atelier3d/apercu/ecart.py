# ecart.py <ancien> <nouveau> : ce qui change entre deux paquets (à envoyer, à retirer), avec les limites de l'aperçu
import os,sys,hashlib,json
a,b=sys.argv[1:3]
def m(d):
    r={}
    for p,_,fs in os.walk(d):
        for f in fs:
            q=os.path.join(p,f); r[os.path.relpath(q,d)]=(hashlib.sha256(open(q,'rb').read()).hexdigest(),os.path.getsize(q))
    return r
A,B=m(a),m(b)
send=sorted([k for k in B if k not in A or A[k][0]!=B[k][0]],key=lambda k:(k=='index.html',k)); rm=sorted(k for k in A if k not in B)
print(len(send),'à envoyer',round(sum(B[k][1] for k in send)/2**20,1),'Mio ; plus gros',max((B[k][1],k) for k in send) if send else '-',';',len(rm),'à retirer',rm,'; total',round(sum(v[1] for v in B.values())/2**20,1),'Mio,',len(B),'fichiers')
json.dump({'files':[{'as':k,'path':os.path.abspath(os.path.join(b,k))} for k in send],'remove':rm},open(os.path.join(os.path.dirname(os.path.abspath(b)),'envoi.json'),'w'))
print(json.dumps([k for k in send]))
