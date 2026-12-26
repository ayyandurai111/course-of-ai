# capabilities.py  (Lesson 7: what can THIS agent do?)
# Two agents can load the same skill and still differ in what they are able to do.
# We describe an agent by three yes/no questions, and use them to predict what will happen to a skill.
from dataclasses import dataclass


@dataclass
class Capabilities:
    read_files: bool = True    # can it open files inside a skill (references/, assets/)?
    run_scripts: bool = True   # can it run the programs in scripts/?
    mcp: bool = False          # is an MCP server connected?


def tools_for(all_tools, caps):
    """Give the model only the tools this agent can really do."""
    gone = set()
    if not caps.read_files:
        gone.add("read_resource")
    if not caps.run_scripts:
        gone.add("run_script")
    return [t for t in all_tools if t["function"]["name"] not in gone]
