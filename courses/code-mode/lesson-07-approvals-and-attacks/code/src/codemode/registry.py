# registry.py  (Lesson 5: write each tool ONCE)
# A Tool knows its name, what it does and what it needs. From that one description we make
# (a) the schema for normal tool calling and (b) the short "manual" the model reads in Code Mode.
import inspect
from dataclasses import dataclass, field
from typing import Callable

JSON_TYPES = {int: "integer", str: "string", float: "number", bool: "boolean"}
PY_TYPES = {"integer": "int", "string": "str", "number": "float", "boolean": "bool"}


@dataclass
class Tool:
    name: str
    description: str
    params: dict                  # {"page": {"type": "integer", "default": 1}, ...} in call order
    required: list
    fn: Callable
    returns: str = "dict"         # shown in the manual, for example "dict" or "list"
    risk: str = "read"            # "read" tools only look. "write" tools change things (Lesson 7)
    extra: dict = field(default_factory=dict)

    def openai_schema(self):
        """The shape normal tool calling wants."""
        props = {k: {kk: vv for kk, vv in v.items() if kk != "default"} for k, v in self.params.items()}
        return {
            "type": "function",
            "function": {
                "name": self.name,
                "description": self.description,
                "parameters": {"type": "object", "properties": props, "required": self.required},
            },
        }

    def stub(self):
        """The manual entry for Code Mode: a function signature and a one-line explanation."""
        parts = []
        for name, spec in self.params.items():
            text = f"{name}: {PY_TYPES.get(spec.get('type'), 'object')}"
            if "default" in spec:
                text += f" = {spec['default']!r}"
            parts.append(text)
        return f'def {self.name}({", ".join(parts)}) -> {self.returns}:\n    """{self.description}"""'


def from_function(fn, risk="read"):
    """Build a Tool by reading a plain Python function: its name, type hints, defaults and docstring."""
    sig = inspect.signature(fn)
    params, required = {}, []
    for name, p in sig.parameters.items():
        spec = {"type": JSON_TYPES.get(p.annotation, "string")}
        if p.default is inspect.Parameter.empty:
            required.append(name)
        else:
            spec["default"] = p.default
        params[name] = spec
    returns = getattr(sig.return_annotation, "__name__", "dict")
    doc = " ".join((fn.__doc__ or "").split())
    return Tool(fn.__name__, doc, params, required, fn, returns=returns, risk=risk)


class Registry:
    def __init__(self, tools=()):
        self.tools = {}
        for t in tools:
            self.add(t)

    def add(self, tool):
        if tool.name in self.tools:
            raise ValueError(f"two tools are named {tool.name}")
        self.tools[tool.name] = tool

    def functions(self):
        """name -> function, the shape the sandbox wants."""
        return {name: t.fn for name, t in self.tools.items()}

    def openai_tools(self):
        return [t.openai_schema() for t in self.tools.values()]

    def manual(self):
        return "\n".join(t.stub() for t in self.tools.values())


def shop_registry():
    from codemode import tools
    return Registry(from_function(fn) for fn in tools.FUNCTIONS.values())
