"""show_tools.py: print exactly what the model knows about each tool. Run: python scripts/show_tools.py"""
from mylc.tools import TOOLS

for t in TOOLS:
    print(f"name:        {t.name}")
    print(f"description: {' '.join(t.description.split())}")
    print(f"arguments:   {t.args}")
    print()
