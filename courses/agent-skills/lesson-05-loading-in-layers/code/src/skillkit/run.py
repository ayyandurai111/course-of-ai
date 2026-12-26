# run.py  (Lesson 4: do a task, with a skill or without it)
# "Activating" a skill means putting its body in front of the model. Here we do it the simplest way:
# the body goes into the system message.
from skillkit import config, llm

BASE = "You are a helpful assistant."


def run_task(task, skill=None, model=None, client=None):
    client = client or llm.client
    system = BASE
    if skill is not None:
        system += "\n\nFollow these instructions for this task:\n\n" + skill.body
    reply = client.chat.completions.create(
        model=model or config.MODEL, max_tokens=900, temperature=0,
        messages=[{"role": "system", "content": system}, {"role": "user", "content": task}],
    )
    return reply.choices[0].message.content or ""
