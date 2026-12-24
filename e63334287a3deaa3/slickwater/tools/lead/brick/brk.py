from PIL import Image, ImageDraw; import numpy as np, sys
S='/tmp/claude-0/s/401782281153/scratchpad/wmt/pic/960_'
f=lambda v:np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4); g=lambda v:np.where(v<=.0031308,v*12.92,1.055*v**(1/2.4)-.055)
n=[('104~East~17th~Street',[(236,232,264,280),(150,275,195,298)]),('113-119~West~10th~Street',[(838,60,862,130),(640,100,652,150)]),('125~E~10th~NYC',[(1155,60,1180,112),(1222,150,1243,200)]),('140~East~30th~Street',[(1545,80,1560,125),(1592,150,1608,200)]),('143~Allen~Street',[(2036,185,2074,245),(2120,250,2200,280)]),('149~Mercer~Street',[(104,640,130,700),(180,640,208,700)]),('15-17~King~Street',[(612,690,630,730),(735,680,748,720)]),('15-23~Charlton~Street~from~west',[(1083,610,1108,665),(1085,720,1110,760)]),('157-165~East~78th~Street',[(1555,650,1573,690),(1610,650,1628,690)]),('17~Vandam~Street~entrance',[(2203,680,2295,740),(2215,570,2290,600)])]
for i,(k,B) in enumerate(n):
    im=Image.open(S+k+'.jpg').convert('RGB'); w,h=im.size; s=min(470/w,510/h); ox,oz=i%5*480,i//5*520; o=[]
    for b in B:
        q=[int((b[0]-ox)/s),int((b[1]-oz)/s),int((b[2]-ox)/s),int((b[3]-oz)/s)]; a=f(np.asarray(im.crop(q)).reshape(-1,3)/255.); m=a.mean(0); c=g(m)*255; o.append('#%02x%02x%02x lum %.3f R/G %.2f G/B %.2f'%(*[int(v) for v in c],m@[.2126,.7152,.0722],m[0]/m[1],m[1]/m[2]))
    print('%-34s'%k,' | '.join(o))
