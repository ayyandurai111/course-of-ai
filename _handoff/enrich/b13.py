from lib import *
C="rag-systems"
run(C,"lesson-09-hybrid-search",[
 D("A customer types a product code. Search by meaning turns it into numbers and returns general text about orders and products. The chunk with the exact code is not at the top, because a code has no meaning to compare.","Search by meaning turns that into numbers and returns general text about orders and products.","The one chunk that holds the exact code is not at the top"),
 D("Keyword search is the opposite of meaning search. BM25 counts how often the words of the question appear in a chunk, and a rare word, such as a product code, counts for more than a common word.","Keyword search is the opposite.","A rare word, such as a product code, counts for more than a common word like"),
 D("In the example, chunk A is first in the meaning list. The two searches give scores on different scales, so you cannot just add them.","Chunk A is 1st in the meaning list and 5th in the keyword list.","The two searches give scores on different scales, so you cannot just add them."),
 D("Chunk A is fifth in the keyword list, and chunk B is second in both lists. Reciprocal rank fusion uses only the position.","Chunk B is 2nd in both lists.","Reciprocal rank fusion (RRF) uses only the position"),
 D("Each list gives a chunk 1/(60 + rank) points, and the points are added. A gets about 0.0318 and B gets about 0.0323, so B wins, because it is high in both lists.","each list gives a chunk 1/(60 + rank) points, and the points are added","B wins, because it is high in both lists."),
],[
 T("Search by meaning","Good with paraphrases such as give back and return. Weak with exact names, codes and acronyms.","Search by meaning is good with paraphrases"),
 T("Keyword search","The opposite of search by meaning: strong on exact names, codes and acronyms.","Keyword search is the opposite."),
 T("BM25","A classic scoring method: a chunk scores higher when it contains the question's rare words.","We use BM25, a classic scoring method: a chunk scores higher when it contains the question's rare words."),
 T("Reciprocal rank fusion","Merges two lists using only the position: each list gives a chunk points by its rank, and the points are added.","Reciprocal rank fusion (RRF) uses only the position"),
 T("Hybrid search","Meaning plus keywords. It is the usual default in production.","Hybrid search, meaning plus keywords, is the usual default in production."),
],[
 M("Two searches, two strengths",li=["Search by meaning is good with paraphrases: give back finds return.","It is weak with exact names, codes and acronyms.","Keyword search is the opposite."],src=["Search by meaning is good with paraphrases","It is weak with exact names, codes and acronyms.","Keyword search is the opposite."]),
 M("BM25 in plain words",li=["BM25 counts how often the words of the question appear in a chunk.","A rare word, such as a product code, counts for more than a common word.","A short chunk that holds the word scores higher than a long chunk that mentions it once."],src=["BM25 counts how often the words of the question appear in a chunk.","A rare word, such as a product code, counts for more than a common word like","A short chunk that holds the word scores higher than a long chunk that mentions it once."]),
 M("Merging with a small example","Chunk A is first in the meaning list and fifth in the keyword list. Chunk B is second in both lists. B wins, because it is high in both lists.",src=["Chunk A is 1st in the meaning list and 5th in the keyword list. Chunk B is 2nd in both lists.","B wins, because it is high in both lists."]),
 M("When hybrid helps",li=["It helps when users type codes, names or acronyms.","It also helps when they use their own words.","If all your documents and questions are plain, natural sentences, the gain is small, but so is the cost."],src=["It helps when users type codes, names or acronyms.","It also helps when they use their own words.","the gain is small, but so is the cost"]),
],[
 Q("Why can you not just add the two scores?",["They are the same","They are on different scales","Scores are secret"],1,"Right. The two searches give scores on different scales, so you merge by rank."),
 Q("Which chunk wins in reciprocal rank fusion?",["The longest one","The one high in one list only","One that is high in both lists"],2,"Right. A chunk that is high in both lists wins."),
])
run(C,"lesson-10-reranking",[
 D("Embeddings turn the question and each chunk into numbers separately. This is fast but rough. An embedding turns each chunk into numbers once, ahead of time, without seeing any question.","Embeddings turn the question and each chunk into numbers separately. This is fast but rough.","An embedding turns each chunk into numbers once, ahead of time, without seeing any question."),
 D("Go wide first: search keeps 20 candidates. Like a developer who first scans 500 CVs for 10 seconds each and makes a pile of 20, nobody reads everything carefully.","Go wide first (20 candidates), then narrow (4).","First she scans each one for 10 seconds and makes a pile of 20."),
 D("A reranker reads the question and one chunk together, so it sees how they fit. This is sharper but slower, because it must run again for every pair.","reads the question and one chunk together, so it sees how they fit","It must run again for every pair, so it is slow."),
 D("Then she reads those 20 carefully and picks 4. That is why we use the reranker only on 20 candidates, not on every chunk, and only the best 4 go on.","Then she reads those 20 carefully and picks 4.","That is why we use it only on 20 candidates, not on every chunk."),
 D("The reranker is a call to NVIDIA's servers, and it can fail. If it does, the code prints a short note and keeps the old order. A broken ranker must not break your answers.","The reranker is a call to NVIDIA's servers, and it can fail.","If it does, the code prints a short note and keeps the old order.","A broken ranker must not break your answers."),
],[
 T("Reranker","Also called a cross-encoder. It reads the question and one chunk together, so it sees how they fit.","A reranker (a cross-encoder) reads the question and one chunk together"),
 T("Candidates","The wide first pile of chunks that search keeps, before the reranker narrows it down.","Go wide first (20 candidates)"),
 T("Fail safe","If the reranker fails, the code prints a short note and keeps the old order.","If it does, the code prints a short note and keeps the old order."),
],[
 M("How a reranker is different",li=["An embedding turns each chunk into numbers once, ahead of time, without seeing any question. That is why search is fast.","A reranker takes the question and one chunk together and says how well they fit. It must run again for every pair, so it is slow.","That is why we use it only on 20 candidates, not on every chunk."],src=["That is why search is fast.","says how well they fit","That is why we use it only on 20 candidates, not on every chunk."]),
 M("Choosing the numbers","20 candidates and then the best 4 is a starting point. If the right chunk is often ranked 25th by search, the reranker never sees it, so widen the first step. If the prompt feels noisy, keep fewer at the end.",src=["20 candidates and then the best 4 is a starting point.","If the right chunk is often ranked 25th by search, the reranker never sees it, so widen the first step.","If the prompt feels noisy, keep fewer at the end."]),
 M("The cost","It is one extra call to a server for every question, and a little more waiting. If the call fails, the code keeps the old order.",src=["It is one extra call to a server for every question, and a little more waiting."]),
],[
 Q("What does the reranker read?",["Only the question","The question and one chunk together","Only the chunk"],1,"Right. It reads the question and one chunk together, so it sees how they fit."),
 Q("The right chunk is often ranked far down by search. What helps?",["Widen the first step","Keep fewer at the end","Remove the reranker's fail safe"],0,"Right. If the reranker never sees the chunk, widen the first step."),
])
run(C,"lesson-11-contextual-chunks",[
 D("A chunk says it takes two to four days, and nobody can tell what it is: a refund, a delivery, a repair. A search for how long a refund takes may never find it, because the chunk does not say the word refund.","Nobody can tell what","may never find this chunk, because the chunk does not say the word"),
 D("A model writes one short sentence for each chunk. That costs one model call per chunk.","writes one short sentence for each chunk","This costs one model call per chunk."),
 D("The model reads the whole document, the first 6000 characters, so it knows what each chunk is about.","a model reads the whole document (the first 6000 characters)"),
 D("The note goes in front of the chunk text before we embed it and before keyword search. A chunk should carry its own context, because search cannot see the rest of the document.","That note goes in front of the chunk text before we embed it and before keyword search.","A chunk should carry its own context, because search cannot see the rest of the document."),
 D("Now both search by meaning and keyword search can see the word refund, so the chunk can be found.","Now both search by meaning and keyword search can see the word"),
 D("Do it once, when you build the index, not at question time. It is one model call per chunk, so 500 chunks means 500 calls.","So do it once, when you build the index, not at question time.","so 500 chunks means 500 calls"),
],[
 T("Contextual note","A one-sentence note added to every chunk before it is indexed, so each chunk is clear on its own.","Add a one-sentence note to every chunk before it is indexed, so each chunk is clear on its own."),
 T("Index time","The moment you build the index. The notes are written once, then, not at question time.","do it once, when you build the index, not at question time"),
 T("Wrong note","A model can write one, and it sends searches to the wrong place. Read a sample by eye.","A model can write a wrong note, and a wrong note sends searches to the wrong place."),
],[
 M("What the note looks like",li=["Before: a chunk that only says it takes two to four days.","After: a note that says this chunk is about how long refunds take, from the refund policy, then the same text.","Now both search by meaning and keyword search can see the word refund."],src=["Now both search by meaning and keyword search can see the word","This chunk is about how long refunds take, from the refund policy. It takes 2 to 4 days."]),
 M("The cost, and when it helps","It is one model call per chunk, so 500 chunks means 500 calls. Do it once, when you build the index.",li=["It helps most when chunks say it, this or the above.","Chunks that already name their subject gain little."],src=["It is one model call per chunk, so 500 chunks means 500 calls.","It helps most when chunks say","Chunks that already name their subject gain little."]),
 M("Check the notes","A model can write a wrong note, and a wrong note sends searches to the wrong place. Read a sample by eye.",src=["A model can write a wrong note, and a wrong note sends searches to the wrong place. Read a sample by eye."]),
],[
 Q("Which chunks gain the most from a note?",["Chunks that already name their subject","Chunks that say it, this or the above","Empty chunks"],1,"Right. It helps most when chunks say it, this or the above."),
 Q("Why read a sample of the notes?",["A wrong note sends searches to the wrong place","Notes are very long","Notes cost nothing"],0,"Right. A model can write a wrong note."),
])
run(C,"lesson-12-parent-child-chunks",[
 D("Each section is cut into small children, here 120 characters. Each child is saved with a link to its parent, the whole section.","each section is cut into small children (here 120 characters)","Each child is saved with a link to its parent, the whole section."),
 D("At question time, search runs over the children only. Small chunks match a question very precisely.","At question time, search runs over the children only.","Small chunks match a question very precisely."),
 D("For each match, the app swaps the child for its parent. A small chunk is too short for the model to answer well, but the parent gives it enough to read.","For each match, the app swaps the child for its parent.","But a small chunk is too short for the model to answer well."),
 D("If two children share a parent, the parent is sent once.","If two children share a parent, the parent is sent once."),
 D("When a child matches, the prompt shows the parent. Small chunks find. Big chunks answer.","When a child matches, the prompt shows the parent.","Small chunks find. Big chunks answer."),
],[
 T("Child chunk","A small chunk cut from a section. Search runs over the children.","Cut each section into small child chunks, and search those."),
 T("Parent chunk","The whole section a child came from. The prompt shows the parent.","Each child also stores its parent: the whole section."),
 T("Swap","For each match, the app replaces the child with its parent.","the app swaps the child for its parent"),
],[
 M("The chunk size problem",li=["Small chunks match a question very precisely, but a small chunk is too short for the model to answer well.","Big chunks give the model enough to read, but they match less precisely because they hold many ideas."],src=["Small chunks match a question very precisely.","But a small chunk is too short for the model to answer well.","Big chunks give the model enough to read, but they match less precisely because they hold many ideas."]),
 M("Choosing the sizes","Children should be small enough to hold one idea. Parents should be big enough to hold the full answer, but not so big that they fill the prompt.",li=["A very long section makes a very long parent, which costs more and adds noise."],src=["Children should be small enough to hold one idea.","Parents should be big enough to hold the full answer, but not so big that they fill the prompt.","A very long section makes a very long parent, which costs more and adds noise."]),
 M("When to use it","It works well for long documents where each section tells one story, such as policies and manuals. For short notes it adds little.",src=["It works well for long documents where each section tells one story, such as policies and manuals.","For short notes it adds little."]),
],[
 Q("What do small chunks do well?",["Hold the full answer","Match a question precisely","Replace the parent"],1,"Right. Small chunks find. Big chunks answer."),
 Q("Why not make parents very large?",["They fill the prompt, cost more and add noise","They cannot be saved","Search cannot see them"],0,"Right. A very long section makes a very long parent, which costs more and adds noise."),
])
finish()
