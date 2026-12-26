# Rewrites or drops sections that only repeated the step's lede sentence.
import json
from lib import *
def fix(n,step,head,new=None):
    import glob
    f=glob.glob(R+'langchain/lesson-%02d-*/visual.json'%n)[0]
    L=json.load(open(f));d=L['S'][step]['deep']
    i=[x['h'] for x in d].index(head)
    if new is None:
        if len(d)<=2: print('KEPT (only two sections)',n,step,head);return
        d.pop(i)
    else: d[i]=new
    json.dump(L,open(f,'w'),indent=1,ensure_ascii=False)
fix(3,0,'What a tool is',M('The decorator','Turn a function into a tool with @tool, imported from langchain.tools. You can give another name or a description inside the decorator.',src=['LangChain turns a function into a tool with the decorator `@tool`']))
fix(3,3,'What goes back',M('Match each result','Each ToolMessage carries the tool_call_id of its request, so the model knows which answer belongs to which question.',src=['The id tells the model which request this answers']))
fix(3,4,'It can become a loop')
fix(4,5,'How it gets stuck',M('Set the limit','Pass recursion_limit in the config, which is the second argument of the call. Your setting lives in config.py as RECURSION_LIMIT.',src=['You set a limit with a second argument, the config']))
fix(5,1,'Field descriptions',M('The class docstring','Field descriptions guide single values. The docstring of the class describes the whole object.',src=['The class docstring describes the whole object']))
fix(6,0,'What state is',M('The fix','Short-term memory keeps the messages of a conversation, so the next call continues from them.',src=['the next call continues from them']))
fix(6,3,'For real products',M('Change one line','The checkpointer is the only thing you swap for a database. The LangGraph documentation lists several.',src=['and the LangGraph documentation lists several','You change only that one line']))
fix(7,0,'Memory that belongs to her',M('What a store is for','Long-term memory keeps facts about a person, not about one chat. The store is the place for them.',src=['Long-term memory lives in a **store**']))
fix(8,3,'Why it breaks')
fix(9,1,'Compare ranks')
fix(9,3,'MMR picks variety',M('The call','Use max_marginal_relevance_search on the store, with k, fetch_k and lambda_mult.',src=['In LangChain it is `store.max_marginal_relevance_search']))
fix(10,0,'Chain or agent',M('Where a chain falls short','A chain searches even for hello, and it cannot search a second time when the first result misses.',src=['But it searches even for']))
fix(10,0,'Search as a tool',M('The trade-off','A chain is cheap and predictable. An agent costs more model calls but copes with harder questions. The LangChain RAG tutorial shows both.',src=['The LangChain RAG tutorial shows both forms']))
fix(10,1,'Two return values',M('What each part holds','Here the content is the passages with their source file names. The artifact is the raw chunks.',src=['Here the content is the passages with their source file names']))
fix(11,0,'What they get and give',M('Hooks sit on the loop','The loop calls the model, runs tools and repeats. Middleware has hooks at each point of it.',src=['Middleware has hooks at each point of that loop']))
fix(11,1,'Two wrap hooks',M('The tool request','In wrap_tool_call, request.tool_call is a dictionary with name, args and id, so you can see which tool is asked for.',src=['is the model\'s request']))
fix(11,2,'What a wrap can do')
fix(12,0,'Everything goes again',M('What is sent','The system prompt, every message and every long file go to the model on each new question.',src=['the system prompt, every message, every long file']))
fix(12,3,'What is lost',M('Gist only','Do not rely on a summary for an exact word or number.',src=['It keeps the gist, not the exact words or numbers']))
fix(12,3,'Keep vital facts safe')
fix(13,1,'Two requirements',M('Seen before','The checkpointer and thread id are the same two things you used for short-term memory.',src=['The same two things you used for short-term memory']))
fix(14,1,'Four strategies')
fix(15,1,'Fallback',M('Model names','Give the models as strings or as model objects. The first is the main one, followed by the backups.',src=['The models can be strings like']))
fix(16,2,'Same tools as before')
fix(16,3,'What beta means',M('The older package','Older tutorials use langchain-mcp-adapters with MultiServerMCPClient. The LangChain docs have a guide for moving from it.',src=['The LangChain docs have a guide for moving from it']))
fix(17,1,'Isolated context',M('Calls wait','Calls are synchronous by default, so the supervisor waits for each subagent.',src=['The supervisor waits for each subagent']))
fix(18,0,'A job, not a question',M('Where a plain agent struggles','It can lose track, forget a part or fill its context with raw search results.',src=['A normal agent can lose track, forget a part']))
fix(18,3,'Safe by default')
fix(19,1,'What a node does')
fix(20,0,'A silent screen',M('What streaming shows','The answer appears word by word, and progress appears while a tool works.',src=['the answer appears word by word']))
fix(21,1,'Two scores',M('An example','For the tent window, the answer must contain 60.',src=['for the tent window']))
fix(21,2,'Better than before')
fix(23,0,'Safety rules',M('Why a checklist','Things go wrong: a key leaks, a bill explodes, a service is down, a user is tricked or a library changes.',src=['a key leaks, a bill explodes']))
fix(23,1,'Reliability',M('Have a fallback','Keep a fallback model ready, as in the Fault Tolerance lesson.',src=['Have a fallback model']))
