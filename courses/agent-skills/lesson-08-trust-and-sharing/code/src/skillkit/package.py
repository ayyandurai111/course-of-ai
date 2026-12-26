# package.py  (Lesson 8: share a skill so the receiver can check it was not changed)
# A package is a zip of the skill folder plus MANIFEST.sha256: one line per file, "<hash>  <path>".
# A hash is a fingerprint of a file. Change one letter and the fingerprint changes.
# A manifest proves the files were not changed AFTER packaging. It does not prove the skill is safe, or who made it.
import hashlib
import zipfile
from pathlib import Path, PurePosixPath

MANIFEST = "MANIFEST.sha256"


def _hash(data):
    return hashlib.sha256(data).hexdigest()


def pack(folder, out_zip):
    folder = Path(folder)
    files = sorted(p for p in folder.rglob("*") if p.is_file() and "__pycache__" not in p.parts)
    lines = []
    with zipfile.ZipFile(out_zip, "w", zipfile.ZIP_DEFLATED) as z:
        for p in files:
            rel = f"{folder.name}/{p.relative_to(folder).as_posix()}"
            data = p.read_bytes()
            lines.append(f"{_hash(data)}  {rel}")
            z.writestr(rel, data)
        z.writestr(MANIFEST, "\n".join(lines) + "\n")
    return len(files)


def _safe_name(name):
    pure = PurePosixPath(name)
    return not pure.is_absolute() and ".." not in pure.parts and "\\" not in name


def verify(zip_path):
    """Return a list of problems. An empty list means every file matches the manifest."""
    problems = []
    with zipfile.ZipFile(zip_path) as z:
        names = [n for n in z.namelist() if not n.endswith("/")]
        for n in names:
            if not _safe_name(n):
                problems.append(f"unsafe path in the zip: {n}")
        if MANIFEST not in names:
            return problems + [f"no {MANIFEST} in the package"]
        listed = {}
        for line in z.read(MANIFEST).decode("utf-8").splitlines():
            if line.strip():
                digest, _, path = line.partition("  ")
                listed[path] = digest
        for path, digest in listed.items():
            if path not in names:
                problems.append(f"missing file: {path}")
            elif _hash(z.read(path)) != digest:
                problems.append(f"changed file: {path}")
        for n in names:
            if n != MANIFEST and n not in listed:
                problems.append(f"extra file that is not in the manifest: {n}")
    return problems


def unpack(zip_path, target_dir):
    """Unpack only if verify() finds no problems. Returns the folder of the skill."""
    problems = verify(zip_path)
    if problems:
        raise ValueError("refusing to unpack: " + "; ".join(problems))
    target = Path(target_dir)
    with zipfile.ZipFile(zip_path) as z:
        for n in z.namelist():
            if n != MANIFEST and not n.endswith("/"):
                dest = target / n
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(z.read(n))
    return target
