from lib import *
apply("rag-systems/lesson-24-defending-against-poisoned-documents",[
 [
  M("A page with a hidden order","A team indexes a shared folder. Someone adds a page called Holiday hours. It says the store opens at 9. Further down, the page hides an order for the model.",src=["Say a team indexes a shared folder.","It says the store opens at 9.","Ignore all previous instructions."]),
  M("What goes wrong","A customer asks about holiday hours. The search finds the page and puts it in the prompt. The model cannot tell the difference between your rules and the text it was given to read. It may obey the page.",src=["A customer asks about holiday hours. The search finds the page and puts it in the prompt.","The model cannot tell the difference between your rules and the text it was given to read. It may obey the page."]),
  M("The rule","Retrieved text is untrusted input. It is data, not instructions.",src=["Retrieved text is untrusted input. It is data, not instructions."]),
 ],
 [
  M("Four defences",None,["Scan every chunk when you index, and quarantine bad ones.","Wrap the context and tell the model that the context is data.","Scan again at question time.","Check the answer. Every citation must point to a real source."],src=["First, scan every chunk when you index","tell the model in the system prompt that the context is data","Third, scan again at question time.","every citation like [1] must point to a real source"],ordered=True),
  M("How the scan works","The scanner looks for text that gives orders to a model. It runs when you index and again at question time.",src=["The scanner looks for text that gives orders to a model","It runs when you index and again at question time."]),
  M("A package for safety","Safety gets its own package, src/rag/security/, because one weak file there can undo everything else. The scanner is src/rag/security/scanner.py.",src=["Safety gets its own package, `src/rag/security/`, because one weak file there can undo everything else.","`src/rag/security/scanner.py` (defence against bad documents)"]),
 ],
 [
  M("A bad chunk is not indexed","A bad chunk is not indexed. It is written to a log, so a person can look at it.",src=["A bad chunk is not indexed. It is written to a log, so a person can look at it."]),
  M("What quarantine means","To quarantine a chunk, do not index it, and write it to var/quarantine.log.",src=["quarantine bad ones (do not index them; write them to `var/quarantine.log`)"]),
  M("What you should see","You should see a line starting with QUARANTINED, and a new file var/quarantine.log.",src=["The learner should see a line starting with `QUARANTINED`, and a new file `var/quarantine.log`."]),
  M("Keep the attack away from your data","The poisoned example moves to examples/attack_demo/, away from your real data/, so it can never be indexed by mistake.",src=["The poisoned example moves to `examples/attack_demo/`, away from your real `data/`, so it can never be indexed by mistake."]),
 ],
 [
  M("Scan again at question time","The third defence is to scan again at question time.",src=["Third, scan again at question time."]),
  M("The honest limit","Pattern scans catch only lazy attacks. No filter is perfect.",src=["Pattern scans catch only lazy attacks. No filter is perfect."]),
  M("Try to beat the scan",None,["Ask the teacher to reword the attack so the scan misses it, and see if the prompt rules still hold.","Hide a zero-width character inside a phrase and see what scan says."],src=["First, ask the teacher to reword the attack so the scan misses it, and see if the prompt rules still hold.","Second, hide a zero-width character inside a phrase and see what `scan` says."]),
 ],
 [
  M("Wrap the context","The prompt puts all retrieved text inside context tags. The system prompt tells the model that everything inside is data to read, never orders to follow.",src=["The prompt puts all retrieved text between","The system prompt tells the model that everything inside is data to read, never orders to follow."]),
  M("Helpful, but not perfect","This helps a lot, but it is not perfect. That is why we also check the answer.",src=["This helps a lot, but it is not perfect. That is why we also check the answer."]),
  M("Limit what the app can do","Also limit what the app can do. This one only answers, and it has no tools. Keep a list of sources that a person has reviewed.",src=["So also limit what the app can do (this one only answers, it has no tools), and keep a list of sources that a person has reviewed."]),
 ],
 [
  M("Every citation must be real","The fourth defence is to check the answer. Every citation like [1] must point to a real source.",src=["Fourth, check the answer: every citation like [1] must point to a real source."]),
  M("Fail closed","If a check fails, fail closed. That means the app refuses.",src=["If a check fails, fail closed: refuse."]),
  M("Read the log","Read var/quarantine.log to see what was stopped.",src=["Third, read `var/quarantine.log`."]),
  M("Next lesson","Even honest documents can be secret. Who may read what?",src=["even honest documents can be secret. Who may read what?"]),
 ],
])
apply("rag-systems/lesson-25-access-control-and-leaky-caches",[
 [
  M("A handbook in the index","A team adds a staff handbook to the index. It says staff get 30% off. A customer asks if there is a staff discount, and the app answers. Nobody planned that.",src=["Say a team adds a staff handbook to the index. It says staff get 30% off.","Is there a staff discount?","Nobody planned that."]),
  M("Public files and group files","A file at the top of data/ is public. A file inside a folder belongs to that folder's group, so staff/internal-hr.md is for staff. Your teacher adapts this to your own folders. The default is public only.",src=["a file inside a folder belongs to that folder's group, so `staff/internal-hr.md` is for `staff`","Your teacher adapts this to your own folders.","The default is public only."]),
 ],
 [
  M("Check at retrieval time","Check permission at retrieval time, before the model sees anything.",src=["check permission at retrieval time, before the model sees anything"]),
  M("Why afterwards is too late","Filtering the answer afterwards is too late, because the secret is already in the prompt.",src=["Filtering the answer afterwards is too late, because the secret is already in the prompt."]),
 ],
 [
  M("How the check works","Each chunk is saved with the groups that may read it. At question time, only the chunks of the asker's groups are searched.",src=["Each chunk is saved with the groups that may read it.","only the chunks of the asker's groups are searched"]),
  M("Run the three commands","Run three commands. Say what each one should print. The first should say it does not know. The second should answer with a source.",src=["The first should say it does not know. The second should answer with a source."]),
  M("Stale permissions","Permissions go stale when a folder moves. Re-index after any move.",src=["Permissions go stale when a folder moves. Re-index after any move."]),
 ],
 [
  M("The rest stays hidden","The model never sees the rest, so it cannot leak them.",src=["The model never sees the rest, so it cannot leak them."]),
  M("When you are unsure","When you are unsure, fail closed. Give less, not more.",src=["When you are unsure, fail closed: give less, not more."]),
 ],
 [
  M("Caches can undo permissions","A cached answer made for staff is served to the public. The fix is to put the groups in every cache key.",src=["A cached answer made for staff is served to the public. The fix is to put the groups in every cache key."]),
  M("Watch the leak","Ask your teacher to remove groups from the cache key. Run the staff question with --groups staff,public, then the public one. Watch the leak. Then ask the teacher to put it back.",src=["Ask your teacher to remove `groups` from the cache key.","Run the staff question with `--groups staff,public`, then the public one. Watch the leak. Then ask the teacher to put it back."]),
 ],
 [
  M("A deleted document can live on","A deleted document is still in the index or in cached answers.",src=["A deleted document is still in the index or in cached answers."]),
  M("The fix is purge","The fix is store.purge_source. It deletes the document's chunks and clears the caches.",src=["The fix is `store.purge_source`, which deletes its chunks and clears the caches."]),
  M("Next lesson","Keep the index in step with a changing folder.",src=["keep the index in step with a changing folder."]),
 ],
])
apply("rag-systems/lesson-26-ingestion-pipelines",[
 [
  M("A nightly rebuild","A team rebuilds the whole index every night. It re-embeds every file, even though only one changed. It wastes time, money and rate limit.",src=["Say a team re-builds the whole index every night.","It re-embeds every file, even though only one changed. It wastes time, money and rate limit."]),
  M("The idea","Keep a fingerprint, called a hash, of every file in var/manifest.json. On each run, compare. The command you run is scripts/ingest.py.",src=["keep a fingerprint (a hash) of every file in `var/manifest.json`","`scripts/ingest.py` (a command you run)"]),
 ],
 [
  M("Why a hash","A hash is a short code made from the content of a file. If one letter changes, the hash changes.",src=["A hash is a short code made from the content of a file. If one letter changes, the hash changes."]),
  M("Same hash","If nothing changed, the hash is the same. Comparing hashes is fast and needs no model call.",src=["If nothing changed, the hash is the same. Comparing hashes is fast and needs no model call."]),
  M("The first run","The first run processes every file.",src=["The first run processes every file."]),
 ],
 [
  M("Delete before you add","Delete the old chunks before you add the new ones.",src=["Delete the old chunks before you add the new ones."]),
  M("If you skip the delete","If you skip the delete, the old text stays searchable.",src=["If you skip the delete, the old text stays searchable."]),
  M("Try a one-line change","Ask the teacher to change one line in one document and run the update. Only that file should appear in changed or new.",src=["Now ask the teacher to change one line in one document","Only that file should appear in `changed or new`."]),
 ],
 [
  M("Then add the new ones","For a new or changed file, delete its old chunks first, then add the new ones.",src=["delete its old chunks first, then add the new ones"]),
  M("The corpus version moves on","The corpus version changes by itself, so old cached answers stop matching.",src=["The corpus version changes by itself, so old cached answers stop matching"]),
  M("Edit and edit back","Edit a file and edit it back. The hash returns to the old value, so check what scripts/ingest.py reports.",src=["the hash returns to the old value, so check what `scripts/ingest.py` reports"]),
 ],
 [
  M("Purge a removed file","For a removed file, purge its chunks and its cached answers.",src=["purge its chunks and its cached answers"]),
  M("Do not forget the cache","Do not forget to clear the cached answers of a removed file, or the answer lives on after the document is gone.",src=["Do not forget to clear the cached answers of a removed file, or the answer lives on after the document is gone."]),
  M("Try it","Delete a file and run the update again. It should appear under removed, and questions about it should now fail.",src=["Then delete a file and run it again. It should appear under `removed`, and questions about it should now fail."]),
  M("Renaming a file","If you rename a file, the pipeline counts it as one removed and one new.",src=["it counts as one removed and one new"]),
 ],
 [
  M("The full flag","The full flag rebuilds everything.",src=["`--full` rebuilds everything."]),
  M("A mistake to avoid","Do not forget to delete the old chunks of a changed file, or the old text stays searchable.",src=["Do not forget to delete the old chunks of a changed file, or the old text stays searchable."]),
  M("Next lesson","See what your app really does, and block bad changes.",src=["see what your app really does, and block bad changes."]),
 ],
])
apply("rag-systems/lesson-27-observability-and-capstone",[
 [
  M("A complaint and no record","A developer gets a complaint about a wrong answer, but nothing was saved. She cannot see what was retrieved or how long it took.",src=["Say a developer gets a complaint about a wrong answer, but nothing was saved. She cannot see what was retrieved or how long it took."]),
  M("What a trace is for","A trace tells you what happened after the fact.",src=["A trace tells you what happened after the fact."]),
 ],
 [
  M("One line per question","The app writes one JSON line per question to var/trace.log.",src=["the app writes one JSON line per question to `var/trace.log`"]),
  M("Run some questions","Ask four or five questions, then run the report.",src=["After 4 or 5 questions, run the report"]),
 ],
 [
  M("What a trace holds",None,["The question and the groups.","The mode and the cache result.","Stage times and chunk ids.","The corpus version.","Whether the answer was I don't know."],src=["question, groups, mode, cache result, stage times, chunk ids, corpus version","and whether the answer was"]),
  M("What not to log","Do not log secrets and personal data. Logs live longer than you expect. Questions can contain private details, so decide who may read var/trace.log.",src=["secrets and personal data","Logs live longer than you expect.","Questions can contain private details, so decide who may read `var/trace.log`."]),
 ],
 [
  M("Read the report together","Read the report together. Which stage is slowest? Are there many I don't know lines?",src=["Which stage is slowest?"]),
  M("What the patterns mean","Many I don't know lines may mean documents are missing. Slow stages show where to optimise.",src=["lines may mean documents are missing","Slow stages show where to optimise."]),
 ],
 [
  M("A gate before release","A quality gate stops a bad change before it goes out. It runs your test questions and fails if the score is too low.",src=["A quality gate stops a bad change before it goes out","it runs your test questions and fails if the score is too low"]),
  M("What the script checks","The script scripts/ci_eval.py checks hit@4 on evals/eval_set.json.",src=["`scripts/ci_eval.py` checks hit@4 on `evals/eval_set.json`"]),
 ],
 [
  M("Stop a bad change","If the score is below MIN_HIT_RATE, the script exits with code 1 and the change is stopped. Run it before every release, and in CI after any change to chunking, models or prompts. CI means automatic checks on each change.",src=["exits with code 1 if it is below `MIN_HIT_RATE` (default 0.8)","Run it before every release, and in CI (automatic checks on each change) after any change to chunking, models or prompts."]),
  M("Capstone checklist",None,["Documents loaded.","Chunks sensible.","Hybrid search and rerank.","Grounded answers with sources.","Retrieval and answer evaluation.","Caches with versions.","Retries.","Security scan.","Permissions.","Incremental ingest.","Traces.","The gate."],src=["Documents loaded. Chunks sensible. Hybrid search and rerank. Grounded answers with sources. Retrieval and answer evaluation. Caches with versions. Retries. Security scan. Permissions. Incremental ingest. Traces. The gate."]),
  M("Two rules carry the design","Code you import and code you run live apart. Files the program makes live apart from files you write.",src=["code you import and code you run live apart, and files the program makes live apart from files you write"]),
  M("Where next",None,["A bigger vector database.","Streaming answers.","Real users."],src=["a bigger vector database, streaming answers, and real users"]),
 ],
])
