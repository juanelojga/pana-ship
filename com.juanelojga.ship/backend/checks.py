"""Read GitHub CI evidence for one commit. Never execute a PR or interpret logs."""

import re
import time
from http.client import HTTPException

import services
from board import Data
from pana_trick import Fail

PAGE = 100
MAX_RESULTS = 1000
KINDS = {
    "Ship / Coverage": "coverage",
    "Ship / Browser": "browser",
    "Ship / Visual": "visual",
    "Ship / Security": "security",
    "coverage": "coverage",
    "codecov/project": "coverage",
    "codecov/patch": "coverage",
    "browser tests": "browser",
    "visual regression": "visual",
    "visual regression tests": "visual",
    "codeql": "security",
    "security": "security",
}
SUMMARIES = {
    "failed": "One or more GitHub checks failed or were cancelled.",
    "unknown": "GitHub check results are incomplete or unavailable. Check access and retry.",
    "pending": "GitHub checks are still running or queued.",
    "missing": "GitHub checks are absent, skipped or neutral.",
    "passed": "All reported GitHub checks passed.",
}


def run_state(run: Data) -> str:
    if run["status"] in ("queued", "requested", "waiting", "pending", "in_progress"):
        return "pending"
    if run["status"] != "completed":
        return "unknown"
    match run["conclusion"]:
        case "success":
            return "passed"
        case "skipped" | "neutral":
            return "missing"
        case "failure" | "timed_out" | "cancelled" | "stale" | "action_required":
            return "failed"
        case _:
            return "unknown"


def status_state(state: str) -> str:
    return {"success": "passed", "failure": "failed", "error": "failed", "pending": "pending"}.get(
        state, "unknown"
    )


def item(name: str, state: str) -> Data:
    if not isinstance(name, str) or not name.strip():
        raise ValueError
    kind = KINDS.get(name) or KINDS.get(name.lower(), "ci")
    label = "".join(char if char.isprintable() else " " for char in name[:100])
    return {"name": label, "kind": kind, "state": state}


def results(commit: str, sha: str, *, runs: bool) -> list[Data]:
    # GitHub selects the latest runs and the latest status per context. Jobs with
    # the same name in different workflows must not overwrite one another.
    path, key = ("check-runs?filter=latest&", "check_runs") if runs else ("status?", "statuses")
    entries: dict[int | str, Data] = {}
    total = None
    for page in range(1, MAX_RESULTS // PAGE + 1):
        data = services.github(f"{commit}/{path}per_page={PAGE}&page={page}")
        count = data["total_count"]
        if type(count) is not int or count > MAX_RESULTS or total not in (None, count):
            raise ValueError
        total = count
        rows = data[key]
        if not isinstance(rows, list) or len(rows) != min(PAGE, total - len(entries)):
            raise ValueError
        if not runs and data["sha"] != sha:
            raise ValueError
        for row in rows:
            if runs:
                if row["head_sha"] != sha:
                    raise ValueError
                entries[row["id"]] = item(row["name"], run_state(row))
            else:
                entries[row["context"]] = item(row["context"], status_state(row["state"]))
        if len(entries) != min(page * PAGE, total):
            raise ValueError
        if len(entries) == total:
            break
    items = list(entries.values())
    if not runs:
        # An empty combined status is pending even when all check runs passed.
        expected = overall(items) if items else "pending"
        if status_state(data["state"]) != expected:
            raise ValueError
    return items


def overall(items: list[Data]) -> str:
    states = {entry["state"] for entry in items}
    return next((s for s in SUMMARIES if s in states), "missing")


def collect(root: str, sha: str) -> Data:
    items: list[Data] = []
    complete = False
    if re.fullmatch("[a-f0-9]{40}", sha):
        commit = f"{root}/commits/{sha}"
        complete = True
        for runs in (True, False):
            try:
                items.extend(results(commit, sha, runs=runs))
            except (Fail, OSError, HTTPException, KeyError, TypeError, ValueError):
                complete = False
    state = overall(items)
    if not complete and state != "failed":
        state = "unknown"
    return {
        "checked": time.time(),
        "head": sha,
        "state": state,
        "summary": SUMMARIES[state],
        "checks": items,
    }
