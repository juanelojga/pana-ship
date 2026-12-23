"""Keep reviewable changes even when GitHub omits a patch."""

import base64
import json
import re
from collections.abc import Callable
from urllib.parse import quote

import services
from board import Data
from pana_trick import Fail
from repository_context import SECRET, ignored, is_code, sensitive

# Mask only a single-line token keyword argument in a Python test diff.
# A second secret, a compound expression or a private path still excludes the file.
TEST_TOKEN = re.compile(
    r"""^([+ -][ \t]*[A-Z][A-Z0-9_]*_TOKEN[ \t]*=[ \t]*)(["'])([\w.-]+)\2,[ \t]*(?:#.*)?$""",
    re.M | re.ASCII,
)

RECOVERY_HEARTBEAT = 12
DIFF_BUDGET = 400_000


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
    if b"\0" in content:
        raise Fail("Binary file")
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


def select(
    root: str,
    pr: Data,
    changes: list[Data],
    total: int,
    heartbeat: Callable[[], None],
    *,
    patterns: list[str] | None = None,
) -> tuple[Data, Data]:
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
    attempts = 0
    items = [
        (c, item)
        for c in changes
        if not ignored(c["filename"], patterns)
        and not ignored(c.get("previous_filename") or c["filename"], patterns)
        and (item := reviewable_change(c)) is not None
    ]
    scope["excluded"] = len(changes) - len(items)
    scope["total"] = len(items)
    for change, item in items:
        name = item["filename"]
        previous = item.get("previous_filename")
        patch = item.get("patch") or ""
        if attempts >= RECOVERY_HEARTBEAT:
            heartbeat()
            attempts = 0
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
                attempts += 1
                entry = recover(root, pr, item, refs)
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
    return diff, scope


def split_entry(name: str, entry: Data) -> list[Data]:
    """Split only after checking the entire patch for sensitive content."""
    if len(json.dumps({name: entry})) <= DIFF_BUDGET:
        return [entry]
    keys = ("patch",) if "patch" in entry else ("before", "after")
    left, right = entry.copy(), entry.copy()
    if max(len(entry[key]) for key in keys) < 2:  # noqa: PLR2004
        raise Fail("File metadata exceeds the review size limit.")
    for key in keys:
        text = entry[key]
        # Prefer a hunk or line boundary near the middle, even for minified files.
        middle = len(text) // 2
        start = middle // 2
        cut = text.rfind("\n@@ -", start, middle) + 1
        cut = cut or text.rfind("\n", start, middle) + 1 or middle
        left[key], right[key] = text[:cut], text[cut:]
        offset = key + "_offset"
        left[offset] = entry.get(offset, 0)
        right[offset] = left[offset] + cut
    return split_entry(name, left) + split_entry(name, right)


def chunks(diff: Data) -> list[Data]:
    batches: list[Data] = []
    batch: Data = {}
    used = 0
    for name, entry in diff.items():
        for fragment in split_entry(name, entry):
            # The braces around a single entry cost the same as the next ", ".
            size = len(json.dumps({name: fragment}))
            if name in batch or used + size > DIFF_BUDGET:
                batches.append(batch)
                batch = {}
                used = 0
            batch[name] = fragment
            used += size
    if batch:
        batches.append(batch)
    return batches
