"""Keep reviewable changes even when GitHub omits a patch."""

import base64
import json
import re
from urllib.parse import quote

import services
from board import Data
from pana_trick import Fail
from repository_context import SECRET, is_code, sensitive

# Mask only a single-line token keyword argument in a Python test diff.
# A second secret, a compound expression or a private path still excludes the file.
TEST_TOKEN = re.compile(
    r"""^([+ -][ \t]*[A-Z][A-Z0-9_]*_TOKEN[ \t]*=[ \t]*)(["'])([\w.-]+)\2,[ \t]*(?:#.*)?$""",
    re.M | re.ASCII,
)

MAX_RECOVERIES = 12
DIFF_BUDGET = 400_000
FILE_BUDGET = 120_000


def mask_test_settings(patch: str) -> str:
    values: set[str] = set()

    def mask(match: re.Match[str]) -> str:
        values.add(match[3])
        return match[1] + "...,  # masked test setting"

    masked = TEST_TOKEN.sub(mask, patch)
    if any(value in masked for value in values):
        raise Fail("Repeated test credential excluded")
    return masked


def snapshot(root: str, path: str, ref: str) -> str:
    item = services.github(f"{root}/contents/{quote(path)}?ref={ref}")
    if not item or item.get("encoding") != "base64" or item.get("type", "file") != "file":
        raise Fail("Source unavailable or too large")
    content = base64.b64decode(item["content"])
    if b"\0" in content or len(content) > FILE_BUDGET:
        raise Fail("Binary or oversized file")
    text = content.decode()
    if SECRET.search(text):
        raise Fail("Potentially sensitive content excluded")
    return text


def recover(root: str, pr: Data, item: Data, refs: Data) -> Data:
    name = item["filename"]
    previous = item.get("previous_filename")
    status = item.get("status")
    if status not in {"added", "removed", "modified", "renamed", "copied"}:
        raise Fail("Missing or incomplete patch")
    before = after = ""
    if status not in {"added", "copied"}:
        if "ancestor" not in refs:
            base = pr["base"]["sha"]
            head = pr["head"]["sha"]
            comparison = services.github(f"{root}/compare/{base}...{head}?per_page=1")
            refs["ancestor"] = comparison["merge_base_commit"]["sha"]
        before = snapshot(root, previous or name, refs["ancestor"])
    if status != "removed":
        after = snapshot(root, name, pr["head"]["sha"])
    if before == after and not previous:
        raise Fail("No readable text change")
    return {"before": before, "after": after, "from": previous, "status": status}


def reviewable(path: str) -> bool:
    return is_code(path) or path.lower().endswith((".md", ".markdown", ".mdx", ".txt"))


def reviewable_change(item: Data) -> Data | None:
    """For a rename across the review boundary, recover only the included side."""
    previous = item.get("previous_filename")
    if reviewable(item["filename"]):
        if previous and not reviewable(previous):
            return {"filename": item["filename"], "status": "added"}
        return item
    if item.get("status") == "renamed" and previous and reviewable(previous):
        return {"filename": previous, "status": "removed"}
    return None


def select(root: str, pr: Data, changes: list[Data], total: int) -> tuple[Data, Data]:
    diff: Data = {}
    scope: Data = {
        "includes_text": True,
        "total": 0,
        "excluded": 0,
        "skipped": [],
        "recovered": [],
        "list_incomplete": len(changes) != total,
    }
    refs: Data = {}
    remaining = DIFF_BUDGET
    attempts = 0
    items = [(c, item) for c in changes if (item := reviewable_change(c)) is not None]
    scope["excluded"] = len(changes) - len(items)
    scope["total"] = len(items)
    # Reserve space and recovery requests for source first, retaining PR order in the prompt.
    for change, item in sorted(items, key=lambda pair: not is_code(pair[1]["filename"])):
        name = item["filename"]
        previous = item.get("previous_filename")
        patch = item.get("patch") or ""
        lines = sum(line.startswith(("+", "-")) for line in patch.split("\n"))
        try:
            if sensitive(name) or (
                change.get("previous_filename") and sensitive(change["previous_filename"])
            ):
                raise Fail("Sensitive path excluded")
            if re.search(r"(?:^|/)test_[\w-]+\.py$", name):
                patch = mask_test_settings(patch)
            if SECRET.search(patch):
                raise Fail("Potentially sensitive content excluded")
            if (
                patch.startswith("@@ -")
                and "\0" not in patch
                and lines > 0
                and lines == item.get("changes")
            ):
                entry = {"patch": patch, "from": previous}
                if item.get("status") == "removed":
                    entry["status"] = "removed"
            else:
                if attempts >= MAX_RECOVERIES:
                    raise Fail("Missing patch and recovery limit reached")
                attempts += 1
                entry = recover(root, pr, item, refs)
            size = len(json.dumps({name: entry}))
            if size > min(remaining, FILE_BUDGET):
                raise Fail("Exceeds review size limit")
            remaining -= size
            diff[name] = entry
            if "patch" in entry and patch != item.get("patch"):
                scope["masked"] = True
            if "patch" not in entry:
                scope["recovered"].append(name)
        except (Fail, ValueError, KeyError, TypeError, AttributeError) as exc:
            reason = exc.message if isinstance(exc, Fail) else "Binary or unreadable source"
            scope["skipped"].append({"path": name, "reason": reason})
    scope["reviewed"] = len(diff)
    scope["incomplete"] = (
        scope["list_incomplete"] or len(diff) != scope["total"] or bool(scope["skipped"])
    )
    return {name: diff[name] for _, item in items if (name := item["filename"]) in diff}, scope
