from lib import *
C="rag-systems"
run(C,"lesson-05-embeddings",[
 D("A customer asks whether they can send back a tent they do not like, and the document says tents can be returned. They share almost no words, so word matching fails. We need to match meaning.","They share almost no words. Word matching fails. We need to match meaning."),
 D("An embedding is a list of numbers made by a model from a text. Texts with similar meaning get similar numbers.","An embedding is a list of numbers (a vector) made by a model from a text. Texts with similar meaning get similar numbers."),
 D("This model family wants to know the kind of text. One label is for text you store and another is for the question, and the wrong one lowers quality.","This model family wants to know the kind of text.","The wrong one lowers quality."),
 D("Cosine similarity compares two vectors: 1 means the same direction, near 0 means unrelated. Imagine a map where every text is a dot, and the nearest dots are the best matches.","compares two vectors: 1 means the same direction, near 0 means unrelated","A question is also a dot, and the nearest dots are the best matches."),
],[
 T("Embedding","A list of numbers, a vector, made by a model from a text. Texts with similar meaning get similar numbers.","An embedding is a list of numbers (a vector) made by a model from a text."),
 T("Vector","The list of numbers an embedding model makes from a text.","a list of numbers (a vector)"),
 T("Cosine similarity","Compares two vectors: 1 means the same direction, near 0 means unrelated.","Cosine similarity compares two vectors: 1 means the same direction, near 0 means unrelated."),
 T("Passage and query","Two kinds of text for this model family: text you store, and the question. The wrong one lowers quality.","The wrong one lowers quality."),
],[
 M("A small picture","Imagine a map where every text is a dot. Texts about returns sit in one area, and texts about shipping sit in another.",li=["A question is also a dot, and the nearest dots are the best matches.","A real embedding has hundreds or thousands of numbers. The idea is the same: near means similar."],src=["Texts about returns sit in one area. Texts about shipping sit in another.","A question is also a dot, and the nearest dots are the best matches.","It has hundreds or thousands of numbers"]),
 M("What embeddings are not",li=["They do not understand like a person. They catch the general meaning, so they can miss exact things such as codes, names and numbers.","They can put within 14 days and after 14 days close together, because the topic is the same.","Scores from one model cannot be compared with scores from another model."],src=["They do not understand like a person.","so they can miss exact things such as codes, names and numbers","close together, because the topic is the same","scores from one model cannot be compared with scores from another model"]),
 M("Costs and limits","Texts go in batches of 32, and text longer than the model limit is cut at the end. Embedding the same text twice costs twice, and a later lesson adds a cache.",src=["Texts go in batches of 32, and text longer than the model limit is cut at the end.","Embedding the same text twice costs twice. A later lesson adds a cache."]),
 M("Break it",li=["Ask the question in another language.","Use a question with one rare word.","Swap the passage and query labels and compare the scores."],src=["Ask the question in another language.","Use a question with one rare word.","and compare the scores"]),
],[
 Q("Why does word matching fail for send back and returned?",["The files are too big","They share almost no words","Cosine similarity is one"],1,"Right. They share almost no words, so we need to match meaning."),
 Q("Which kind of text uses the query label?",["The question","Stored text","The file name"],0,"Right. Use query for the question and passage for text you store."),
])
run(C,"lesson-06-vector-store",[
 D("Each row holds an id, the chunk text, its vector and some details such as the source and page. We use SQLite, a small database in one file.","Each row holds an id, the chunk text, its vector (the list of numbers) and some details such as the source and page.","We use SQLite, a small database in one file"),
 D("To search, you first embed the question, so it becomes a vector just like the chunks. Then you compare it with every stored vector.","To search: embed the question, compare it with every stored vector, sort by score and keep the top k."),
 D("A vector store is rows in a file, and search is a loop that compares the question vector with every chunk vector. For thousands of chunks, a loop is fast enough and easy to read.","A vector store is rows in a file, and search is a loop: compare the question vector with every chunk vector and take the top k (the best few).","For thousands of chunks, a loop is fast enough and easy to read."),
 D("Sort by score and keep the top k. This is fine for thousands of chunks. With hundreds of thousands, use a real vector database.","This is fine for thousands of chunks. With hundreds of thousands, use a real vector database, for example FAISS, Chroma or pgvector."),
],[
 T("Vector store","Rows in a file, plus a loop that compares the question vector with every chunk vector.","A vector store is rows in a file"),
 T("Top k","The best few chunks, kept after sorting by score.","take the top k (the best few)"),
 T("SQLite","A small database in one file.","SQLite, a small database in one file"),
 T("meta column","Where extra details of a chunk are saved, as JSON.","Extra details of a chunk are saved as JSON in a"),
],[
 M("Why not a big vector database yet","Big databases add special indexes for speed, but they also add more to run and to learn.",li=["You can open the SQLite file and see every row.","If you start simple, you will know exactly what a vector database does for you when you need one."],src=["Big databases add special indexes for speed, but they also add more to run and to learn.","You can open the SQLite file and see every row.","If you start simple, you will know exactly what a vector database does for you when you need one."]),
 M("Watch out","Search always returns k results, even for a question that has nothing to do with your documents. The score is the only hint.",src=["Search always returns k results, even for a question that has nothing to do with your documents. The score is the only hint."]),
 M("Files the app makes","The index is a file the program creates, so it should not sit beside your code. A var folder holds the database, logs and caches, and it is listed in .gitignore so you never share it by mistake.",src=["The index is a file the program creates, so it should not sit beside your code.","the database, logs and caches","It is listed in"]),
 M("Break it",li=["Run the index build twice. The total stays the same, because chunks are saved by id. No duplicates.","Search something not in your documents. It still returns three results, so look at the scores."],src=["The total stays the same, because chunks are saved with INSERT OR REPLACE by id. No duplicates.","Search always returns something, even if it is useless. Look at the scores."]),
],[
 Q("What does search always do?",["Refuse unrelated questions","Return nothing","Return k results, even for an unrelated question"],2,"Right. The score is the only hint."),
 Q("Why does building the index twice create no duplicates?",["Chunks are saved by id and replaced","The file is deleted first","Search removes copies"],0,"Right. Chunks are saved by id, so they are replaced."),
])
run(C,"lesson-07-retrieve-and-answer",[
 D("The app finds the top k chunks for the question. k is how many chunks you send: if it is too small, the answer may miss a fact, and if it is too big, noise comes in, the prompt gets long and the cost goes up.","The app finds the top k chunks for the question.","If it is too small, the answer may miss a fact. If it is too big, noise comes in, the prompt gets long and the cost goes up."),
 D("The app puts the chunks in the prompt as numbered pieces. It builds one prompt with three parts: the rules for the model, the numbered chunks, and the question.","It puts them in the prompt as numbered pieces","The app builds one prompt with three parts: the rules for the model, the numbered chunks [1], [2], [3], and the question."),
 D("The model reads all of it and writes the answer, mentioning the numbers it used. The app asks it to answer from the chunks and to mention the numbers.","The model reads all of it and writes the answer, mentioning the numbers it used.","It asks the model to answer from them and to mention the numbers."),
 D("After the answer, the app prints the list of sources. A person can open the file and check the answer. Without sources, a wrong answer looks the same as a right one.","After the answer, the app prints the list of sources.","A person can open the file and check the answer. Without sources, a wrong answer looks the same as a right one."),
],[
 T("k","How many chunks you send to the model.","k is how many chunks you send."),
 T("Numbered chunks","The retrieved pieces, put in the prompt as numbered pieces, so the model can mention the numbers it used.","It puts them in the prompt as numbered pieces"),
 T("Source list","What the app prints after the answer, so a person can open the file and check.","After the answer, the app prints the list of sources."),
 T("Pipeline","The file that joins search, building the prompt, and asking the model.","joins the pieces: search, build the prompt, ask the model"),
],[
 M("The prompt, piece by piece","The app builds one prompt with three parts.",li=["The rules for the model.","The numbered chunks.","The question."],ordered=True,src=["The app builds one prompt with three parts: the rules for the model, the numbered chunks [1], [2], [3], and the question."]),
 M("Choosing k","A small number such as 3 or 4 is a good start. If k is too small, the answer may miss a fact. If it is too big, noise comes in.",src=["A small number such as 3 or 4 is a good start.","If it is too small, the answer may miss a fact."]),
 M("What can go wrong",li=["If the right chunk is not in the list, the model cannot use it.","If a wrong chunk is in the list, the model may use it.","The model may also add words that are in no chunk."],src=["If the right chunk is not in the list, the model cannot use it.","If a wrong chunk is in the list, the model may use it.","The model may also add words that are in no chunk."]),
 M("The file that joins everything","pipeline.py joins search, building the prompt and asking the model. The ask command is only a thin command on top of it, so a web page or a chat bot could call the same pipeline later.",src=["joins the pieces: search, build the prompt, ask the model","is only a thin command on top of it, so a web page or a chat bot could call the same pipeline later"]),
],[
 Q("What are the three parts of the prompt?",["The file name and the page","Rules, numbered chunks and the question","Only the question"],1,"Right. The rules, the numbered chunks and the question."),
 Q("What is a good start for k?",["Every chunk","Zero","A small number such as three or four"],2,"Right. A small number such as 3 or 4 is a good start."),
])
run(C,"lesson-08-grounded-answers",[
 D("A customer asks about a product the shop does not sell. The search still returns four chunks, because search always returns something. The model wants to be helpful, and invents a friendly answer.","The search still returns four chunks, because search always returns something.","The model sees them, wants to be helpful, and invents a friendly answer."),
 D("Every chunk has a similarity score. If even the best chunk is below MIN_SCORE, nothing in the documents is close to the question.","Every chunk has a similarity score. If even the best chunk is below MIN_SCORE, nothing in the documents is close to the question."),
 D("Then the app skips the model call and answers I do not know at once, which saves time and money.","Then the app skips the model call.","and it saves time and money"),
 D("The system prompt gets four rules: use only the context, cite your sources, reply with one exact sentence when the answer is missing, and mention it when two sources disagree. The model can break a prompt rule, but the threshold is plain code, and it always works.","use only the context, cite your sources like [1], reply with one exact sentence when the answer is missing, and mention it when two sources disagree","The model can break a prompt rule. The threshold is plain code, and it always works."),
 D("The refusal is one fixed sentence. Your program can check a fixed sentence easily, and users learn to recognise it. If the model worded it differently each time, your program could not tell a refusal from an answer.","The refusal is one fixed sentence. Your program can check a fixed sentence easily, and users learn to recognise it.","your program cannot tell a refusal from an answer"),
],[
 T("System prompt","The fixed instructions sent with every question.","The system prompt (the fixed instructions sent with every question)"),
 T("Score threshold","If even the best chunk is below MIN_SCORE, nothing in the documents is close to the question, so the model is skipped.","If even the best chunk is below MIN_SCORE, nothing in the documents is close to the question."),
 T("Exact refusal sentence","One fixed sentence, easy for your program to check.","An exact sentence is easy for your program to check."),
 T("Two defences","The prompt rules and the score threshold. Together they are stronger than either one alone.","Together they are stronger than either one alone."),
],[
 M("Two defences","Two defences stop the model from guessing. Use both.",li=["The prompt: four rules, including one exact sentence when the answer is missing.","A score threshold: if even the best chunk is below MIN_SCORE, skip the model call."],src=["Two defences stop this. Use both.","reply with one exact sentence when the answer is missing","If even the best chunk is below"]),
 M("Choosing the score threshold","If it is too high, the app refuses good questions. If it is too low, nonsense gets through to the model. You find it by testing real questions.",src=["If it is too high, the app refuses good questions. If it is too low, nonsense gets through to the model.","You find it by testing real questions"]),
 M("Break it","Set the threshold very high and everything is refused. Set it to zero and nothing is refused any more, so the prompt rules are your only defence.",src=["Everything is refused, because no score is that high.","Nothing is refused any more, and the prompt rules are your only defence."]),
 M("Allowed to say I do not know","A good RAG app is allowed to say I do not know. A wrong answer is worse than no answer.",src=["A wrong answer is worse than no answer."]),
],[
 Q("Why do you need both defences?",["Prompts never work","Thresholds cost money","The model can break a prompt rule, and the threshold is plain code"],2,"Right. The threshold is plain code, and it always works."),
 Q("What happens if the score threshold is too high?",["Nonsense gets through to the model","The app refuses good questions","Nothing changes"],1,"Right. If it is too high, the app refuses good questions."),
])
finish()
