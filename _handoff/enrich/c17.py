from lib import *
deep=[
 [
  M("The same work, every morning","A support team sees the same question every morning. Each time, the app embeds it, searches, and asks the model. The work, the cost and the wait are the same every time.",src=["A support team sees the same question every morning","Each time the app embeds it, searches, and asks the model. Same work, same cost, same wait."]),
  M("Six places to cache",None,["The chunk embeddings, which is the index itself","The question embedding","The retrieval result","The rerank result","The finished prompt","The final answer"],src=["A RAG app can remember results in several places","the chunk embeddings, which is the index itself","the question embedding","the retrieval result","the rerank result","the finished prompt","the final answer"]),
  M("The provider has its own cache","The provider also has its own prompt caching. That is different from the caches built here, and a later lesson covers it.",src=["The provider also has its own prompt caching. That is different"]),
 ],
 [
  M("Three things every entry needs",None,["A key.","A time to live (TTL), which is how long it may be used.","A way it can go stale."],src=["Every cache entry needs three things","a time to live (TTL, how long it may be used)","a way it can go stale"]),
  M("The key rule","Everything that changes the result must be in the key. If the model or the number of chunks is not in the key, you may serve an answer made with different settings.",src=["Everything that changes the result must be in the key.","If the model or the number of chunks is not in the key, you may serve an answer made with different settings."]),
  M("What goes into a key",None,["A question embedding: the model, the kind of text and the text.","An exact answer: also the number of chunks, the mode and the model."],src=["For a question embedding that is the model, the kind of text and the text","For an exact answer it is also the number of chunks, the mode and the model"]),
 ],
 [
  M("What a miss costs","Without a cache, every step runs again. The app embeds the question, searches, and asks the model. It is the same work, the same cost and the same wait.",src=["Each time the app embeds it, searches, and asks the model. Same work, same cost, same wait."]),
  M("Change one letter","Change one letter in the question. The cache misses, because the key is different.",src=["First, change one letter in the question. The cache misses, because the key is different."]),
  M("Where caches pay off","They pay off when many people ask the same things, such as an FAQ or a support desk. For questions that are always new, they save little.",src=["They pay off when many people ask the same things, such as an FAQ or a support desk","For questions that are always new, they save little."]),
 ],
 [
  M("Two layers built now",None,["Embeddings: the key is model, kind and text. The TTL is 30 days.","Exact answers: the key is the cleaned question, k, mode and model. The TTL is 1 day."],src=["We build two layers now","Embeddings: key is model, kind and text, TTL 30 days.","Exact answers: key is the cleaned question, k, mode and model, TTL 1 day."]),
  M("Where it is saved","The cache lives in a SQLite file, var/cache.db.",src=["The cache lives in a SQLite file, `var/cache.db`."]),
  M("Caches get a package","Caching gets its own package, src/rag/caching/. Caches have their own rules, such as how long to keep an answer and when to clear it, and they will grow in the next lessons. New this lesson is src/rag/caching/cache.py.",src=["Caching gets its own package, `src/rag/caching/`.","Caches have their own rules, such as how long to keep an answer and when to clear it, and they will grow in the next lessons.","`src/rag/caching/cache.py` (caches)"]),
 ],
 [
  M("Run it a second time","Run the same command again. The second time should print cached: exact and be much faster.",src=["Run the same command again. The second time should print `cached: exact` and be much faster."]),
  M("The biggest saving","The final answer saves the most work. It is also the most risky cache.",src=["The final answer saves the most, and it is also the most risky"]),
  M("Time to live","Every entry expires after its time to live.",["A short time gives fresher results but more misses.","A long time saves more."],src=["Every entry expires after its time to live.","A short time gives fresher results but more misses.","A long time saves more"]),
 ],
 [
  M("An old answer can be wrong","A long time saves more, but an old answer can be wrong if documents change. A later lesson deals with this.",src=["A long time saves more, but an old answer can be wrong if documents change"]),
  M("Think about it","If a document changes today, what does the cache still say tomorrow? Write the answer down.",src=["if a document changes today, what does the cache still say tomorrow? Write the answer down."]),
  M("Delete the cache file","Delete var/cache.db and run again.",src=["Second, delete `var/cache.db` and run again."]),
  M("Next lesson","A question with different words but the same meaning still misses. Can we match meaning?",src=["a question with different words but the same meaning still misses. Can we match meaning?"]),
 ],
]
apply("rag-systems/lesson-17-caching-layers",deep)
