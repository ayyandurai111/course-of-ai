from lib import *
apply("rag-systems/lesson-18-semantic-cache",[
 [
  M("Two questions, one meaning","Two customers ask about returning a tent, but they use different words. The exact cache misses, but the answer is the same.",["How many days do I have to return a tent?","What is the return period for a tent?"],src=["How many days do I have to return a tent?","What is the return period for a tent?","The words differ, so the exact cache misses. But the answer is the same."]),
  M("What a semantic cache does","A semantic cache embeds the new question, finds the closest old question, and reuses its answer if the similarity is at least a threshold.",src=["A semantic cache embeds the new question, finds the closest old question, and reuses its answer if the similarity is at least a threshold."]),
  M("When it pays off","It pays off when many people repeat questions, such as an FAQ or support. For unique questions it gives little.",src=["It pays off when many people repeat questions (FAQ, support). For unique questions it gives little."]),
 ],
 [
  M("The first move: embed","The app embeds the new question and compares it with the embeddings of old questions.",src=["The app embeds the new question and compares it with the embeddings of old questions."]),
  M("The demo prints real scores","The demo prints real scores, so you can pick a value from your own questions and not from an article. It is a command you run, scripts/cache_demo.py.",src=["The demo prints real scores, so you can pick a value from your own questions and not from an article.","`scripts/cache_demo.py` (a command you run)"]),
 ],
 [
  M("Find the closest old question","The app compares the new question with old ones and takes the closest. The closest one is the only one that can be reused.",src=["finds the closest old question","compares it with the embeddings of old questions"]),
  M("Look at the three pairs","Run the demo. It prints the similarity of three pairs and says what to do for each. Ask yourself which pair surprised you.",src=["It prints the similarity of three pairs and REUSE or","Which pair surprised you?"]),
 ],
 [
  M("At or above the threshold","If the closest old question scores at or above the threshold, the app reuses its answer.",src=["If the closest one scores at or above the threshold, the app reuses its answer."]),
  M("Choosing the threshold",None,["A lower threshold means more reuse, but more risk of a wrong answer.","A higher threshold is safer, but fewer questions hit."],src=["A lower threshold means more reuse, but more risk of a wrong answer.","A higher threshold is safer, but fewer questions hit."]),
  M("Try a low threshold","Set a low threshold, run the demo, and look at the shoes pair.",src=["First, set `SEM_THRESHOLD=0.8`, run `scripts/cache_demo.py`, and look at the shoes pair."]),
 ],
 [
  M("Below the threshold","If the closest question is not close enough, the app does the normal work and saves the new question and answer.",src=["If not, it does the normal work and saves the new question and answer."]),
  M("Try a very high threshold","Set a very high threshold and see which pairs are still reused.",src=["Second, set `0.999` and see which pairs are still reused."]),
  M("Read the cached line","Run python scripts/ask.py with a question, then again with a reworded one. Read the cached line. It shows the similarity and the old question.",src=["Third, run `python scripts/ask.py` with a question, then again with a reworded one, and read the `cached:` line. It shows the similarity and the old question."]),
 ],
 [
  M("Two questions, opposite answers","They look almost the same to an embedding, but their answers are opposite.",["Can I return shoes within 14 days?","Can I return shoes after 14 days?"],src=["Can I return shoes within 14 days?","Can I return shoes after 14 days?","look almost the same to an embedding. Their answers are opposite."]),
  M("A strict threshold","A wrong cached answer is worse than a slow fresh one. So the threshold must be strict. We start high and tune on your own questions.",src=["A wrong cached answer is worse than a slow fresh one.","So the threshold must be strict.","We start at 0.97 and tune on your own questions."]),
  M("Who may share a cache","A cached answer must be shown only to people who may read the same documents. A later lesson, Access Control and Leaky Caches, comes back to this.",src=["A cached answer must be shown only to people who may read the same documents."]),
  M("Next lesson","All these caches go stale when a document changes. How do we stop that?",src=["all these caches go stale when a document changes. How do we stop that?"]),
 ],
])
apply("rag-systems/lesson-19-fresh-caches-and-prompt-caching",[
 [
  M("The rule changes","A team changes its return rule from 30 days to 60. The documents are updated.",src=["A team changes its return rule from 30 days to 60. The documents are updated."]),
  M("The cache keeps the old answer","The cache still holds yesterday's answer and keeps serving it.",src=["But the cache still holds yesterday's answer","and keeps serving it."]),
 ],
 [
  M("Nothing is broken","Nothing is broken. The cache simply does not know.",src=["Nothing is broken. The cache simply does not know."]),
  M("No warning","Without a version, nothing is broken and nothing warns you. The app just gives old answers.",src=["Without a version, nothing is broken and nothing warns you. The app just gives old answers."]),
 ],
 [
  M("What the version is","store.corpus_version() makes a short fingerprint from all chunk ids.",src=["`store.corpus_version()` makes a short fingerprint from all chunk ids."]),
  M("When it changes","If any chunk is added, removed or edited, the version changes.",src=["If any chunk is added, removed or edited, the version changes."]),
 ],
 [
  M("Put it in every key","We put the version in every cache key and in the semantic cache scope.",src=["We put it in every cache key and in the semantic cache scope."]),
  M("Start from the first day","That is why the version goes into every key from the start.",src=["That is why the version goes into every key from the start."]),
 ],
 [
  M("Never delete by hand","Old entries are never deleted by hand. They just stop matching.",src=["Old entries are never deleted by hand. They just stop matching."]),
  M("Why they stop matching","The version is part of every key. When it changes, the keys change, so old entries just stop matching."),
  M("Try it: edit, rebuild, ask again","Ask a question, edit one document, delete var/rag.db, run python scripts/build_index.py, and ask again. You should get a fresh answer, not a cached one.",src=["First, ask a question, edit one document, delete `var/rag.db`, run `python scripts/build_index.py`, and ask again","You should get a fresh answer, not a cached one."]),
  M("A known gap","Old chunks of an edited file stay in the index until a later lesson, Ingestion Pipelines, fixes that.",src=["old chunks of an edited file stay in the index until the lesson"]),
 ],
 [
  M("Provider prompt caching is something else","Some providers store the processed start of your prompt (the prefix) and charge less when the next prompt starts the same way.",src=["Some providers store the processed start of your prompt (the prefix) and charge less when the next prompt starts the same way."]),
  M("What you can and cannot do",None,["That cache belongs to the provider.","You cannot read it.","You can only help it by keeping the start of your prompt identical.","Some providers need a minimum length and drop entries after a few minutes.","Not every model supports it."],src=["That cache belongs to the provider.","You cannot read it.","You can only help it by keeping the start of your prompt identical.","some providers need a minimum length and drop entries after a few minutes","Not every model supports it."]),
  M("How to order your prompt",None,["Put stable parts first, such as system rules.","Put changing parts last, such as context and the question.","Never put a timestamp or a user ID at the start."],src=["So put stable parts first (system rules) and changing parts last (context, question).","Never put a timestamp or a user ID at the start."]),
  M("Try it",None,["Run the demo that sends a long, identical system prompt twice.","Look for cached_tokens in the usage numbers.","If it is missing or zero, this model or endpoint does not report it. That is a fine result.","Ask your teacher to add the current time at the start of the system prompt. Why would that defeat a prefix cache?"],src=["Run the demo that sends a long, identical system prompt twice","Look for `cached_tokens`.","If it is missing or zero, this model or endpoint does not report it. That is a fine result.","Why would that defeat a prefix cache?"]),
 ],
])
apply("rag-systems/lesson-20-rate-limits-cost-and-speed",[
 [
  M("A loop that crashes","A developer runs 50 test questions in a loop. After 30 of them, the app crashes with HTTP 429.",src=["A developer runs 50 test questions in a loop. After 30 of them, the app crashes with HTTP 429."]),
  M("Caching also helps","A cached answer makes no call at all, so it cannot hit a limit.",src=["Caching also helps. A cached answer makes no call at all."]),
 ],
 [
  M("What 429 means","The code 429 means too many requests. The server tells the app to slow down.",src=["too many requests, slow down"]),
  M("Limits can change","Free tiers have limits, and they can change, so check the site.",src=["Free tiers have limits, and they can change, so check the site."]),
 ],
 [
  M("Wait longer each time","Wait 1 second, then 2, then 4, then 8.",src=["Wait 1 second, then 2, then 4, then 8"]),
  M("A small random extra","Add a small random extra, called jitter, so many clients do not retry together.",src=["with a small random extra (jitter) so many clients do not retry together"]),
  M("One helper for the whole package","The retry code is in src/rag/retry.py. It sits at the package root, because any module may need it.",src=["`src/rag/retry.py` sits at the package root, because any module may need it."]),
 ],
 [
  M("Retry only temporary errors",None,["429","5xx","Timeouts"],src=["429, 5xx and timeouts","Retry only temporary errors"]),
  M("Never retry these","Never retry a 401 or 400. The same call will fail again, so waiting does not help.",src=["Never retry a 401 or 400, because the same call will fail again."]),
  M("Try it","Ask your teacher to set a short base wait and only two tries in with_retry. Then ask for a loop that asks 50 different questions, and run it. Did the app survive, or did it stop?",src=["First, ask your teacher to set `base=0.1` and `tries=2` in `with_retry`.","Second, ask for a loop that asks 50 different questions, and run it.","Did the app survive, or did it stop?"]),
 ],
 [
  M("Stop after a few tries","Stop after a few tries and show a clear message.",src=["Stop after a few tries and show a clear message."]),
  M("Where the time goes",None,["Embed the question.","Search.","Rerank, if it is on.","Rewrite or expand, if it is on.","Generate the answer."],src=["embed the question, search, rerank (if it is on), rewrite or expand (if it is on), and generate the answer","Usually the model's answer takes the longest."]),
  M("Measure before you optimise","Measure each stage before you change anything, because the slow part is often not the one you expect. The demo prints the time per stage in milliseconds. Run it with a new question, because a cached answer shows no stage times. The timer is in src/rag/observability/timer.py.",src=["Measure each stage before you change anything, because the slow part is often not the one you expect.","It prints the time per stage in milliseconds","Run it with a new question, because a cached answer shows no stage times.","`src/rag/observability/timer.py` (watching the app)"]),
  M("Ways to save time and money",None,["Cache more.","Send fewer chunks.","Use a smaller model.","Skip reranking or expansion for easy questions.","Streaming makes the app feel faster, but it is not built here."],src=["Cache more. Send fewer chunks. Use a smaller model. Skip reranking or expansion for easy questions.","Streaming (showing words as they arrive) makes the app feel faster, but we do not build it here."]),
 ],
])
