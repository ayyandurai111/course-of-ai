# discovery.py  (Lesson 6: let the code look tools up, instead of loading every tool into the prompt)
# Two helper functions go into the sandbox next to the real tools:
#   search_tools("stock")     -> a short list of {name, summary}
#   describe_tool("get_stock") -> the full manual entry of ONE tool
from codemode import registry as registry_module
from codemode import tools, tools_more


def full_registry():
    """All fourteen tools."""
    reg = registry_module.Registry(registry_module.from_function(f) for f in tools.FUNCTIONS.values())
    for fn in tools_more.EXTRA_FUNCTIONS:
        reg.add(registry_module.from_function(fn))
    return reg


def _summary(tool):
    return tool.description.split(". ")[0].rstrip(".")


def add_discovery(reg):
    """Return a NEW registry: the same tools plus search_tools and describe_tool."""
    out = registry_module.Registry(reg.tools.values())

    def search_tools(query: str) -> list:
        """Find tools by a word in their name or description. Returns up to 8 items: {name, summary}."""
        q = query.lower()
        found = [t for t in reg.tools.values() if q in t.name.lower() or q in t.description.lower()]
        return [{"name": t.name, "summary": _summary(t)} for t in found[:8]]

    def describe_tool(name: str) -> str:
        """The full manual entry of one tool: its signature and what it returns."""
        if name not in reg.tools:
            raise ValueError(f"No tool named {name}. Use search_tools to find the right name.")
        return reg.tools[name].stub()

    out.add(registry_module.from_function(search_tools))
    out.add(registry_module.from_function(describe_tool))
    return out


HELPERS = ("search_tools", "describe_tool")


def lean_manual(reg):
    """The short manual for discovery mode: how many tools exist, their names, and the two lookup helpers."""
    shop_tools = [n for n in reg.tools if n not in HELPERS]
    return (
        f"There are {len(shop_tools)} shop functions: {', '.join(shop_tools)}.\n"
        "You do not know their arguments yet. First call search_tools(query) or describe_tool(name) in your code, and print the result.\n\n"
        + "\n".join(reg.tools[n].stub() for n in HELPERS)
    )
