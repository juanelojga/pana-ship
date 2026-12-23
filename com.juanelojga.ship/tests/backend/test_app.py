from __future__ import annotations

import json
import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path
from types import SimpleNamespace
from typing import Any
from unittest.mock import patch

import worker
from app import trick
from pana_trick import Fail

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

    def setup_project(self) -> None:
        with patch("subprocess.run") as tool:
            tool.return_value.stdout = json.dumps(BOARDS)
            self.assertEqual(self.call("projects_synced"), {"ok": True, "count": 2})
        self.assertEqual(
            self.call("project_saved", project="a", repository="acme/app"),
            {"ok": True},
        )

    def test_projects(self) -> None:
        self.setup_project()
        data = self.call("dashboard")
        self.assertEqual([p["repository"] for p in data["projects"]], ["acme/app", "acme/web"])
        for project in data["projects"]:
            self.assertNotIn("trusted", project)
            self.assertNotIn("push_fixes", project)
        self.assertFalse(self.call("project_saved", project="a", repository="../bad")["ok"])
        self.assertFalse(self.call("project_saved", project="none", repository="acme/app")["ok"])
        for name in [
            "projects_synced",
            "project_saved",
            "pr_review_started",
            "open_pulls",
            "ci_refreshed",
            "dashboard",
            "overview",
        ]:
            self.assertFalse(
                trick.call(name, app_support=self.folder, env={"TRICK_CALLER_ROLE": "guest"})["ok"]
            )

    def test_paco_prepares_one_request_for_a_posted_review_with_findings(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.scan()
        host.calls.clear()
        with patch("services.github", side_effect=host.github):
            self.assertEqual(
                self.call("paco_request_prepared", review=1),
                {"ok": True, "repository": "acme/app", "number": 7, "head": "a" * 40},
            )
            self.assertEqual(host.calls, ["/repos/acme/app/pulls/7"])
            self.assertFalse(self.call("paco_request_prepared", review=1)["ok"])
        review = self.call("dashboard")["projects"][0]["reviews"][0]
        self.assertEqual(review["paco"], "pending")
        self.assertEqual(len(host.writes), 1)

    def test_paco_rejects_stale_or_unposted_reviews_and_guests(self) -> None:
        self.setup_project()
        host = Host(self)
        host.scan()
        with patch("services.github", side_effect=host.github):
            self.assertFalse(self.call("paco_request_prepared", review=1)["ok"])
            host.bug()
            host.pr["head"]["sha"] = "b" * 40
            host.reject_comment = True
            host.scan(
                error="Comment unconfirmed. Check the PR and GitHub comment permissions "
                "before retrying."
            )
            self.assertFalse(self.call("paco_request_prepared", review=2)["ok"])
            host.reject_comment = False
            host.scan()
            self.assertEqual(
                trick.call(
                    "paco_request_prepared",
                    app_support=self.folder,
                    env={"TRICK_CALLER_ROLE": "guest"},
                    payload={"review": 2},
                )["error"],
                "Only the owner can use Ship.",
            )
            for field, value in (("state", "closed"), ("title", "Other"), ("draft", True)):
                with patch.dict(host.pr, {field: value}):
                    self.assertFalse(self.call("paco_request_prepared", review=2)["ok"])
            for ref in ("head", "base"):
                with patch.dict(host.pr[ref], {"sha": "f" * 40}):
                    self.assertFalse(self.call("paco_request_prepared", review=2)["ok"])
            self.assertTrue(self.call("paco_request_prepared", review=2)["ok"])

    def test_paco_confirms_pending_request_once_only_on_the_reviewed_commit(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.scan()
        with patch("services.github", side_effect=host.github):
            self.assertFalse(self.call("paco_request_confirmed", review=1)["ok"])
            self.assertTrue(self.call("paco_request_prepared", review=1)["ok"])
            with patch.dict(host.pr["head"], {"sha": "f" * 40}):
                self.assertEqual(
                    self.call("paco_request_confirmed", review=1)["error"],
                    "PR changed. Refresh PRs and review the changes.",
                )
            self.assertEqual(self.call("paco_request_confirmed", review=1), {"ok": True})
            self.assertFalse(self.call("paco_request_confirmed", review=1)["ok"])
            self.assertFalse(self.call("paco_request_prepared", review=1)["ok"])
            self.assertEqual(
                self.call("dashboard")["projects"][0]["reviews"][0]["paco"], "confirmed"
            )
            self.assertEqual(len(host.writes), 1)
            host.requirement = "New requirement"
            host.scan()
            self.assertFalse(self.call("paco_request_prepared", review=2)["ok"])
            host.pr["head"]["sha"] = "e" * 40
            host.scan()
            self.assertTrue(self.call("paco_request_prepared", review=3)["ok"])

    def test_fix_ticket_preview_contains_the_review_and_no_writes(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.findings[0]["test"] = 'password = "private-value"'
        host.scan()
        with patch("subprocess.run") as command:
            preview = trick.call(
                "fix_ticket_preview",
                app_support=self.folder,
                env={"TRICK_CALLER_ROLE": "owner"},
                params={"review": "1"},
            )
            command.assert_not_called()
        self.assertTrue(preview["ok"], preview)
        self.assertIn("APP-1", preview["description"])
        for detail in (
            "https://github.com/acme/app/pull/7",
            "a" * 40,
            "src/app.py",
            "Missing y",
            "Acceptance criteria",
            "sensitive text omitted",
        ):
            self.assertIn(detail, preview["description"])
        self.assertNotIn("private-value", preview["description"])
        self.assertIsNone(self.call("dashboard")["projects"][0]["reviews"][0]["paco"])

    def test_fix_ticket_assigns_active_cycle_in_backlog_then_moves_to_todo(self) -> None:
        board = TicketBoard(self)
        self.assertTrue(board.start()["ok"])
        self.assertEqual(board.project()["error"], "")
        self.assertEqual(board.events, ["card_added", "card_updated", "card_moved"])
        self.assertEqual(board.card["lane_key"], "todo")
        self.assertEqual(board.card["board_id"], 13)
        self.assertEqual(board.card["cycle_id"], 101)
        self.assertEqual(board.card["assignees"], ["member"])
        self.assertIn("Empty input", board.card["description"])
        self.assertEqual(board.project()["reviews"][0]["ticket_key"], "APP-123")
        self.assertEqual(len(board.host.writes), 1)
        self.assertFalse(board.start()["ok"])
        with patch("services.github", side_effect=board.host.github):
            self.assertFalse(self.call("paco_request_prepared", review=1)["ok"])
        self.assertEqual(board.events.count("card_added"), 1)

    def test_fix_ticket_reconciles_lost_reply_without_creating_a_second_card(self) -> None:
        board = TicketBoard(self)
        board.lost_reply = True
        self.assertTrue(board.start()["ok"])
        self.assertEqual(board.project()["reviews"][0]["ticket_key"], "APP-123")
        self.assertEqual(board.card["lane_key"], "backlog")
        self.assertTrue(board.project()["error"])
        self.assertFalse(board.start()["ok"])
        self.assertEqual(board.events, ["card_added"])

    def test_fix_ticket_never_promotes_a_wrong_card(self) -> None:
        board = TicketBoard(self)
        board.wrong_card = {"board_id": 19}
        self.assertTrue(board.start()["ok"])
        self.assertTrue(board.project()["error"])
        self.assertNotIn("card_moved", board.events)
        self.assertEqual(board.project()["reviews"][0]["paco"], "board_pending")

    def test_fix_ticket_sets_cycle_if_board_did_not_apply_it_at_creation(self) -> None:
        board = TicketBoard(self)
        board.ignore_cycle = True
        board.start()
        self.assertEqual(board.project()["error"], "")
        self.assertEqual(board.card["cycle_id"], 101)
        self.assertEqual(board.events[-2:], ["card_cycle_set", "card_moved"])

    def test_fix_ticket_stops_before_todo_if_active_cycle_changes(self) -> None:
        board = TicketBoard(self)
        board.move_cycle = True
        board.start()
        self.assertEqual(board.card["lane_key"], "backlog")
        self.assertTrue(board.project()["error"])

    def test_fix_ticket_requires_explicit_switch_and_blocks_late_paco_confirmation(self) -> None:
        board = TicketBoard(self)
        with patch("services.github", side_effect=board.host.github):
            self.assertTrue(self.call("paco_request_prepared", review=1)["ok"])
            self.assertFalse(board.start()["ok"])
            self.assertEqual(board.events, [])
            self.assertTrue(board.start(replace=True)["ok"])
            self.assertFalse(self.call("paco_request_confirmed", review=1)["ok"])
            self.assertEqual(board.events.count("card_added"), 1)

    def test_fix_ticket_cannot_replace_confirmed_paco_request(self) -> None:
        board = TicketBoard(self)
        with patch("services.github", side_effect=board.host.github):
            self.assertTrue(self.call("paco_request_prepared", review=1)["ok"])
            self.assertTrue(self.call("paco_request_confirmed", review=1)["ok"])
        self.assertFalse(board.start(replace=True)["ok"])
        self.assertEqual(board.events, [])

    def test_fix_ticket_stops_on_new_head_before_creation_or_promotion(self) -> None:
        board = TicketBoard(self)
        with patch.dict(board.host.pr["head"], {"sha": "b" * 40}):
            board.start()
            self.assertIn("PR changed", board.project()["error"])
            self.assertEqual(board.events, [])
        board.move_head = True
        board.start()
        self.assertIn("PR changed", board.project()["error"])
        self.assertEqual(board.card["lane_key"], "backlog")
        self.assertFalse(board.start()["ok"])

    def test_fix_ticket_needs_a_single_active_cycle_and_member(self) -> None:
        board = TicketBoard(self)
        change: dict[str, Any]
        for change in ({"cycles": []}, {"cycles": board.view["cycles"] * 2}, {"members": []}):
            with patch.dict(board.view, change):
                board.start()
                self.assertTrue(board.project()["error"])
                self.assertEqual(board.events, [])
        board.start()
        self.assertEqual(board.card["lane_key"], "todo")

    def test_fix_ticket_can_replace_a_draft_from_an_earlier_review_of_the_same_head(self) -> None:
        board = TicketBoard(self)
        with patch("services.github", side_effect=board.host.github):
            self.assertTrue(self.call("paco_request_prepared", review=1)["ok"])
        board.host.requirement = "New requirements"
        board.host.scan(project_id="13")
        self.assertEqual(board.project()["reviews"][0]["paco"], "earlier_draft")
        self.assertFalse(board.start(review=2)["ok"])
        self.assertTrue(board.start(review=2, replace=True)["ok"])
        self.assertEqual(board.project()["reviews"][0]["ticket_key"], "APP-123")

    def test_fix_ticket_recognizes_an_existing_card_and_prevents_paco_dispatch(self) -> None:
        board = TicketBoard(self)
        draft = trick.call(
            "fix_ticket_preview",
            app_support=self.folder,
            env={"TRICK_CALLER_ROLE": "owner"},
            params={"review": "1"},
        )
        board.card = {
            **draft,
            "id": 500,
            "key": "APP-43",
            "board_id": 13,
            "lane_key": "todo",
            "cycle_id": 101,
            "assignees": ["member"],
        }
        board.view["lanes"][1]["cards"].append({"id": 500, "title": draft["title"]})
        board.start()
        self.assertEqual(board.events, [])
        self.assertEqual(board.project()["reviews"][0]["ticket_key"], "APP-43")
        with patch("services.github", side_effect=board.host.github):
            self.assertFalse(self.call("paco_request_prepared", review=1)["ok"])

    def test_review_only_comments_on_selected_pr(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.scan(number=9)
        self.assertEqual([path for path, _ in host.writes], ["/repos/acme/app/issues/9/comments"])
        payload = host.writes[0][1]
        self.assertEqual(set(payload), {"body"})
        body = payload["body"]
        for value in (
            "Verdict: Needs fixes",
            "a" * 40,
            "src/app.py",
            "medium",
            "Empty input",
            "1 of 1",
            "All reported GitHub checks passed",
            "Board requirements",
        ):
            self.assertIn(value, body)
        self.assertEqual(body.count("Missing y"), 1)
        self.assertEqual(host.jobs, 2)
        self.assertEqual(self.call("overview")["count"], 1)

    def test_comment_failure_preserves_report_without_retry(self) -> None:
        self.setup_project()
        host = Host(self)
        host.reject_comment = True
        host.scan(
            error="Comment unconfirmed. Check the PR and GitHub comment permissions "
            "before retrying."
        )
        self.assertEqual(len(host.writes), 1)
        result = self.call("dashboard")["projects"][0]["reviews"][0]["result"]
        self.assertEqual(result["status"], "ready")
        self.assertNotIn("comment_id", result)
        host.reject_comment = False
        host.scan()
        self.assertEqual(host.jobs, 2)
        self.assertEqual(
            self.call("dashboard")["projects"][0]["reviews"][0]["result"]["comment_id"], 123
        )

    def test_no_comment_if_pr_changes_before_publication(self) -> None:
        self.setup_project()
        host = Host(self)
        host.move_head = True
        host.scan(error="PR changed during review. Review this PR again.")
        self.assertEqual(host.writes, [])

    def test_review_requires_only_selected_pr_and_refresh(self) -> None:
        self.setup_project()
        with patch("subprocess.Popen") as start:
            result = self.call(
                "pr_review_started", project="a", repository="acme/app", number=7, refresh=False
            )
            self.assertTrue(result["ok"])
            start.assert_called_once()

    def test_partial_review_posts_one_bounded_comment_even_with_oversized_findings(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.findings[0]["evidence"] = "x" * 70000
        host.pr["changed_files"] = 3
        host.files.append({"filename": "large.py", "changes": 0})
        host.scan()
        self.assertEqual(len(host.writes), 1)
        body = host.writes[0][1]["body"]
        self.assertLess(len(body), 65536)
        for value in (
            "Verdict: Partial review",
            "incomplete file list",
            "1 medium",
            "full review",
            "large.py",
        ):
            self.assertIn(value, body)

    def test_comment_keeps_untrusted_text_inert_and_omits_secrets(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.findings[0].update(
            evidence="```\n@team ![image](https://example.net) <img>\n# heading",
            test='password = "private-value"',
        )
        host.scan()
        body = host.writes[0][1]["body"]
        for unwanted in (
            "private-value",
            "@team",
            "![image]",
            "<img>",
            "\n# heading",
            host.requirement,
        ):
            self.assertNotIn(unwanted, body)
        self.assertIn("sensitive text omitted", body)

    def test_missing_ticket_after_ready_posts_blocked_instead_of_old_verdict(self) -> None:
        self.setup_project()
        host = Host(self)
        host.scan()
        host.requirement = ""
        host.scan()
        self.assertEqual(len(host.writes), 2)
        self.assertIn("Verdict: Blocked", host.writes[-1][1]["body"])
        self.assertEqual(
            self.call("dashboard")["projects"][0]["reviews"][0]["result"]["status"], "blocked"
        )

    def test_legacy_private_summary_is_never_republished_from_cache(self) -> None:
        self.setup_project()
        host = Host(self)
        host.scan()
        # Recreate a pre-comment installation with an otherwise reusable assessment.
        with closing(sqlite3.connect(Path(self.folder) / "data.db", autocommit=True)) as db:
            db.execute(
                """UPDATE reviews SET result=json_set(
                json_remove(result,'$.comment_id','$.comment_version'),
                '$.requirements.summary',?)""",
                ("Old private summary",),
            )
        host.scan()
        self.assertEqual(host.jobs, 4)
        self.assertNotIn("Old private summary", host.writes[-1][1]["body"])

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
        self.assertEqual(len(host.writes), 1)
        self.assertEqual(host.writes[0][0], "/repos/acme/app/issues/7/comments")
        self.assertIn("Verdict: Ready for review", host.writes[0][1]["body"])
        host.pr["head"]["sha"] = "b" * 40
        host.scan()
        self.assertEqual(self.call("overview")["count"], 2)
        self.assertEqual((host.diffs, host.jobs), (2, 4))
        host.scan(refresh=True)
        self.assertEqual((host.diffs, host.jobs, len(host.writes)), (2, 4, 2))

    def test_ready_requires_passing_ci_for_selected_head_even_on_cache_hit(self) -> None:
        self.setup_project()
        host = Host(self)
        for outcome, expected in (
            ("missing", "ci"),
            ("failure", "ci"),
            ("success", "ready"),
            ("pending", "ci"),
        ):
            host.ci = outcome
            host.scan(refresh=True)
            row = self.call("dashboard")["projects"][0]["reviews"][0]
            self.assertEqual(row["result"]["status"], expected)
            self.assertEqual(len(host.writes), 1)
            self.assertIn("Verdict: CI unverified", host.writes[0][1]["body"])
            self.assertEqual(row["result"]["ci"]["head"], host.pr["head"]["sha"])
            self.assertEqual(host.jobs, 2)

    def test_ci_only_recheck_never_calls_claude_or_comments(self) -> None:
        self.setup_project()
        host = Host(self)
        host.ci = "pending"
        host.scan()
        row = self.call("dashboard")["projects"][0]["reviews"][0]
        with (
            patch("worker.github", side_effect=host.github),
            patch("services.github", side_effect=host.github),
            patch("board.query", side_effect=host.board),
            patch("worker.connector") as connector,
            patch("subprocess.Popen") as start,
        ):
            start.side_effect = lambda args, **kw: worker.run(
                args[-3], int(args[-2]), False, ci_only=args[-1] == "ci"
            )
            host.ci = "success"
            self.assertTrue(self.call("ci_refreshed", review=row["id"])["ok"])
            latest = self.call("dashboard")["projects"][0]["reviews"][0]
            self.assertEqual(latest["result"]["status"], "ready")
            self.assertEqual(row["id"], latest["id"])
            self.assertEqual(row["created"], latest["created"])
            self.assertEqual(self.call("overview")["count"], 1)
            host.ci = "failure"
            self.assertTrue(self.call("ci_refreshed", review=row["id"])["ok"])
            self.assertEqual(
                self.call("dashboard")["projects"][0]["reviews"][0]["result"]["ci"]["state"],
                "failed",
            )
            host.ci = "success"
            self.assertTrue(self.call("ci_refreshed", review=row["id"])["ok"])
            host.pr["head"]["sha"] = "e" * 40
            self.assertTrue(self.call("ci_refreshed", review=latest["id"])["ok"])
            self.assertIn("changed", self.call("dashboard")["projects"][0]["error"])
            self.assertEqual(
                self.call("dashboard")["projects"][0]["reviews"][0]["result"]["status"], "ci"
            )
            connector.assert_not_called()
            self.assertEqual(len(host.writes), 1)

    def test_specialist_findings_and_severity_survive_history(self) -> None:
        self.setup_project()
        host = Host(self)
        host.pr["draft"] = True
        host.performance = [
            {
                "path": "src/app.py",
                "severity": "high",
                "evidence": "Query per item",
                "test": "Count queries",
            }
        ]
        host.scan()
        row = self.call("dashboard")["projects"][0]["reviews"][0]
        self.assertEqual(row["result"]["status"], "findings")
        self.assertEqual(row["result"]["severity"], {"high": 1})
        detail = trick.call(
            "review_history",
            app_support=self.folder,
            env={"TRICK_CALLER_ROLE": "owner"},
            params={"review": str(row["id"])},
        )["reviews"][0]["result"]
        self.assertEqual(detail["performance"]["findings"], host.performance)
        for key in ("security", "coverage", "ux"):
            self.assertTrue(detail[key]["summary"])
        host.performance[0]["severity"] = "fine"
        host.pr["head"]["sha"] = "d" * 40
        host.scan(refresh=True)
        self.assertEqual(
            self.call("dashboard")["projects"][0]["reviews"][0]["result"]["status"], "blocked"
        )

    def test_identical_findings_count_once_across_review_passes(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.scan()
        row = self.call("dashboard")["projects"][0]["reviews"][0]
        history = trick.call(
            "review_history",
            app_support=self.folder,
            env={"TRICK_CALLER_ROLE": "owner"},
            params={"review": str(row["id"])},
        )
        self.assertEqual(history["reviews"][0]["result"]["severity"], {"medium": 1})

    def test_large_mixed_diff_keeps_the_last_source_in_both_passes(self) -> None:
        self.setup_project()
        host = Host(self)
        host.files = [
            {
                "filename": f"file_{i}.{ext}",
                "status": "added",
                "changes": 1,
                "patch": "@@ -0,0 +1 @@\n+" + "a" * 72000,
            }
            for i, ext in enumerate(("md", "py", "txt", "js"))
        ]
        host.pr["changed_files"] = 4
        host.scan()
        for request in host.inputs:
            self.assertEqual(len(request["diff"]), 4)
            self.assertIn("file_3.js", request["diff"])

    def test_oversized_notes_leave_room_for_source(self) -> None:
        self.setup_project()
        host = Host(self)
        host.files = [
            {
                "filename": path,
                "status": "added",
                "patch": "@@ -0,0 +1 @@\n+" + "x" * 90000,
                "changes": 1,
            }
            for path in ("a.md", "b.txt", "c.md", "d.md", "src/app.py")
        ]
        host.pr["changed_files"] = len(host.files)
        host.scan()
        for request in host.inputs:
            self.assertIn("src/app.py", request["diff"])
            self.assertEqual(len(request["diff"]), 4)

    def test_documentation_does_not_displace_changed_code_in_context(self) -> None:
        self.setup_project()
        host = Host(self)
        host.files = [
            dict(host.files[0], filename=f"docs/part{i}.md") for i in range(8)
        ] + host.files
        host.pr["changed_files"] = len(host.files)
        host.scan()
        self.assertIn("src/app.py", host.inputs[0]["repository"]["files"])
        self.assertEqual(len(host.inputs[0]["diff"]), 9)

    def test_masks_test_token_setting_without_losing_the_rest_of_the_example(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        name = "src/test/test_example.py"
        snippet = (
            '@@ -0,0 +1,3 @@\n+    SERVICE_AUTH_TOKEN="private-test-value",  # fixture\n'
            "+def test_timeout():\n+    assert elapsed()"
        )
        host.files.append({"filename": name, "status": "added", "patch": snippet, "changes": 3})
        host.pr["changed_files"] = 2
        host.scan()
        self.assertEqual(host.jobs, 2)
        self.assertNotIn("private-test-value", json.dumps(host.inputs))
        for request in host.inputs:
            diff = request["diff"]
            self.assertIn("test_timeout", diff[name]["patch"])
            self.assertIn("masked", diff[name]["patch"])
        row = self.call("dashboard")["projects"][0]["reviews"][0]
        self.assertEqual(row["result"]["scope"]["reviewed"], 2)
        self.assertIn("masked", str(host.inputs[0]["repository"]["limitations"]))

    def test_never_unmasks_a_source_token_or_a_second_secret_in_a_test(self) -> None:
        self.setup_project()
        host = Host(self)
        snippet = '@@ -0,0 +1 @@\n+    SERVICE_AUTH_TOKEN="private-test-value",'
        host.files.extend(
            [
                {"filename": "src/settings.py", "status": "added", "patch": snippet, "changes": 1},
                {
                    "filename": "src/test/test_example.py",
                    "status": "added",
                    "patch": snippet + '\n+password = "hidden"',
                    "changes": 2,
                },
                {
                    "filename": "src/test/test_repeat.py",
                    "status": "added",
                    "patch": snippet + '\n+assert header == "private-test-value"',
                    "changes": 2,
                },
            ]
        )
        host.pr["changed_files"] = len(host.files)
        host.scan()
        self.assertNotIn("private-test-value", json.dumps(host.inputs))
        self.assertNotIn("hidden", json.dumps(host.inputs))
        self.assertEqual(
            self.call("dashboard")["projects"][0]["reviews"][0]["result"]["scope"]["reviewed"], 1
        )

    def test_remapping_requires_the_new_repository(self) -> None:
        self.setup_project()
        self.assertTrue(self.call("project_saved", project="a", repository="other/app")["ok"])
        with patch("subprocess.Popen") as start:
            args = {"project": "a", "number": 7, "refresh": False}
            self.assertFalse(self.call("pr_review_started", **args, repository="acme/app")["ok"])
            start.assert_not_called()
            self.assertTrue(self.call("pr_review_started", **args, repository="other/app")["ok"])
            start.assert_called_once()

    def test_one_review_at_a_time_across_projects(self) -> None:
        self.setup_project()
        with patch("subprocess.Popen") as start:
            for project, repo, number, accepted in (
                ("a", "acme/app", 7, True),
                ("a", "acme/app", 9, False),
                ("b", "acme/web", 8, False),
            ):
                reply = self.call(
                    "pr_review_started",
                    project=project,
                    repository=repo,
                    number=number,
                    refresh=False,
                )
                self.assertEqual(reply["ok"], accepted)
            self.assertEqual(start.call_count, 1)

    def test_ticket_change_refreshes_review(self) -> None:
        self.setup_project()
        host = Host(self)
        host.scan()
        original = host.requirement
        host.requirement = "Also handle duplicate input."
        host.scan()
        self.assertEqual((host.jobs, len(host.writes)), (4, 2))
        host.requirement = original
        host.scan(refresh=True)
        self.assertEqual((host.jobs, len(host.writes)), (4, 2))

    def test_board_unavailable_does_not_trigger_a_duplicate_review(self) -> None:
        self.setup_project()
        host = Host(self)
        host.scan()
        host.board_offline = True
        host.scan(error="Board is unavailable. Check your Board share and try again.")
        self.assertEqual((host.jobs, len(host.writes)), (2, 1))
        self.assertEqual(self.call("overview")["count"], 1)

    def test_blocked_review_can_be_retried_on_the_same_commit(self) -> None:
        self.setup_project()
        host = Host(self)
        host.stop = "max_tokens"
        host.scan()
        host.stop = "end_turn"
        host.scan()
        host.scan(refresh=True)
        self.assertEqual((host.jobs, len(host.writes)), (3, 2))
        self.assertIn("Verdict: Ready for review", host.writes[-1][1]["body"])

    def test_same_head_with_findings_reuses_review_and_comment(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.scan()
        host.scan()
        self.assertEqual((host.diffs, host.jobs, len(host.writes)), (1, 2, 1))
        self.assertEqual(self.call("overview")["count"], 1)
        saved = self.call("dashboard")["projects"][0]["reviews"][0]
        self.assertEqual(saved["head"], host.pr["head"]["sha"])
        self.assertEqual(saved["result"]["comment_id"], 123)

    def test_partial_and_no_code_reports_are_reused_until_inputs_change(self) -> None:
        self.setup_project()
        host = Host(self)
        host.pr["changed_files"] = 2
        host.scan()
        host.scan()
        self.assertEqual((host.diffs, host.jobs, len(host.writes)), (1, 2, 1))
        host.pr["head"]["sha"] = "d" * 40
        host.pr["changed_files"] = 1
        host.files[0]["filename"] = "image.png"
        host.scan()
        host.scan()
        self.assertEqual((host.diffs, host.jobs, len(host.writes)), (2, 2, 2))
        self.assertEqual(self.call("overview")["count"], 2)

    def test_returning_to_an_earlier_head_restores_its_review_and_history(self) -> None:
        self.setup_project()
        host = Host(self)
        host.scan()
        host.pr["head"]["sha"] = "d" * 40
        host.bug()
        host.scan()
        host.pr["head"]["sha"] = "a" * 40
        host.scan()
        self.assertEqual((host.diffs, host.jobs, len(host.writes)), (2, 4, 2))
        latest = self.call("dashboard")["projects"][0]["reviews"][0]
        self.assertEqual(latest["head"], "a" * 40)
        self.assertEqual(latest["result"]["status"], "ready")
        history = trick.call(
            "review_history",
            app_support=self.folder,
            env={"TRICK_CALLER_ROLE": "owner"},
            params={"review": str(latest["id"])},
        )
        self.assertEqual([r["head"] for r in history["reviews"]], ["a" * 40, "d" * 40])

    def test_non_code_changes_do_not_consume_recoveries(self) -> None:
        self.setup_project()
        host = Host(self)
        code = host.files[0]
        host.files = [
            {"filename": f"evidence/{i}.PNG", "status": "added", "changes": 0} for i in range(29)
        ] + [{**code, "filename": path} for path in ("pic.jpg", "notes.pdf", "logo.svg")]
        del code["patch"]
        host.files.append(code)
        host.pr["changed_files"] = len(host.files)
        host.scan()
        self.assertEqual(list(host.inputs[0]["diff"]), ["src/app.py"])
        self.assertFalse(any("evidence/" in path for path in host.calls))
        result = self.call("dashboard")["projects"][0]["reviews"][0]["result"]
        self.assertEqual(result["scope"]["excluded"], 32)
        self.assertEqual(result["scope"]["total"], 1)
        self.assertEqual(result["status"], "ready")

    def test_recovers_missing_patch_using_merge_base(self) -> None:
        self.setup_project()
        host = Host(self)
        del host.files[0]["patch"]
        host.scan()
        data = host.inputs[0]["diff"]["src/app.py"]
        self.assertEqual(data["before"], "return x\n")
        self.assertEqual(data["after"], "return y\n")
        row = self.call("dashboard")["projects"][0]["reviews"][0]
        row = trick.call(
            "review_history",
            app_support=self.folder,
            env={"TRICK_CALLER_ROLE": "owner"},
            params={"review": str(row["id"])},
        )["reviews"][0]
        self.assertEqual(row["result"]["scope"]["recovered"], ["src/app.py"])

    def test_non_code_only_skips_claude_and_does_not_claim_ready(self) -> None:
        self.setup_project()
        host = Host(self)
        host.files = [
            {**host.files[0], "filename": path}
            for path in (
                "hero.webp",
                "chart.svg",
                "package.json",
                "go.mod",
                "Cargo.toml",
                "build.yaml",
                "vite.config.ts",
                "Package.swift",
                ".eslintrc.js",
                "build.gradle.kts",
                "package-lock.json",
                "assets/logo.jpg",
                ".env",
                "archive.bin",
            )
        ]
        host.pr["changed_files"] = len(host.files)
        host.scan()
        result = self.call("dashboard")["projects"][0]["reviews"][0]["result"]
        self.assertEqual(result["status"], "no_code")
        self.assertIn("Verdict: No reviewable changes", host.writes[-1][1]["body"])
        self.assertEqual(result["scope"]["total"], 0)
        self.assertEqual(result["scope"]["excluded"], len(host.files))
        self.assertFalse(result["scope"]["incomplete"])
        self.assertFalse(any("/contents/" in path for path in host.calls))
        host.pr["changed_files"] += 1
        host.scan()
        result = self.call("dashboard")["projects"][0]["reviews"][0]["result"]
        self.assertEqual(result["status"], "partial")
        self.assertTrue(result["scope"]["incomplete"])
        self.assertEqual(host.jobs, 0)
        self.assertNotIn("/graphql", host.calls)

    def test_source_and_documentation_in_both_passes(self) -> None:
        self.setup_project()
        host = Host(self)
        paths = [
            "app.tsx",
            "AGENTS.md",
            "notes.TXT",
            "guide.markdown",
            "intro.mdx",
            "test.py",
            "tests/test_config.py",
            "src/manifest.test.ts",
            "manifest-parser.ts",
            "card.mustache",
            "settings.j2",
            "run.sh",
            "schema.sql",
            "app.scss",
            "page.svelte",
            "index.html",
        ]
        host.files = [{**host.files[0], "filename": path} for path in paths]
        host.pr["changed_files"] = len(paths)
        host.scan()
        self.assertEqual([list(data["diff"]) for data in host.inputs], [paths, paths])
        host.files = [dict(host.files[0], filename="README.md")]
        host.pr["changed_files"] = 1
        host.scan(refresh=True)
        self.assertEqual(list(host.inputs[-1]["diff"]), ["README.md"])

    def test_rename_across_code_boundary_only_reads_the_source_side(self) -> None:
        self.setup_project()
        for old, new, status in (
            ("src/app.py", "old.png", "removed"),
            ("notes.svg", "src/app.py", "added"),
        ):
            host = Host(self)
            if status == "removed":
                host.pr["head"]["sha"] = "d" * 40
            host.files[0].update(filename=new, previous_filename=old, status="renamed")
            host.scan(refresh=True)
            change = host.inputs[0]["diff"]["src/app.py"]
            self.assertEqual(change["status"], status)
            self.assertFalse(any("old.png" in path or "notes.svg" in path for path in host.calls))

    def test_no_readable_files_skips_claude(self) -> None:
        self.setup_project()
        host = Host(self)
        host.files = [
            {"filename": "x.py", "changes": 0, "patch": "Binary files differ"},
            {"filename": "secrets.py", "changes": 1, "patch": "+PRIVATE"},
        ]
        host.pr["changed_files"] = 2
        host.scan()
        self.assertEqual(host.jobs, 0)
        row = self.call("dashboard")["projects"][0]["reviews"][0]
        self.assertEqual(row["result"]["status"], "partial")
        self.assertNotIn("PRIVATE", json.dumps(row))

    def test_incomplete_file_list_and_partial_model_reply(self) -> None:
        self.setup_project()
        host = Host(self)
        host.pr["changed_files"] = 2
        host.scan()
        self.assertEqual(host.jobs, 2)
        self.assertEqual(
            self.call("dashboard")["projects"][0]["reviews"][0]["result"]["status"], "partial"
        )
        host.pr["changed_files"] = 1
        host.stop = "max_tokens"
        host.scan()
        self.assertEqual(host.jobs, 3)
        self.assertIn("Verdict: Blocked", host.writes[-1][1]["body"])
        self.assertEqual(
            self.call("dashboard")["projects"][0]["reviews"][0]["result"]["status"], "blocked"
        )

    def test_listing_open_prs_never_starts_a_review(self) -> None:
        self.setup_project()
        host = Host(self)
        host.paged = True
        with patch("services.github", side_effect=host.github), patch("subprocess.Popen") as start:

            def page(n: int) -> dict[str, Any]:
                return trick.call(
                    "open_pulls",
                    app_support=self.folder,
                    env={"TRICK_CALLER_ROLE": "owner"},
                    params={"project": "a", "page": str(n)},
                )

            self.assertTrue(page(1)["more"])
            second = page(2)
            self.assertFalse(second["more"])
            self.assertEqual(second["repository"], "acme/app")
            self.assertEqual(
                second["pulls"],
                [
                    {
                        "number": 7,
                        "title": "Fix wallet",
                        "draft": False,
                        "ticket": "APP-1",
                        "head": "a" * 40,
                        "base": "c" * 40,
                    }
                ],
            )
            start.assert_not_called()
        self.assertEqual(len(host.calls), 2)
        self.assertEqual(self.call("overview")["count"], 0)

    def test_only_selected_pr_is_read_and_other_results_survive(self) -> None:
        self.setup_project()
        host = Host(self)
        host.scan(number=9)
        self.assertFalse(any("/pulls?" in call or "/pulls/7" in call for call in host.calls))
        self.assertEqual((host.diffs, host.jobs), (1, 2))
        host.scan()
        self.assertEqual(
            [r["number"] for r in self.call("dashboard")["projects"][0]["reviews"]], [9, 7]
        )

    def test_no_bulk_fallback_or_stale_repository(self) -> None:
        self.setup_project()
        with patch("subprocess.Popen") as start:
            args = {"project": "a", "refresh": False}
            self.assertFalse(self.call("review_started", **args)["ok"])
            for fields in (
                {},
                {"number": 0},
                {"number": -1},
                {"number": True},
                {"number": "7"},
                {"number": [7, 9]},
            ):
                self.assertFalse(
                    self.call("pr_review_started", repository="acme/app", **args, **fields)["ok"]
                )
            self.assertFalse(
                self.call("pr_review_started", repository="acme/other", number=7, **args)["ok"]
            )
            start.assert_not_called()

    def test_closed_or_retargeted_pr_never_starts_claude(self) -> None:
        self.setup_project()
        host = Host(self)
        host.pr["state"] = "closed"
        host.scan(error="Choose an open PR targeting release/next.")
        host.pr["state"] = "open"
        host.pr["base"]["ref"] = "main"
        host.scan(error="Choose an open PR targeting release/next.")
        self.assertEqual((host.diffs, host.jobs), (0, 0))


class Host:
    def __init__(self, test: Ship) -> None:
        self.test = test
        self.diffs = self.jobs = 0
        self.inputs: list[dict[str, Any]] = []
        self.files: list[dict[str, Any]] = [
            {
                "filename": "src/app.py",
                "patch": "@@ -1 +1 @@\n-return x\n+return y",
                "changes": 2,
                "status": "modified",
            }
        ]
        self.progress: list[tuple[int, str]] = []
        self.pr: dict[str, Any] = {
            "number": 7,
            "title": "Fix wallet",
            "head": {"ref": "feature/app-1", "sha": "a" * 40, "repo": {"full_name": "acme/app"}},
            "base": {"ref": "release/next", "sha": "c" * 40},
            "state": "open",
            "draft": False,
            "changed_files": 1,
        }
        self.board_offline = False
        self.move_head = False
        self.reject_comment = False
        self.writes: list[tuple[str, dict[str, Any]]] = []
        self.calls: list[str] = []
        self.findings: list[dict[str, str]] = []
        self.performance: list[dict[str, str]] = []
        self.ci = "success"
        self.requirement = "Handle missing data."
        self.stop = "end_turn"
        self.paged = False

    def bug(self) -> None:
        self.findings = [
            {
                "path": "src/app.py",
                "severity": "medium",
                "evidence": "Missing y",
                "test": "Empty input",
            }
        ]

    def record_progress(self) -> None:
        project = self.test.call("dashboard")["projects"][0]
        self.progress.append((project.get("active_pr", 0), project.get("phase", "")))

    def github(self, path: str, body: dict[str, Any] | None = None) -> Any:  # noqa: ANN401, PLR0912
        self.calls.append(path)
        if body is not None:
            self.writes.append((path, body))
            if path.endswith("/comments"):
                self.record_progress()
                if self.reject_comment:
                    raise Fail("GitHub returned HTTP 403.")
                return {"id": 123}
        if "/check-runs?" in path:
            runs = (
                []
                if self.ci == "missing"
                else [
                    {
                        "id": 1,
                        "name": "check",
                        "head_sha": self.pr["head"]["sha"],
                        "status": "in_progress" if self.ci == "pending" else "completed",
                        "conclusion": self.ci,
                    }
                ]
            )
            return {"total_count": len(runs), "check_runs": runs}
        if "/status?" in path:
            if self.move_head:
                self.pr = {**self.pr, "head": {**self.pr["head"], "sha": "f" * 40}}
            return {
                "sha": self.pr["head"]["sha"],
                "state": "pending",
                "statuses": [],
                "total_count": 0,
            }
        if "/pulls?" in path:
            if self.paged and path.endswith("page=1"):
                return [{**self.pr, "state": "closed"}] * 100
            return [self.pr, {**self.pr, "number": 8, "base": {"ref": "main"}}]
        if path.endswith("/pulls/9"):
            return {**self.pr, "number": 9, "head": {**self.pr["head"], "sha": "a" * 40}}
        if path.endswith("/pulls/7"):
            return self.pr
        if "/files?" in path:
            self.diffs += 1
            return self.files
        if "/git/trees/" in path:
            return {"tree": [{"path": "src/app.py", "type": "blob", "mode": "100644", "size": 9}]}
        if "/compare/" in path:
            return {"merge_base_commit": {"sha": "b" * 40}}
        if path.endswith("/contents/src/app.py?ref=" + "b" * 40):
            return {"encoding": "base64", "content": "cmV0dXJuIHgK"}
        if path.endswith("/contents/src/app.py?ref=" + "a" * 40):
            return {"encoding": "base64", "content": "cmV0dXJuIHkK"}
        if "/contents/" in path:
            return None
        raise AssertionError(path)

    def connector(self, path: str, body: dict[str, Any] | None = None) -> Any:  # noqa: ANN401
        if path == "queries/list_models":
            return {"models": [{"id": "claude-latest"}, {"id": "old"}]}
        if path == "events/message_started":
            self.record_progress()
            assert body and body["model"] == "claude-latest"
            message = body["messages"]
            part = 2
            while f"messages_{part}" in body:
                message += body[f"messages_{part}"]
                part += 1
            self.inputs.append(json.loads(message))
            self.jobs += 1
            return {"job_id": str(self.jobs)}
        report: dict[str, Any] = {"summary": "Checked", "findings": self.findings}
        if "ticket" not in self.inputs[-1]:
            report = {
                name: {"summary": "Checked", "findings": []}
                for name in ("standards", "security", "performance", "coverage", "ux")
            }
            report["standards"]["findings"] = self.findings
            report["performance"]["findings"] = self.performance
        return {
            "status": "done",
            "model": "claude-latest",
            "text": json.dumps(report),
            "stop_reason": self.stop,
        }

    def board(self, name: str, **params: str) -> dict[str, Any]:
        if self.board_offline:
            raise Fail("Board is unavailable. Check your Board share and try again.")
        if name == "board":
            return {"lanes": [{"cards": [{"key": "APP-1", "id": "1"}]}]}
        assert name == "card" and params["id"] == "1"
        return {"key": "APP-1", "description": self.requirement}

    def scan(
        self,
        refresh: bool = False,
        number: int = 7,
        error: str = "",
        project_id: str = "a",
    ) -> None:

        with (
            patch("subprocess.Popen") as start,
            patch("board.query", side_effect=self.board),
            patch("worker.github", side_effect=self.github),
            patch("services.github", side_effect=self.github),
            patch("worker.connector", side_effect=self.connector),
            patch("time.sleep"),
        ):
            start.side_effect = lambda args, **kw: worker.run(
                args[-3], int(args[-2]), bool(int(args[-1]))
            )
            assert self.test.call(
                "pr_review_started",
                project=project_id,
                repository="acme/app",
                number=number,
                refresh=refresh,
            )["ok"]
            project = self.test.call("dashboard")["projects"][0]
            assert project["error"] == error, project


class TicketBoard:
    def __init__(self, test: Ship) -> None:
        self.test = test
        with patch("subprocess.run") as command:
            command.return_value.stdout = json.dumps(
                {"boards": [{"id": 13, "prefix": "APP", "github_sync": {"repo": "acme/app"}}]}
            )
            assert test.call("projects_synced")["ok"]
        self.host = Host(test)
        self.host.bug()
        self.host.scan(project_id="13")
        self.card: dict[str, Any] = {}
        self.events: list[str] = []
        self.lost_reply = False
        self.wrong_card: dict[str, Any] = {}
        self.move_head = False
        self.ignore_cycle = False
        self.move_cycle = False
        self.view: dict[str, Any] = {
            "board": {"id": 13, "me_id": "member", "my_role": "edit"},
            "members": [{"id": "member"}],
            "cycles": [{"id": 101, "is_active": True}],
            "lanes": [{"key": "backlog", "cards": []}, {"key": "todo", "cards": []}],
        }

    def command(self, args: list[str], **kwargs: object) -> Any:  # noqa: ANN401

        assert args[2] == "com.camila.board"
        name = args[3]
        if args[1] == "query":
            assert args[4] == ("board_id=13" if name == "board" else "id=500")
            return SimpleNamespace(
                stdout=json.dumps(
                    self.view if name == "board" else {**self.card, **self.wrong_card}
                )
            )
        payload = json.loads(args[4])
        self.events.append(name)
        assert payload.pop("via") == "Ship"
        if name == "card_added":
            self.card = {**payload, "id": 500, "key": "APP-123"}
            if self.ignore_cycle:
                self.card.pop("cycle_id")
            if self.move_cycle:
                self.view["cycles"][0]["id"] = 102
            self.view["lanes"][0]["cards"].append(
                {"id": 500, "key": "APP-123", "title": payload["title"]}
            )
            if self.lost_reply:
                raise OSError
            if self.move_head:
                self.host.pr["head"]["sha"] = "f" * 40
            return SimpleNamespace(stdout=json.dumps({"id": 500, "key": "APP-123"}))
        assert payload["id"] == 500
        self.card.update(payload)
        return SimpleNamespace(stdout='{"ok":true}')

    def start(self, *, replace: bool = False, review: int = 1) -> dict[str, Any]:
        with (
            patch("subprocess.Popen") as launch,
            patch("subprocess.run", side_effect=self.command),
            patch("services.github", side_effect=self.host.github),
        ):
            launch.side_effect = lambda args, **kw: worker.run(
                args[-3], int(args[-2]), False, ticket=args[-1]
            )
            return self.test.call("fix_ticket_started", review=review, replace_pending=replace)

    def project(self) -> dict[str, Any]:
        result: dict[str, Any] = self.test.call("dashboard")["projects"][0]
        return result
