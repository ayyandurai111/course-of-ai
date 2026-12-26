# Remove sentences from step.deep that repeat the step lede (d). Conservative; prints what it removes.
import json,glob,re,sys
sys.path.insert(0,'_handoff/enrich')
from dupes import words, sh, sents, dup
BAD=re.compile(r"^(it|this|that|they|these|those|so|but|and|then|he|she|there|such|here|its|their)\b",re.I)
apply = '--apply' in sys.argv
removed=0; files=0
for f in sorted(glob.glob('courses/*/*/visual.json')):
    raw=open(f).read(); v=json.loads(raw); changed=False
    for k,s in enumerate(v['S']):
        d=sh(words(s.get('d','')))
        for m in s.get('deep',[]):
            p=m.get('p')
            if not p: continue
            ss=sents(p); keep=list(ss)
            for i,x in enumerate(ss):
                if len(words(x))<6 or not dup(x,d,0.8): continue
                trial=[y for y in keep if y is not x]
                others=len(trial)+len(m.get('li') or [])
                if others<3: continue
                nxt=trial[ss.index(x)-sum(1 for y in ss[:i] if y not in keep)] if trial and ss.index(x)-sum(1 for y in ss[:i] if y not in keep) < len(trial) else None
                if nxt and BAD.match(nxt): continue
                keep=trial; removed+=1
                print(f.split('/')[1][:5],f.split('/')[2][7:9],k+1,'-',x[:100])
            if keep!=ss:
                m['p']=' '.join(keep); changed=True
    if changed and apply:
        open(f,'w').write(json.dumps(v,ensure_ascii=False,indent=2 if raw.startswith('{\n') else None)+('\n' if raw.endswith('\n') else '')); files+=1
print('removed',removed,'sentences', 'in',files,'files written' if apply else '(dry run)')
