import os; WORK = os.environ.get('WORK', '/tmp/colour') + '/'; GAME = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '')
import numpy as np
E={'R':[0,3,12,14,15,17,21,22,24,27,28,51,67,76,106],'D':[7,19,69],'T':[2,4,5,9,13,16,18,20,30,38,43,53,55,58,62,65,75,79,80,82,86,90,93,97,105],'P':[1,23,25,29,32,37,39,46,47,49,56,60,61,63,68,70,71,72,83,91,92,96,100,102,107,109,111,114,116],'W':[57,64,74,78,85,115],'G':[36,73,89,98,101,118]}
def rows(): b=np.load(WORK + 'eye.npy'); return {int(b[i]):k for k,v in E.items() for i in v}
