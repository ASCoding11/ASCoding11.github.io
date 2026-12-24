import os
import pickle,json; S=os.environ['WORK']+'/'
db=pickle.load(open(S+'n/db2.pkl','rb')); X=json.load(open(S+'n/extra.json'))   # smaller ones with a face
P=[[r['x'],r['z']] for r in db if r['addr'] not in ('130 MADISON AVENUE','167 3 AVENUE','471 PARK AVENUE SOUTH','35 MADISON AVENUE') and (not r['by'] or r['by'].startswith('ew')) and r['E'] and (r['H']>=27 or any(abs(r['x']-x)<.6 and abs(r['z']-z)<.6 for x,z in X))]
json.dump(P,open(S+'n/pick.json','w')); print(len(P))
