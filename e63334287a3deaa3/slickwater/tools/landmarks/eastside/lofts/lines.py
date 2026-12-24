import os
import json,re,sys
S=os.environ['WORK']+'/'; G=os.getcwd()+'/'
N=json.load(open('/tmp/es_names2.json')); D={m[1]:json.loads(m[2]) for m in re.finditer(r'^  D\.(\w+) = (\{.*\});$',open(G+'js/city/landmarks/eastsidedata2.js').read(),re.M)}
MATS=re.findall(r"^    '([a-z]+):",open(G+'js/city/walls.js').read(),re.M); FORMS='tenement,brownstone,cast iron,loft,prewar,limestone,deco,postwar,project,intl,punched,glass,condo,civic,church,industrial,school,theatre,taxpayer,ribbon,concrete,hotel,rowhouse,grid,esb,chrysler,wtc,new law,arched,stores,round arch,three-part,garment,daylight,stripe,slabs,bands,panels,firehouse,decks,deco brick,grand,new loft,bay fronts'.split(',')
COL=dict(orangered='salmon',red='red',darkred='deep',maroon='maroon',brownred='rust',brown='brown',lightbrown='#8a745c',tan='tan',buff='buff',cream='cream',limestone='lime',limegrey='ash',limedark='#8f8573',terrawhite='terra',terracream='cream',paintcream='cream',paintwhite='white',paintgrey='grey',greybrick='grey',whitebrick='white',concrete='conc',concretelight='#b5afa4',pinkbeige='pink',brownstone='stonebrown',precast='conc',zinc='#85898b',whitemetal='#c6c8c7',aluminium='#a3a8aa',greyglass='g',blueglass='g',paleglass='g',clearglass='g',greenglass='g',blackglass='g',silvermirror='g')
GL=dict(greyglass='g #868d91 #5d666a #c4cfd3',blueglass='g #8c9ba4 #a9bac4 #bfd3de',paleglass='g #aeb8bb #c6d0d2 #d8e4e8',clearglass='g #9aa3a5 #6f797c #d3dfe2',greenglass='g #86a09b #5c7a74 #c4ded7',blackglass='g #2f3335 #3f4446 #66727a',silvermirror='g #a5adb1 #b9c1c5 #dfe8ec')
hs=lambda s:__import__('functools').reduce(lambda v,c:(v*31+ord(c))&0xffffffff,s,7)>>3
F={(round(o['x'],1),round(o['z'],1)):o for o in json.load(open(S+'n/floors.json')) if o and 'err' not in o and o.get('best')} if len(sys.argv)<2 else {}
H={ # known, or public knowledge; the others follow from the records
# Madison Avenue
'ewMadison178':'k buff S | Arch 9 | crown=1.2 belt=3,-4 teeth tank','ewMadison172':'g #8b9296 #6c7579 #cdd8dc #7d8488 | Glass 6 | flats','ewMadison160':'g #93a1a8 #b4c1c7 #c5d6de #8a979d | Lime 6 | flats belt=4','ewMadison152':'k tan SDS | Lime 6 | teeth belt=3,-3 office','ewMadison145':'d #6d7274 #393d40 | Glass 5 | flats','ewMadison130':'p lime D | Lime 6 | crown=1 belt=1 office old','ewMadison129':'k salmon SDS | Lime 6 | crown belt=2,-2 trim=Terra','ewMadison119':'k red WSW | Grey 4.6 | corner belt=2 old',
'ewMadison63':'b #aeb2b1 #737b7f | Black 5.5 | screen=5','ewMadison35':'g #26292b #34383a #56616a | Black 7 | office','ewMadison50':'k lime D | Lime 6.5 | crown=1 belt=1 office old above=15:g','ewMadison80':'l white F | Iron 5 | plain flats','ewMadison118':'k cream S | Lime 5 | crown belt=2,-2','ewMadison110':'d #55595b #2f3335 | Glass 5 | flats','ewMadison62':'l tan S | Lime 5.5 | beaux',
# Park Avenue and Park Avenue South
'ewPark1':'l #a69578 S | Arch 10 | beaux belt=-4 tank','ew34e66':'k #8d8a84 S | Arch 10 | crown=.8 belt=2,-2 trim=Terra teeth','ewPark471':'v #3a3532 #24282b | Black 7 | screen=5','ewPark461':'k ash DSD | Lime 5.5 | belt=1,-2 teeth old','ewPark444':'k brown DS | Black 6 | crown=.8 belt=1,-2 fresh office','ewPark419':'k salmon S | Lime 9 | belt=3,-4 teeth tank','ewPark420':'g #7f8587 #4d5558 #c4d2d8 #8b9092 | Black 6 | office screen=4','ewPark407':'k grey WNW | Gran 5 | bal=w:.2,.8',
'ewPark386':'k ash S | Arch 9 | crown=1 belt=3,-3 teeth tank','ewPark365':'k rust DSD | Lime 5.5 | belt=1,-2 bal=w:.5b old','ewPark344':'p lime W | Arch 11 | crown=1.3 noshops office','ewPark323':'g #9aa4a9 #b9c4c9 #e2ebef | Glass 5 | flats','ewPark315':'l #8f7d68 V | Iron 6 | beaux tank','ewPark354':'l ash S | Arch 9 | beaux tank','ewPark351':'l cream W | Show 5.5 | beaux','ewPark303':'l brown W | Iron 5 | round flats','ewPark304':'l lime S | Show 6 | beaux','ewPark287':'l buff S | Lime 9 | beaux',
'ewPark240':'g #8f989c #6d777c #d1dde2 #8c9296 | Lime 5 | flats belt=5','ewPark230':'l ash W | Lime 9 | beaux tank','ewPark425':'k buff SDS | Lime 6 | crown belt=2,-3 tank','ewPark268':'k #8a745c SDS | Lime 6 | crown belt=2,-2 tank',
# Lexington
'ewLexington200':'l #8f7a62 V | Lime 9 | round belt=-3 tank','ew34e120':'k red WSW | Gran 4.6 |','ew33e139':'k tan WSW | Grey 4.6 |','ewLexington184':'k tan NWN | Gran 5 | bal=e:.15,.85','ewLexington90':'k white WSW | Gran 5 | corner','ewLexington88':'k white SDS | Lime 6 | belt=2,-3 tank','ewLexington50':'k #b5afa4 NWN | Grey 5 | bal=ens:.5','ewLexington54':'k cream D | Lime 5 | crown=.6 belt=1 noshops','ewLexington143':'k red NWN | Black 4.6 | bal=w:.5b',
'ew23e122':'d #53575a #2b2f33 | Glass 5.5 | flats bay=2.35',
# Fifth Avenue's east side and the streets behind it
'ew615z1220':'d #c9c7c1 #87979e #d5e2e8 | Glass 7 | flats bay=2.1','ewX321':'g #8fa0aa #b3c0c7 #c3d5df #8c999f | Lime 6 | flats','ewX309':'g #a4afb3 #c2cccf #d5e2e6 #98a2a5 | Glass 6 | flats','ew31e11':'g #6f8390 #90a4af #b9d0dd | Glass 6 | office','ew31e30':'v #cfc8bb #7d868a | Lime 6 | flats teeth bay=2','ew30e7':'g #87a39e #b6c5c1 #cbe3dd | Glass 5 | flats','ew30e16':'g #8294a0 #5f707b #bdd2df | Glass 5 | office','ew29e11':'k rust WSW | Lime 6 | corner','ew29e39':'g #9ba7ab #7a868a #d4e2e7 | Glass 6 | flats','ew28e7':'k #a08a70 WSW | Lime 5 | corner','ew33e45':'k grey WNW | Glass 6 | belt=8','ew25e43':'k cream NWN | Lime 6 | corner bal=s:.5','ewX349':'l salmon S | Iron 5.5 | beaux trim=terra','ewX303':'l ash S | Iron 6 | beaux','ewX285':'l cream W | Iron 6 | beaux tank',
'ew22e33':'l stonebrown W | Iron 5 | round','ew34e48':'b #c1beb5 #7f8789 | Black 5 |','ew28e31':'l lime S | Arch 8 | beaux','ew32e14':'k cream S | Lime 5.5 | crown belt=1,-2 office',
# Union Square and below 23rd
'ewUnionsquarewest15':'g #22262a #3a3f43 #6d7a82 #1c1f22 | Iron 6 | flats above=26:g','ewUnionsquare41':'l tan S | Show 5.5 | beaux tank','ewUnionsquare5':'l #7a5a48 V | Iron 5.5 | round','ewUnionsquare17':'l lime S | Show 5.5 | beaux','ewX69':'k pink WSW | Gran 5 | bal=ew:.2,.8','ew14e7':'k cream WSW | Black 5 |','ew15e111':'','ewIrving57':'g #7f8486 #5a6164 #c8d3d8 | Glass 5 | flats bal=e:.5g','ewIrving81':'k #8a745c SDS | Lime 5.5 | crown belt=2,-2 tank','ewIrving67':'l #8a745c S | Lime 5 | beaux','ewIrving21':'l lime W | Show 5.5 | beaux','ew16e105':'k tan N | Black 5 | belt=1',
'ew22e111':'k tan D | Lime 5 | crown=.7 noshops belt=1','ew17e335':'k brown P | Grey 4 | blank office','ew22e12':'l buff S | Iron 5 | beaux flats','ew15e10':'d #8d9294 #4b5053 | Glass 5 | office','ewIrving14':'k brown P | Grey 4 | blank office','ew26e153':'k ash D | Lime 5 | crown=.8 belt=1'}
SK={'ewThird167','ewFirst','ewMadison35','ewPark471'}
def line(i,r):
    x,z,h,A,ad,yr,fl,cls,fo,ma=r; k=hs(i); m=MATS[ma-8] if 8<=ma<8+len(MATS) else 'tan'; c=COL.get(m,'tan'); fo=FORMS[fo]; C=(cls or 'D')[0]; p=lambda *a:a[k%len(a)]; p2=lambda *a:a[(k//7)%len(a)]; p3=lambda *a:a[(k//49)%len(a)]
    if fl and h/fl>8: yr=2012   # (what stands there is newer than the record)
    if c=='g': return GL[m]+' | Glass 5 | '+('office' if C in 'OHK' else 'flats')
    if C=='G': return 'o conc | Grey 4 | f=%d'%max(2,round(h/3.2))
    if yr<1942 and yr>0 or yr==0:
        if C in 'OKLWE' or fo in('three-part','garment','loft','limestone','daylight') and C in 'ROD0':
            t='gothic' if fo=='garment' else 'round' if re.search('red|rust|salmon|brown|deep|#8a74|tan',c) and k%3 else 'beaux'; return 'l %s %s | %s | %s%s%s'%(c,p2('W','S','V') if t!='gothic' else 'N',p3('Show 5.4','Show 5.4','Iron 5.4','Show 5.4','Lime 5.4'),t,' flats' if C in 'RD' else '',' tank' if h>40 else '')
        if h>40: return 'k %s %s | Lime 5.6 | crown=%s belt=2,-2%s'%(c,p2('SDS','DS','SDDS','S'),p('1','.8'),' tank')
        return 'k %s %s | %s | crown=.8 belt=1'%(c,p2('SDS','S','DSD'),p('Lime 5','Rust 4.6'))
    if yr<1975: return 'k %s %s | %s |'%(c,p('WS','WSW'),p2('Gran 4.6','Grey 4.6','Black 4.6'))
    if yr<2000: return 'k %s %s | Gran 4.8 |%s'%(c,p('NWN','WNW'),' bal=nsew:.5' if k%2 else '')
    if fo in('glass','slabs','hotel') or c.startswith('#8589'): return 'd #6f7577 #3d4245 | Glass 5 | flats'
    return 'k %s %s | Glass 5 | fresh'%(c,p('N','WNW','NW'))
TK=json.load(open(S+'n/tanks.json')); T={}
for i,r in N.items():
    if i in SK: continue
    l=H.get(i) or line(i,r); f=F.get((r[0],r[1]))
    # storeys: the City's count, unless it is missing or makes no sense and the scan is sure
    if ' f=' not in l and f and f['best'][3]>.62 and (r[6]<3 or not 2.7<(r[2]-3)/r[6]<4.6): l+=' f=%d'%f['best'][2]
    if r[5]<1700 and ' f=' not in l and r[6]<3: l+=' f=%d'%round(r[2]/(3.1 if r[7][:1] in 'DR' else 3.8))
    l=re.sub(r' tank\b','',l)
    T[i]=re.sub(' +',' ',l).strip()
ids=list(T); w=max; o=''
for n in range(0,len(ids),4): o+='    '+', '.join("%s: '%s'"%(i,T[i]) for i in ids[n:n+4])+(',' if n+4<len(ids) else '')+'\n'
open(G+'js/city/landmarks/eastsidelofts.js','w').write("""/*
 * The East Side's second list: the bigger buildings between Fifth Avenue and the river, 14th to 34th Street, that were still ordinary in December 2026: NoMad's lofts, both sides of Madison,
 * Park Avenue South and Lexington. A line each, read as eastsidetowers.js is (how: top of eastside.js); outlines in eastsidedata2.js. Colours are the map's own (measured from the air where a wall shows), storeys the City's or
 * the laser scan's, both corrected by hand where the house is known; which are drawn after what is known of the house and which after its year, class and wall only stands in credits/eastside.md.
 */
(function () {
  'use strict';
  // water tanks where the scan has them: x, z, how high the top is, radius
  Object.assign(RP.EastTanks, {
"""+',\n'.join('    '+', '.join("%s: '%s'"%(i,' '.join('%g,%g,%g,%g'%(a,b,d,max(1.4,min(2.7,e))) for a,b,c,d,e in TK[i])) for i in q) for q in (lambda K:[K[n:n+6] for n in range(0,len(K),6)])([i for i in T if i in TK and D[i]['t'][-1][1]>18]))+"""
  });
  RP.East.towers({
"""+o+"""  });
})();
"""); print(len(T),'lines',sum(i in H for i in T),'by hand; not found',[i for i in H if i not in N])
