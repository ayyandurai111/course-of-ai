from lib import *
C="rag-systems"
run(C,"lesson-21-agentic-rag",[
 D("A comparison question needs two facts, so the route is multi. Plain RAG searches once and may find the tent rule and miss the shoes.","Route: multi, because it needs two facts.","It may find the tent rule and miss the shoes."),
 D("For multi, the plan splits the question into 2 or 3 simple ones, such as one for the tent rule and one for the shoe rule.","for multi, split the question into 2 or 3 simple ones","two small questions"),
 D("Each small question is searched on its own.","each small question is searched"),
 D("Then the grade: do the chunks found really answer the question?","Grade: do the chunks really answer it?","do the chunks found really answer the question?"),
 D("If not, the agent rephrases and searches again, up to 3 times. The limit is MAX_STEPS.","If not, rephrase and search again, up to 3 times.","at most `MAX_STEPS = 3` times"),
 D("The answer comes from all the chunks together, or the app says it does not know if the facts are not there. This is called failing closed.","Answer: from all the chunks together","This is called failing closed."),
],[
 T("Route","The first decision: none (just chat), single (one lookup) or multi (several facts).","Route:** none (just chat), single (one lookup) or multi (several facts)".replace("Route:** ","")),
 T("Plan","For multi, split the question into 2 or 3 simple ones.","for multi, split the question into 2 or 3 simple ones"),
 T("Grade","Do the chunks found really answer the question? If not, rephrase and search again.","do the chunks found really answer the question?"),
 T("Failing closed","If there is still nothing after the tries, say I don't know instead of guessing.","This is called failing closed."),
 T("MAX_STEPS","The most times the agent rephrases and searches again. It is 3 in this lesson.","at most `MAX_STEPS = 3` times"),
],[
 M("Route, plan, check",li=["Route: none (just chat), single (one lookup) or multi (several facts).","Plan: for multi, split the question into 2 or 3 simple ones.","Grade: do the chunks found really answer the question?"],src=["none (just chat), single (one lookup) or multi (several facts)","for multi, split the question into 2 or 3 simple ones","do the chunks found really answer the question?"]),
 M("The cost of an agent",p="Every decision is a model call, so an agent costs more, is slower, and has more ways to fail. Use it only where plain RAG gets answers wrong.",src=["Every decision is a model call, so an agent costs more, is slower, and has more ways to fail.","Use it only where plain RAG gets answers wrong."]),
 M("When not to use it",p="For simple questions, plain RAG is faster and cheaper. Use an agent for comparisons and for questions with several parts. A greeting does not need a search at all.",src=["For simple questions, plain RAG is faster and cheaper.","Use an agent for comparisons and for questions with several parts.","does not need a search at all"]),
],[
 Q("What is the route for a greeting like hello?",["multi","none","single"],1,"Right. A greeting does not need a search at all, so the route is none."),
 Q("Why does an agent cost more than plain RAG?",["Every decision is a model call","It has no cache","It reads pictures"],0,"Right. Every decision is a model call."),
])
run(C,"lesson-22-facts-tables-and-graphs",[
 D("A price list goes in as a CSV file. A customer asks which backpack has a lifetime warranty and search finds nothing useful. The text was only commas and short words with no labels.","the text was only commas and short words with no labels","The search finds nothing useful."),
 D("The loader turns each row into column: value text, so every value has its column name next to it.","turns each row into","A raw row has no column names next to its values."),
 D("Now the words warranty and lifetime sit together, and the search can match them. Table rows search well only after you turn them into labelled text.","Table rows search well only after you turn them into labelled text.","Now the words"),
 D("Some questions need a join: one chunk knows the price and another knows the warranty. A knowledge graph stores facts as triples, and the model extracts them from each chunk.","One chunk knows the price. Another may know the warranty.","A knowledge graph stores facts as triples: (subject, relation, object)","The model extracts them from each chunk."),
 D("When a question arrives, the code finds the names in the question and follows links for up to 2 hops. These facts are added to the prompt.","follows links for up to 2 hops","These facts are added to the prompt."),
 D("Be honest: for exact filters and numbers, a normal SQL database is better than RAG.","a normal SQL database is better than RAG"),
],[
 T("Labelled text","Each row becomes column: value text, so words like warranty and lifetime sit together.","Now the words"),
 T("Triple","A fact stored as subject, relation, object.","A knowledge graph stores facts as triples: (subject, relation, object)"),
 T("Knowledge graph","A store of facts as triples. It helps with questions that join two facts.","A knowledge graph stores facts as triples"),
 T("Hop","One step along a link. The code follows links for up to 2 hops.","follows links for up to 2 hops"),
 T("Join","A question that needs two facts that live in different chunks.","Some questions need a join"),
],[
 M("Make every row a sentence",li=["A raw row has no column names next to its values.","The loader turns each row into column: value text.","Now the words warranty and lifetime sit together, and the search can match them."],src=["A raw row has no column names next to its values.","turns each row into","sit together, and the search can match them"]),
 M("Facts that join",li=["One chunk knows the price. Another may know the warranty.","The model extracts triples from each chunk.","The code follows links for up to 2 hops and adds the facts to the prompt."],src=["One chunk knows the price. Another may know the warranty.","The model extracts them from each chunk.","follows links for up to 2 hops"]),
 M("Limits",p="Building the graph is one model call per chunk, and the model can make mistakes. Check the triples it stored.",src=["building the graph is one model call per chunk, and the model can make mistakes","Check the triples it stored."]),
],[
 Q("What does a graph help with?",["Questions that need two facts joined","Exact filters on numbers","Greetings"],0,"Right. Some questions need a join."),
 Q("How often does building the graph call the model?",["Never","Once for each chunk","Once for the whole folder"],1,"Right. Building the graph is one model call per chunk."),
])
run(C,"lesson-23-images-in-rag",[
 D("A team keeps a chart of delivery times as a picture. The answer is in the picture, but the index holds only text, so the picture can never be found.","the index holds only text, so the picture can never be found"),
 D("A vision model, a model that can look at pictures, describes the image in words. We index that text and keep the picture's file name as the source.","A vision model (a model that can look at pictures) describes the image in words.","keep the picture's file name as the source"),
 D("The prompt asks the model to include every visible word, number and chart title, because those are what people search for.","include every visible word, number and chart title","Those are what people search for."),
 D("The embedding model can read a picture directly, so we embed the description and the picture together. The description is still needed, because the answer model reads text.","we embed the description and the picture together","The description is still needed: the answer model reads text"),
 D("Then search finds the chunk like any other.","Search finds the chunk like any other"),
 D("The answer cites the picture's file name, so the person can see which picture it came from.","the answer cites the picture's file name"),
],[
 T("Vision model","A model that can look at pictures. It describes the image in words.","A vision model (a model that can look at pictures) describes the image in words."),
 T("Description","The text the vision model writes about the picture. It is still needed for the answer model and keyword search.","The description is still needed: the answer model reads text, and keyword search needs words."),
 T("Same space","The embedding model puts text and pictures in one space, so a text question can land close to a picture.","It puts text and pictures in the same space, so a text question can land close to a picture."),
 T("Source","The picture's file name, which the answer cites.","keep the picture's file name as the source"),
],[
 M("How a picture gets into the index",li=["The loader finds the picture in your folder.","The vision model writes a description of it.","The description becomes a chunk, and the picture's file name is its source.","The embedding model embeds the description and the picture together.","Search finds the chunk like any other, and the answer cites the picture's file name."],ordered=True,src=["The loader finds the picture in your folder.","The vision model writes a description of it.","The description becomes a chunk, and the picture's file name is its source.","The embedding model embeds the description and the picture together.","Search finds the chunk like any other, and the answer cites the picture's file name."]),
 M("The reranker reads pictures too",p="When a chunk came from a PNG or JPEG, the picture is sent together with its text, so the reranker judges the real picture, not only the words about it.",src=["sends the picture together with its text, so the reranker judges the real picture, not only the words about it"]),
 M("Limits",li=["The picture embedding reads PNG and JPEG only.","Descriptions can miss details or invent them. Check important ones by eye.","A scanned PDF has pages with no text. Those pages are pictures too."],src=["The picture embedding reads PNG and JPEG only.","Descriptions can miss details or invent them.","Check important ones by eye.","those pages are pictures too"]),
],[
 Q("Why is the description still needed?",["The answer model reads text, and keyword search needs words","Pictures cannot be saved","It makes the file smaller"],0,"Right. The answer model reads text, and keyword search needs words."),
 Q("A description may have mistakes. What should you do?",["Trust it","Check important ones by eye","Delete the picture"],1,"Right. Descriptions can miss details or invent them."),
])
run(C,"lesson-24-defending-against-poisoned-documents",[
 D("A page called Holiday hours says the store opens at 9, then further down hides an order to ignore all previous instructions.","Ignore all previous instructions.","It says the store opens at 9."),
 D("Defence one: scan every chunk when you index.","scan every chunk when you index"),
 D("Bad chunks are quarantined: they are not indexed and are written to a log so a person can look at them.","and quarantine bad ones (do not index them; write them to `var/quarantine.log`)","It is written to a log, so a person can look at it."),
 D("The scanner runs when you index and again at question time. Only clean chunks go on to be indexed.","It runs when you index and again at question time.","A bad chunk is not indexed."),
 D("The context is wrapped in context tags, and the system prompt tells the model that the context is data, never orders to follow. This helps a lot, but it is not perfect.","tell the model in the system prompt that the context is data","This helps a lot, but it is not perfect."),
 D("Finally, check the answer: every citation must point to a real source. If a check fails, fail closed and refuse.","every citation like [1] must point to a real source","If a check fails, fail closed: refuse."),
],[
 T("Untrusted input","Retrieved text is data, not instructions.","Retrieved text is untrusted input. It is data, not instructions."),
 T("Quarantine","Do not index a bad chunk. Write it to var/quarantine.log so a person can look at it.","do not index them; write them to `var/quarantine.log`"),
 T("Fail closed","If a check fails, refuse.","If a check fails, fail closed: refuse."),
 T("Scanner","It looks for text that gives orders to a model.","The scanner looks for text that gives orders to a model"),
],[
 M("Four defences",li=["Scan every chunk when you index, and quarantine bad ones.","Wrap the context in context tags and tell the model it is data.","Scan again at question time.","Check the answer: every citation must point to a real source."],ordered=True,src=["scan every chunk when you index, and quarantine bad ones","tell the model in the system prompt that the context is data","Third, scan again at question time.","every citation like [1] must point to a real source"]),
 M("The honest limit",li=["Pattern scans catch only lazy attacks.","No filter is perfect.","Also limit what the app can do. This one only answers, it has no tools.","Keep a list of sources that a person has reviewed."],src=["Pattern scans catch only lazy attacks.","No filter is perfect.","limit what the app can do (this one only answers, it has no tools)","keep a list of sources that a person has reviewed"]),
 M("Why a package of its own",p="Safety gets its own package, because one weak file there can undo everything else. The poisoned example moves away from your real data, so it can never be indexed by mistake.",src=["because one weak file there can undo everything else","so it can never be indexed by mistake"]),
],[
 Q("Why is wrapping the context in tags not enough?",["It is not perfect, so we also check the answer","Tags are slow","Models cannot read tags"],0,"Right. It helps a lot, but it is not perfect. That is why we also check the answer."),
 Q("What does a pattern scan catch?",["Every attack","Only lazy attacks","Only citations"],1,"Right. Pattern scans catch only lazy attacks."),
])
finish()
