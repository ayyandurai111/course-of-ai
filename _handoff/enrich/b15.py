from lib import *
C="rag-systems"
run(C,"lesson-17-caching-layers",[
 D("A support team sees the same question every morning. Each time the app embeds it, searches and asks the model: same work, same cost, same wait.","Each time the app embeds it, searches, and asks the model.","Same work, same cost, same wait."),
 D("Before doing the work, the app looks in the cache. The key is the cleaned question, k, mode and model, because everything that changes the result must be in the key.","key is the cleaned question, k, mode and model","Everything that changes the result must be in the key."),
 D("On a miss, every step runs again: embed, search and ask the model. Nothing is saved yet.","Each time the app embeds it, searches, and asks the model.","Same work, same cost, same wait."),
 D("The answer is saved as an exact-answer entry with a TTL of 1 day, meaning how long it may be used. Embeddings live longer, with a TTL of 30 days.","Exact answers: key is the cleaned question, k, mode and model, TTL 1 day.","Embeddings: key is model, kind and text, TTL 30 days."),
 D("The next time the same question arrives, the app finds the entry and answers at once. The final answer saves the most work.","The final answer saves the most","The second time should print `cached: exact` and be much faster."),
 D("But the final answer is also the most risky: an old answer can be wrong, for example if a document changes.","an old answer can be wrong","if a document changes today, what does the cache still say tomorrow?"),
],[
 T("Cache","A place where the app remembers a result so it does not pay for the same work twice.","Stop paying twice for the same work by caching embeddings and exact answers."),
 T("Key","Everything that changes the result must be in the key.","Everything that changes the result must be in the key."),
 T("TTL","Time to live: how long a cache entry may be used.","a time to live (TTL, how long it may be used)"),
 T("Stale","Out of date: a cache entry can go stale, for example when a document changes.","a way it can go stale"),
 T("Exact cache","It misses when you change one letter in the question, because the key is different.","The cache misses, because the key is different."),
],[
 M("Six places to cache",li=["The chunk embeddings, which is the index itself.","The question embedding.","The retrieval result.","The rerank result.","The finished prompt.","The final answer."],src=["the chunk embeddings, which is the index itself","(1) the question embedding","(2) the retrieval result","(3) the rerank result","(4) the finished prompt","(5) the final answer"],ordered=True),
 M("What every entry needs",li=["A key.","A time to live.","A way it can go stale."],src=["Every cache entry needs three things: a key, a time to live","a way it can go stale"]),
 M("Time to live",p="A short time gives fresher results but more misses. A long time saves more, but an old answer can be wrong if documents change.",src=["A short time gives fresher results but more misses.","A long time saves more, but an old answer can be wrong if documents change"]),
 M("Where caches pay off",p="They pay off when many people ask the same things, such as an FAQ or a support desk. For questions that are always new, they save little.",src=["They pay off when many people ask the same things, such as an FAQ or a support desk.","For questions that are always new, they save little."]),
],[
 Q("You change one letter in the question. What happens?",["The cache hits","The cache misses, because the key is different","The cache is deleted"],1,"Right. The key is different, so the cache misses."),
 Q("Which cache saves the most, and is also the most risky?",["The final answer","The question embedding","The chunk embeddings"],0,"Right. The final answer saves the most, and an old answer can be wrong."),
])
run(C,"lesson-18-semantic-cache",[
 D("Two customers ask about returning a tent in different words. The words differ, so the exact cache misses, but the answer is the same.","The words differ, so the exact cache misses.","But the answer is the same."),
 D("A semantic cache starts by embedding the new question.","A semantic cache embeds the new question"),
 D("Then it finds the closest old question, by comparing with the embeddings of old questions.","finds the closest old question","compares it with the embeddings of old questions"),
 D("If the similarity is at least the threshold, the app reuses the old answer.","reuses its answer if the similarity is at least a threshold","If the closest one scores at or above the threshold, the app reuses its answer."),
 D("If not, the app does the normal work and saves the new question and answer.","If not, it does the normal work and saves the new question and answer."),
 D("The danger: two questions that look almost the same to an embedding can have opposite answers. A wrong cached answer is worse than a slow fresh one.","look almost the same to an embedding","Their answers are opposite.","A wrong cached answer is worse than a slow fresh one."),
],[
 T("Semantic cache","It reuses an old answer when a new question means the same as an old one.","Reuse an answer when a new question means the same as an old one"),
 T("Threshold","The similarity a new question must reach before an old answer is reused.","reuses its answer if the similarity is at least a threshold"),
 T("Similarity","A score of how close two questions are, shown by the demo for real pairs.","The demo prints real scores"),
 T("Scope","A cached answer must be shown only to people who may read the same documents.","A cached answer must be shown only to people who may read the same documents."),
],[
 M("Choosing the threshold",li=["A lower threshold means more reuse, but more risk of a wrong answer.","A higher threshold is safer, but fewer questions hit.","The demo prints real scores, so you can pick a value from your own questions."],src=["A lower threshold means more reuse, but more risk of a wrong answer.","A higher threshold is safer, but fewer questions hit.","The demo prints real scores, so you can pick a value from your own questions and not from an article."]),
 M("Numbers from articles",p="At the time of writing, articles suggest about 0.85 for caching search results, but about 0.97 to 0.99 for whole answers. The lesson starts at 0.97 and tunes on your own questions.",src=["articles suggest about 0.85 for caching search results, but about 0.97 to 0.99 for whole answers","We start at 0.97 and tune on your own questions."]),
 M("When it pays off",p="It pays off when many people repeat questions, such as an FAQ or support. For unique questions it gives little.",src=["It pays off when many people repeat questions","For unique questions it gives little."]),
],[
 Q("What happens when the closest old question is below the threshold?",["The old answer is reused","The app does the normal work and saves the new answer","The app stops"],1,"Right. It does the normal work and saves the new question and answer."),
 Q("A higher threshold means what?",["Safer, but fewer questions hit","More reuse and more risk","Nothing changes"],0,"Right. A higher threshold is safer, but fewer questions hit."),
])
run(C,"lesson-19-fresh-caches-and-prompt-caching",[
 D("A team changes its return rule from 30 days to 60 and updates the documents.","A team changes its return rule from 30 days to 60."),
 D("But the cache still holds yesterday's answer, 30 days, and keeps serving it. Nothing is broken. The cache simply does not know.","But the cache still holds yesterday's answer","Nothing is broken. The cache simply does not know."),
 D("The fix is a fingerprint: store.corpus_version() makes a short fingerprint from all chunk ids. If any chunk is added, removed or edited, the version changes.","makes a short fingerprint from all chunk ids","If any chunk is added, removed or edited, the version changes."),
 D("We put the version in every cache key and in the semantic cache scope.","We put it in every cache key and in the semantic cache scope."),
 D("Old entries are never deleted by hand. They just stop matching.","Old entries are never deleted by hand. They just stop matching."),
 D("Provider prompt caching is a different cache that belongs to the provider. You can only help it by keeping the start of your prompt identical.","That cache belongs to the provider.","You can only help it by keeping the start of your prompt identical."),
],[
 T("Corpus version","A short fingerprint made from all chunk ids. It changes when any chunk is added, removed or edited.","makes a short fingerprint from all chunk ids"),
 T("Stale cache","A cache that still serves an old answer after the documents changed. Nothing warns you.","Nothing is broken and nothing warns you."),
 T("Prompt caching","A cache that belongs to the provider. It stores the processed start of your prompt.","Some providers store the processed start of your prompt (the prefix)"),
 T("Prefix","The start of the prompt. It must be identical for the provider cache to help.","It needs an identical start"),
 T("cached_tokens","A number in the usage output. If it is missing or zero, the model or endpoint does not report it.","If it is missing or zero, this model or endpoint does not report it."),
],[
 M("Why a version in every key",p="Without a version, nothing is broken and nothing warns you. The app just gives old answers. That is why the version goes into every key from the start.",src=["Without a version, nothing is broken and nothing warns you.","The app just gives old answers.","That is why the version goes into every key from the start."]),
 M("How provider prompt caching works",li=["The provider stores the processed start of your prompt and charges less when the next prompt starts the same way.","You cannot read that cache.","It needs an identical start.","Some providers need a minimum length and drop entries after a few minutes.","Not every model supports it."],src=["charge less when the next prompt starts the same way","You cannot read it.","It needs an identical start","some providers need a minimum length and drop entries after a few minutes","Not every model supports it."]),
 M("How to order your prompt",li=["Put stable parts first, such as system rules.","Put changing parts last, such as context and the question.","Never put a timestamp or a user ID at the start."],src=["So put stable parts first (system rules) and changing parts last (context, question).","Never put a timestamp or a user ID at the start."]),
],[
 Q("What should never go at the start of a prompt?",["System rules","A timestamp or a user ID","The question"],1,"Right. Never put a timestamp or a user ID at the start."),
 Q("A document is edited. Why are old cache entries not used?",["They were deleted by hand","They are never read","The version changed, so they stop matching"],2,"Right. The version changes, and old entries just stop matching."),
])
run(C,"lesson-20-rate-limits-cost-and-speed",[
 D("A developer runs 50 test questions in a loop. After 30 of them, the app crashes with an HTTP 429.","A developer runs 50 test questions in a loop.","After 30 of them, the app crashes with HTTP 429."),
 D("429 means too many requests, slow down. Free tiers have limits, and they can change, so check the site.","too many requests, slow down","Free tiers have limits, and they can change, so check the site."),
 D("The fix is a retry with growing waits: 1 second, then 2, then 4, then 8, plus a small random extra called jitter so many clients do not retry together.","Wait 1 second, then 2, then 4, then 8","with a small random extra (jitter) so many clients do not retry together"),
 D("Retry only temporary errors: 429, 5xx and timeouts. Never retry a 401 or 400, because the same call will fail again.","Retry only temporary errors","Never retry a 401 or 400, because the same call will fail again."),
 D("Stop after a few tries and show a clear message. Caching also helps, because a cached answer makes no call at all.","Stop after a few tries and show a clear message.","A cached answer makes no call at all."),
],[
 T("429","The HTTP error for too many requests, slow down.","That means"),
 T("Retry","Try the call again after a wait. Only for temporary errors.","Retry only temporary errors"),
 T("Jitter","A small random extra wait, so many clients do not retry together.","with a small random extra (jitter) so many clients do not retry together"),
 T("Stage","A part of a question's path: embed, search, rerank, rewrite or expand, and generate the answer.","A question passes through stages"),
 T("Streaming","Showing words as they arrive. It makes the app feel faster.","Streaming (showing words as they arrive) makes the app feel faster"),
],[
 M("Retry in detail",li=["Wait 1 second, then 2, then 4, then 8.","Add a small random extra (jitter).","Stop after a few tries and show a clear message.","Retry only temporary errors."],src=["Wait 1 second, then 2, then 4, then 8.","Add a small random extra (jitter).","Stop after a few tries and show a clear message.","Retry only temporary errors."]),
 M("Where the time goes",p="A question passes through stages. Usually the model's answer takes the longest. Measure each stage before you change anything, because the slow part is often not the one you expect.",src=["Usually the model's answer takes the longest.","Measure each stage before you change anything, because the slow part is often not the one you expect."]),
 M("Ways to save time and money",li=["Cache more.","Send fewer chunks.","Use a smaller model.","Skip reranking or expansion for easy questions."],src=["Cache more.","Send fewer chunks.","Use a smaller model.","Skip reranking or expansion for easy questions."]),
],[
 Q("Which error should you never retry?",["A timeout","A 429","A 401 or 400"],2,"Right. The same call will fail again."),
 Q("What should you do before you speed anything up?",["Measure each stage","Delete the cache","Use a smaller model at once"],0,"Right. The slow part is often not the one you expect."),
])
finish()
