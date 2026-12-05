"""chain_demo.py: the older 'prompt | model | parser' style, so you can read it in tutorials.
This course builds agents with create_agent instead. Run: python scripts/chain_demo.py"""
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate

from mylc.models import get_model

# A prompt template: the {topic} in braces is filled in when you call the chain.
prompt = ChatPromptTemplate.from_messages(
    [
        ("system", "You explain things in one short sentence."),
        ("human", "Explain this: {topic}"),
    ]
)

# The pipe | connects steps: prompt -> model -> parser. The parser turns the AIMessage into plain text.
chain = prompt | get_model() | StrOutputParser()

print(chain.invoke({"topic": "a chat model"}))  # a chain has the same methods as a model

for answer in chain.batch([{"topic": "a message"}, {"topic": "a prompt template"}]):
    print("-", answer)
