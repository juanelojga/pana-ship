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

    def setup_project(self, push_fixes: bool = False) -> None:
        with patch("subprocess.run") as tool:
            tool.return_value.stdout = json.dumps(BOARDS)
            self.assertEqual(self.call("projects_synced"), {"ok": True, "count": 2})
        self.assertEqual(
            self.call("project_saved", project="a", repository="acme/app", push_fixes=push_fixes),
            {"ok": True},
        )

    def test_projects(self) -> None:
        self.setup_project()
        data = self.call("dashboard")
        self.assertEqual([p["repository"] for p in data["projects"]], ["acme/app", "acme/web"])
        for project in data["projects"]:
            self.assertNotIn("trusted", project)
            self.assertIs(project["push_fixes"], False)
        self.assertFalse(
            self.call("project_saved", project="a", repository="../bad", push_fixes=False)["ok"]
        )
        self.assertFalse(
            self.call("project_saved", project="a", repository="acme/app", push_fixes="true")["ok"]
        )
        self.assertFalse(
            self.call("project_saved", project="none", repository="acme/app", push_fixes=False)[
                "ok"
            ]
        )
        for name in ["projects_synced", "project_saved", "review_started", "dashboard", "overview"]:
            self.assertFalse(
                trick.call(name, app_support=self.folder, env={"TRICK_CALLER_ROLE": "guest"})["ok"]
            )

    def test_review_cache(self) -> None:
        self.setup_project()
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
        self.setup_project(push_fixes=True)
        host = Host(self)
        host.bug()
        host.pr["head"]["ref"] = "bugfix/app-1-new-branch"
        host.scan()
        self.assertEqual(host.commit_branch, "bugfix/app-1-new-branch")
        current = self.call("dashboard")["projects"][0]["reviews"][0]
        self.assertNotIn("standards", current["result"])
        rows = trick.call(
            "review_history",
            app_support=self.folder,
            env={"TRICK_CALLER_ROLE": "owner"},
            params={"review": current["id"]},
        )["reviews"]
        self.assertEqual([r["head"] for r in rows], ["d" * 40, "a" * 40])
        self.assertEqual(rows[1]["result"]["fix"], "d" * 40)
        self.assertEqual(rows[0]["result"]["status"], "ready")
        self.assertEqual(host.calls.count("/graphql"), 1)
        self.assertEqual(host.jobs, 5)

    def test_pushes_require_opt_in_even_after_a_cached_review(self) -> None:
        self.setup_project()
        first = Host(self)
        first.bug()
        first.scan()
        self.assertFalse(any(path.endswith("/dispatches") for path in first.calls))
        self.assertNotIn("/graphql", first.calls)
        row = self.call("dashboard")["projects"][0]["reviews"][0]
        self.assertEqual(row["result"]["status"], "findings")
        self.assertTrue(
            self.call("project_saved", project="a", repository="acme/app", push_fixes=True)["ok"]
        )
        second = Host(self)
        second.bug()
        second.scan()
        self.assertEqual(second.commit_branch, "feature/app-1")

    def test_no_unsafe_push(self) -> None:
        self.setup_project(push_fixes=True)
        for scenario in (
            "draft",
            "fork",
            "protected",
            "failed",
            "moved",
            "release",
            "default",
            "main",
            "master",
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
                if scenario in {"release", "default", "main", "master"}:
                    host.pr["title"] = "APP-1"
                    host.pr["head"]["ref"] = {
                        "release": "release/stable",
                        "default": "trunk",
                    }.get(scenario, scenario)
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

    def test_remapping_disables_verified_fixes(self) -> None:
        self.setup_project(push_fixes=True)
        self.assertIs(self.call("dashboard")["projects"][0]["push_fixes"], True)
        self.assertTrue(
            self.call("project_saved", project="a", repository="other/app", push_fixes=True)["ok"]
        )
        self.assertIs(self.call("dashboard")["projects"][0]["push_fixes"], False)

    def test_write_scan_requires_confirmation_for_current_repository(self) -> None:
        self.setup_project(push_fixes=True)
        with patch("subprocess.Popen") as start:
            for repo in ("", "other/app"):
                reply = self.call("review_started", project="a", refresh=False, fix_repository=repo)
                self.assertFalse(reply["ok"])
            start.assert_not_called()

    def test_limits_active_scans(self) -> None:
        self.setup_project()
        with patch("subprocess.Popen") as start:
            self.assertTrue(
                self.call("review_started", project="a", refresh=False, fix_repository="")["ok"]
            )
            self.assertFalse(
                self.call("review_started", project="a", refresh=False, fix_repository="")["ok"]
            )
            self.assertEqual(start.call_count, 1)

    def test_ticket_change_refreshes_review(self) -> None:
        self.setup_project()
        host = Host(self)
        host.scan()
        host.requirement = "Also handle duplicate input."
        host.scan()
        self.assertEqual(host.jobs, 4)

    def test_failed_verification_does_not_rebill_review(self) -> None:
        self.setup_project(push_fixes=True)
        host = Host(self)
        host.bug()
        host.verified = False
        host.scan()
        host.scan()
        self.assertEqual((host.diffs, host.jobs), (1, 3))

    def test_stale_after_push_does_not_abort_other_prs(self) -> None:
        self.setup_project(push_fixes=True)
        host = Host(self)
        host.bug()
        host.after_push_changed = True
        host.scan()
        rows = self.call("dashboard")["projects"][0]["reviews"]
        self.assertEqual([r["number"] for r in rows], [9, 7])
        self.assertEqual(rows[0]["result"]["status"], "ready")
        self.assertEqual(rows[1]["result"]["status"], "blocked")

    def test_changed_ticket_during_verification_blocks_commit(self) -> None:
        self.setup_project(push_fixes=True)
        host = Host(self)
        host.bug()
        host.change_during_verification = True
        host.scan()
        self.assertIn("/repos/acme/app/actions/runs/42", host.calls)
        self.assertNotIn("/graphql", host.calls)

    def test_no_second_attempt_on_unresolved_findings(self) -> None:
        self.setup_project(push_fixes=True)
        host = Host(self)
        host.bug()
        host.unresolved = True
        host.scan()
        self.assertEqual(
            self.call("dashboard")["projects"][0]["reviews"][0]["result"]["status"], "findings"
        )
        self.assertEqual(host.calls.count("/graphql"), 1)
        self.assertEqual(host.jobs, 5)

    def test_incomplete_patch_and_partial_model_reply(self) -> None:
        self.setup_project()
        host = Host(self)
        host.pr["changed_files"] = 2
        host.scan()
        self.assertEqual(host.jobs, 0)
        self.assertEqual(
            self.call("dashboard")["projects"][0]["reviews"][0]["result"]["status"], "blocked"
        )
        host.pr["changed_files"] = 1
        host.stop = "max_tokens"
        host.scan()
        self.assertEqual(host.jobs, 1)
        self.assertEqual(
            self.call("dashboard")["projects"][0]["reviews"][0]["result"]["status"], "blocked"
        )

    def test_paged_listing_and_closed_pr(self) -> None:
        self.setup_project()
        host = Host(self)
        host.paged = True
        host.scan()
        self.assertIn(
            "/repos/acme/app/pulls?state=open&base=release%2Fnext&per_page=100&page=2", host.calls
        )
        self.assertEqual(self.call("overview")["count"], 1)
        host.pr["state"] = "closed"
        host.scan()
        self.assertEqual(self.call("dashboard")["projects"][0]["reviews"], [])
        self.assertEqual(self.call("overview")["count"], 1)


class Host:
    def __init__(self, test: Ship) -> None:
        self.test = test
        self.diffs = self.jobs = 0
        self.commit_branch = ""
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
        self.requirement = "Handle missing data."
        self.after_push_changed = False
        self.change_during_verification = False
        self.unresolved = False
        self.stop = "end_turn"
        self.paged = False

    def bug(self) -> None:
        self.findings = [{"path": "src/app.py", "evidence": "Missing y", "test": "Empty input"}]

    def github(self, path: str, body: dict[str, Any] | None = None) -> Any:  # noqa: ANN401, PLR0912
        self.calls.append(path)
        if "/pulls?" in path:
            if self.paged and path.endswith("page=1"):
                return [{**self.pr, "state": "closed"}] * 100
            if self.after_push_changed:
                return [self.pr, {**self.pr, "number": 9}]
            return [self.pr, {**self.pr, "number": 8, "base": {"ref": "main"}}]
        if path.endswith("/pulls/9"):
            return {**self.pr, "number": 9, "head": {**self.pr["head"], "sha": "a" * 40}}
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
            return {"default_branch": "trunk"}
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
            assert body
            self.commit_branch = body["variables"]["input"]["branch"]["branchName"]
            assert body["variables"]["input"]["expectedHeadOid"] == "a" * 40
            self.pr = {**self.pr, "head": {**self.pr["head"], "sha": "d" * 40}}
            if self.after_push_changed:
                self.pr["head"]["sha"] = "e" * 40
            if not self.unresolved:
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
                "stop_reason": self.stop,
            }
        return {
            "status": "done",
            "model": "claude-latest",
            "text": json.dumps({"summary": "Checked", "findings": self.findings}),
            "stop_reason": self.stop,
        }

    def board(self, name: str, **params: str) -> dict[str, Any]:
        if name == "board":
            return {"lanes": [{"cards": [{"key": "APP-1", "id": "1"}]}]}
        assert name == "card" and params["id"] == "1"
        changed = (
            self.change_during_verification and "/repos/acme/app/actions/runs/42" in self.calls
        )
        return {"key": "APP-1", "description": "New goal" if changed else self.requirement}

    def scan(self, refresh: bool = False) -> None:

        with (
            patch("subprocess.Popen") as start,
            patch("board.query", side_effect=self.board),
            patch("worker.github", side_effect=self.github),
            patch("worker.connector", side_effect=self.connector),
            patch("time.sleep"),
        ):
            start.side_effect = lambda args, **kw: worker.run(args[-2], bool(int(args[-1])))
            project = self.test.call("dashboard")["projects"][0]
            assert self.test.call(
                "review_started",
                project="a",
                refresh=refresh,
                fix_repository=project["repository"] if project["push_fixes"] else "",
            )["ok"]
            project = self.test.call("dashboard")["projects"][0]
            assert not project["error"], project
