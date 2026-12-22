"""Read a bounded selection of untrusted GitHub source without checking out the PR."""

import base64
import json
import posixpath
import re
from pathlib import PurePosixPath
from urllib.parse import quote

import services
from board import Data
from pana_trick import Fail

UNAVAILABLE = (Fail, OSError, ValueError, KeyError, TypeError, AttributeError)
MAX_SOURCE = 192_000
MAX_DIFF = 6
MAX_RELATED = 12
MAX_EXCERPT = 8000
MAX_PATHS = 24000
MAX_CONTEXT = 120_000

PRIVATE = re.compile(
    r"(?:^|[/._-])(?:env|secrets?|credentials?|passwords?|private[_-]?keys?|"
    r"npmrc|pypirc|netrc|keystore|id_rsa|id_ed25519|pem|key|p12|pfx|jks)(?:$|[/._-])",
    re.I,
)
SECRET = re.compile(
    r"""-----BEGIN [^\n]*PRIVATE KEY-----|gh[pousr]_[\w]{20,}|github_pat_|AKIA[A-Z0-9]{16}|"""
    r"""(?:password|secret|api[_-]?key|token)['"]?\s*[:=]\s*['"][^'"]+['"]""",
    re.I,
)


def sensitive(path: str) -> bool:
    return bool(PRIVATE.search(path)) or any(part in {"", ".", ".."} for part in path.split("/"))


def tree(root: str, sha: str, limits: set[str]) -> set[str]:
    try:
        reply = services.github(f"{root}/git/trees/{sha}?recursive=1")
        if reply.get("truncated"):
            limits.add("GitHub truncated the repository tree.")
        paths = set()
        for entry in reply["tree"]:
            name = entry["path"]
            if entry["type"] != "blob":
                continue
            if entry.get("mode") not in {"100644", "100755"}:
                limits.add("Links and other non-regular files were skipped.")
                continue
            if sensitive(name) or entry.get("size", 0) > MAX_SOURCE:
                limits.add("Sensitive paths and oversized files are excluded.")
                continue
            paths.add(name)
        return paths
    except UNAVAILABLE:
        limits.add("Repository tree unavailable for one or both revisions.")
        return set()


def read(root: str, sha: str, path: str, limits: set[str]) -> str | None:
    try:
        data = services.github(f"{root}/contents/{quote(path)}?ref={sha}")
        if data["encoding"] == "base64":
            text = base64.b64decode(data["content"]).decode()
            if "\0" not in text and not SECRET.search(text):
                return text
            limits.add("Skipped binary or potentially sensitive source.")
            return None
    except UNAVAILABLE:
        pass
    limits.add("Some source files could not be read.")
    return None


PY_IMPORT = re.compile(r"^[ \t]*(?:from +([.\w]+) +)?import +([.\w]+)", re.M)
JS_IMPORT = re.compile(r"""\b(?:from|import|require)\s*(?:\(\s*)?['"]([.][^'"\n]+)['"]""")
JS = (".js", ".jsx", ".ts", ".tsx", ".svelte", ".vue", ".mjs", ".cjs")


def imports(name: str, text: str, paths: set[str]) -> list[str]:
    """Infer possible local edges. Never load repository modules."""
    folder = posixpath.dirname(name)
    found = set()
    if name.endswith(JS):
        for specifier in JS_IMPORT.findall(text):
            stem = posixpath.normpath(posixpath.join(folder, specifier))
            if stem in paths:
                found.add(stem)
                continue
            stem = stem.removesuffix(".js")
            for ext in JS:
                for target in (stem + ext, stem + "/index" + ext):
                    if target in paths:
                        found.add(target)
        return sorted(found - {name})
    if not name.endswith(".py"):
        return []
    for package, symbol in PY_IMPORT.findall(text):
        module = package or symbol
        prefix = module.lstrip(".")
        dots = len(module) - len(prefix)
        roots = [posixpath.join(folder, "../" * (dots - 1))] if dots else ["", "src", folder]
        for root in roots:
            path = posixpath.join(root, prefix.replace(".", "/"))
            for stem in (path, posixpath.join(path, symbol)):
                for suffix in (".py", "/__init__.py"):
                    target = posixpath.normpath(stem + suffix)
                    if target in paths:
                        found.add(target)
    return sorted(found - {name})


