#!/usr/bin/env python3
"""벡터 느낌 그림을 그림책 느낌으로: 검은 테두리를 물건 색 쪽 옅은 갈색으로, 따뜻한 색, 종이 결, 살짝 부드럽게.
사용: soften.py 원본.png 결과.png"""
import sys,numpy as np
from PIL import Image,ImageFilter
from scipy import ndimage as nd
im=Image.open(sys.argv[1]).convert('RGBA');a=np.array(im).astype(np.float32)
rgb=a[...,:3];A=a[...,3]
L=rgb.max(axis=2);dark=(L<85)&(A>30)
thick=nd.binary_opening(dark,structure=np.ones((7,7)))
line=dark&~thick
# 테두리 주변 밝은 색 평균
ok=(~dark)&(A>30);w=nd.uniform_filter(ok.astype(np.float32),15)+1e-3
nb=np.dstack([nd.uniform_filter(rgb[...,i]*ok,15)/w for i in range(3)])
warm=np.array([150,100,70],np.float32)
lc=nb*0.55+warm*0.25
rgb[line]=lc[line]
# 큰 검은 면은 짙은 남색 회색으로 살짝
th=thick&(A>30);rgb[th]=rgb[th]*0.5+np.array([60,66,86],np.float32)*0.5
# 따뜻한 색조, 채도 살짝 낮춤
g=rgb.mean(axis=2,keepdims=True);rgb=rgb*0.9+g*0.1;rgb*=np.array([1.03,1.0,0.94]);rgb+=np.array([6,4,0])
# 종이 결
rng=np.random.default_rng(7);n=nd.gaussian_filter(rng.normal(0,1,A.shape),1.5);n=n/n.std()
rgb*= (1+0.025*n)[...,None]
out=np.dstack([np.clip(rgb,0,255),A]).astype(np.uint8)
o=Image.fromarray(out,'RGBA').filter(ImageFilter.GaussianBlur(0.7))
o.save(sys.argv[2])
