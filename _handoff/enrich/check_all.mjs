import {checkVisual} from '/home/claude/course-of-ai/scripts/lib/visual.mjs';
import fs from 'fs';
const root='/home/claude/course-of-ai/courses';let bad=0,n=0;
for(const c of fs.readdirSync(root))for(const l of fs.readdirSync(`${root}/${c}`).filter(x=>x.startsWith('lesson-'))){
 const d=`${root}/${c}/${l}`;
 try{checkVisual(fs.readFileSync(d+'/visual.json','utf8'),fs.readFileSync(d+'/lesson.md','utf8'),l);
  const v=JSON.parse(fs.readFileSync(d+'/visual.json','utf8'));if(v.S[0].d)n++;}
 catch(e){bad++;console.log('ERR',c,e.message)}}
console.log('enriched',n,'errors',bad);
