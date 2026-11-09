# skills.py: look after your skills.
#   python scripts/skills.py check            look for mistakes in every skill
#   python scripts/skills.py status           which skills are approved
#   python scripts/skills.py approve NAME     read a skill, then approve it (you type y)
import sys

from minihar.skills import loader

sys.exit(loader.main(sys.argv))
