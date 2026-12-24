from __future__ import annotations

import base64
import json
import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path
from typing import Any
from unittest.mock import patch

import board
import worker
from app import trick
from pana_trick import Fail

BOARDS = {
    "boards": [
        {"id": "a", "prefix": "APP", "github_sync": {"repo": ""}},
        {"id": "b", "prefix": "WEB", "github_sync": {"repo": "acme/web"}},
    ]
}


class ShipCase(unittest.TestCase):
    """An owner with two Board projects, one connected to acme/app."""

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


class Ship(ShipCase):
    def test_squash_only_selected_pr_at_confirmed_revision(self) -> None:
        self.setup_project()
        host = Host(self)
        host.scan()
        with (
            patch("services.credentials", return_value={}),
            patch("services.HTTPSConnection") as https,
        ):
            conn = https.return_value
            response = conn.getresponse.return_value
            response.status = 200
            response.read.side_effect = [
                json.dumps(host.pr).encode(),
                json.dumps({"merged": True, "sha": "b" * 40}).encode(),
            ]
            reply = self.call(
                "pr_squash_merged",
                project="a",
                repository="acme/app",
                number=7,
                head="a" * 40,
                base="c" * 40,
            )
            self.assertEqual(reply, {"ok": True, "sha": "b" * 40})
            get, put = conn.request.call_args_list
            self.assertEqual(get.args[:2], ("GET", "/repos/acme/app/pulls/7"))
            self.assertEqual(put.args[:2], ("PUT", "/repos/acme/app/pulls/7/merge"))
            self.assertEqual(json.loads(put.args[2]), {"merge_method": "squash", "sha": "a" * 40})
        self.assertEqual(self.call("overview")["count"], 1)

    def test_no_merge_if_selection_or_live_pr_changed(self) -> None:
        self.setup_project()
        host = Host(self)
        host.scan()
        args = {
            "project": "a",
            "repository": "acme/app",
            "number": 7,
            "head": "a" * 40,
            "base": "c" * 40,
        }
        with patch("services.github") as github:
            for change in (
                {"repository": "elsewhere/app"},
                {"number": 0},
                {"head": ""},
                {"base": "?"},
            ):
                self.assertFalse(self.call("pr_squash_merged", **(args | change))["ok"])
            github.assert_not_called()
            for live_change in (
                {"draft": True},
                {"mergeable": False},
                {"state": "closed"},
                {"number": 9},
                {"base": {"ref": "main", "sha": "c" * 40}},
                {"base": {"ref": "release/next", "sha": "b" * 40}},
                {"head": {"sha": "d" * 40}},
            ):
                github.reset_mock()
                github.return_value = host.pr | live_change
                self.assertFalse(self.call("pr_squash_merged", **args)["ok"])
                self.assertEqual(github.call_count, 1)
            github.side_effect = [host.pr, {"merged": False}]
            self.assertFalse(self.call("pr_squash_merged", **args)["ok"])

            github.reset_mock()
            github.side_effect = [host.pr, {"merged": True, "sha": "?"}]
            self.assertFalse(self.call("pr_squash_merged", **args)["ok"])
            self.assertEqual(github.call_count, 2)
            github.reset_mock()
            github.side_effect = [host.pr, Fail("Network interrupted")]
            result = self.call("pr_squash_merged", **args)
            self.assertIn("unconfirmed", result["error"])
            self.assertEqual(github.call_count, 2)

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
            "partial_review_retried",
            "open_pulls",
            "ci_refreshed",
            "dashboard",
            "overview",
        ]:
            self.assertFalse(
                trick.call(name, app_support=self.folder, env={"TRICK_CALLER_ROLE": "guest"})["ok"]
            )

    def test_low_findings_are_suggestions_without_a_fix_request(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.findings[0]["severity"] = "low"
        host.scan()
        host.scan()
        self.assertEqual(host.jobs, 2)
        self.assertEqual(len(host.writes), 1)
        body = host.writes[0][1]["body"]
        self.assertIn("**Verdict: PASS** · Ready with suggestions", body)
        self.assertIn("1 low", body)
        self.assertIn("Missing y", body)
        result = self.call("dashboard")["projects"][0]["reviews"][0]["result"]
        self.assertEqual(result["status"], "suggestions")
        self.assertEqual(result["severity"], {"low": 1})
        with patch("services.github", side_effect=host.github):
            self.assertFalse(self.call("paco_request_prepared", review=1)["ok"])

    def test_saved_low_review_respects_ci_without_reposting(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.findings[0]["severity"] = "low"
        host.ci = "missing"
        host.scan()
        self.assertIn("**Verdict: PASS** · CI unverified", host.writes[0][1]["body"])
        with closing(sqlite3.connect(Path(self.folder) / "data.db", autocommit=True)) as db:
            db.execute("""UPDATE reviews SET result=json_set(result,'$.status','findings')""")
        self.assertEqual(
            self.call("dashboard")["projects"][0]["reviews"][0]["result"]["status"], "ci"
        )
        history = trick.call(
            "review_history",
            app_support=self.folder,
            env={"TRICK_CALLER_ROLE": "owner"},
            params={"review": "1"},
        )
        self.assertEqual(history["reviews"][0]["result"]["status"], "ci")
        host.ci = "success"
        host.scan(refresh=True)
        self.assertEqual(
            self.call("dashboard")["projects"][0]["reviews"][0]["result"]["status"], "suggestions"
        )
        host.ci = "failure"
        host.scan(refresh=True)
        self.assertEqual(
            self.call("dashboard")["projects"][0]["reviews"][0]["result"]["status"], "ci"
        )
        self.assertEqual((host.jobs, len(host.writes)), (2, 1))

    def test_failed_ci_recheck_invalidates_legacy_low_only_verdict(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.findings[0]["severity"] = "low"
        host.scan()
        with closing(sqlite3.connect(Path(self.folder) / "data.db", autocommit=True)) as db:
            db.execute("""UPDATE reviews SET result=json_set(result,'$.status','findings')""")
        self.assertEqual(
            self.call("dashboard")["projects"][0]["reviews"][0]["result"]["status"], "suggestions"
        )
        with (
            patch("worker.github", side_effect=Fail("Offline")),
            patch("subprocess.Popen") as start,
        ):
            start.side_effect = lambda args, **kw: worker.run(args[-3], int(args[-2]), args[-1])
            self.assertTrue(self.call("ci_refreshed", review=1)["ok"])
        row = self.call("dashboard")["projects"][0]["reviews"][0]
        self.assertEqual(row["result"]["status"], "ci")
        self.assertEqual(row["result"]["ci"]["state"], "unknown")

    def test_mixed_severities_keep_a_blocking_verdict(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.performance = [dict(host.findings[0], severity="low", evidence="Minor")]
        for severity in ("medium", "high", "critical"):
            host.findings[0]["severity"] = severity
            host.requirement = severity
            host.scan()
            body = host.writes[-1][1]["body"]
            self.assertIn("**Verdict: NOT PASS** · Needs fixes", body)
            self.assertIn("1 " + severity, body)
            self.assertIn("1 low", body)

    def test_upgrade_keeps_saved_reviews_when_the_request_table_is_missing(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.scan()
        with closing(sqlite3.connect(Path(self.folder) / "data.db", autocommit=True)) as db:
            db.execute("DROP TABLE paco_requests")
            db.execute("PRAGMA user_version=8")
        row = self.call("dashboard")["projects"][0]["reviews"][0]
        self.assertEqual(row["result"]["comment_id"], 123)
        with patch("services.github", side_effect=host.github):
            self.assertTrue(self.call("paco_request_prepared", review=row["id"])["ok"])
            self.assertFalse(self.call("paco_request_prepared", review=row["id"])["ok"])

    def test_an_older_draft_needs_a_new_slack_confirmation(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.scan()
        with patch("services.github", side_effect=host.github):
            self.assertTrue(self.call("paco_request_prepared", review=1)["ok"])
            # Simulate upgrading an installation with an unconfirmed session draft.
            with closing(sqlite3.connect(Path(self.folder) / "data.db", autocommit=True)) as db:
                db.execute("PRAGMA user_version=8")
            self.assertFalse(self.call("paco_request_confirmed", review=1)["ok"])
            self.assertTrue(self.call("paco_request_prepared", review=1)["ok"])
            self.assertEqual(self.call("dashboard")["projects"][0]["reviews"][0]["paco"], "pending")
            self.assertTrue(self.call("paco_request_confirmed", review=1)["ok"])

    def area_review(self) -> Host:
        with patch("board.projects", return_value=[("a", "ARE", "TuGestion-com/Area-CDMX")]):
            self.assertTrue(self.call("projects_synced")["ok"])
        host = Host(self)
        host.ticket = "ARE-1"
        host.pr["head"]["ref"] = "feature/are-1"
        host.pr["head"]["repo"]["full_name"] = "TuGestion-com/Area-CDMX"
        host.bug()
        host.scan()
        return host

    def test_conflict_request_without_review_rechecks_revision_and_claims_once(self) -> None:
        self.setup_project()
        host = Host(self)
        host.pr["mergeable"] = False
        env = {"TRICK_CALLER_ROLE": "owner"}

        def listed() -> dict[str, Any]:
            page = trick.call(
                "open_pulls", app_support=self.folder, env=env, params={"project": "a", "page": "1"}
            )
            return dict(page["pulls"][0])

        with patch("services.github", side_effect=host.github):
            approval = listed()["approval"]
            fields = {"project": "a", "number": 7, "approval": approval}

            def draft() -> dict[str, Any]:
                return trick.call(
                    "paco_conflict_draft",
                    app_support=self.folder,
                    env=env,
                    params={"project": "a", "number": "7", "approval": approval},
                )

            result = draft()
            self.assertTrue(result["ok"], result)
            self.assertEqual(result["ticket"], "APP-1")
            self.assertIn("https://github.com/acme/app/pull/7", result["text"])
            self.assertIn("Resolve only the merge conflicts with release/next", result["text"])
            self.assertIn("a" * 40, result["text"])
            self.assertIn("c" * 40, result["text"])
            self.assertNotIn("issuecomment", result["text"])
            for change in (
                {"mergeable": True},
                {"mergeable": None},
                {"state": "closed"},
                {"title": "Changed"},
                {"base": {"ref": "release/next", "sha": "e" * 40}},
                {"head": {"ref": "APP-1", "sha": "e" * 40}},
            ):
                with patch.dict(host.pr, change):
                    self.assertFalse(draft()["ok"])
                    self.assertFalse(self.call("paco_conflict_confirmed", **fields)["ok"])
            self.assertEqual(self.call("paco_conflict_confirmed", **fields), {"ok": True})
            self.assertTrue(listed()["conflict_confirmed"])
            self.assertEqual(self.call("dashboard")["projects"][0]["conflict_count"], 1)
            self.assertFalse(self.call("paco_conflict_confirmed", **fields)["ok"])
            self.assertFalse(draft()["ok"])
            self.assertEqual(host.writes, [])

    def test_conflict_confirmation_is_independent_of_review_fix_requests(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.scan()
        host.pr["mergeable"] = False
        with patch("services.github", side_effect=host.github):
            self.assertTrue(self.call("paco_request_prepared", review=1)["ok"])
            self.assertTrue(
                self.call(
                    "paco_conflict_confirmed",
                    project="a",
                    number=7,
                    approval=board.approval("a", "acme/app", "APP", host.pr),
                )["ok"]
            )
            self.assertTrue(self.call("paco_request_confirmed", review=1)["ok"])

    def test_paco_direct_one_live_claim_then_receipt(self) -> None:
        host = self.area_review()

        def state() -> str:
            return str(self.call("dashboard")["projects"][0]["reviews"][0]["paco"])

        with patch("services.github", side_effect=host.github):
            result = self.call("paco_send_requested", review=1)
            self.assertTrue(result["ok"], result)
            request = result["request"]
            self.assertEqual(state(), "queued")
            self.assertFalse(self.call("paco_send_requested", review=1)["ok"])
            self.assertFalse(self.call("paco_request_confirmed", review=1)["ok"])
            self.assertFalse(self.call("paco_request_prepared", review=1)["ok"])
            receipt = {"request": request, "channel": "C09LT1XTP0T", "ts": "1800000000.123456"}
            self.assertFalse(self.call("paco_sent", **receipt)["ok"])
            with patch.dict(host.pr["head"], {"sha": "f" * 40}):
                self.assertIn(
                    "PR changed", self.call("paco_send_claimed", request=request)["error"]
                )
            claimed = self.call("paco_send_claimed", request=request)
            self.assertEqual(claimed["channel"], receipt["channel"])
            self.assertIn(
                "https://github.com/TuGestion-com/Area-CDMX/pull/7#issuecomment-123 (ARE-1)",
                claimed["text"],
            )
            self.assertIn("at or above medium", claimed["text"])
            self.assertIn("a" * 40, claimed["text"])
            self.assertNotIn("Missing y", claimed["text"])
            self.assertEqual(state(), "claimed")
            self.assertFalse(self.call("paco_send_claimed", request=request)["ok"])
            self.assertFalse(self.call("paco_sent", **(receipt | {"channel": "other"}))["ok"])
            self.assertEqual(self.call("paco_sent", **receipt), {"ok": True})
            self.assertEqual(state(), "sent")
            self.assertFalse(self.call("paco_sent", **receipt)["ok"])
            self.assertFalse(self.call("paco_send_requested", review=1)["ok"])
            self.assertFalse(self.call("paco_request_prepared", review=1)["ok"])

    def test_paco_direct_expires_without_converting_a_draft(self) -> None:
        host = self.area_review()
        with patch("services.github", side_effect=host.github):
            with patch("time.time", return_value=1000):
                request = self.call("paco_send_requested", review=1)["request"]
            self.assertFalse(self.call("paco_send_claimed", request=request)["ok"])
            self.assertTrue(self.call("paco_request_prepared", review=1)["ok"])
            self.assertFalse(self.call("paco_send_requested", review=1)["ok"])
            self.assertFalse(self.call("paco_send_claimed", request=request)["ok"])
            self.assertTrue(self.call("paco_request_confirmed", review=1)["ok"])

    def test_paco_direct_rejects_other_projects(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.scan()
        with patch("services.github", side_effect=host.github):
            self.assertIn("Area-CDMX", self.call("paco_send_requested", review=1)["error"])
            self.assertTrue(self.call("paco_request_prepared", review=1)["ok"])

    def test_paco_legacy_comment_requires_a_confirmed_draft(self) -> None:
        host = self.area_review()
        with closing(sqlite3.connect(Path(self.folder) / "data.db", autocommit=True)) as conn:
            conn.execute("""UPDATE reviews SET result=json_remove(
                result,'$.publication','$.published_body') WHERE id=1""")
        host.writes[-1][1]["body"] += "\nAdditional instructions"
        with patch("services.github", side_effect=host.github):
            self.assertFalse(self.call("paco_send_requested", review=1)["ok"])
            self.assertTrue(self.call("paco_request_prepared", review=1)["ok"])

    def test_paco_direct_checks_published_comment_before_claim(self) -> None:
        host = self.area_review()
        with patch("services.github", side_effect=host.github):
            request = self.call("paco_send_requested", review=1)["request"]
            host.writes[-1][1]["body"] = "Edited after publication"
            self.assertIn(
                "comment changed", self.call("paco_send_claimed", request=request)["error"]
            )
            self.assertFalse(
                self.call(
                    "paco_sent", request=request, channel="C09LT1XTP0T", ts="1800000000.123456"
                )["ok"]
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
                {
                    "ok": True,
                    "repository": "acme/app",
                    "number": 7,
                    "head": "a" * 40,
                    "comment_id": 123,
                },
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

    def test_paco_explains_which_review_is_blocking_a_pending_request(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.scan()
        with patch("services.github", side_effect=host.github), patch("subprocess.Popen"):
            self.assertTrue(self.call("paco_request_prepared", review=1)["ok"])
            started = self.call(
                "pr_review_started",
                approval="a" * 64,
                project="a",
                repository="acme/app",
                number=8,
                refresh=False,
            )
            self.assertTrue(started["ok"])
            for event in ("paco_request_prepared", "paco_request_confirmed"):
                self.assertEqual(
                    self.call(event, review=1),
                    {
                        "ok": False,
                        "error": "Ship is reviewing PR #8. Wait for it to finish, "
                        "then ask Pana for the Paco draft for PR #7.",
                    },
                )
            self.assertEqual(self.call("dashboard")["projects"][0]["reviews"][0]["paco"], "pending")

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
            "**Verdict: NOT PASS** · Needs fixes",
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
        self.assertFalse(self.call("partial_review_retried", review=1)["ok"])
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

    def test_selected_review_requires_approval(self) -> None:
        self.setup_project()
        with patch("subprocess.Popen") as start:
            fields = {"project": "a", "repository": "acme/app", "number": 7, "refresh": False}
            self.assertFalse(self.call("pr_review_started", **fields)["ok"])
            self.assertFalse(self.call("pr_review_started", approval="", **fields)["ok"])
            start.assert_not_called()
            result = self.call("pr_review_started", approval="a" * 64, **fields)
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
            "**Verdict: NOT PASS** · Partial review",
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
        self.assertIn("**Verdict: NOT PASS** · Blocked", host.writes[-1][1]["body"])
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
        self.assertEqual(row["result"]["model"], "Pana AI")
        self.assertEqual(row["result"]["ticket"], "APP-1")
        self.assertEqual(row["number"], 7)
        host.scan()
        self.assertEqual((host.diffs, host.jobs), (1, 2))
        self.assertEqual(len(host.writes), 1)
        self.assertEqual(host.writes[0][0], "/repos/acme/app/issues/7/comments")
        self.assertIn("**Verdict: PASS** · Ready for review", host.writes[0][1]["body"])
        host.pr["head"]["sha"] = "b" * 40
        host.scan()
        self.assertEqual(self.call("overview")["count"], 2)
        self.assertEqual((host.diffs, host.jobs), (2, 4))
        host.scan(refresh=True)
        self.assertEqual((host.diffs, host.jobs, len(host.writes)), (2, 4, 2))

    def test_comment_distinguishes_unverified_ci_from_failed_checks(self) -> None:
        self.setup_project()
        host = Host(self)
        for outcomes, expected in (
            (("pending", "skipped", "neutral", "unknown"), "**Verdict: PASS** · CI unverified"),
            (("failure", "cancelled"), "**Verdict: NOT PASS** · CI failed or cancelled"),
        ):
            for outcome in outcomes:
                with self.subTest(outcome=outcome):
                    host.requirement = outcome
                    host.ci = outcome
                    host.scan()
                    self.assertIn(expected, host.writes[-1][1]["body"])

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
            self.assertIn("**Verdict: PASS** · CI unverified", host.writes[0][1]["body"])
            self.assertEqual(row["result"]["ci"]["head"], host.pr["head"]["sha"])
            self.assertEqual(host.jobs, 2)

    def test_ci_only_recheck_never_calls_models_or_comments(self) -> None:
        self.setup_project()
        host = Host(self)
        host.ci = "pending"
        host.scan()
        row = self.call("dashboard")["projects"][0]["reviews"][0]
        with (
            patch("worker.github", side_effect=host.github),
            patch("services.github", side_effect=host.github),
            patch("board.query", side_effect=host.board),
            patch("pana_jobs.notify") as notify,
            patch("subprocess.Popen") as start,
        ):
            start.side_effect = lambda args, **kw: worker.run(args[-3], int(args[-2]), args[-1])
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
            notify.assert_not_called()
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

    def test_large_review_covers_every_file_in_both_passes_and_posts_once(self) -> None:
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
        for ticket in (True, False):
            batches = [r["diff"] for r in host.inputs if ("ticket" in r) == ticket]
            self.assertEqual(len(batches), 2)
            self.assertCountEqual(
                [path for batch in batches for path in batch],
                [f["filename"] for f in host.files],
            )
            self.assertTrue(all(len(json.dumps(batch)) <= 400_000 for batch in batches))
        self.assertEqual(len(host.writes), 1)
        self.assertIn((7, "reviewing", "1/2"), host.progress)
        self.assertIn((7, "requirements", "2/2"), host.progress)
        self.assertIn("5 of 5 reviewable files", host.writes[0][1]["body"])
        self.assertIn("**Verdict: PASS**", host.writes[0][1]["body"])

    def test_single_large_patch_is_lossless_and_findings_count_once(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        patch_text = "@@ -1 +1 @@\n-old\n+" + "á" * 80000 + "END"
        host.files[0]["patch"] = patch_text
        host.scan()
        for ticket in (True, False):
            parts = [r["diff"] for r in host.inputs if ("ticket" in r) == ticket]
            self.assertGreater(len(parts), 1)
            self.assertTrue(all(len(json.dumps(part)) <= 400_000 for part in parts))
            self.assertEqual("".join(p["src/app.py"]["patch"] for p in parts), patch_text)
        body = host.writes[0][1]["body"]
        self.assertIn("1 of 1 reviewable files", body)
        self.assertIn("1 medium", body)
        self.assertEqual(body.count("Missing y"), 1)
        self.assertIn("Needs fixes", body)

    def test_failure_on_final_fragment_never_counts_a_partly_reviewed_file(self) -> None:
        self.setup_project()
        host = Host(self)
        host.files[0]["patch"] += "z" * 420000
        host.fail_job = 4
        host.scan()
        self.assertEqual(len(host.writes), 1)
        body = host.writes[0][1]["body"]
        self.assertIn("**Verdict: NOT PASS** · Blocked", body)
        self.assertIn("0 of 1 reviewable files", body)
        self.assertIn("src/app.py", body)
        self.assertIn("chunk 2 of 2", body)
        result = self.call("dashboard")["projects"][0]["reviews"][0]["result"]
        self.assertTrue(result["scope"]["incomplete"])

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
            args = {"project": "a", "number": 7, "refresh": False, "approval": "a" * 64}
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
                    approval="a" * 64,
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
        self.assertIn("**Verdict: PASS** · Ready for review", host.writes[-1][1]["body"])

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

    def test_retry_reassesses_posted_review_even_with_unverified_ci(self) -> None:
        self.setup_project()
        host = Host(self)
        host.ci = "missing"
        host.scan()
        host.scan(refresh=True)
        self.assertEqual(len(host.writes), 1)
        self.assertIn("CI unverified", host.writes[0][1]["body"])
        host.scan(retry=1)
        host.scan()
        self.assertEqual((host.diffs, host.jobs, len(host.writes)), (2, 4, 2))
        self.assertIn("CI unverified", host.writes[1][1]["body"])
        self.assertEqual(self.call("overview")["count"], 2)
        self.assertFalse(self.call("partial_review_retried", review=1)["ok"])

    def test_retry_reassesses_current_partial_review_on_confirmed_revision(self) -> None:
        self.setup_project()
        host = Host(self)
        host.pr["changed_files"] = 2
        host.scan()
        host.scan(refresh=True)
        self.assertEqual(len(host.writes), 1)
        host.pr["head"]["sha"] = "e" * 40
        host.scan(retry=1, error="PR changed. Refresh PRs and review the changes.")
        self.assertEqual((host.jobs, len(host.writes)), (2, 1))
        host.pr["head"]["sha"] = "a" * 40
        host.files.append(dict(host.files[0], filename="restored.py"))
        host.scan(retry=1)
        host.scan()
        self.assertEqual((host.diffs, host.jobs, len(host.writes)), (2, 4, 2))
        self.assertIn("2 of 2 reviewable files", host.writes[-1][1]["body"])
        self.assertIn("**Verdict: PASS**", host.writes[-1][1]["body"])
        self.assertEqual(self.call("overview")["count"], 2)
        self.assertFalse(self.call("partial_review_retried", review=1)["ok"])
        host.scan(retry=2)
        self.assertEqual((host.jobs, len(host.writes)), (6, 3))

    def test_blocked_retry_of_complete_review_cannot_restore_outdated_pass(self) -> None:
        self.setup_project()
        host = Host(self)
        host.scan()
        host.fail_job = 3
        host.scan(retry=1)
        self.assertIn("Blocked", host.writes[-1][1]["body"])
        host.bug()
        host.scan(refresh=True)
        self.assertIn("Needs fixes", host.writes[-1][1]["body"])

    def test_review_after_blocked_retry_does_not_restore_the_old_partial_result(self) -> None:
        self.setup_project()
        host = Host(self)
        host.pr["changed_files"] = 2
        host.scan()
        host.files.append(dict(host.files[0], filename="restored.py"))
        host.fail_job = 3
        host.scan(retry=1)
        self.assertIn("Blocked", host.writes[-1][1]["body"])
        host.scan(refresh=True)
        self.assertIn("2 of 2 reviewable files", host.writes[-1][1]["body"])
        self.assertIn("**Verdict: PASS**", host.writes[-1][1]["body"])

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

    def test_recovers_more_than_twelve_files_and_splits_large_snapshots(self) -> None:
        self.setup_project()
        host = Host(self)
        host.files = [{"filename": f"{i}.txt", "status": "added"} for i in range(13)]
        host.pr["changed_files"] = len(host.files)
        source = "test line\n" * 50000
        host.sources = {"0.txt": source, **{f"{i}.txt": "text" for i in range(1, 13)}}
        host.scan()
        for ticket in (True, False):
            parts = [r["diff"] for r in host.inputs if ("ticket" in r) == ticket]
            recovered = "".join(p["0.txt"]["after"] for p in parts if "0.txt" in p)
            self.assertEqual(len(recovered), len(source))
            self.assertEqual(recovered, source)
        self.assertIn("13 of 13 reviewable files", host.writes[0][1]["body"])
        self.assertIn("**Verdict: PASS**", host.writes[0][1]["body"])

    def test_non_code_only_skips_models_and_does_not_claim_ready(self) -> None:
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
        self.assertIn("**Verdict: NOT PASS** · No reviewable changes", host.writes[-1][1]["body"])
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

    def test_no_readable_files_skips_models(self) -> None:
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
        self.assertIn("**Verdict: NOT PASS** · Blocked", host.writes[-1][1]["body"])
        self.assertEqual(
            self.call("dashboard")["projects"][0]["reviews"][0]["result"]["status"], "blocked"
        )

    def test_conflicts_match_the_listed_head_and_base_or_remain_unknown(self) -> None:
        self.setup_project()
        pr = Host(self).pr
        items = [pr | {"node_id": str(n), "number": n} for n in range(7, 12)]
        node = {"headRefOid": "a" * 40, "baseRefOid": "c" * 40, "mergeable": "CONFLICTING"}
        nodes = [
            node | {"id": "7"},
            node | {"id": "8", "mergeable": "MERGEABLE"},
            node | {"id": "9", "mergeable": "UNKNOWN"},
            node | {"id": "10", "headRefOid": "b" * 40},
            node | {"id": "11", "baseRefOid": "b" * 40},
        ]
        for batch, expected in (
            ({"data": {"nodes": nodes}}, [True, False, None, None, None]),
            (Fail("Unavailable"), [None] * 5),
        ):
            with patch("services.github", side_effect=[items, batch]) as github:
                result = trick.call(
                    "open_pulls",
                    app_support=self.folder,
                    env={"TRICK_CALLER_ROLE": "owner"},
                    params={"project": "a", "page": "1"},
                )
                self.assertEqual([p["conflicts"] for p in result["pulls"]], expected)
                self.assertEqual(github.call_args.args[0], "/graphql")
                self.assertEqual(
                    github.call_args.args[1]["variables"]["ids"], ["7", "8", "9", "10", "11"]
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
                        "approval": board.approval("a", "acme/app", "APP", host.pr),
                        "conflicts": None,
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

    def test_closed_or_retargeted_pr_never_starts_models(self) -> None:
        self.setup_project()
        host = Host(self)
        host.pr["state"] = "closed"
        host.scan(error="Choose an open PR targeting release/next.")
        host.pr["state"] = "open"
        host.pr["base"]["ref"] = "main"
        host.scan(error="Choose an open PR targeting release/next.")
        self.assertEqual((host.diffs, host.jobs), (0, 0))

    def test_workflow_validation_preserves_history_and_uses_original_threshold(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        state = self.call("configuration")
        settings = state["settings"]
        workflow = settings["workflows"][0]
        workflow["steps"].append(
            dict(
                workflow["steps"][0], skill="validate", validation=True, previous=True, phase="once"
            )
        )
        workflow["overrides"] = {"posting": "ask", "language": "Spanish"}
        self.assertTrue(
            self.call("settings_saved", settings=json.dumps(settings), revision=0)["ok"]
        )
        host.scan()
        self.assertEqual(host.jobs, 3)
        self.assertEqual(host.writes, [])
        row = trick.call(
            "review_history",
            app_support=self.folder,
            env={"TRICK_CALLER_ROLE": "owner"},
            params={"review": "1"},
        )["reviews"][0]
        result = row["result"]
        self.assertEqual(result["publication"], "pending")
        self.assertEqual(result["status"], "ready")
        self.assertEqual(result["audit"][0]["original"]["severity"], "medium")
        self.assertNotIn("Missing y", result["draft_body"])
        with (
            patch("board.query", side_effect=host.board),
            patch("services.github", side_effect=host.github),
        ):
            action = {
                "review": 1,
                "publish": True,
                "body": "Revised wording",
                "draft_revision": result["draft_revision"],
            }
            self.assertTrue(self.call("publication_decided", **action)["ok"])
            self.assertFalse(self.call("publication_decided", **action)["ok"])
        self.assertEqual(host.writes[0][1]["body"], "Revised wording")

    def test_project_workflow_one_off_selection_and_snapshot(self) -> None:
        self.setup_project()
        settings = self.call("configuration")["settings"]
        settings["workflows"].append(
            dict(settings["workflows"][0], id="code", name="Code", overrides={"posting": "never"})
        )
        settings["projects"]["a"] = "code"
        self.assertTrue(
            self.call("settings_saved", revision=0, settings=json.dumps(settings))["ok"]
        )
        host = Host(self)
        host.scan()
        self.assertEqual(host.writes, [])
        original = settings["skills"][0]["instructions"]
        with (
            patch("subprocess.Popen"),
            patch("board.query", side_effect=host.board),
            patch("services.github", side_effect=host.github),
            patch("worker.github", side_effect=host.github),
            patch("pana_jobs.notify", side_effect=host.notify),
        ):
            run = self.call(
                "workflow_started",
                approval=board.approval("a", "acme/app", "APP", host.pr),
                project="a",
                repository="acme/app",
                number=7,
                workflow="standard",
                revision=1,
                retry=0,
                notify=False,
            )["run"]
            settings["skills"][0]["instructions"] = "A newer instruction"
            self.assertTrue(
                self.call("settings_saved", revision=1, settings=json.dumps(settings))["ok"]
            )
            with patch.dict("os.environ", TRICK_APP_SUPPORT=self.folder):
                worker.run(run, 7, "0")
        self.assertEqual(len(host.writes), 1)
        result = trick.call(
            "review_history",
            params={"review": "2"},
            app_support=self.folder,
            env={"TRICK_CALLER_ROLE": "owner"},
        )["reviews"][0]["result"]
        self.assertEqual(result["snapshot"][0]["skill"]["instructions"], original)
        host.scan()
        self.assertEqual(host.jobs, 6)
        self.assertEqual(len(host.writes), 1)
        self.assertEqual(
            self.call("dashboard")["projects"][0]["reviews"][0]["result"]["workflow"], "Code"
        )

    def test_exclusions_do_not_remove_ticket_requirement(self) -> None:
        self.setup_project()
        settings = self.call("configuration")["settings"]
        settings["defaults"].update(exclusions=["src/*"], posting="never")
        settings["workflows"][0]["steps"].pop()
        self.assertTrue(
            self.call("settings_saved", revision=0, settings=json.dumps(settings))["ok"]
        )
        host = Host(self)
        host.scan()
        self.assertEqual(
            self.call("dashboard")["projects"][0]["reviews"][0]["result"]["status"], "no_code"
        )
        host.pr["head"]["ref"] = "feature/unticketed"
        host.scan()
        self.assertEqual(
            self.call("dashboard")["projects"][0]["reviews"][0]["result"]["status"], "blocked"
        )
        self.assertEqual(host.jobs, 0)

    def test_optional_chunk_failure_can_be_covered_by_whole_review(self) -> None:
        self.setup_project()
        host = Host(self)
        settings = self.call("configuration")["settings"]
        steps = settings["workflows"][0]["steps"]
        steps[0]["required"] = False
        steps[1]["phase"] = "once"
        self.assertTrue(
            self.call("settings_saved", revision=0, settings=json.dumps(settings))["ok"]
        )
        host.fail_job = 1
        host.scan()
        result = self.call("dashboard")["projects"][0]["reviews"][0]["result"]
        self.assertEqual(result["status"], "ready")
        self.assertEqual(result["scope"]["reviewed"], 1)
        self.assertTrue(result["warnings"])

    def test_unconfirmed_draft_never_posts_again_from_cache(self) -> None:
        self.setup_project()
        host = Host(self)
        settings = self.call("configuration")["settings"]
        settings["defaults"]["posting"] = "ask"
        self.assertTrue(
            self.call("settings_saved", revision=0, settings=json.dumps(settings))["ok"]
        )
        host.scan()
        host.reject_comment = True
        with (
            patch("board.query", side_effect=host.board),
            patch("services.github", side_effect=host.github),
        ):
            reply = self.call(
                "publication_decided",
                review=1,
                publish=True,
                body="Edited",
                draft_revision=self.pending_draft()["draft_revision"],
            )
            self.assertIn("unconfirmed", reply["error"])
        host.reject_comment = False
        host.scan()
        self.assertEqual(len(host.writes), 1)
        self.assertEqual(host.jobs, 2)

    def test_unpublished_draft_tracks_ci_recheck(self) -> None:
        self.setup_project()
        host = Host(self)
        settings = self.call("configuration")["settings"]
        settings["defaults"].update(posting="ask", ci="strict")
        self.assertTrue(
            self.call("settings_saved", revision=0, settings=json.dumps(settings))["ok"]
        )
        host.scan()
        original = self.pending_draft()
        host.ci = "missing"
        host.scan(refresh=True)
        updated = self.pending_draft()
        self.assertIn("NOT PASS", updated["draft_body"])
        self.assertNotEqual(updated["draft_revision"], original["draft_revision"])
        with (
            patch("board.query", side_effect=host.board),
            patch("services.github", side_effect=host.github),
        ):
            for publish in (True, False):
                reply = self.call(
                    "publication_decided",
                    review=1,
                    publish=publish,
                    body="Edited",
                    draft_revision=original["draft_revision"],
                )
                self.assertIn("changed", reply["error"])
            self.assertTrue(
                self.call(
                    "publication_decided",
                    review=1,
                    publish=False,
                    body="",
                    draft_revision=updated["draft_revision"],
                )["ok"]
            )
        self.assertEqual(host.jobs, 2)
        self.assertFalse(host.writes)

    def pending_draft(self) -> dict[str, Any]:
        history = trick.call(
            "review_history",
            app_support=self.folder,
            env={"TRICK_CALLER_ROLE": "owner"},
            params={"review": "1"},
        )
        result: dict[str, Any] = history["reviews"][0]["result"]
        return result

    def test_optional_failure_threshold_and_private_cache(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        settings = self.call("configuration")["settings"]
        settings["workflows"][0]["steps"][1]["required"] = False
        settings["defaults"].update(posting="never", severity="high")
        self.assertTrue(
            self.call("settings_saved", revision=0, settings=json.dumps(settings))["ok"]
        )
        host.fail_job = 2
        host.scan()
        result = self.call("dashboard")["projects"][0]["reviews"][0]["result"]
        self.assertEqual(result["status"], "suggestions")
        self.assertTrue(result["warnings"])
        host.scan()
        self.assertEqual(host.jobs, 2)
        settings["skills"][0]["instructions"] = "Check handling of empty responses."
        self.assertTrue(
            self.call("settings_saved", revision=1, settings=json.dumps(settings))["ok"]
        )
        host.scan()
        self.assertEqual(host.jobs, 4)
        self.assertFalse(host.writes)

    def test_estimate_and_mixed_providers_with_validation(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        settings = self.call("configuration")["settings"]
        provider = {
            "id": "",
            "base": "https://gateway.example/v1",
            "name": "Team",
            "format": "anthropic",
            "model": "test",
        }
        with patch("services.request") as http:
            http.return_value = {
                "content": [{"type": "text", "text": '{"ok":true}'}],
                "stop_reason": "end_turn",
            }
            saved = self.call(
                "provider_saved",
                provider=json.dumps(provider),
                revision=0,
                key="fake-model-key",
                test=False,
            )
            steps = settings["workflows"][0]["steps"]
            steps.append(
                dict(
                    steps[0],
                    skill="validate",
                    phase="once",
                    previous=True,
                    validation=True,
                    provider=saved["id"],
                )
            )
            self.assertTrue(
                self.call("settings_saved", revision=1, settings=json.dumps(settings))["ok"]
            )
            with patch("services.github", side_effect=host.github):
                estimate = trick.call(
                    "review_estimate",
                    params={
                        "project": "a",
                        "repository": "acme/app",
                        "number": "7",
                        "workflow": "standard",
                    },
                    app_support=self.folder,
                    env={"TRICK_CALLER_ROLE": "owner"},
                )
            self.assertEqual(estimate["calls"], 3)
            self.assertEqual(host.jobs, 0)
            http.return_value["content"][0]["text"] = json.dumps(
                {
                    "summary": "Checked",
                    "decisions": [
                        {"id": 1, "action": "adjust", "severity": "low", "reason": "Cosmetic"}
                    ],
                }
            )
            host.scan()
            self.assertEqual(http.call_args.args[1], "/v1/messages")
            self.assertEqual(http.call_args.args[3]["x-api-key"], "fake-model-key")
            self.assertIn("Ready with suggestions", host.writes[0][1]["body"])
            self.assertNotIn("fake-model-key", json.dumps(host.writes))
            self.assertFalse(self.call("provider_removed", revision=2, provider=saved["id"])["ok"])


class Host:
    def __init__(self, test: ShipCase) -> None:
        self.test = test
        self.ticket = "APP-1"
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
        self.progress: list[tuple[int, str, str]] = []
        self.pr: dict[str, Any] = {
            "number": 7,
            "title": "Fix wallet",
            "head": {"ref": "feature/app-1", "sha": "a" * 40, "repo": {"full_name": "acme/app"}},
            "base": {"ref": "release/next", "sha": "c" * 40},
            "state": "open",
            "draft": False,
            "changed_files": 1,
        }
        self.sources: dict[str, str] = {}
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
        self.fail_job = 0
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
        self.progress.append(
            (project.get("active_pr", 0), project.get("phase", ""), project.get("chunk", ""))
        )

    def github(self, path: str, body: dict[str, Any] | None = None, *, timeout: int = 25) -> Any:  # noqa: ANN401, PLR0912
        self.calls.append(path)
        if body is not None:
            self.writes.append((path, body))
            if path.endswith("/comments"):
                self.record_progress()
                if self.reject_comment:
                    raise Fail("GitHub returned HTTP 403.")
                return {"id": 123}
        if path.endswith("/issues/comments/123"):
            return {
                "body": self.writes[-1][1]["body"],
                "issue_url": "https://api.github.com/repos/TuGestion-com/Area-CDMX/issues/7",
            }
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
            name = path.split("/contents/")[1].split("?", maxsplit=1)[0]
            if name in self.sources:
                content = base64.b64encode(self.sources[name].encode()).decode()
                return {"encoding": "base64", "content": content}
            return None
        raise AssertionError(path)

    def notify(self, job: str) -> None:
        self.record_progress()
        payload = trick.call(
            "review_job",
            app_support=self.test.folder,
            env={"TRICK_CALLER_ROLE": "owner"},
            params={"job": job},
        )
        assert payload["ok"], payload
        self.inputs.append(payload["input"])
        self.jobs += 1
        report: dict[str, Any] = {"summary": "Checked", "findings": self.findings}
        if "ticket" not in self.inputs[-1]:
            report = {
                name: {"summary": "Checked", "findings": []}
                for name in ("standards", "security", "performance", "coverage", "ux")
            }
            report["standards"]["findings"] = self.findings
            report["performance"]["findings"] = self.performance
        if self.jobs == self.fail_job or self.stop != "end_turn":
            raise Fail("Pana review interrupted.")
        if "previous" in self.inputs[-1]:
            report = {
                "summary": "Validated",
                "decisions": [
                    {"id": issue["id"], "action": "dismiss", "reason": "Already handled"}
                    for issue in self.inputs[-1]["previous"]
                ],
            }
        reply = self.test.call("review_returned", job=job, report=json.dumps(report))
        assert reply["ok"], reply
        assert not self.test.call("review_returned", job=job, report="{}")["ok"]

    def board(self, name: str, **params: str) -> dict[str, Any]:
        if self.board_offline:
            raise Fail("Board is unavailable. Check your Board share and try again.")
        if name == "board":
            return {"lanes": [{"cards": [{"key": self.ticket, "id": "1"}]}]}
        assert name == "card" and params["id"] == "1"
        return {"key": self.ticket, "description": self.requirement}

    def scan(
        self,
        refresh: bool = False,
        number: int = 7,
        error: str = "",
        retry: int | None = None,
    ) -> None:

        with (
            patch("subprocess.Popen") as start,
            patch("board.query", side_effect=self.board),
            patch("worker.github", side_effect=self.github),
            patch("services.github", side_effect=self.github),
            patch("pana_jobs.notify", side_effect=self.notify),
            patch("time.sleep"),
        ):
            start.side_effect = lambda args, **kw: worker.run(args[-3], int(args[-2]), args[-1])
            if retry is not None:
                assert self.test.call("partial_review_retried", review=retry)["ok"]
            else:
                assert self.test.call(
                    "pr_review_started",
                    project="a",
                    repository=self.pr["head"]["repo"]["full_name"],
                    approval=board.approval(
                        "a",
                        self.pr["head"]["repo"]["full_name"],
                        self.ticket.split("-")[0],
                        {**self.pr, "number": number},
                    ),
                    number=number,
                    refresh=refresh,
                )["ok"]
            project = self.test.call("dashboard")["projects"][0]
            assert project["error"] == error, project
