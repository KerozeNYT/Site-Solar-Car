# planche.py <sortie.jpg> <colonnes> <largeur> <images…> : planche de contrôle à partir d'une liste d'images
import sys,os
from PIL import Image,ImageDraw
out,cols,w,fs=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4:]
ims=[Image.open(f).convert('RGB') for f in fs]
h=max(round(i.height*w/i.width) for i in ims); rows=-(-len(ims)//cols)
S=Image.new('RGB',(cols*w,rows*h),(20,20,20)); dr=ImageDraw.Draw(S)
for k,(f,i) in enumerate(zip(fs,ims)):
    S.paste(i.resize((w,round(i.height*w/i.width)),Image.LANCZOS),((k%cols)*w,(k//cols)*h)); dr.text(((k%cols)*w+6,(k//cols)*h+4),os.path.basename(f)[:-4],fill=(255,255,0))
S.save(out,quality=85); print(S.size)
