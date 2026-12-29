#!/usr/bin/env python3
"""그림 한 장(투명 배경)에 있는 여러 그림을 하나씩 잘라 webp로 저장.
사용: cut.py 그림.png 줄수 이름1 이름2 ... [--out kitchen/img] [--h 360]
이름 순서: 왼쪽 위부터 오른쪽으로, 다음 줄."""
import sys,argparse,numpy as np
from PIL import Image
from scipy import ndimage as nd
ap=argparse.ArgumentParser();ap.add_argument('src');ap.add_argument('rows',type=int);ap.add_argument('names',nargs='+')
ap.add_argument('--out',default='kitchen/img');ap.add_argument('--h',type=int,default=360);ap.add_argument('--q',type=int,default=82)
ap.add_argument('--sheet',default='');a=ap.parse_args()
im=Image.open(a.src).convert('RGBA');A=np.array(im.getchannel('A')).astype(np.float32)
mask=A>40;big=nd.binary_dilation(mask,iterations=8)
lab,n=nd.label(big);sizes=nd.sum(np.ones_like(A),lab,range(1,n+1))
keep=[i+1 for i,s in enumerate(sizes) if s>A.size*0.004]
if len(keep)!=len(a.names):sys.exit(f'그림 {len(keep)}개를 찾음, 이름은 {len(a.names)}개')
cents=[(nd.center_of_mass(lab==k),k) for k in keep]
cents.sort(key=lambda c:c[0][0]);per=len(keep)//a.rows;order=[]
for r in range(a.rows):
    row=cents[r*per:(r+1)*per] if r<a.rows-1 else cents[r*per:];order+=[k for _,k in sorted(row,key=lambda c:c[0][1])]
import os;os.makedirs(a.out,exist_ok=True);outs=[]
for name,k in zip(a.names,order):
    reg=lab==k;al=np.where(reg,A,0);al=np.clip((al-8)*255/(244-8),0,255)
    ys,xs=np.where(al>10);y0,y1,x0,x1=max(ys.min()-4,0),ys.max()+5,max(xs.min()-4,0),xs.max()+5
    rgb=np.array(im)[...,:3];px=np.dstack([rgb,al.astype(np.uint8)])[y0:y1,x0:x1]
    o=Image.fromarray(px,'RGBA');s=a.h/o.height;o=o.resize((max(1,round(o.width*s)),a.h),Image.LANCZOS)
    p=os.path.join(a.out,name+'.webp');o.save(p,'WEBP',quality=a.q,method=6);outs.append((name,o,os.path.getsize(p)))
    print(name,o.size,os.path.getsize(p)//1024,'KB')
if a.sheet:
    W=sum(o.width for _,o,_ in outs)+10*len(outs);sh=Image.new('RGBA',(W,a.h+20),(255,241,220,255));x=5
    for _,o,_ in outs:sh.alpha_composite(o,(x,10));x+=o.width+10
    sh.convert('RGB').save(a.sheet)
