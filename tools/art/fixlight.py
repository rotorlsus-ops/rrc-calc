import numpy as np
from PIL import Image
im=Image.open('img/light.webp').convert('RGBA');a=np.array(im).astype(np.float32);H=a.shape[0]
r,g,b=a[...,0],a[...,1],a[...,2];yy=np.arange(H)[:,None]*np.ones((1,a.shape[1]))
red=(r>130)&(r>g*1.35)&(yy<H*0.42)
yel=(r>150)&(g>110)&(b<120)&(r>b*1.4)&(yy>H*0.25)&(yy<H*0.62)&~red
for m in (red,yel):
    gray=a[...,:3].mean(axis=2)
    for i,t in enumerate([0.42,0.36,0.36]):a[...,i]=np.where(m,gray*0.35+a[...,i]*0.25+40,a[...,i])
Image.fromarray(np.clip(a,0,255).astype(np.uint8),'RGBA').save('img/light.webp','WEBP',quality=85,method=6)
print(red.sum(),yel.sum())
