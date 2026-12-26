import json,glob,re,sys
def words(t): return re.findall(r"[a-z0-9']+", t.lower())
def sh(w,n=4): return {tuple(w[i:i+n]) for i in range(len(w)-n+1)}
def sents(t): return [x for x in re.split(r'(?<=[.!?])\s+', t.strip()) if x]
def dup(sent, dset, thr=0.5):
    s=sh(words(sent)); 
    return bool(s) and len(s & dset)/len(s) >= thr
if __name__=='__main__':
    tot=0; steps=0; ex=[]
    for f in sorted(glob.glob('courses/*/*/visual.json')):
        v=json.load(open(f))
        for k,s in enumerate(v['S']):
            d=sh(words(s.get('d','')))
            hit=0
            for m in s.get('deep',[]):
                for x in sents(m.get('p','')) + [y for l in (m.get('li') or []) for y in [l]]:
                    if dup(x,d): hit+=1; ex.append((f.split('/')[1][:5],f.split('/')[2][7:9],k+1,x[:90]))
            tot+=hit; steps+= hit>0
    print(tot,'repeated sentences in',steps,'steps'); 
    for e in ex[:int(sys.argv[1]) if len(sys.argv)>1 else 6]: print(e)
