# show_levels.py: how much text sits at each level of every skill? No model call.
# (Sizes are estimates: about 4 characters per token.)
from skillkit import catalog

skills, _ = catalog.discover()
print(f"{'skill':16s} {'level 1 (always)':>18s} {'level 2 (body)':>16s} {'level 3 (files)':>16s}")
for s in skills:
    l1 = len(s.meta["name"]) + len(s.meta["description"])
    l2 = len(s.body)
    l3 = sum(len(p.read_text(encoding="utf-8")) for p in s.folder.rglob("*") if p.is_file() and p.name != "SKILL.md" and p.suffix in (".md", ".py", ".txt", ".csv"))
    print(f"{s.meta['name']:16s} {l1 // 4:>14d} tk {l2 // 4:>12d} tk {l3 // 4:>12d} tk")
