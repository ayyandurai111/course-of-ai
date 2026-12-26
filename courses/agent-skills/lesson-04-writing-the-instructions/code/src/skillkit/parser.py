# parser.py  (Lesson 2: read a SKILL.md file)
# A SKILL.md file has two parts: a small block of settings between two "---" lines (the frontmatter),
# and the instructions below it (the body). We read the frontmatter with a tiny parser of our own,
# so you can see exactly how it works. It understands only the few shapes a skill really needs.
from dataclasses import dataclass, field
from pathlib import Path


class ParseError(Exception):
    pass


@dataclass
class Skill:
    folder: Path
    meta: dict          # the frontmatter: {"name": "...", "description": "...", ...}
    body: str           # the instructions
    notes: list = field(default_factory=list)  # small problems found while reading


def _clean(value):
    value = value.strip()
    if value.startswith("[") and value.endswith("]"):  # a list such as [Read, Bash]
        return [_clean(x) for x in value[1:-1].split(",") if x.strip()]
    if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
        value = value[1:-1]
    return value


def parse_frontmatter(lines):
    """Turn the lines between the two '---' markers into a dict.
    Understands:  key: value   |   key: [a, b]  (a list)   |   key: >  (folded text)   |   key: |  (kept lines)   |   key:  with indented sub-keys."""
    meta, i = {}, 0
    while i < len(lines):
        line = lines[i]
        if not line.strip() or line.lstrip().startswith("#"):
            i += 1
            continue
        if line[0] in " \t" or ":" not in line:
            raise ParseError(f"frontmatter line {i + 1} is not 'key: value': {line.strip()!r}")
        key, _, rest = line.partition(":")
        key, rest = key.strip(), rest.strip()
        block = []
        j = i + 1
        while j < len(lines) and (not lines[j].strip() or lines[j][0] in " \t"):
            block.append(lines[j])
            j += 1
        if rest in (">", "|"):
            text = [b.strip() for b in block if b.strip()]
            meta[key] = (" " if rest == ">" else "\n").join(text)
        elif rest == "" and block:
            sub = {}
            for b in block:
                if b.strip() and ":" in b:
                    k, _, v = b.partition(":")
                    sub[k.strip()] = _clean(v)
            meta[key] = sub
        else:
            meta[key] = _clean(rest)
        i = j
    return meta


def parse_text(text):
    """Split a SKILL.md text into (meta, body)."""
    lines = text.lstrip("\ufeff").splitlines()
    if not lines or lines[0].strip() != "---":
        raise ParseError("the file must start with a line that says ---")
    for end in range(1, len(lines)):
        if lines[end].strip() == "---":
            return parse_frontmatter(lines[1:end]), "\n".join(lines[end + 1:]).strip("\n")
    raise ParseError("the frontmatter is not closed: add a second --- line")


def load_skill(folder):
    folder = Path(folder)
    path = folder / "SKILL.md"
    if not path.is_file():
        raise ParseError(f"{folder} has no SKILL.md file (the name must be exactly SKILL.md)")
    meta, body = parse_text(path.read_text(encoding="utf-8"))
    return Skill(folder=folder, meta=meta, body=body)
