import json
p='/home/claude/course-of-ai/courses/rag-systems/lesson-01-introduction/visual.json'
L=json.load(open(p))

def M(h,p=None,li=None,src=(),ordered=False):
    o={"h":h}
    if p: o["p"]=p
    if li: o["li"]=li
    if ordered: o["ordered"]=True
    o["src"]=list(src); return o

deep=[
 # 1 A question about YOUR business
 [
  M("Think about it",
    "Has an AI ever answered you with full confidence, and the answer was wrong? Here is a small example of how that happens.",
    src=["Has an AI ever answered you with full confidence, and the answer was wrong?"]),
  M("The situation",
    "A developer asks a smart AI model how many days there are to return a tent to the shop. The answer sits in the shop's own rules, and the model has never seen them.",
    src=["How many days do I have to return a tent to our shop?","The model has never seen the shop's rules."]),
  M("Private knowledge lives in your own documents",
    "Companies and people have their own documents. A model does not know them.",
    li=["Return rules","HR policies","Product manuals","Study notes"],
    src=["Companies and people have their own documents: return rules, HR policies, product manuals, study notes. A model does not know them."]),
 ],
 # 2 The model has never seen your policy
 [
  M("Where the model's knowledge comes from",
    "The model learned from text it read before it was made. Your shop's rules were not in that text.",
    src=["It learned from text it read before it was made, and your shop's rules were not in that text."]),
  M("So it was not lying",
    "The model was not lying. It only knows what it read, and it never read your documents.",
    src=["The model was not lying."]),
  M("Why not just train it again?",
    "Training a model again every time a document changes is slow and costly. So many AI products today use RAG instead.",
    li=["A helper for a shop's customers","A bot that answers staff questions about company rules","A search over a pile of manuals"],
    src=["Training a model again every time a document changes is slow and costly.","So many AI products today use RAG instead","a helper for a shop's customers, a bot that answers staff questions about company rules, a search over a pile of manuals"]),
 ],
 # 3 So it guesses, and sounds sure
 [
  M("What a confident guess looks like",
    None,
    li=["It does not say it does not know.","It answers 30 days in a calm voice.","The real rule is 60 days."],
    src=["It does not say","in a calm voice. The real rule is 60 days."]),
  M("Why it guesses",
    "A model is built to give an answer, so it guesses. Nothing in it stops a wrong answer from sounding sure.",
    src=["A model is built to give an answer, so it guesses."]),
  M("Why many demos fall apart in real use",
    None,
    li=["They find the wrong pages.","They make up answers.","They run slowly.","They cost too much.","They show private data to the wrong person."],
    src=["Many demos fall apart in real use: they find the wrong pages, make up answers, run slowly, cost too much, or show private data to the wrong person."]),
  M("The honest part",
    "A basic RAG demo can be built in an afternoon. The rare skill is making RAG correct, measured and safe. That is what this course teaches.",
    src=["A basic RAG demo can be built in an afternoon.","The rare skill is making RAG correct, measured and safe. That is what this course teaches."]),
 ],
 # 4 R is for Retrieve
 [
  M("What RAG means",
    "RAG means Retrieval-Augmented Generation. The idea is simple: do not ask the model to remember your documents. Let it read the right pages first.",
    src=["RAG means Retrieval-Augmented Generation.","do not ask the model to remember your documents. Let it read the right pages first."]),
  M("The whole line, in four moves",
    "Retrieve is the second move: find the right pages in your documents.",
    li=["Question","Find the right pages","Give them to the model","Answer from those pages"],
    ordered=True,
    src=["Question → Find the right pages → Give them to the model → Answer from those pages"]),
  M("Where you build it in this course",
    "Reading your documents comes first. Finding the right pieces starts after that.",
    li=["Read your documents (the lessons from Loading Documents to Vector Store)","Find the right pieces and answer with proof (the lessons from Retrieve and Answer to Reranking)"],
    src=["Read your documents","the lessons from Loading Documents to Vector Store","Find the right pieces and answer with proof","the lessons from Retrieve and Answer to Reranking"]),
 ],
 # 5 A is for Augment
 [
  M("RAG changes only what goes in",
    "A model takes text in and gives text out. RAG only changes the text that goes in.",
    src=["A model takes text in and gives text out. RAG only changes the text that goes in"]),
  M("What the model now receives",
    None,
    li=["Your question","The right pages from your documents"],
    src=["your question, plus the right pages from your documents"]),
  M("Same model, much better answers",
    "Nothing about the model itself is changed. It is the same model with much better answers.",
    src=["It is the same model with much better answers."]),
 ],
 # 6 G is for Generate
 [
  M("An answer you can check",
    "The answer can also point to the page it came from, so you can check it.",
    src=["The answer can also point to the page it came from, so you can check it."]),
  M("What you will build",
    "By the end you have an app that answers questions from your own documents, shows where each answer came from, and keeps working when things go wrong. It grows in six stages.",
    li=["Read your documents","Find the right pieces and answer with proof","Make it better","Measure it","Make it fast and cheap","Handle hard cases and make it safe"],
    ordered=True,
    src=["By the end you have an app that answers questions from your own documents, shows where each answer came from, and keeps working when things go wrong.","It grows in six stages:","Handle hard cases and make it safe"]),
  M("How the lessons work",
    "Each lesson is about 10 to 15 minutes and adds one ability. Your teacher builds each part and explains why it is there. You run it and see it work.",
    src=["Each lesson is about 10 to 15 minutes and adds one ability.","Your teacher builds each part and explains why it is there. You run it and see it work."]),
  M("Who it is for, and what you need",
    None,
    li=["Developers, and anyone with a pile of documents they wish they could ask questions to.","Python 3, a basic laptop, a free key from NVIDIA, and some curiosity.","Python 3 runs on your computer, but nothing heavy: the models run on NVIDIA's servers.","It is not for training or fine-tuning a model from scratch."],
    src=["This course is for developers, and for anyone with a pile of documents they wish they could ask questions to.","You need Python 3, a basic laptop, a free key from NVIDIA, and some curiosity.","Nothing heavy runs on it. The models run on NVIDIA's servers.","It is not for training or fine-tuning a model from scratch."]),
 ],
]
assert len(deep)==len(L['S'])
for s,d in zip(L['S'],deep): s['deep']=d
L.pop('more',None)   # its content now lives inside the steps
json.dump(L,open(p,'w'),indent=1,ensure_ascii=False)
print('ok')
