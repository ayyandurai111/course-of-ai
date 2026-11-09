# chat.py: a chat where follow-up questions work ("And for shoes?").
from rag.retrieval import query
from rag import pipeline

history = []
print("Ask about your documents. Empty line to quit.")
while True:
    question = input("\nyou> ").strip()
    if not question:
        break
    standalone = query.standalone_question(question, history)
    if standalone != question:
        print(f"   (searching for: {standalone})")
    result = pipeline.answer(standalone)
    print(result["answer"])
    history.append((question, result["answer"]))
