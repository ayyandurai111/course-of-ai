import json
R='/home/claude/course-of-ai/courses/'
def M(h,p=None,li=None,src=(),ordered=False):
    o={"h":h}
    if p:o["p"]=p
    if li:o["li"]=li
    if ordered:o["ordered"]=True
    o["src"]=list(src);return o
def apply(path,deep):
    f=R+path+'/visual.json';L=json.load(open(f))
    assert len(deep)==len(L['S']),(len(deep),len(L['S']))
    for s,d in zip(L['S'],deep):s['deep']=d
    L.pop('more',None)
    json.dump(L,open(f,'w'),indent=1,ensure_ascii=False);print('ok',path)
