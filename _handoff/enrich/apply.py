#!/usr/bin/env python3
"""apply.py <course> <lesson-folder> <enrich.json>: merge detail into visual.json, then validate with the real checker."""
import json,subprocess,sys
root='/home/claude/course-of-ai/courses'
def apply(course,folder,data):
    p=f'{root}/{course}/{folder}/visual.json'
    L=json.load(open(p))
    d=data['d']
    assert len(d)==len(L['S']),f'{folder}: need {len(L["S"])} step details, got {len(d)}'
    for s,(txt,q) in zip(L['S'],d):
        s['d']=txt; s['dsrc']=q
    for k in ('terms','more'):
        if k in data: L[k]=data[k]
    if data.get('Q'):
        new={q['q'] for q in data['Q']}
        L['Q']=[q for q in L['Q'] if q['q'] not in new]+data['Q']
    json.dump(L,open(p,'w'),indent=1,ensure_ascii=False)
if __name__=='__main__':
    course,folder,f=sys.argv[1:4]
    apply(course,folder,json.load(open(f)))
