import sys,json,glob
root='courses'
for spec in sys.argv[1:]:
    pat,*steps=spec.split(':'); 
    f=glob.glob(f'{root}/{pat}')[0]
    t=open(f+'/lesson.md').read()
    print('#####',f)
    print('\n'.join(l for l in t.split('\n') if l.strip() and not l.startswith('Teacher note')))
    v=json.load(open(f+'/visual.json'))
    for i,s in enumerate(v['S']):
        print(f'\n--- S{i+1} {s["t"]}\n d: {s.get("d")}')
        for m in s.get('deep',[]):
            print('   *',m['h'],'|',(m.get('p') or '')[:140],'|',' ; '.join(m.get('li') or [])[:140])
