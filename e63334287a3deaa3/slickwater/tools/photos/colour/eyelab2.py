# my second set of labels by eye (sheets f0 … f216 of eye2.npy): R red brick, B brown, T tan / buff, P pale stone / cream, W white, G grey, D dark
import os; WORK = os.environ.get('WORK', '/tmp/colour') + '/'; GAME = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '')
import numpy as np
E = np.load(WORK + 'eye2.npy')
T = '''0P 1B 2P 3R 6P 7R 10R 11T 13P 14G 16P 17R 18R 20P 21R 23T 25W 26P 28R 29T 30P 32D 33R 36R 38P 41R 42T 43P 44P 45R 47P
50T 53B 55W 56P 58R 60T 61T 64P 65R 66D 67T 69P 70P 71P 72G 73T 74G 75P 76D 77G 78R 80R 82T 84W 86T 87P 89R 90T 92T 93T 94G 95T 96P 97T 98P 99T 100P 102R 103R 104G 105T
107P 108P 109W 112P 113T 117P 118D 119T 120R 123P 124P 125P 126P 127T 128T 130P 131P 132R 134R 135P 136P 137T 139G 140P 141R
146T 147T 148W 149G 150T 151P 152T 153P 154P 156P 158P 159T 161P 162T 164P 165P 168W 169P 170B 172P 173P 174P 176T 180W 181P 183W 186P 187P 190P 196P 197T 199W 202P 205P 206G 209W 210P 211T
216W 217T 218P 219T 221P 222T 224P 226P 227P 228W 230P 231P 232P 233T 234T 236W 237P 239P'''
LAB = {int(E[int(q[:-1])]): q[-1] for q in T.split()}
if __name__ == '__main__': import collections; print(len(LAB), collections.Counter(LAB.values()))
