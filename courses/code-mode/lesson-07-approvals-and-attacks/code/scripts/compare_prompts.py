# compare_prompts.py: how big is the prompt BEFORE any work starts? Three versions, one cheap call each.
# The numbers come from the model service. The question is the same, so only the tools differ.
from codemode import config, discovery, llm
from codemode.code_mode import CODE_TOOL, build_system

QUESTION = "Say hello. Do not use any tool."
reg = discovery.full_registry()


def prompt_size(system=None, tools=None):
    messages = ([{"role": "system", "content": system}] if system else []) + [{"role": "user", "content": QUESTION}]
    kwargs = {"tools": tools} if tools else {}
    reply = llm.client.chat.completions.create(
        model=config.MODEL, max_tokens=20, extra_body=config.NO_THINKING, messages=messages, **kwargs
    )
    return reply.usage.prompt_tokens


print(f"The shop has {len(reg.tools)} tools.\n")
base = prompt_size()
direct = prompt_size(tools=reg.openai_tools())
full = prompt_size(system=build_system(reg), tools=[CODE_TOOL])
lean = prompt_size(system=build_system(discovery.add_discovery(reg), lean=True), tools=[CODE_TOOL])

print(f"no tools at all:                  {base} tokens")
print(f"direct, all {len(reg.tools)} tools as schemas:     {direct} tokens  (+{direct - base})")
print(f"Code Mode, full manual:           {full} tokens  (+{full - base})")
print(f"Code Mode, lean + tool discovery: {lean} tokens  (+{lean - base})")
