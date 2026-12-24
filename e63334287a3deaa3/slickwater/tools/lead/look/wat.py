#!/usr/bin/env python3
# wat.py <style> s[,off[,h[,back]]] … → view positions "x,y,z,yaw" on a bridge (yaw of the test camera along the way across; back: looking to Manhattan)
import json,sys,math
D=json.load(open('/home/user/ASCoding11.github.io/e63334287a3deaa3/slickwater/assets/city/roads.json')); N=D['N']
def line(st):
    for q in D['E']:
        if q[3]==3 and D['decks'][q[15]]['style']==st:
            a,b,I=q[0]*4,q[1]*4,q[18]; P=[(N[a]/10,N[a+1]/10,N[a+2]/10)]
            for i in range(0,len(I),3): P.append((P[-1][0]+I[i]/10,P[-1][1]+I[i+1]/10,P[-1][2]+I[i+2]/10))
            P.append((N[b]/10,N[b+1]/10,N[b+2]/10)); return P
def at(P,s):
    t=0
    for a,b in zip(P,P[1:]):
        l=math.hypot(b[0]-a[0],b[1]-a[1])
        if t+l>=s: u=(s-t)/l; return [a[i]+(b[i]-a[i])*u for i in range(3)]+[(b[0]-a[0])/l,(b[1]-a[1])/l]
        t+=l
if __name__=='__main__':
    P=line(sys.argv[1])
    for w in sys.argv[2:]:
        v=[float(c) for c in w.split(',')]+[0]*4; s,o,h,back=v[0],v[1],v[2],v[3]; x,z,y,tx,tz=at(P,s); yaw=math.degrees(math.atan2(tx,-tz))%360
        if back: yaw=(yaw+180)%360
        print('%s: %.1f,%.1f,%.1f,%.1f'%(w,x-tz*o,y+h,z+tx*o,yaw))
