from lib import *
C="rag-systems"
run(C,"lesson-25-access-control-and-leaky-caches",[
 D("A staff handbook is added to the index and says staff get 30% off. A customer asks about a staff discount and the app answers. Nobody planned that.","It says staff get 30% off.","Nobody planned that."),
 D("The rule: check permission at retrieval time, before the model sees anything. Filtering the answer afterwards is too late, because the secret is already in the prompt.","check permission at retrieval time, before the model sees anything","Filtering the answer afterwards is too late, because the secret is already in the prompt."),
 D("Each chunk is saved with the groups that may read it. At question time, only the chunks of the asker's groups are searched.","Each chunk is saved with the groups that may read it.","only the chunks of the asker's groups are searched"),
 D("The model never sees the rest, so it cannot leak them.","The model never sees the rest, so it cannot leak them."),
 D("Caches can undo your permissions. A cached answer made for staff can be served to the public. The fix is to put the groups in every cache key.","A cached answer made for staff is served to the public.","The fix is to put the groups in every cache key."),
 D("A deleted document can still be in the index or in cached answers. The fix is store.purge_source, which deletes its chunks and clears the caches.","A deleted document is still in the index or in cached answers.","which deletes its chunks and clears the caches"),
],[
 T("Group","A label on a chunk that says who may read it. A file inside a folder belongs to that folder's group.","A file inside a folder belongs to that folder's group"),
 T("Retrieval time","The moment to check permission, before the model sees anything.","check permission at retrieval time, before the model sees anything"),
 T("Leaky cache","A cached answer made for staff that is served to the public.","A cached answer made for staff is served to the public."),
 T("Purge","Delete a document's chunks and clear the caches. The call is store.purge_source.","which deletes its chunks and clears the caches"),
 T("Fail closed","When you are unsure, give less, not more.","When you are unsure, fail closed: give less, not more."),
],[
 M("How the check works",li=["Each chunk is saved with the groups that may read it.","Only the chunks of the asker's groups are searched.","The model never sees the rest, so it cannot leak them."],src=["Each chunk is saved with the groups that may read it.","only the chunks of the asker's groups are searched","The model never sees the rest, so it cannot leak them."]),
 M("Three leaks to know",li=["A cached answer made for staff is served to the public. Put the groups in every cache key.","A deleted document is still in the index or in cached answers. Use purge_source.","Permissions go stale when a folder moves. Re-index after any move."],src=["A cached answer made for staff is served to the public.","A deleted document is still in the index or in cached answers.","Permissions go stale when a folder moves."]),
 M("The default",p="A file at the top of the data folder is public. A file inside a folder belongs to that folder's group. The default is public only.",src=["The default is public only.","A file inside a folder belongs to that folder's group"]),
],[
 Q("Why is filtering the answer afterwards too late?",["The secret is already in the prompt","Answers are too short","Filters are slow"],0,"Right. The secret is already in the prompt."),
 Q("A folder moves. What should you do?",["Nothing","Delete the cache by hand","Re-index after the move"],2,"Right. Permissions go stale when a folder moves. Re-index after any move."),
])
run(C,"lesson-26-ingestion-pipelines",[
 D("A team re-builds the whole index every night and re-embeds every file, even though only one changed. It wastes time, money and rate limit. The idea: keep a fingerprint of every file.","It re-embeds every file, even though only one changed.","keep a fingerprint (a hash) of every file"),
 D("On each run, compare the hashes. If nothing changed, the hash is the same, so the file is skipped. Comparing hashes is fast and needs no model call.","If nothing changed, the hash is the same.","Comparing hashes is fast and needs no model call."),
 D("For a new or changed file, delete its old chunks first. If you skip the delete, the old text stays searchable.","delete its old chunks first","If you skip the delete, the old text stays searchable."),
 D("Then add the new chunks.","delete its old chunks first, then add the new ones"),
 D("For a removed file, purge its chunks and its cached answers.","Removed file: purge its chunks and its cached answers."),
 D("The full flag rebuilds everything.","`--full` rebuilds everything."),
],[
 T("Hash","A short code made from the content of a file. If one letter changes, the hash changes.","A hash is a short code made from the content of a file."),
 T("Manifest","The file var/manifest.json that keeps a fingerprint of every file.","keep a fingerprint (a hash) of every file in `var/manifest.json`"),
 T("Incremental ingest","Re-index only the files that changed.","Re-index only the files that changed."),
 T("Removed file","Purge its chunks and its cached answers.","Removed file: purge its chunks and its cached answers."),
],[
 M("Three cases on every run",li=["New or changed file: delete its old chunks first, then add the new ones.","Removed file: purge its chunks and its cached answers.","The full flag rebuilds everything."],src=["New or changed file: delete its old chunks first, then add the new ones.","Removed file: purge its chunks and its cached answers.","`--full` rebuilds everything."]),
 M("Why a hash",li=["A hash is a short code made from the content of a file.","If one letter changes, the hash changes.","If nothing changed, the hash is the same.","Comparing hashes is fast and needs no model call."],src=["A hash is a short code made from the content of a file.","If one letter changes, the hash changes.","If nothing changed, the hash is the same.","Comparing hashes is fast and needs no model call."]),
 M("Mistakes to avoid",li=["Do not forget to delete the old chunks of a changed file, or the old text stays searchable.","Do not forget to clear the cached answers of a removed file, or the answer lives on after the document is gone."],src=["Do not forget to delete the old chunks of a changed file, or the old text stays searchable.","Do not forget to clear the cached answers of a removed file, or the answer lives on after the document is gone."]),
],[
 Q("You rename a file. How does the pipeline count it?",["As changed","As one removed and one new","As nothing"],1,"Right. A rename counts as one removed and one new."),
 Q("What does an unchanged hash tell you?",["The file is deleted","The file is new","Nothing changed, so skip the file"],2,"Right. If nothing changed, the hash is the same."),
])
run(C,"lesson-27-observability-and-capstone",[
 D("A developer gets a complaint about a wrong answer, but nothing was saved. She cannot see what was retrieved or how long it took.","nothing was saved","She cannot see what was retrieved or how long it took."),
 D("The app handles the question and writes one JSON line per question to var/trace.log.","one JSON line per question to `var/trace.log`"),
 D("Each trace line holds the question, groups, mode, cache result, stage times, chunk ids, corpus version, and whether the answer was I don't know.","question, groups, mode, cache result, stage times, chunk ids, corpus version"),
 D("Reading the log shows patterns. Many I don't know lines may mean documents are missing, and slow stages show where to optimise.","lines may mean documents are missing","Slow stages show where to optimise."),
 D("A quality gate stops a bad change before it goes out. It runs your test questions and fails if the score is too low.","A quality gate stops a bad change before it goes out","it runs your test questions and fails if the score is too low"),
 D("When the score is too low, the script exits with code 1 and the change is stopped. Run it before every release.","exits with code 1 if it is below","Run it before every release"),
],[
 T("Trace","One JSON line per question, written to var/trace.log, so you can see what happened.","the app writes one JSON line per question to `var/trace.log`"),
 T("Quality gate","A check that runs your test questions and fails if the score is too low.","it runs your test questions and fails if the score is too low"),
 T("MIN_HIT_RATE","The lowest hit@4 the gate accepts. The default is 0.8.","`MIN_HIT_RATE` (default 0.8)"),
 T("CI","Automatic checks on each change.","CI (automatic checks on each change)"),
 T("Capstone checklist","A short list to check your whole project against.","then you check your whole project against a short list"),
],[
 M("What a trace holds",li=["The question and the groups.","The mode and the cache result.","Stage times and chunk ids.","The corpus version.","Whether the answer was I don't know."],src=["question, groups, mode, cache result, stage times, chunk ids, corpus version","and whether the answer was"]),
 M("What not to log",p="Do not log secrets and personal data. Logs live longer than you expect. Questions can contain private details, so decide who may read the trace log.",src=["secrets and personal data","Logs live longer than you expect.","Questions can contain private details, so decide who may read `var/trace.log`."]),
 M("Two tools for one goal",li=["A trace tells you what happened after the fact.","A quality gate stops a bad change before it goes out.","The gate runs in CI after any change to chunking, models or prompts."],src=["A trace tells you what happened after the fact.","A quality gate stops a bad change before it goes out","after any change to chunking, models or prompts"]),
 M("Capstone checklist",li=["Documents loaded. Chunks sensible.","Hybrid search and rerank.","Grounded answers with sources.","Retrieval and answer evaluation.","Caches with versions. Retries.","Security scan. Permissions.","Incremental ingest. Traces. The gate."],src=["Documents loaded. Chunks sensible.","Hybrid search and rerank.","Grounded answers with sources.","Retrieval and answer evaluation.","Caches with versions. Retries.","Security scan. Permissions.","Incremental ingest. Traces. The gate."]),
],[
 Q("What does a trace tell you?",["What happened, after the fact","What will happen next","Nothing"],0,"Right. A trace tells you what happened after the fact."),
 Q("What happens when the score is below MIN_HIT_RATE?",["The script passes","The script exits with code 1","The cache is cleared"],1,"Right. It exits with code 1, so the change is blocked."),
])
finish()
