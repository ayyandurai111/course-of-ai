import sys,re,json
root='/home/claude/course-of-ai/courses'
for spec in sys.argv[1:]:
    c,f=spec.split('/')
    t=open(f'{root}/{c}/{f}/lesson.md').read()
    m=re.search(r'## Step 1.*?(?=\n## Step 2|\Z)',t,re.S)
    s='\n'.join(l for l in m.group(0).split('\n') if not l.startswith('Teacher note') and l.strip())
    v=json.load(open(f'{root}/{c}/{f}/visual.json'))
    print('#####',f,'| min',v['min'],'| learn',v['learn'],'| ml',v['ml'])
    print(s)
    for i,x in enumerate(v['S']):print(f" S{i}: {x['t']} :: {x['p']} || src={x['src']}")
    for q in v['Q']:print(' Q:',q['q'],'ok=',q['ok'])
