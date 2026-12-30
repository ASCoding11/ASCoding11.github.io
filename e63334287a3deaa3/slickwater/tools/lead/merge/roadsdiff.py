import subprocess,json,sys
G='e63334287a3deaa3/slickwater/assets/city/roads.json'; g=lambda r: json.loads(subprocess.run(['git','show',r+':'+G],capture_output=True,text=True,check=True).stdout)
b,o,t=(g(r) for r in sys.argv[1:4])
for n,x in (('ours',o),('theirs',t)):
    print(n,{k:len(x[k]) if hasattr(x[k],'__len__') else x[k] for k in x}, 'names same',x['names']==b['names'],'N same',x['N']==b['N'],'decks same',x['decks']==b['decks'])
    if len(x['E'])==len(b['E']): c=[i for i in range(len(b['E'])) if x['E'][i]!=b['E'][i]]; print('  edges changed',len(c),c[:30])
    if len(x['N'])==len(b['N']): c=[i//4 for i in range(len(b['N'])) if x['N'][i]!=b['N'][i]]; print('  nodes changed',len(set(c)),sorted(set(c))[:30])
