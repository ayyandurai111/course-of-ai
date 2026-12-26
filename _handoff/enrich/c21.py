from lib import *
apply("rag-systems/lesson-21-agentic-rag",[
 [
  M("One search is not enough","Plain RAG searches once. It may find the tent rule and miss the shoes. A greeting does not need a search at all.",src=["Plain RAG searches once. It may find the tent rule and miss the shoes.","does not need a search at all"]),
  M("The example question","Compare the tent return rule with the shoe return rule.",src=["Compare the tent return rule with the shoe return rule."]),
  M("Three routes","An agent makes small decisions before it answers. The first decision is the route.",["None: just chat.","Single: one lookup.","Multi: several facts."],src=["An agent makes small decisions before it answers.","none (just chat), single (one lookup) or multi (several facts)"]),
 ],
 [
  M("Split the question","For a multi route, the agent splits the question into two or three simple ones.",src=["for multi, split the question into 2 or 3 simple ones"]),
  M("The small questions","The example becomes two small questions.",["Tent return rule","Shoe return rule"],src=["two small questions","tent return rule","shoe return rule"]),
 ],
 [
  M("Search each one","Each small question is searched.",src=["each small question is searched"]),
  M("The agent calls retrieve directly","The agent calls retrieve directly, so there are no caching worries when you run it.",src=["the agent calls `retrieve` directly"]),
  M("A package for the agent","The agent gets its own package, src/rag/agents/. An agent decides what to do next, instead of following a fixed path, and that deserves a place of its own.",["scripts/ask_agent.py is a command you run.","src/rag/agents/agent.py is the agent."],src=["The agent gets its own package, `src/rag/agents/`.","An agent decides what to do next, instead of following a fixed path, and that deserves a place of its own.","`scripts/ask_agent.py` (a command you run)","`src/rag/agents/agent.py` (the agent)"]),
 ],
 [
  M("Check the chunks","After the search, the agent grades the chunks. Do the chunks found really answer the question?",src=["do the chunks found really answer the question?"]),
  M("Every decision costs","Every decision is a model call, so an agent costs more, is slower, and has more ways to fail. Use it only where plain RAG gets answers wrong.",src=["Every decision is a model call, so an agent costs more, is slower, and has more ways to fail.","Use it only where plain RAG gets answers wrong."]),
 ],
 [
  M("Rephrase and search again","If the chunks do not answer the question, the agent rephrases and searches again, at most MAX_STEPS = 3 times.",src=["If not, rephrase and search again, at most `MAX_STEPS = 3` times."]),
  M("Fail closed","If there is still nothing, the app says it does not know. This is called failing closed.",src=["If still nothing, say","This is called failing closed."]),
  M("Try a low limit","Set MAX_STEPS = 1 and ask a hard question.",src=["First, set `MAX_STEPS = 1` and ask a hard question."]),
 ],
 [
  M("The final answer","The answer is made from all the chunks together. If the facts are not there, the app says I don't know.",src=["from all the chunks together, or","if the facts are not there"]),
  M("What the demo prints","It prints the route, any rephrase steps, the answer, and how many chunks it used.",src=["It prints the route, any rephrase steps, the answer, and how many chunks it used."]),
  M("Try these",None,["Send a greeting such as hello. The route should be none.","Ask something your documents do not cover and watch the rephrase steps end in I don't know."],src=["The route should be none.","Third, ask something your documents do not cover and watch the rephrase steps end in"]),
  M("When not to use it","For simple questions, plain RAG is faster and cheaper. Use an agent for comparisons and for questions with several parts.",src=["For simple questions, plain RAG is faster and cheaper. Use an agent for comparisons and for questions with several parts."]),
 ],
])
apply("rag-systems/lesson-22-facts-tables-and-graphs",[
 [
  M("A price list as a CSV file","A team puts a price list into their RAG app as a CSV file. A customer asks which backpack has a lifetime warranty. The search finds nothing useful.",src=["Say a team puts a price list into their RAG app as a CSV file.","The search finds nothing useful."]),
  M("Why it fails","The answer was in the file, but the text was only commas and short words with no labels. A raw row has no column names next to its values.",src=["The answer was in the file, but the text was only commas and short words with no labels.","A raw row has no column names next to its values."]),
 ],
 [
  M("Every row becomes a sentence","The file src/rag/ingestion/docs.py turns each row into text with a column name before each value.",src=["So `src/rag/ingestion/docs.py` turns each row into"]),
  M("An example row","One row looks like this.",["product: Ridge Pack 40L; category: backpack; warranty: lifetime on stitching and zippers; price: $129"],src=["`product: Ridge Pack 40L; category: backpack; warranty: lifetime on stitching and zippers; price: $129`"]),
  M("Only a loader","Turning rows into sentences is only a loader, so it stays in ingestion/.",src=["Turning rows into sentences is only a loader, so it stays in `ingestion/`."]),
 ],
 [
  M("The words sit together","Now the words warranty and lifetime sit together, and the search can match them.",src=["sit together, and the search can match them."]),
  M("The key point","Table rows search well only after you turn them into labelled text.",src=["Table rows search well only after you turn them into labelled text."]),
 ],
 [
  M("A question that needs a join","Some questions need a join. One chunk knows the price. Another may know the warranty.",["What warranty does the pack that costs $129 have?"],src=["Some questions need a join","What warranty does the pack that costs $129 have?","One chunk knows the price. Another may know the warranty."]),
  M("Facts as triples","A knowledge graph stores facts as triples. The model extracts them from each chunk.",["A triple is subject, relation, object.","For example: ridge pack 40l, costs, $129."],src=["A knowledge graph stores facts as triples","(subject, relation, object), such as (ridge pack 40l, costs, $129)","The model extracts them from each chunk."]),
  M("Where the graph lives","The small knowledge graph lives in src/rag/knowledge/. The file graph.py holds the facts and links, and scripts/build_graph.py is a command you run.",src=["The small knowledge graph lives in `src/rag/knowledge/`.","`src/rag/knowledge/graph.py` (facts and links)","`scripts/build_graph.py` (a command you run)"]),
 ],
 [
  M("Follow the links","When a question arrives, the code finds the names in the question and follows links for up to 2 hops. These facts are added to the prompt.",src=["When a question arrives, the code finds the names in the question and follows links for up to 2 hops. These facts are added to the prompt."]),
  M("Compare with and without","Ask the joined question without --graph and compare with the answer you get with it.",src=["First, ask the joined question without `--graph` and compare."]),
 ],
 [
  M("When SQL is better","For exact filters and numbers, a normal SQL database is better than RAG.",["An example is all products under $200."],src=["for exact filters and numbers","all products under $200","a normal SQL database is better than RAG"]),
  M("The cost of a graph","Building the graph is one model call per chunk, and the model can make mistakes. Check the triples it stored.",src=["building the graph is one model call per chunk, and the model can make mistakes. Check the triples it stored."]),
  M("Try these",None,["Ask the teacher to print a few stored triples and find a wrong one.","Ask a plain question with --graph and see if the extra facts help or only add noise."],src=["Second, ask the teacher to print a few stored triples and find a wrong one.","Third, ask a plain question with `--graph` and see if the extra facts help or only add noise."]),
  M("Next lesson","The documents are not always text. What about pictures?",src=["the documents are not always text. What about pictures?"]),
 ],
])
apply("rag-systems/lesson-23-images-in-rag",[
 [
  M("A chart as a picture","A team keeps a chart of delivery times as a picture. A customer asks how long delivery to Mexico takes. The answer is in the picture, but the index holds only text, so the picture can never be found.",src=["Say a team keeps a chart of delivery times as a picture.","The answer is in the picture, but the index holds only text, so the picture can never be found."]),
  M("The idea","To search a picture, turn it into text first.",src=["To search a picture, turn it into text first."]),
 ],
 [
  M("A vision model describes the picture","A vision model is a model that can look at pictures. It describes the image in words. We index that text, and keep the picture's file name as the source.",src=["A vision model (a model that can look at pictures) describes the image in words. We index that text, and keep the picture's file name as the source."]),
  M("How a picture gets into the index",None,["The loader finds the picture in your folder.","The vision model writes a description of it.","The description becomes a chunk, and the picture's file name is its source.","The embedding model embeds the description and the picture together.","Search finds the chunk like any other, and the answer cites the picture's file name."],src=["The loader finds the picture in your folder.","The vision model writes a description of it.","The description becomes a chunk, and the picture's file name is its source.","The embedding model embeds the description and the picture together.","Search finds the chunk like any other, and the answer cites the picture's file name."],ordered=True),
 ],
 [
  M("Ask for every visible word","The prompt in src/rag/ingestion/images.py asks the model to include every visible word, number and chart title. Those are what people search for.",src=["The prompt in `src/rag/ingestion/images.py` asks the model to include every visible word, number and chart title. Those are what people search for."]),
  M("Descriptions can be wrong","Descriptions can miss details or invent them. Check important ones by eye.",src=["Descriptions can miss details or invent them. Check important ones by eye."]),
  M("Describe one picture","Run the command on one picture. Read the description and say what is missing or wrong.",src=["Run the command on one picture","read the description and say what is missing or wrong"]),
  M("Try these",None,["Describe a chart and check every number.","Describe a picture with small text and see what is missed."],src=["First, describe a chart and check every number.","Second, describe a picture with small text and see what is missed."]),
 ],
 [
  M("A model that reads pictures","The embedding model for this course, nvidia/nemotron-3.5-embed-1b, can read a picture directly.",src=["The embedding model for this course, `nvidia/nemotron-3.5-embed-1b`, can read a picture directly"]),
  M("Text and pictures in one space","It puts text and pictures in the same space, so a text question can land close to a picture. For each picture we embed the description and the picture together.",src=["It puts text and pictures in the same space, so a text question can land close to a picture. For each picture we embed the description and the picture together."]),
  M("Why keep the description","The description is still needed. The answer model reads text, and keyword search needs words.",src=["the answer model reads text, and keyword search needs words."]),
  M("The reranker reads pictures too","When a chunk came from a PNG or JPEG, src/rag/retrieval/rerank.py sends the picture together with its text. The reranker then judges the real picture, not only the words about it.",src=["The reranker can read pictures too.","When a chunk came from a PNG or JPEG, `src/rag/retrieval/rerank.py` sends the picture together with its text, so the reranker judges the real picture, not only the words about it."]),
 ],
 [
  M("Found like any other chunk","Search finds the chunk like any other.",src=["Search finds the chunk like any other"]),
  M("Build the index","Then python scripts/build_index.py will index the pictures in the folder together with the other files.",src=["Then `python scripts/build_index.py` will index the pictures in the folder together with the other files."]),
  M("Format limits","The picture embedding reads PNG and JPEG only. A .webp file is still described and searched by its description alone.",src=["The picture embedding reads PNG and JPEG only. A `.webp` file is still described and searched by its description alone."]),
  M("Scanned PDFs","A scanned PDF has pages with no text. Those pages are pictures too. The same idea works if you first turn each page into an image, but that is only mentioned here.",src=["A scanned PDF has pages with no text; those pages are pictures too.","The same idea works if you first turn each page into an image (only mentioned here)."]),
 ],
 [
  M("The answer names the picture","The answer cites the picture's file name.",src=["the answer cites the picture's file name"]),
  M("Check the source","Ask a question about the picture's content and read the source it cites.",src=["Third, ask a question about the picture's content and read the source it cites."]),
  M("New files in this lesson",None,["scripts/describe_image.py is a command you run.","src/rag/ingestion/images.py reads and cuts documents."],src=["`scripts/describe_image.py` (a command you run)","`src/rag/ingestion/images.py` (reads and cuts documents)"]),
  M("Next lesson","Documents can attack your app.",src=["documents can attack your app."]),
 ],
])
