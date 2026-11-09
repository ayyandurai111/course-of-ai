# images.py: a search index holds text, so a picture must become text first. A vision model describes it.
import base64
import mimetypes

from rag import config
from rag import llm

PROMPT = """Describe this image so that someone could find it by searching for what it shows.
Write plain sentences. Include every visible word, number, label and the title of any chart. Do not guess."""


def describe_image(path):
    if not config.VISION_MODEL:
        raise SystemExit("VISION_MODEL is empty. Set it to a model that can read pictures from build.nvidia.com.")
    mime = mimetypes.guess_type(str(path))[0] or "image/png"
    b64 = base64.b64encode(open(path, "rb").read()).decode()
    resp = llm.client().chat.completions.create(
        model=config.VISION_MODEL,
        messages=[
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": PROMPT},
                    {"type": "image_url", "image_url": {"url": f"data:{mime};base64,{b64}"}},
                ],
            }
        ],
        temperature=0,
        max_tokens=400,
    )
    return (resp.choices[0].message.content or "").strip()
