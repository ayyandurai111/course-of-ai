from lib import *
apply("ai-harness-engineering/lesson-01-introduction",[
 [
  M("A chat that sounds smart","You may have used an AI chat that sounded very smart, but could not do your real task. That is the problem this course starts with.",src=["Have you ever used an AI chat that sounded very smart, but could not actually do your task?"]),
  M("The Downloads example","A developer asks the first assistant to tidy the Downloads folder. It writes a beautiful plan. But it cannot see the folder, so the plan is only words.",src=["The assistant writes a beautiful plan. But it cannot see the folder, so the plan is only words."]),
 ],
 [
  M("The second assistant","The developer gives a second assistant the same model and the same request. This one can open the folder and move files.",src=["Now the developer gives a second assistant the same model and the same request.","This one can open the folder and move files."]),
  M("Too much, too fast","It is fast and very sure of itself. It deletes a folder of tax papers, because nobody told it to stop and ask first.",src=["It is fast and very sure of itself. And it deletes a folder of tax papers, because nobody told it to stop and ask first."]),
  M("Two problems, one model","The model is the same in both cases. The first assistant can do nothing. The second can do too much. Both problems come from what is around the model.",src=["Same model, two different problems. The first can do nothing. The second can do too much."]),
 ],
 [
  M("Model and agent","A model reads text and writes text. An agent is a model that can also act. It can read a file, run a command or call a tool.",src=["A model reads text and writes text.","An agent is a model that can also act"]),
  M("Agents you already see","Many products today are agents.",li=["Coding helpers","Support agents","Research helpers","Assistants that run in the background"],src=["coding helpers, support agents, research helpers, assistants that run in the background"]),
 ],
 [
  M("The harness","Everything built around the model to make acting work is called the harness.",src=["Everything built around the model to make that work is called the harness"]),
  M("The short formula","Agent = model + harness.",src=["Agent = model + harness"]),
  M("Who does what","The model thinks. The harness lets it act, remember, and stay safe. In this course, we build the harness.",src=["The model thinks. The harness lets it act, remember, and stay safe. In this course, we build the harness."]),
 ],
 [
  M("Act, look, act again","The agent acts, looks at the result, and acts again. It keeps going until the job is done.",src=["It does this in a loop until the job is done"]),
  M("What you will build","At the end you have your own agent, for the job you care about. It can run for other people without you watching. It grows in six stages.",li=["The core: the model, the loop and good tools","Connect to other programs with MCP","Control what it knows: context, prompts and memory","Work as a team with helper agents","Make it safe and tested","Make it smarter and ready: skills, hooks, self-checking, streaming and production"],ordered=True,src=["At the end you have your own agent, for the job YOU care about, that can run for other people without you watching.","the model, the loop and good tools","Connect to other programs","context, prompts and memory","helper agents","safety and evaluation","skills, hooks, self-checking, streaming and production"]),
  M("How each lesson works","Every lesson adds one ability to your agent. Your job is to be curious, guess before you run things, and say what you want next. When you finish a lesson, your progress is saved and the next one opens.",src=["Every lesson adds one ability to your agent.","Your job is to be curious, guess before you run things, and say what you want next."]),
 ],
 [
  M("Why the harness matters","Almost everyone can use the same strong models. What separates a toy from a real product is the harness around the model.",src=["Almost everyone can use the same strong models.","What separates a toy from a real product is the harness around the model."]),
  M("The honest part","A basic agent can be built in an afternoon. In real use it may loop forever, pick the wrong tool, forget things, cost too much, or do something it should never do. The rare skill is building an agent that is reliable, safe and tested. That is what this course teaches.",src=["A basic agent can be built in an afternoon.","The rare skill is building an agent that is reliable, safe and tested."]),
  M("Who this course is for","This course is for developers, and for anyone who has a job they wish an AI agent could do for them.",li=["We build your agent together, step by step.","I build each part and explain why it is there. You run it and tell me what you see.","You need Python, a basic laptop, a free key from NVIDIA, and some curiosity.","It is not for training a model from scratch."],src=["This course is for developers, and for anyone who has a job they wish an AI agent could do for them.","We build your agent together, step by step.","It is not for training or fine-tuning a model from scratch."]),
  M("Get ready, then one question","First get your computer ready. You need a folder for your agent and a free NVIDIA key. The key is a secret password, so it lives in a .env file that never leaves your computer. A small script, scripts/check_setup.py, only looks at your computer and costs nothing. Then your teacher asks the one question: what agent do you want to build?",src=["A free API key from NVIDIA.","It is a secret password.","It does not call the model and does not cost anything.","What agent do you want to build?"]),
 ],
])
