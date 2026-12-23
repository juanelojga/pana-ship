"""Validate source edits and a new regression test before submitting a fix."""

import base64
import re
from pathlib import PurePosixPath
from typing import Any

from board import Data
from pana_trick import Fail
from repository_context import SECRET, sensitive

EDIT_LIMIT = 4
MAX_EDITS = 20
MAX_NOTE = 600
FIX_TASK = """Prepare one commit fixing all supported defects in the supplied files.
Group duplicate reports. Check each against the source. If a finding is speculative or
needs unavailable files, still fix the concrete ones. Only edit files in files.
Return JSON {"edits":[{"path":"exact file path","before":"unique original substring",
"after":"replacement"}],"test_path":"new test file path","test":"full regression test source"}.
Use up to 20 short, non-overlapping edits across up to 4 files. Multiple edits per file
are allowed. Copy before verbatim from the original including indentation.
Exercise the real behavior using the project's runner and imports in the example test
diffs, which are read-only. For JS/TS use __tests__/ship_<name>.test.jsx next to an
edited file (or js, ts, tsx). For Python, put test_ship_<name>.py in the closest
test/ or tests/ package shown by example_test_diffs. Match its imports and fixtures.
Do not copy masked settings, credentials or literal tokens. Mock external services.
For other languages use tests/test_ship_<name> with the matching extension.
Use letters, digits and underscores in <name>. No commands or placeholders.
If a Django change needs a pending flag on an existing direct models.Model in models.py
and the failure report explicitly asks for it, use exactly this field expression on
one line: models.BooleanField(default=False, db_index=True). Ship generates its new
AddField migration. Do not edit migration files or introduce other schema changes.
Return {} only if no safe tested change can be proposed. If validation_error is given,
produce a fresh, corrected proposal from the original files."""
MUTATION = """mutation ShipFix($input:CreateCommitOnBranchInput!) {
  createCommitOnBranch(input:$input){commit{oid}}
}"""


WEB = (".js", ".jsx", ".ts", ".tsx", ".vue", ".svelte")


def is_test(path: str) -> bool:
    return bool(re.search(r"(^|/)((tests?|__tests__)/|test_)|\.(test|spec)\.", path))


def editable(path: str) -> bool:
    return (
        bool(
            re.fullmatch(
                r"(?:[\w-]+/)*[\w.-]+\.(py|js|ts|tsx|jsx|svelte|go|rs|java|rb|php|vue|cs|kt|swift)",
                path,
            )
        )
        and not is_test(path)
        and not re.search(r"(^|/)(scripts|vendor|gui|node_modules)/", path)
        and not sensitive(path)
        and not re.search(r"(^|/)(conftest\.|setup\.|pana_trick\.)", path)
    )


def python_test_path(path: str, sources: set[str], examples: set[str]) -> str:
    """Find an existing test package beside the edited module or its enclosing package."""
    if not re.fullmatch(r"(?:[\w-]+/)*test_[a-zA-Z0-9_]+\.py", path):
        raise Fail("Use a Python test file named test_ship_<name>.py.")
    proposed = PurePosixPath(path)
    available = {
        PurePosixPath(name).parent
        for name in examples
        if re.fullmatch(r"(?:[\w-]+/)*tests?/test_[\w-]+\.py", name)
    }
    local = {
        directory
        for source in sources
        if source.endswith(".py")
        for directory in available
        if directory.parent in PurePosixPath(source).parents
    }
    root = PurePosixPath("tests")
    folder = proposed.parent
    if folder not in (root, PurePosixPath(".")) and folder not in local:
        raise Fail("Use the test package shown in the examples or tests/test_ship_<name>.py.")
    folder = min(local, key=lambda p: (-len(p.parts), p != folder, str(p)), default=root)
    name = proposed.name.removeprefix("test_").removeprefix("ship_")
    return str(folder / ("test_ship_" + name))


def test_location(path: str, sources: set[str]) -> bool:
    suffix = PurePosixPath(path).suffix
    matching = {p for p in sources if p.endswith(WEB if suffix in WEB else suffix)}
    if not matching:
        return False
    if re.fullmatch(
        r"tests/test_ship_[a-zA-Z0-9_]+\.(py|jsx?|tsx?|go|rs|java|rb|php|cs|kt|swift)", path
    ):
        return True
    return any(
        re.fullmatch(
            re.escape(str(PurePosixPath(source).parent / "__tests__"))
            + r"/ship_[a-zA-Z0-9_]+\.test\.(jsx?|tsx?)",
            path,
        )
        for source in matching
    )


NOTES_TASK = """Correct factual discrepancies in PR notes against the supplied code and test
changes. Return JSON {"notes":[{"path":"exact path in files","anchor":"short unique exact
substring of a line","note":"one plain-text paragraph"}]}. Only annotate the listed files.
A note is inserted after the whole line containing its anchor. Choose the last line of
the affected paragraph or list item. Address all outdated statements in all supplied files.
Keep original QA observations and results historical. Make clear what described an earlier
revision and what changed in the current code. When an issue is resolved by the current
implementation, identify the specific guard and relevant regression test. Never claim tests
were run, invent results, or include commands, links, HTML or secrets. Use the document's
language. At most 20 notes of 600 characters each, one per anchored line, across four files.
If validation_error is given, correct the notes against the original files.
Return {} if no concrete discrepancy can be corrected."""


def documentation(path: str) -> bool:
    return bool(
        re.fullmatch(r"(?:docs|\.issues)/(?:[\w-]+/)*[\w.-]+\.(?:md|markdown|txt)", path, re.I)
        and not sensitive(path)
        and not re.search(
            r"(?i)(?:^|/)(?:agents|claude|skill|instructions|requirements[^/]*|"
            r"constraints[^/]*|copilot-instructions)\.",
            path,
        )
    )


