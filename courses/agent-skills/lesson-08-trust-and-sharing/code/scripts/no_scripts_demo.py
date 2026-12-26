# no_scripts_demo.py: the same job, in an agent that CANNOT run scripts, with two versions of the skill.
# The expenses are pasted as text, because the agent cannot run the script that reads the file.
# Makes real model calls. The right overall total is 473.50.
from skillkit import catalog, config
from skillkit.capabilities import Capabilities
from skillkit.loader import SkillLibrary
from skillkit.skill_agent import run_agent

csv_text = (config.ROOT / "samples" / "expenses.csv").read_text(encoding="utf-8")
goal = "Make an expense report from these expenses:\n\n" + csv_text
caps = Capabilities(run_scripts=False)

for label, folders in (
    ("strict version (no fallback)", [config.ROOT / "examples" / "portability"]),
    ("real version (has a fallback)", [config.SKILLS_DIR]),
):
    skills, _ = catalog.discover(*folders)
    skills = [s for s in skills if s.meta["name"].startswith("expense")]
    trace = []
    answer = run_agent(goal, SkillLibrary(skills), capabilities=caps, trace=trace, verbose=False)
    print(f"\n===== {label} =====\n{answer}\n\nContains 473.50: {'473.50' in answer}")
