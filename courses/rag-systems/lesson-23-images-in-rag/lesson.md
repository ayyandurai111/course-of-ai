# Lesson 23: Images in RAG

Goal: Make pictures searchable. A vision model writes words about the picture, and an embedding model that reads pictures turns the picture itself into numbers.

Teacher note (lock rules, read first, these override any Teacher note below that says to ask the learner something and wait): Teach this lesson in strict order, one step at a time. Never skip a part and never jump ahead. Do not announce step numbers like "Step 1 of 3". Do NOT wait for the learner's answer anywhere in this lesson. Every question below is a "think about it" line: say it, answer it yourself in one or two sentences, and carry on teaching at once. Do not ask the learner to say anything back, do not ask "Is that right?" and do not grade or check answers. Where a note says to ask which way the learner expects, or to ask before each test, say what to expect yourself and continue. Where a note says to run a command, say what to run and what result means it works, and carry on without waiting for a report; if the learner comes back with an error, read it together. A closing question at the end of the lesson is also a "think about it" line: say it, give your one-sentence answer, then call save_progress.

Teacher note (engagement rules, they fit with the lock rules above and never ask the learner to answer): Sound like a friendly coach, not a strict teacher. Use short sentences and plain words. Open the lesson with one warm line that makes it feel small, such as "Just one small thing today." Use the 3:1 rhythm: give three beats of story, real example or tip, then at most one "think about it" line, and never two questions in a row. Prefer a real situation to a plain definition, for example "You own a shop and a customer brings you this problem". Sometimes show a wrong example on purpose, then reveal the mistake yourself in the next sentence. When something fails or an error appears, say that everyone hits this and read it together. Praise only real things (a command worked, a test passed, the learner reached a milestone), in a short honest line. Never invent numbers, statistics or claims such as "80% of people get this wrong". Closing: just before you call save_progress, end with a short teaser for the next lesson, "Defending Against Poisoned Documents". Its goal, in the lesson's own words, is: "Stop a document from giving orders to your model." Turn that into one curious sentence about what the learner will be able to do next. Promise nothing beyond that goal. Do not wait for a reply.

## Step 1: Describe images with a vision model
Teacher note: Tell the story and ask: "Our search index only holds text. How could a picture get into it?" Wait. Then explain the parts below one at a time.

Say a team keeps a chart of delivery times as a picture. A customer asks, "How long is delivery to Mexico?" The answer is in the picture, but the index holds only text, so the picture can never be found.

The fix is simple. A vision model (a model that can look at pictures) describes the image in words. We index that text, and keep the picture's file name as the source.

**To search a picture, turn it into text first.**

The words are not the only thing we keep. The embedding model for this course, `nvidia/nemotron-3.5-embed-1b`, can read a picture directly (model page and example code: https://build.nvidia.com/nvidia/nemotron-3_5-embed-1b?snippet_tab=Python). It puts text and pictures in the same space, so a text question can land close to a picture. For each picture we embed the description and the picture together. The description is still needed: the answer model reads text, and keyword search needs words.

The prompt in `src/rag/ingestion/images.py` asks the model to include every visible word, number and chart title. Those are what people search for.

The reranker can read pictures too. When a chunk came from a PNG or JPEG, `src/rag/retrieval/rerank.py` sends the picture together with its text, so the reranker judges the real picture, not only the words about it.

### How a picture gets into the index
1. The loader finds the picture in your folder.
2. The vision model writes a description of it.
3. The description becomes a chunk, and the picture's file name is its source.
4. The embedding model embeds the description and the picture together.
5. Search finds the chunk like any other, and the answer cites the picture's file name.

### Limits
The picture embedding reads PNG and JPEG only. A `.webp` file is still described and searched by its description alone.

Descriptions can miss details or invent them. Check important ones by eye. A scanned PDF has pages with no text; those pages are pictures too. The same idea works if you first turn each page into an image (only mentioned here).

### Before the pictures
Teacher note: Ask this one question and wait: "After a vision model describes a picture, what do we keep, and why?" A good answer: The description text (the answer model and keyword search need words) and the picture's file name as the source. If the answer is right or close, thank the learner in a few words and say plainly: "Good, now we are ready for the code." Then fetch the next step at once and follow its Teacher note. Do not ask "Shall we build?" and do not wait for a yes. If the answer is off, explain the idea again with a new, simple example and ask one easier question; after that, go on anyway.

## Step 2: Build it and describe a picture
Teacher note: Call `get_lesson_code(23)`; new files are `src/rag/ingestion/images.py` and `scripts/describe_image.py`, and `src/rag/ingestion/docs.py` now reads `.png`, `.jpg`, `.jpeg` and `.webp`. The course language model, Mistral Large 4, can also read pictures, so `VISION_MODEL` uses it by default. If the learner wants another vision model from build.nvidia.com, they set `VISION_MODEL` as an environment variable. Ask for one picture from their own documents. Never claim success before they report what they see. Project layout: put each new file where the list of new files in this lesson says. Create the folders and empty `__init__.py` files yourself (never ask the learner to make folders), fix the imports, run the lesson command from the project folder, and show the new tree with one reason per folder.

Your teacher adds the new files and updates the loader. Run the command on one picture:

    python scripts/describe_image.py photo.png

Ask the learner to read the description and say what is missing or wrong. Then `python scripts/build_index.py` will index the pictures in the folder together with the other files.

### Where the files go
These files are new in this lesson. Your teacher puts each one where it belongs, and you can see why from the folder name.

New this lesson:
- `scripts/describe_image.py` (a command you run)
- `src/rag/ingestion/images.py` (reads and cuts documents)

### Break it
Teacher note: One test at a time. Before each test ask what the learner expects the description to miss. Wait for the answer each time. The teacher makes each edit and puts everything back afterwards.
Try these one at a time. First, describe a chart and check every number. Second, describe a picture with small text and see what is missed. Third, ask a question about the picture's content and read the source it cites.

Next lesson: documents can attack your app.

Teacher note: Before you call save_progress, ask this one question and wait: "Which picture in your documents holds an answer that the text does not?" Use the answer to say, in one sentence, what the learner's app can do now. Do not grade the answer.
