# show_manual.py: print the manual the model reads, made from the registry. No model call.
from codemode import registry

reg = registry.shop_registry()
print(reg.manual())
print("\nThe same tools in the normal tool-calling format take", len(str(reg.openai_tools())), "characters;")
print("the manual above takes", len(reg.manual()), "characters.")