CODE = (".py", *JS, ".go", ".rs", ".java", ".rb", ".php", ".cs", ".kt", ".swift", ".c", ".cpp")
MANIFESTS = {"package.json", "pyproject.toml", "go.mod", "Cargo.toml", "requirements.txt"}


def related(paths: set[str], diff: Data, direct: set[str]) -> list[str]:
    stems = {PurePosixPath(name).stem for name in diff}
    folders = {posixpath.dirname(name) for name in diff}

    def rank(name: str) -> tuple[bool, bool, bool, bool, str]:
        match = any(word in stems for word in re.split(r"[._-]", PurePosixPath(name).name))
        return (
            name not in direct,
            not match,
            name not in MANIFESTS,
            posixpath.dirname(name) not in folders,
            name,
        )

    return sorted(
        (name for name in paths - diff.keys() if name in MANIFESTS or name.endswith(CODE)),
        key=rank,
    )


def excerpt(text: str, patch: str, revision: str, limits: set[str]) -> str:
    if len(text) <= MAX_EXCERPT:
        return text
    limits.add("Long sources are excerpted around the first changed hunk or file start.")
    hunk = re.search(r"^@@ -(\d+)(?:,\d+)? \+(\d+)", patch, re.M)
    line = int(hunk[1 if revision == "base" else 2]) if hunk else 1
    offset = len("".join(text.splitlines(keepends=True)[: max(0, line - 1)]))
    start = min(max(0, offset - MAX_EXCERPT // 2), len(text) - MAX_EXCERPT)
    return text[start : start + MAX_EXCERPT]


def collect(root: str, pr: Data, diff: Data, *, excluded: set[str] | None = None) -> Data:
    limits: set[str] = set()
    files: Data = {}
    edges: Data = {}
    head, base = pr["head"]["sha"], pr["base"]["sha"]
    paths = tree(root, head, limits) - (excluded or set())
    previous = tree(root, base, limits) - (excluded or set())
    if len(diff) > MAX_DIFF:
        limits.add("Only the first changed files have surrounding source.")
    for name, change in list(diff.items())[:MAX_DIFF]:
        old = change.get("from") or name
        if sensitive(old) or sensitive(name):
            limits.add("Sensitive paths and oversized files are excluded.")
            continue
        if name in paths and (text := read(root, head, name, limits)) is not None:
            files[name] = {"head": text}
            edges[name] = imports(name, text, paths)
        if old in previous and (text := read(root, base, old, limits)) is not None:
            files.setdefault(name, {})["base"] = text
    direct = {target for targets in edges.values() for target in targets}
    candidates = related(paths, diff, direct) if files else []
    if len(candidates) > MAX_RELATED:
        limits.add("Only a sample of potential callers and tests was searched.")
    for name in candidates[:MAX_RELATED]:
        text = read(root, head, name, limits)
        if text is None:
            continue
        targets = imports(name, text, paths)
        if (
            name in direct
            or diff.keys() & targets
            or name in MANIFESTS
            or re.search(r"test|spec", name)
        ):
            files[name] = {"head": text}
            edges[name] = targets

    return compact(paths, diff, files, edges, limits)


def compact(paths: set[str], diff: Data, files: Data, edges: Data, limits: set[str]) -> Data:
    result: Data = {
        "paths": [],
        "files": {},
        "dependencies": {},
        "method": "Possible local Python and JavaScript/TypeScript imports at head.",
    }
    remaining = MAX_PATHS
    for name in sorted(paths, key=lambda p: (p not in files, p.count("/"), p)):
        remaining -= len(json.dumps(name)) + 2
        if remaining < 0:
            limits.add("Path list shortened to fit the review.")
            break
        result["paths"].append(name)
    for name, versions in files.items():
        patch = diff.get(name, {}).get("patch", "")
        result["files"][name] = {
            ref: excerpt(source, patch, ref, limits) for ref, source in versions.items()
        }
        if name in edges:
            result["dependencies"][name] = edges[name]
        if len(json.dumps(result)) > MAX_CONTEXT - 1000:
            del result["files"][name]
            result["dependencies"].pop(name, None)
            limits.add("Some source and dependency context exceeded the review budget.")
    result["limitations"] = sorted(limits)
    return result
