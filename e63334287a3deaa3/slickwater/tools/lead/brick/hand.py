from PIL import Image; import numpy as np
S='/tmp/claude-0/s/401782281153/scratchpad/wmt/pic/960_'
f=lambda v:np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4); g=lambda v:np.where(v<=.0031308,v*12.92,1.055*v**(1/2.4)-.055)
n=['104~East~17th~Street','113-119~West~10th~Street','125~E~10th~NYC','140~East~30th~Street','143~Allen~Street','149~Mercer~Street','15-17~King~Street','15-23~Charlton~Street~from~west','157-165~East~78th~Street','17~Vandam~Street~entrance']
# brick patch, white patch (sheet coordinates)
B={0:((236,232,264,280),(300,300,328,350)),5:((104,640,130,700),(80,595,200,612)),6:((735,680,748,720),(818,767,855,775)),7:((1083,610,1108,665),(1118,723,1145,731)),8:((1555,650,1573,690),(1518,632,1546,637)),9:((2203,680,2295,740),(2073,650,2085,800))}
for i,(b,w) in B.items():
    im=Image.open(S+n[i]+'.jpg').convert('RGB'); W,H=im.size; s=min(470/W,510/H); ox,oz=i%5*480,i//5*520
    def m(q): q=[int((q[0]-ox)/s),int((q[1]-oz)/s),int((q[2]-ox)/s),int((q[3]-oz)/s)]; return f(np.asarray(im.crop(q)).reshape(-1,3)/255.)
    a=m(b).mean(0); c=m(w); c=c[c.sum(1)>=np.percentile(c.sum(1),50)].mean(0); r=a/c*.78; print('%-32s brick %s white %s -> albedo %s #%02x%02x%02x R/G %.2f G/B %.2f lum %.3f'%(n[i],np.round(a,3),np.round(c,3),np.round(r,3),*[int(v*255) for v in g(r)],r[0]/r[1],r[1]/r[2],r@[.2126,.7152,.0722]))
