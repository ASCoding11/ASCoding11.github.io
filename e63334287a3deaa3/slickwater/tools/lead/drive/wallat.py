import re,json,sys,math
G='/home/user/ASCoding11.github.io/e63334287a3deaa3/slickwater/'
src=open(G+'js/city/drivedata.js',encoding='utf8').read(); a=src.index('D.walls = ')+10; b=src.index('];',a)+1; W=json.loads(re.sub(r',\s*\]',']',src[a:b].replace("'",'"')))
for i in map(int,sys.argv[1:]):
    w=W[i]; x,z=w[3],w[4]; P=[(x/100,z/100)]
    for k in range(5,len(w)-1,2): x+=w[k]; z+=w[k+1]; P.append((round(x/100,1),round(z/100,1)))
    print(i,w[:3],len(P),P[:3],'…',P[-3:])
