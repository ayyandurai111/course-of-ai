# Stronger de-duplication of step.deep against the step lede (d).
# Dry run by default; --apply writes. Always prints every change so it can be reviewed.
import json,glob,re,sys
sys.path.insert(0,'_handoff/enrich')
from dupes import words, sh, sents
BAD=re.compile(r"^(it|this|that|they|these|those|so|but|and|then|he|she|there|such|here|its|their|both|also|because|which)\b",re.I)
THR=0.5
apply='--apply' in sys.argv
def dupscore(x,dset):
    s=sh(words(x))
    if not s: return 0
    return len(s&dset)/len(s)
STOP=set("a an the and or but so to of in on for with at by is are was were be been it its this that these those they them their he she her his you your we our as if then than not no do does did can could may might will would should from into about also just only more most very".split())
def cw(t): return [w for w in words(t) if w not in STOP]
def cover(x,dtext):
    a=cw(x)
    if not a: return 1
    dw=set(cw(dtext)); return sum(w in dw for w in a)/len(a)
DTEXT=''
def is_dup(x,dset): return len(words(x))>=5 and dupscore(x,dset)>=THR and cover(x,DTEXT)>=0.8
log=[];flags=[];files=0
for f in sorted(glob.glob('courses/*/*/visual.json')):
    raw=open(f).read();v=json.loads(raw);changed=False;tag=f.split('/')[1][:5]+' '+f.split('/')[2][7:9]
    for k,s in enumerate(v['S']):
        d=sh(words(s.get('d','')));DTEXT=s.get('d','')
        if not d: continue
        deep=s.get('deep',[]);new=[]
        for mi,m in enumerate(deep):
            p=m.get('p');ss=sents(p) if p else []
            li=m.get('li') or []
            dp=[is_dup(x,d) for x in ss];dl=[is_dup(x,d) for x in li]
            if not any(dp) and not any(dl): new.append(m);continue
            keep=[x for x,b in zip(ss,dp) if not b];keepl=[x for x,b in zip(li,dl) if not b]
            empty=not keep and not keepl
            # a kept sentence that starts with It/This/So... right after a removed one would lose its anchor
            first_bad=any(ok and BAD.match(x) and (i==0 or dp[i-1]) and i>0 for i,(x,ok) in enumerate(zip(ss,[not b for b in dp])))
            first_bad=first_bad or (bool(keep) and not dp[0] is False and bool(BAD.match(keep[0])))
            tagk=f'{tag} s{k+1} [{m["h"]}]'
            if empty:
                new.append(None);log.append((tagk,'DROP SECTION',[p] if p else li)); continue
            if first_bad: flags.append((tagk,'FLAG pronoun start',ss,keep));new.append(m);continue
            m2=dict(m)
            if p: m2['p']=' '.join(keep) if keep else None
            if not m2.get('p'): m2.pop('p',None)
            if li: m2['li']=keepl or None
            if not m2.get('li'): m2.pop('li',None)
            new.append(m2);log.append((tagk,'TRIM',[x for x,b in zip(ss,dp) if b]+[x for x,b in zip(li,dl) if b]))
        alive=[m for m in new if m]
        if len(alive)<min(2,len(deep)):
            # would leave too little: keep every section that would be dropped (only safe trims stay)
            flags.append((f'{tag} s{k+1}','FLAG too little left',[m['h'] for m in deep],[m['h'] for m in alive]))
            alive=[n if n else o for n,o in zip(new,deep)]
            log[:]=[l for l in log if not (l[0].startswith(f'{tag} s{k+1} [') and l[1]=='DROP SECTION')]
        if alive!=deep:
            s['deep']=alive;changed=True
    if changed and apply:
        open(f,'w').write(json.dumps(v,ensure_ascii=False,indent=2 if raw.startswith('{\n') else None)+('\n' if raw.endswith('\n') else ''));files+=1
print('changes',len(log),'drop sections',sum(1 for l in log if l[1]=='DROP SECTION'),'trims',sum(1 for l in log if l[1]=='TRIM'),'flags',len(flags),'files',files if apply else '(dry)')
if '-v' in sys.argv:
    for l in log[:int(sys.argv[sys.argv.index('-v')+1])]:print(l[0],l[1],'|',' / '.join(l[2])[:200])
    print('--- FLAGS');
    for f_ in flags[:int(sys.argv[sys.argv.index('-v')+1])]:print(f_[0],f_[1],'|',str(f_[2])[:150],'=>',str(f_[3])[:150])
