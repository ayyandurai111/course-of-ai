# fix(path, step_no, drop=[headings], add=[M(...)], at=None): swap repeating sections of one step for new ones.
import json,glob,re
from lib import M
def fix(pat,step,drop=(),add=(),at=None):
    f=glob.glob(f'/home/claude/course-of-ai/courses/{pat}/visual.json')[0]
    raw=open(f).read();v=json.loads(raw)
    ind=None
    if raw.startswith('{\n'):
        ind=len(raw.split('\n')[1])-len(raw.split('\n')[1].lstrip())
    s=v['S'][step-1]
    deep=s['deep'];hs=[m['h'] for m in deep]
    for h in drop: assert h in hs,(pat,step,h,hs)
    deep=[m for m in deep if m['h'] not in drop]
    i=len(deep) if at is None else at
    s['deep']=deep[:i]+list(add)+deep[i:]
    open(f,'w').write(json.dumps(v,ensure_ascii=False,indent=ind)+('\n' if raw.endswith('\n') else ''))
    print('fixed',pat.split('/')[-1][:24],'s',step,[m['h'] for m in s['deep']])
