# trigger.py  (Lesson 3: would the model pick this skill?)
# We show the model ONLY the catalog and a user request, and ask which skill it would load.
# That is exactly the decision a real agent makes, so it is a good test of a description.
from skillkit import config, llm
from skillkit.catalog import catalog_text

INSTRUCTIONS = (
    "You help an assistant decide which skill to load. Below is a list of skills. Each has a name and a description. "
    "Read the user's request. If one skill clearly fits, answer with ONLY that skill's name. "
    "If no skill fits, answer with ONLY the word none."
)


def parse_choice(text, skills):
    """Turn the model's answer into a skill name, or None. Extra words, capitals and dots are forgiven."""
    names = {s.meta["name"] for s in skills}
    cleaned = (text or "").strip().strip("`'\".<>").lower().split()
    for word in cleaned[:3]:
        word = word.strip("`'\".,<>")
        if word in names:
            return word
    return None


def choose_skill(request, skills, model=None, client=None):
    client = client or llm.client
    reply = client.chat.completions.create(
        model=model or config.MODEL, max_tokens=30, temperature=0,
        messages=[
            {"role": "system", "content": INSTRUCTIONS + "\n\n" + catalog_text(skills)},
            {"role": "user", "content": request},
        ],
    )
    return parse_choice(reply.choices[0].message.content, skills)
