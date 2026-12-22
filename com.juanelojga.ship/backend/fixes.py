"""Validate a bounded edit against originals before submitting it to trusted CI."""

import base64
import json
import re
from typing import Any

from board import Data
from pana_trick import Fail

BUDGET = 60000
EDIT_LIMIT = 4
FIX_TASK = """Propose one minimal fix for the documented defect. Reason from the failing
input, isolate the cause, and provide a focused regression test exercising the real problem.
Use only listed source files. No tool commands. Return JSON with edits (a list of objects
with path, before, after, where before occurs verbatim exactly once), test_path (a new file
under tests/ named test_ship_<name>.py or equivalent in the project's language), and test
(the complete new regression test file). If unsafe or unclear return {}."""
MUTATION = """mutation ShipFix($input:CreateCommitOnBranchInput!) {
  createCommitOnBranch(input:$input){commit{oid}}
}"""


def editable(path: str) -> bool:
    return (
        bool(
            re.fullmatch(
                r"(?:[\w-]+/)*[\w.-]+\.(py|js|ts|tsx|jsx|svelte|go|rs|java|rb|php|vue|cs|kt|swift)",
                path,
            )
        )
        and not path.startswith(("test/", "tests/", "scripts/", "vendor/", "gui/"))
        and not re.search(r"(^|/)(test_|conftest\.|setup\.|pana_trick\.)|\.(test|spec)\.", path)
    )


def additions(proposal: Data, originals: dict[str, str]) -> list[dict[str, str]]:
    edits = proposal.get("edits")
    test_path = proposal.get("test_path", "")
    test = proposal.get("test")
    if (
        not isinstance(edits, list)
        or not 1 <= len(edits) <= EDIT_LIMIT
        or not re.fullmatch(
            r"tests/test_ship_[a-zA-Z0-9_]+\.(py|js|ts|go|rs|java|rb|php|cs|kt|swift)", test_path
        )
        or not isinstance(test, str)
        or not test.strip()
    ):
        raise Fail("No safe fix and regression test proposed.")
    files: dict[str, str] = {test_path: test}
    for edit in edits:
        path = edit["path"]
        before, after = edit["before"], edit["after"]
        if (
            path not in originals
            or not editable(path)
            or path in files
            or not before
            or originals[path].count(before) != 1
            or before == after
            or not isinstance(after, str)
        ):
            raise Fail("The proposed edit cannot be applied unambiguously.")
        files[path] = originals[path].replace(before, after)
    result = [
        {"path": p, "contents": base64.b64encode(text.encode()).decode()}
        for p, text in files.items()
    ]
    if len(json.dumps(result)) > BUDGET:
        raise Fail("The proposed fix is too large to verify automatically.")
    return result


def commit_input(repo: str, pr: Data, files: list[dict[str, str]]) -> dict[str, Any]:
    return {
        "query": MUTATION,
        "variables": {
            "input": {
                "branch": {"repositoryNameWithOwner": repo, "branchName": pr["head"]["ref"]},
                "expectedHeadOid": pr["head"]["sha"],
                "message": {"headline": f"Fix regression in PR #{pr['number']} and add coverage"},
                "fileChanges": {"additions": files},
            }
        },
    }
