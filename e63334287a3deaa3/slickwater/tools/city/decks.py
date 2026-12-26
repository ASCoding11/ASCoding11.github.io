# bridges and viaducts as clean strips: a centre line with heights, a half width and the lanes on it.  -> decks.pkl
# (The four over the East River have the heights and lanes the laser scan of 2017 shows: bridges.py. Run that after the network is written: it also gives the Manhattan Bridge its line through the arch.)
from common import *
from bridges import KNOTS, LANES
def river(n): return dict(prof=KNOTS[n],lanes=[(o,1) for o in LANES[n][0]]+[(o,-1) for o in LANES[n][1]],rail=1,style=n,frac=False)
def smooth(a,b,t): t=np.clip((t-a)/(b-a),0,1); return t*t*(3-2*t)
def resample(p,step):
    p=np.asarray(p,float); s=np.r_[0,np.cumsum(np.hypot(*np.diff(p[:,:2],axis=0).T))]; n=max(2,int(round(s[-1]/step))+1); u=np.linspace(0,s[-1],n)
    return np.column_stack([np.interp(u,s,p[:,k]) for k in range(p.shape[1])]),u
def soften(p,step=4,w=5):
    """round the corners of a polyline a little so a strip built on it has no kinks"""
    q,u=resample(p,step); k=np.ones(w)/w
    for it in range(3):
        r=q.copy(); 
        for i in range(1,len(q)-1): m=min(i,len(q)-1-i,w//2); r[i]=q[i-m:i+m+1].mean(0)
        q=r
    return q
D=[]
def deck(name,p,hw,prof,lanes,rail,style,step=8,**k):
    """prof: [(fraction or metres, height)], lanes: [(offset from the centre to the right of travel a->b, dir)]"""
    q=soften(p); q,u=resample(q,step); L=u[-1]; pr=np.array([(s*L if s<=1 and k.get('frac',True) else (s if s>=0 else L+s),h) for s,h in prof]); y=np.interp(u,pr[:,0],pr[:,1])
    for it in range(6): y[1:-1]=(y[:-2]+2*y[1:-1]+y[2:])/4                          # ease the slope changes
    y[0]=pr[0,1]; y[-1]=pr[-1,1]; g=np.abs(np.diff(y)/np.diff(u)).max()
    D.append(dict(name=name,p=np.column_stack([q,y]),hw=hw,lanes=lanes,rail=rail,style=style,L=L,**{a:b for a,b in k.items() if a!='frac'})); print('%-14s %5d m  top %.1f  steepest %.1f%%  pts %d'%(name,L,y.max(),g*100,len(q)))
bb=[(1060,5222),(1140,5239),(1220,5264),(1300,5290),(1380,5315),(1460,5340),(1700,5414),(2020,5513),(2340,5613),(2500,5663),(2660,5712),(2820,5755),(2900,5783),(2926,5806)]
deck('Brooklyn Bridge',bb,13.2,**river('brooklyn'))
mb=[(1512,4492),(1580,4540),(1660,4586),(1740,4644),(2060,4896),(2380,5145),(2700,5395),(3020,5644),(3190,5779)]
deck('Manhattan Bridge',mb,17.6,**river('manhattan'))
wb=[(2168,3907),(2260,3896),(2340,3886),(2660,3845),(2820,3824),(3060,3793),(3380,3752),(3700,3712),(3860,3691),(4020,3671),(4340,3630),(4400,3620)]
deck('Williamsburg Br',wb,17.5,**river('williamsburg'))
qb=[(1500,-1181),(1560,-1181),(1880,-1177),(2520,-1171),(3160,-1163),(3640,-1157),(3697,-1155)]
deck('Queensboro Br',qb,14.6,**river('queensboro'))
def oneway(name,p,n,h,ramp0=105,ramp1=105,**k):
    L=sg.LineString(p).length; hw=n*1.65+.75; f=[(0,0),(ramp0/L,h),(1-ramp1/L,h),(1,0)]
    deck(name,p,hw,f,[((i-(n-1)/2)*3.3,1) for i in range(n)],1,'viaduct',**k)
oneway('FDR viaduct N',[(1214,6435),(1225,6422),(1269,6339),(1532,5671),(1661,5410),(1692,5341),(1720,5296),(1745,5266),(1788,5228),(1976,5074),(2023,5040),(2274,4830),(2618,4563),(2820,4425)],3,6.8)
oneway('FDR viaduct S',[(2834,4403),(2611,4555),(2291,4803),(1875,5147),(1766,5233),(1724,5276),(1682,5340),(1524,5669),(1463,5812),(1406,5969),(1303,6233),(1239,6384)],3,6.8)
oneway('FDR 34 St S',[(1811,320),(1803,421),(1781,558),(1775,634),(1774,713),(1784,874),(1792,937),(1813,1016),(1902,1265),(1917,1328),(1922,1423)],3,6.6)
oneway('FDR 34 St N',[(1933,1556),(1934,1444),(1928,1322),(1896,1190),(1811,949),(1795,874),(1786,709),(1786,636),(1791,558),(1807,483)],3,6.6)
oneway('FDR 14 St N',[(2630,2319),(2621,2299),(2588,2247),(2572,2225),(2543,2200),(2484,2166),(2376,2131),(2347,2117),(2316,2099),(2283,2073),(1981,1714),(1967,1691),(1948,1649),(1940,1622),(1934,1575)],3,6.6)
oneway('FDR 14 St S',[(1923,1576),(1927,1616),(1935,1649),(1950,1686),(1972,1723),(2264,2071),(2293,2099),(2337,2126),(2449,2167),(2503,2190),(2528,2205),(2548,2221),(2578,2253),(2596,2279),(2620,2324)],3,6.6)
oneway('West Side N',[(-1371,-968),(-1376,-1005),(-1377,-1052),(-1387,-2004),(-1385,-2087),(-1376,-2176)][::1],4,6.6)
oneway('West Side S',[(-1386,-2176),(-1394,-2111),(-1397,-2052),(-1396,-1052),(-1392,-960)],4,6.6)
# Park Avenue round Grand Central: up from 40 St, both ways round the terminal, down at 46 St
deck('Park Av ramp',[(893.5,395),(893.5,330),(893.5,246)],6.3,[(0,0),(.55,5.6),(1,6.4)],[(1.8,1),(4.9,1),(-1.8,-1),(-4.9,-1)],1,'park',join='up')
deck('Park Av east',[(893.5,246),(893.5,226),(896,217),(905,213.5),(930,213),(939,210),(943,201),(943,20),(941,-4),(928,-22),(906,-32),(903,-48),(903,-92)],4.3,[(0,6.4),(.72,6.4),(.80,6.2),(1,0)],[(0,1)],1,'park',step=5)
deck('Park Av west',[(884,-92),(884,-48),(881,-31),(858,-26),(845,-18),(839,-4),(839,201),(843,210),(852,213),(882,213.5),(891,217),(893.5,226),(893.5,246)],4.3,[(0,0),(.20,6.2),(.28,6.4),(1,6.4)],[(0,1)],1,'park',step=5)
oneway('Pulaski N',[(3632,832),(3494,637),(3470,593),(3432,461),(3335,92),(3316,22)],2,11.5,200,200)
oneway('Pulaski S',[(3321,15),(3335,50),(3353,111),(3475,573),(3490,608),(3510,640),(3642,820)],2,11.5,200,200)
pickle.dump(D,open('decks.pkl','wb'),protocol=5)