def annotations(proposal: Data, originals: dict[str, str]) -> list[dict[str, str]]:
    notes = proposal.get("notes")
    if not isinstance(notes, list) or not 1 <= len(notes) <= MAX_EDITS:
        raise Fail("Provide up to 20 anchored corrections for the affected documentation.")
    edits = []
    for item in notes:
        if not isinstance(item, dict) or not all(
            isinstance(item.get(k), str) for k in ("path", "anchor", "note")
        ):
            raise Fail("Each correction needs a path, anchor and note.")
        path, anchor, note = item["path"], item["anchor"], item["note"].strip()
        if not documentation(path) or path not in originals:
            raise Fail("Only annotate the supplied documentation.")
        text = originals[path]
        lines = [line for line in text.splitlines() if anchor in line]
        if not anchor.strip() or len(lines) != 1:
            raise Fail("Use an exact substring identifying one line in the original.")
        prefix = text[: text.index(lines[0])]
        if prefix.count("```") % 2 or (text.startswith("---") and "\n---" not in prefix):
            raise Fail("Choose a prose line outside code blocks and front matter.")
        if (
            not note
            or len(note) > MAX_NOTE
            or note in text
            or len(note.splitlines()) != 1
            or re.search(r"<|>|https?://|\]\(|```", note)
        ):
            raise Fail("Use a short plain-text correction without links, commands or markup.")
        newline = "\r\n" if "\r\n" in text else "\n"
        line = lines[0]
        edits.append({"path": path, "before": line, "after": line + newline * 2 + note + newline})
    return encode_files(apply_edits(edits, originals, documents=True))


def apply_edits(
    edits: list[Data], originals: dict[str, str], *, documents: bool = False
) -> dict[str, str]:
    spans: dict[str, list[tuple[int, int, str]]] = {}
    for edit in edits:
        if not isinstance(edit, dict) or not all(
            isinstance(edit.get(k), str) for k in ("path", "before", "after")
        ):
            raise Fail("Each edit needs a path, before and after string.")
        path, before, after = edit["path"], edit["before"], edit["after"]
        if path not in originals or not (documentation(path) if documents else editable(path)):
            raise Fail("Only edit the listed source files.")
        start = originals[path].find(before)
        if (
            not before.strip()
            or start < 0
            or originals[path].find(before, start + 1) >= 0
            or before == after
        ):
            raise Fail("Each before must occur exactly once in the original and differ from after.")
        spans.setdefault(path, []).append((start, start + len(before), after))
    if len(spans) > EDIT_LIMIT:
        raise Fail("Edit at most four files.")
    files = {}
    for path, changes in spans.items():
        text = originals[path]
        boundary = len(text)
        for start, end, after in sorted(changes, reverse=True):
            if end > boundary:
                raise Fail("Edits must not overlap.")
            text = text[:start] + after + text[end:]
            boundary = start
        if not text.strip() or text == originals[path]:
            raise Fail("Provide a nonempty change to each edited file.")
        files[path] = text
    return files


def additions(
    proposal: Data, originals: dict[str, str], examples: set[str]
) -> list[dict[str, str]]:
    edits = proposal.get("edits")
    test_path = proposal.get("test_path")
    test = proposal.get("test")
    if not isinstance(edits, list) or not 1 <= len(edits) <= MAX_EDITS:
        raise Fail("Provide 1 to 20 edits and a regression test for a concrete finding.")
    sources = apply_edits(edits, originals)
    if (
        isinstance(test_path, str)
        and test_path.endswith(".py")
        and any(p.endswith(".py") for p in sources)
    ):
        test_path = python_test_path(test_path, set(sources), examples)
    elif not isinstance(test_path, str) or not test_location(test_path, set(sources)):
        raise Fail(
            "Use tests/test_ship_<name>.<ext> or an adjacent __tests__/ship_<name>.test.jsx."
        )
    if not isinstance(test, str) or not any(
        line.strip() and not line.lstrip().startswith(("#", "//", "/*", "*"))
        for line in test.splitlines()
    ):
        raise Fail("Include a complete regression test.")
    if test_path.endswith(WEB) and not re.search(r"\b(?:it|test)\s*\(", test):
        raise Fail("Provide a runnable regression test using it() or test().")
    return encode_files({test_path: test, **sources})


def encode_files(files: dict[str, str]) -> list[dict[str, str]]:
    if any("\0" in content or SECRET.search(content) for content in files.values()):
        raise Fail("Binary or potentially sensitive content is excluded.")
    return [
        {"path": p, "contents": base64.b64encode(text.encode()).decode()}
        for p, text in files.items()
    ]


def commit_input(repo: str, pr: Data, files: list[dict[str, str]]) -> dict[str, Any]:
    headline = f"Fix regression in PR #{pr['number']} and add coverage"
    if documentation(files[0]["path"]):
        headline = f"Clarify current behavior in PR #{pr['number']} notes"
    elif len(files) == 1 or all(documentation(f["path"]) for f in files[1:]):
        headline = f"Repair regression test setup in PR #{pr['number']}"
    return {
        "query": MUTATION,
        "variables": {
            "input": {
                "branch": {"repositoryNameWithOwner": repo, "branchName": pr["head"]["ref"]},
                "expectedHeadOid": pr["head"]["sha"],
                "message": {"headline": headline},
                "fileChanges": {"additions": files},
            }
        },
    }
