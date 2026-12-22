import json
import tempfile
import unittest
from typing import Any
from unittest.mock import patch

import worker
from app import trick

BOARDS = {
    "boards": [
        {"id": "a", "prefix": "APP", "github_sync": {"repo": ""}},
        {"id": "b", "prefix": "WEB", "github_sync": {"repo": "acme/web"}},
    ]
}


class Ship(unittest.TestCase):
    def setUp(self) -> None:
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = tmp.name

    def call(self, name: str, **fields: object) -> dict[str, Any]:
        return trick.call(
            name, app_support=self.folder, env={"TRICK_CALLER_ROLE": "owner"}, payload=fields
        )

    def setup_project(self, trusted: str = "feature/app-1") -> None:
        with patch("subprocess.run") as tool:
            tool.return_value.stdout = json.dumps(BOARDS)
            self.assertEqual(self.call("projects_synced"), {"ok": True, "count": 2})
        self.assertEqual(
            self.call("project_saved", project="a", repository="acme/app", trusted=trusted),
            {"ok": True},
        )

    def test_projects(self) -> None:
        self.setup_project()
        data = self.call("dashboard")
        self.assertEqual([p["repository"] for p in data["projects"]], ["acme/app", "acme/web"])
        self.assertEqual(data["projects"][0]["trusted"], "feature/app-1")
        self.assertFalse(
            self.call("project_saved", project="a", repository="../bad", trusted="")["ok"]
        )
        for branch in ["*", "release/next", "main", "../x", "hotfix/*"]:
            self.assertFalse(
                self.call("project_saved", project="a", repository="acme/app", trusted=branch)["ok"]
            )
        self.assertFalse(
            self.call("project_saved", project="none", repository="acme/app", trusted="")["ok"]
        )
        for name in ["projects_synced", "project_saved", "review_started", "dashboard", "overview"]:
            self.assertFalse(
                trick.call(name, app_support=self.folder, env={"TRICK_CALLER_ROLE": "guest"})["ok"]
            )

    def test_review_cache(self) -> None:
        self.setup_project("")
        host = Host(self)
        host.scan()
        row = self.call("dashboard")["projects"][0]["reviews"][0]
        self.assertEqual(row["result"]["status"], "ready")
        self.assertEqual(row["result"]["model"], "claude-latest")
        self.assertEqual(row["result"]["ticket"], "APP-1")
        self.assertEqual(row["number"], 7)
        host.scan()
        self.assertEqual((host.diffs, host.jobs), (1, 2))
        host.pr["head"]["sha"] = "b" * 40
        host.scan()
        self.assertEqual(self.call("overview")["count"], 2)
        self.assertEqual((host.diffs, host.jobs), (2, 4))
        host.scan(refresh=True)
        self.assertEqual(host.diffs, 3)

    def test_verified_commit_and_second_review(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.scan()
        rows = self.call("dashboard")["projects"][0]["reviews"]
        self.assertEqual([r["head"] for r in rows], ["d" * 40, "a" * 40])
        self.assertEqual(rows[1]["result"]["fix"], "d" * 40)
        self.assertEqual(rows[0]["result"]["status"], "ready")
        self.assertEqual(host.calls.count("/graphql"), 1)
        self.assertEqual(host.jobs, 5)

    def test_no_unsafe_push(self) -> None:
        self.setup_project()
        for scenario in (
            "draft",
            "fork",
            "protected",
            "failed",
            "moved",
            "untrusted",
            "no_ticket",
            "ambiguous",
        ):
            with self.subTest(scenario=scenario):
                host = Host(self)
                host.bug()
                host.protected = scenario == "protected"
                host.pr["draft"] = scenario == "draft"
                host.verified = scenario != "failed"
                host.moved = scenario == "moved"
                if scenario == "untrusted":
                    host.pr["head"]["ref"] = "other/app-1"
                if scenario == "fork":
                    host.pr["head"]["repo"]["full_name"] = "fork/app"
                if scenario == "no_ticket":
                    host.pr["head"]["ref"] = "unknown"
                if scenario == "ambiguous":
                    host.pr["title"] = "APP-2"
                host.scan(refresh=True)
                self.assertNotIn("/graphql", host.calls)
                review = self.call("dashboard")["projects"][0]["reviews"][0]["result"]
                self.assertNotEqual(review["status"], "ready")
                if scenario in {"failed", "moved"}:
                    self.assertIn("/repos/acme/app/actions/runs/42", host.calls)


class Host:
    def __init__(self, test: Ship) -> None:
        self.test = test
        self.diffs = self.jobs = 0
        self.pr: dict[str, Any] = {
            "number": 7,
            "title": "Fix wallet",
            "head": {"ref": "feature/app-1", "sha": "a" * 40, "repo": {"full_name": "acme/app"}},
            "base": {"ref": "release/next", "sha": "c" * 40},
            "state": "open",
            "draft": False,
            "changed_files": 1,
        }
        self.calls: list[str] = []
        self.findings: list[dict[str, str]] = []
        self.verified = True
        self.moved = False
        self.protected = False

    def bug(self) -> None:
        self.findings = [{"path": "src/app.py", "evidence": "Missing y", "test": "Empty input"}]

    def github(self, path: str, body: dict[str, Any] | None = None) -> Any:  # noqa: ANN401
        self.calls.append(path)
        if "/pulls?" in path:
            return [self.pr, {**self.pr, "number": 8, "base": {"ref": "main"}}]
        if path.endswith("/pulls/7"):
            return self.pr
        if "/files?" in path:
            self.diffs += 1
            return [
                {
                    "filename": "src/app.py",
                    "patch": "@@ -1 +1 @@\n-return x\n+return y",
                    "changes": 2,
                }
            ]
        if "/branches/" in path:
            return {"protected": self.protected, "commit": {"sha": self.pr["head"]["sha"]}}
        if path == "/repos/acme/app":
            return {"default_branch": "main"}
        if path.endswith("/contents/src/app.py?ref=" + "a" * 40):
            return {"encoding": "base64", "content": "cmV0dXJuIHkK"}
        if path.endswith("/dispatches"):
            assert body and body["ref"] == "release/next"
            return {"workflow_run_id": 42}
        if path.endswith("/actions/runs/42"):
            if self.moved:
                self.pr = {**self.pr, "head": {**self.pr["head"], "sha": "f" * 40}}
            return {
                "id": 42,
                "head_sha": "c" * 40,
                "event": "workflow_dispatch",
                "status": "completed",
                "conclusion": "success" if self.verified else "failure",
            }
        if path == "/graphql":
            assert body and body["variables"]["input"]["expectedHeadOid"] == "a" * 40
            self.pr = {**self.pr, "head": {**self.pr["head"], "sha": "d" * 40}}
            self.findings = []
            return {"data": {"createCommitOnBranch": {"commit": {"oid": "d" * 40}}}}
        if "/contents/" in path:
            return None
        raise AssertionError(path)

    def connector(self, path: str, body: dict[str, Any] | None = None) -> Any:  # noqa: ANN401
        if path == "queries/list_models":
            return {"models": [{"id": "claude-latest"}, {"id": "old"}]}
        if path == "events/message_started":
            assert body and body["model"] == "claude-latest"
            self.jobs += 1
            return {"job_id": str(self.jobs)}
        if self.jobs == 3 and self.findings:
            return {
                "status": "done",
                "model": "claude-latest",
                "text": json.dumps(
                    {
                        "edits": [
                            {"path": "src/app.py", "before": "return y", "after": "return x"}
                        ],
                        "test_path": "tests/test_ship_missing.py",
                        "test": "assert x() == 1",
                    }
                ),
                "stop_reason": "end_turn",
            }
        return {
            "status": "done",
            "model": "claude-latest",
            "text": json.dumps({"summary": "Checked", "findings": self.findings}),
            "stop_reason": "end_turn",
        }

    def scan(self, refresh: bool = False) -> None:

        with (
            patch("subprocess.Popen") as start,
            patch(
                "board.query",
                side_effect=[
                    {"lanes": [{"cards": [{"key": "APP-1", "id": "1"}]}]},
                    {"key": "APP-1", "description": "Handle missing data."},
                    {"key": "APP-1", "description": "Handle missing data."},
                ],
            ),
            patch("worker.github", side_effect=self.github),
            patch("worker.connector", side_effect=self.connector),
            patch("time.sleep"),
        ):
            start.side_effect = lambda args, **kw: worker.run(args[-2], bool(int(args[-1])))
            assert self.test.call("review_started", project="a", refresh=refresh)["ok"]
            project = self.test.call("dashboard")["projects"][0]
            assert not project["error"], project
