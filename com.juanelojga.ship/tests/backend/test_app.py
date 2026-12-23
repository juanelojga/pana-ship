import base64
import gzip
import json
import sqlite3
import tempfile
import unittest
from pathlib import Path
from typing import Any
from unittest.mock import patch
from urllib.parse import quote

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
            "pr_squash_merged",
            "open_pulls",
            "ci_refreshed",
            "dashboard",
            "overview",
        ]:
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
            host.scan()
            row = self.call("dashboard")["projects"][0]["reviews"][0]
            self.assertEqual(row["result"]["status"], expected)
            self.assertEqual(row["result"]["ci"]["head"], host.pr["head"]["sha"])
            self.assertEqual(host.jobs, 2)

    def test_ci_only_recheck_never_calls_claude_or_pushes(self) -> None:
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
            self.assertNotIn("/graphql", host.calls)

    def test_specialist_findings_and_severity_survive_history(self) -> None:
        self.setup_project()
        host = Host(self)
        host.pr["draft"] = True  # Inspect the report without a follow-up fix.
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
        self.assertEqual(history["reviews"][1]["result"]["severity"], {"medium": 1})

    def test_no_workflow_pushes_one_fix_and_rechecks_head_without_claiming_ci(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.workflow = False
        host.ci = "missing"
        host.scan()
        self.assertEqual(host.calls.count("/graphql"), 1)
        self.assertFalse(any(p.endswith("/dispatches") for p in host.calls))
        latest = self.call("dashboard")["projects"][0]["reviews"][0]
        self.assertEqual(latest["head"], "d" * 40)
        self.assertEqual(latest["result"]["ci"]["state"], "missing")
        self.assertEqual(latest["result"]["status"], "ci")
        self.assertEqual(host.jobs, 5)

    def large_fix(self) -> "Host":
        self.setup_project()
        host = Host(self)
        host.bug()
        path = "src/Panel.jsx"
        host.files[0]["filename"] = path
        host.findings[0]["path"] = path
        host.sources[path] = "// selección\r\n" * 5500 + "export const enabled = false;\n"
        proposal = {
            "edits": [{"path": path, "before": "= false", "after": "= true"}],
            "test_path": "src/__tests__/ship_panel.test.jsx",
            "test": "import {enabled} from '../Panel'; test('on',()=>expect(enabled).toBe(true));",
        }
        host.proposals = [proposal, proposal]
        return host

    def test_small_edit_in_large_file_pushes_first_proposal_and_rechecks(self) -> None:
        host = self.large_fix()
        host.workflow = False
        host.scan()
        self.assertEqual(host.calls.count("/graphql"), 1)
        self.assertEqual(host.jobs, 5)
        self.assertEqual(
            host.pushed["src/Panel.jsx"], host.sources["src/Panel.jsx"].replace("false", "true")
        )
        self.assertIn("src/__tests__/ship_panel.test.jsx", host.pushed)
        self.assertFalse(host.dispatched)

    def test_ship_repairs_its_own_jest_setup_without_replacing_assertions(self) -> None:
        self.setup_project()
        first = Host(self)
        first.bug()
        first.workflow = False
        first.scan()
        path = "web/src/__tests__/ship_dialog.test.jsx"
        original = """import {render} from "@testing-library/react";
import Form from "../Form";
jest.mock("next/navigation");
test("submit", () => expect(screen.getByRole("button")).toBeInTheDocument());"""
        retry = Host(self)
        retry.pr = first.pr
        retry.next_commit = "e" * 40
        retry.workflow = False
        retry.files[0].update(filename=path, status="added")
        retry.sources = {
            path: original,
            "web/src/Form.jsx": 'import ConfirmDialog from "./ConfirmDialog";',
            "web/package.json": json.dumps(
                {
                    "devDependencies": {"jest": "1", "@testing-library/jest-dom": "1"},
                    "dependencies": {
                        "@radix-ui/react-alert-dialog": "1",
                        "@radix-ui/react-dialog": "1",
                    },
                }
            ),
            "web/__mocks__/@radix-ui/react-dialog.js": "module.exports = {Root: () => null};",
        }
        retry.ci = "missing"
        retry.scan(refresh=True)
        self.assertFalse(retry.pushed, "Existing user tests must stay unchanged")
        retry.absent.add((path, "a" * 40))
        retry.ci = "success"
        retry.scan(refresh=True)
        self.assertFalse(retry.pushed, "Leave passing tests alone")
        retry.ci = "failure"
        retry.bug()
        retry.findings[0]["path"] = path
        retry.scan()
        self.assertEqual(
            retry.pushed,
            {
                path: 'import "@testing-library/jest-dom";\n'
                'jest.unmock("@radix-ui/react-dialog");\n' + original
            },
        )
        self.assertEqual(retry.jobs, 8)
        self.assertEqual(retry.calls.count("/graphql"), 1)

    def test_new_jest_test_gets_matcher_setup_before_push(self) -> None:
        host = self.large_fix()
        host.workflow = False
        host.sources["package.json"] = (
            '{"devDependencies":{"jest":"1","@testing-library/jest-dom":"1"}}'
        )
        host.proposals[0]["test"] = (
            'import {render} from "@testing-library/react"; jest.mock("x"); '
            'test("on",()=>expect(button).toBeDisabled());'
        )
        host.scan()
        self.assertTrue(
            host.pushed["src/__tests__/ship_panel.test.jsx"].startswith(
                'import "@testing-library/jest-dom";'
            )
        )

    def test_jest_setup_keeps_the_environment_docblock_first(self) -> None:
        host = self.large_fix()
        host.workflow = False
        host.sources["package.json"] = (
            '{"devDependencies":{"jest":"1","@testing-library/jest-dom":"1"}}'
        )
        path = "tests/test_ship_panel.jsx"
        directive = "/** @jest-environment jsdom */\n"
        host.proposals[0].update(
            test_path=path,
            test=directive + 'import {render} from "@testing-library/react"; '
            'test("on",()=>expect(button).toBeDisabled());',
        )
        host.scan()
        self.assertTrue(
            host.pushed[path].startswith(directive + 'import "@testing-library/jest-dom";')
        )

    def test_large_verified_fix_sends_exact_commit_in_compact_form(self) -> None:
        host = self.large_fix()
        host.verifier = (
            Path(__file__).resolve().parents[2].joinpath("verification/ship-verify.yml").read_text()
        )
        host.scan()
        self.assertTrue(host.dispatched.startswith("gzip:"))
        self.assertLess(len(host.dispatched), 65535)
        files = json.loads(gzip.decompress(base64.b64decode(host.dispatched.removeprefix("gzip:"))))
        self.assertEqual(len(files), 2)
        self.assertEqual(
            {f["path"]: base64.b64decode(f["contents"]).decode() for f in files}, host.pushed
        )

    def test_large_fix_cannot_bypass_legacy_verifier(self) -> None:
        host = self.large_fix()
        host.scan()
        self.assertFalse(host.dispatched)
        self.assertFalse(host.pushed)
        self.assertEqual(host.jobs, 3)
        self.assertIn(
            "ship-verify.yml",
            self.call("dashboard")["projects"][0]["reviews"][0]["result"]["reason"],
        )

    def test_repairs_rejected_proposal_and_pushes_multiple_jsx_edits_with_test(self) -> None:
        self.setup_project()
        host = Host(self)
        host.workflow = False
        host.bug()
        path = "frontend/src/context/Portal.jsx"
        test = "frontend/src/context/__tests__/ship_unread.test.jsx"
        host.files[0]["filename"] = path
        host.findings[0]["path"] = path
        host.sources[path] = "let count = -1;\nreturn <Badge>{count}</Badge>;"
        host.proposals = [
            {},
            {
                "edits": [
                    {"path": path, "before": "let count = -1", "after": "const count = 0"},
                    {"path": path, "before": "{count}", "after": "{count || null}"},
                ],
                "test_path": test,
                "test": "it('hides zero', () => expect(renderBadge(0)).toBeEmptyDOMElement());",
            },
        ]
        host.scan()
        self.assertEqual(host.calls.count("/graphql"), 1)
        self.assertEqual(
            host.pushed[path], "const count = 0;\nreturn <Badge>{count || null}</Badge>;"
        )
        self.assertIn(test, host.pushed)
        self.assertEqual(host.jobs, 6)
        self.assertIn("test", host.inputs[3]["validation_error"])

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
        self.assertEqual(host.calls.count("/graphql"), 1)
        self.assertNotIn("private-test-value", json.dumps(host.inputs))
        for request in host.inputs:
            diff = request.get("diff", request.get("example_test_diffs", {}))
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

    def test_python_regression_uses_local_test_package_on_first_attempt(self) -> None:
        self.setup_project()
        for folder, proposed in (
            ("test", "backend/api/mail/test/test_window.py"),
            ("tests", "tests/test_ship_window.py"),
        ):
            with self.subTest(folder=folder):
                host = Host(self)
                host.workflow = False
                host.bug()
                src = "backend/api/mail/schedule.py"
                host.files[0]["filename"] = src
                host.findings[0]["path"] = src
                host.sources[src] = "def due():\n    return False"
                path = f"backend/api/mail/{folder}/test_existing.py"
                host.files.append({**host.files[0], "filename": path})
                host.pr["changed_files"] = 2
                test = "from api.mail.schedule import due\ndef test_window():\n    assert due()"
                host.proposals = [
                    {
                        "edits": [{"path": src, "before": "return False", "after": "return True"}],
                        "test_path": proposed,
                        "test": test,
                    }
                ]
                host.scan(refresh=True)
                self.assertEqual(
                    host.pushed.get(f"backend/api/mail/{folder}/test_ship_window.py"), test
                )
                self.assertEqual(host.calls.count("/graphql"), 1)
                self.assertEqual(host.jobs, 5)

    def test_python_regression_uses_surviving_examples_and_respects_root_verifier(self) -> None:
        self.setup_project()
        for root_only in (False, True):
            with self.subTest(root_only=root_only):
                host = Host(self)
                host.workflow = root_only
                host.verifier = (
                    Path(__file__)
                    .resolve()
                    .parents[2]
                    .joinpath("verification/ship-verify.yml")
                    .read_text()
                )
                host.bug()
                host.files.extend(
                    [
                        dict(host.files[0], filename="src/test/test_old.py", status="removed"),
                        dict(host.files[0], filename="src/tests/test_new.py", status="added"),
                    ]
                )
                host.pr["changed_files"] = len(host.files)
                host.scan(refresh=True)
                self.assertIn(
                    ("tests/" if root_only else "src/tests/") + "test_ship_missing.py", host.pushed
                )
                self.assertNotIn("src/test/test_old.py", host.inputs[2]["example_test_diffs"])

    def test_invalid_proposals_never_push_without_a_verifier(self) -> None:
        self.setup_project()
        for invalid in ("overlap", "traversal", "existing", "outside", "empty", "wrong_language"):
            with self.subTest(invalid=invalid):
                host = Host(self)
                host.bug()
                host.workflow = False
                edit = {"path": "src/app.py", "before": "return y", "after": "return x"}
                proposal: dict[str, Any] = {
                    "edits": [edit],
                    "test_path": "tests/test_ship_x.py",
                    "test": "assert x()",
                }
                if invalid == "empty":
                    proposal["test"] = "# TODO: add coverage"
                elif invalid == "wrong_language":
                    proposal["test_path"] = "src/__tests__/ship_example.test.jsx"
                elif invalid == "overlap":
                    proposal["edits"].append({**edit, "before": "y", "after": "x"})
                elif invalid == "traversal":
                    proposal["test_path"] = "../tests/test_ship_x.py"
                elif invalid == "existing":
                    host.sources[proposal["test_path"]] = "real test"
                else:
                    edit["path"] = "src/other.py"
                host.proposals = [proposal, proposal]
                host.scan(refresh=True)
                self.assertNotIn("/graphql", host.calls)
                self.assertEqual(
                    self.call("dashboard")["projects"][0]["reviews"][0]["result"]["status"],
                    "blocked",
                )

    def test_dashboard_tracks_pushes_to_the_reviewed_head_across_follow_ups(self) -> None:
        self.setup_project()
        first = Host(self)
        first.bug()
        first.scan()
        second = Host(self)
        second.pr = first.pr
        second.sources["src/app.py"] = "return y"
        second.next_commit = "e" * 40
        second.bug()
        second.workflow = False
        second.ci = "missing"
        second.unresolved = True
        second.scan(refresh=True)
        latest = self.call("dashboard")["projects"][0]["reviews"][0]
        self.assertEqual(latest["pushes"], ["e" * 40, "d" * 40])
        self.assertEqual(latest["result"]["status"], "findings")
        self.assertEqual(latest["result"]["ci"]["state"], "missing")

        # Reviewing the same head again must neither erase nor double count a push.
        repeat = Host(self)
        repeat.pr = second.pr
        for _ in range(6):
            repeat.scan(refresh=True)
        self.assertFalse(self.call("dashboard")["projects"][0]["reviews"][0]["push_verified"])
        self.assertEqual(
            self.call("dashboard")["projects"][0]["reviews"][0]["pushes"], ["e" * 40, "d" * 40]
        )
        repeat.pr["head"]["sha"] = "f" * 40
        repeat.scan(refresh=True)
        self.assertEqual(self.call("dashboard")["projects"][0]["reviews"][0]["pushes"], [])

    def test_progress_tracks_selected_pr_until_follow_up_completes(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.scan()
        self.assertEqual(
            host.progress,
            [
                (7, "reviewing"),
                (7, "requirements"),
                (7, "preparing"),
                (7, "verifying"),
                (7, "pushing"),
                (7, "follow_up"),
                (7, "follow_up"),
            ],
        )
        project = self.call("dashboard")["projects"][0]
        self.assertIsNone(project["active_pr"])
        self.assertIsNone(project["phase"])

    def test_verified_commit_and_second_review(self) -> None:
        self.setup_project()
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

    def test_board_mapping_needs_no_settings_save_before_an_automatic_fix(self) -> None:
        with patch("subprocess.run") as tool:
            tool.return_value.stdout = json.dumps(
                {"boards": [{"id": "a", "prefix": "APP", "github_sync": {"repo": "acme/app"}}]}
            )
            self.assertTrue(self.call("projects_synced")["ok"])
        host = Host(self)
        host.bug()
        host.scan()
        self.assertEqual(host.commit_branch, "feature/app-1")
        self.assertEqual(host.calls.count("/graphql"), 1)

    def test_legacy_review_only_findings_do_not_suppress_an_automatic_fix(self) -> None:
        self.setup_project()
        previous = Host(self)
        previous.pr["draft"] = True
        previous.bug()
        previous.scan()
        review = self.call("dashboard")["projects"][0]["reviews"][0]["id"]
        # Recreate the saved report for an open, non-draft PR under the old opt-out.
        with sqlite3.connect(Path(self.folder) / "data.db") as db:
            db.execute(
                """UPDATE reviews SET result=json_set(
                   json_remove(result,'$.scope.includes_text'),
                   '$.draft',json('false'),'$.push_fixes',json('false')) WHERE id=?""",
                (review,),
            )
        host = Host(self)
        host.bug()
        with (
            patch("subprocess.Popen") as start,
            patch("worker.github", side_effect=host.github),
            patch("services.github", side_effect=host.github),
            patch("board.query", side_effect=host.board),
            patch("worker.connector") as connector,
        ):
            start.side_effect = lambda args, **kw: worker.run(
                args[-3], int(args[-2]), False, ci_only=args[-1] == "ci"
            )
            self.assertTrue(self.call("ci_refreshed", review=review)["ok"])
            connector.assert_not_called()
            self.assertNotIn("/graphql", host.calls)
            self.assertIn("Review inputs changed", self.call("dashboard")["projects"][0]["error"])
        host.scan()
        self.assertEqual(host.calls.count("/graphql"), 1)

    def test_no_unsafe_push(self) -> None:
        self.setup_project()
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

    def test_remapping_requires_the_new_repository(self) -> None:
        self.setup_project()
        self.assertTrue(self.call("project_saved", project="a", repository="other/app")["ok"])
        with patch("subprocess.Popen") as start:
            args = {"project": "a", "repository": "other/app", "number": 7, "refresh": False}
            self.assertFalse(
                self.call("pr_review_started", **args, fix_repository="acme/app")["ok"]
            )
            start.assert_not_called()
            self.assertTrue(
                self.call("pr_review_started", **args, fix_repository="other/app")["ok"]
            )
            start.assert_called_once()

    def test_write_scan_requires_current_repository(self) -> None:
        self.setup_project()
        with patch("subprocess.Popen") as start:
            for repo in ("", "other/app"):
                reply = self.call(
                    "pr_review_started",
                    project="a",
                    repository="acme/app",
                    number=7,
                    refresh=False,
                    fix_repository=repo,
                )
                self.assertFalse(reply["ok"])
            start.assert_not_called()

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
                    fix_repository=repo,
                )
                self.assertEqual(reply["ok"], accepted)
            self.assertEqual(start.call_count, 1)

    def test_ticket_change_refreshes_review(self) -> None:
        self.setup_project()
        host = Host(self)
        host.scan()
        host.requirement = "Also handle duplicate input."
        host.scan()
        self.assertEqual(host.jobs, 4)

    def test_new_request_retries_a_blocked_fix_even_without_refresh(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.verified = False
        host.scan()
        self.assertFalse(host.pushed)
        retry = Host(self)
        retry.bug()
        retry.scan()
        self.assertEqual(retry.calls.count("/graphql"), 1)
        self.assertEqual(retry.jobs, 5)

    def test_stale_after_push_stops_without_reviewing_other_prs(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.after_push_changed = True
        host.scan()
        rows = self.call("dashboard")["projects"][0]["reviews"]
        self.assertEqual([r["number"] for r in rows], [7])
        self.assertEqual(rows[0]["result"]["status"], "blocked")
        self.assertEqual(host.diffs, 1)

    def test_changed_ticket_during_verification_blocks_commit(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.change_during_verification = True
        host.scan()
        self.assertIn("/repos/acme/app/actions/runs/42", host.calls)
        self.assertNotIn("/graphql", host.calls)

    def test_no_second_attempt_on_unresolved_findings(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.unresolved = True
        host.scan()
        self.assertEqual(
            self.call("dashboard")["projects"][0]["reviews"][0]["result"]["status"], "findings"
        )
        self.assertEqual(host.calls.count("/graphql"), 1)
        self.assertEqual(host.jobs, 5)

    def test_new_request_retries_unresolved_findings_on_the_same_head(self) -> None:
        self.setup_project()
        first = Host(self)
        first.bug()
        first.unresolved = True
        first.scan()
        retry = Host(self)
        retry.pr = first.pr
        retry.sources["src/app.py"] = "return y"
        retry.next_commit = "e" * 40
        retry.bug()
        retry.scan()
        self.assertEqual(retry.calls.count("/graphql"), 1)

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

    def test_excluded_changes_do_not_prevent_a_verified_fix(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.files.append({"filename": "logo.png", "status": "added", "changes": 0})
        host.pr["changed_files"] = 2
        host.scan()
        self.assertEqual(host.calls.count("/graphql"), 1)
        self.assertEqual(host.jobs, 5)

    def test_partial_review_fixes_reviewed_code_once_and_still_withholds_ready(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.files.append({"filename": "src/unreadable.py", "changes": 0, "status": "added"})
        host.pr["changed_files"] = 2
        host.scan()
        self.assertEqual(host.calls.count("/graphql"), 1)
        self.assertEqual(host.jobs, 5)
        for data in host.inputs[:2]:
            self.assertEqual(list(data["diff"]), ["src/app.py"])
            self.assertIn("return y", data["repository"]["files"]["src/app.py"]["head"])
        self.assertEqual(host.inputs[2]["files"], {"src/app.py": "return y\n"})
        row = self.call("dashboard")["projects"][0]["reviews"][0]
        latest, original = trick.call(
            "review_history",
            app_support=self.folder,
            env={"TRICK_CALLER_ROLE": "owner"},
            params={"review": str(row["id"])},
        )["reviews"]
        self.assertEqual(original["result"]["fix"], latest["head"])
        self.assertEqual(original["result"]["verification"], 42)
        self.assertEqual(latest["result"]["status"], "partial")
        self.assertFalse(latest["result"]["severity"])
        for review in (original, latest):
            result = review["result"]
            self.assertFalse(result.get("complete"))
            self.assertEqual(result["scope"]["skipped"][0]["path"], "src/unreadable.py")

    def test_saved_partial_review_explains_how_to_retry_with_fixes(self) -> None:
        self.setup_project()
        host = Host(self)
        host.pr["changed_files"] = 2
        host.scan()
        with sqlite3.connect(Path(self.folder) / "data.db") as db:
            db.execute(
                "UPDATE reviews SET result=json_set(result,'$.reason',?)",
                ("Some files need manual review. Automatic fixes are off.",),
            )
        result = self.call("dashboard")["projects"][0]["reviews"][0]["result"]
        self.assertIn("Review and fix again", result["reason"])
        self.assertNotIn("Automatic fixes are off", result["reason"])

    def test_incomplete_file_list_allows_only_one_verified_fix(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.unresolved = True
        host.pr["changed_files"] = 2
        host.scan()
        self.assertEqual(host.calls.count("/graphql"), 1)
        self.assertEqual(sum(path.endswith("/dispatches") for path in host.calls), 1)
        result = self.call("dashboard")["projects"][0]["reviews"][0]["result"]
        self.assertEqual(result["status"], "partial")
        self.assertTrue(result["scope"]["list_incomplete"])
        self.assertEqual(result["severity"], {"medium": 1})

    def test_partial_review_keeps_failed_verification_and_coverage_visible(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.verified = False
        host.pr["changed_files"] = 2
        host.scan()
        self.assertNotIn("/graphql", host.calls)
        result = self.call("dashboard")["projects"][0]["reviews"][0]["result"]
        self.assertEqual(result["status"], "blocked")
        self.assertTrue(result["scope"]["incomplete"])
        self.assertIn("Verification failed", result["reason"])

    def test_partial_review_cannot_restore_a_skipped_test_as_the_regression_test(self) -> None:
        self.setup_project()
        host = Host(self)
        host.bug()
        host.files.append({"filename": "tests/test_ship_missing.py", "status": "removed"})
        host.pr["changed_files"] = 2
        host.scan()
        self.assertNotIn("/graphql", host.calls)
        self.assertFalse(any(path.endswith("/dispatches") for path in host.calls))
        result = self.call("dashboard")["projects"][0]["reviews"][0]["result"]
        self.assertIn("skipped", result["reason"])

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

    def test_django_flag_uses_next_migration_without_rewriting_history(self) -> None:
        self.setup_project()
        for newer in (True, False):
            with self.subTest(newer=newer):
                host = Host(self)
                host.workflow = False
                host.bug()
                path = "backend/mail/models.py"
                host.files[0]["filename"] = path
                host.findings[0]["path"] = path
                old = "backend/mail/migrations/0004_letter.py"
                host.files.append(dict(host.files[0], filename=old, status="added"))
                host.pr["changed_files"] = 2
                host.migrations = ["0004_letter.py", "__init__.py"]
                if newer:
                    host.migrations.append("0005_later.py")
                host.sources[path] = (
                    "from django.db import models\nclass Letter(models.Model):\n    pass\n"
                )
                host.proposals = [
                    {
                        "edits": [
                            {
                                "path": path,
                                "before": "    pass",
                                "after": (
                                    "    pending = models.BooleanField("
                                    "default=False, db_index=True)"
                                ),
                            }
                        ],
                        "test_path": "tests/test_ship_flag.py",
                        "test": "def test_flag(): assert not Letter().pending",
                    }
                ]
                host.scan(refresh=True)
                if newer:
                    self.assertFalse(host.pushed)
                    continue
                self.assertNotIn(old, host.pushed)
                generated = host.pushed["backend/mail/migrations/0005_letter_pending.py"]
                self.assertIn("migrations.AddField(", generated)
                self.assertIn("0004_letter", generated)
                self.assertIn("db_index=True", generated)
                self.assertIn("default=False", generated)

    def test_observed_failure_fixes_only_selected_reviewed_sources(self) -> None:
        self.setup_project()
        first = Host(self)
        first.workflow = False
        first.bug()
        first.scan()
        row = self.call("dashboard")["projects"][0]["reviews"][0]
        for target in ("src/outside.py", "src/app.py ../other.py", "src/app.py"):
            with self.subTest(target=target):
                repair = Host(self)
                repair.pr = first.pr
                repair.next_commit = "e" * 40
                repair.workflow = False
                repair.sources["src/app.py"] = "return x"
                repair.proposals = [
                    {
                        "edits": [
                            {"path": "src/app.py", "before": "return x", "after": "return x or 0"}
                        ],
                        "test_path": "tests/test_ship_empty.py",
                        "test": "def test_empty(): assert value(None) == 0",
                    }
                ]
                repair.scan(
                    failure=(
                        row["id"],
                        f"Fix source {target}\nEmpty input returned None instead of zero.",
                    )
                )
                if target != "src/app.py":
                    self.assertFalse(repair.inputs)
                    self.assertFalse(repair.pushed)
                    continue
                self.assertEqual(repair.pushed.get("src/app.py"), "return x or 0")
                self.assertIn("tests/test_ship_empty.py", repair.pushed)
                self.assertIn("Empty input returned None", str(repair.inputs[0]["findings"]))
                self.assertEqual(repair.calls.count("/graphql"), 1)
                self.assertEqual(repair.jobs, 3)

    def test_reported_failure_corrects_only_own_test_input_and_rechecks(self) -> None:
        self.setup_project()
        host = Host(self)
        host.workflow = False
        host.bug()
        host.scan()
        row = self.call("dashboard")["projects"][0]["reviews"][0]
        repair = Host(self)
        repair.pr = host.pr
        repair.next_commit = "e" * 40
        repair.workflow = False
        path = "src/__tests__/ship_form.test.jsx"
        original = (
            'test("submit", () => {\n  const form = renderForm(data());\n'
            "  expect(form).toBeEnabled();\n});"
        )
        repair.sources[path] = original
        repair.absent.add((path, "a" * 40))
        repair.files[0].update(filename=path, status="added")
        repair.proposals = [
            {"line": "expect(form).toBeEnabled();", "call": "toBeEnabled", "inputs": {"items": []}},
            {"line": "const form = renderForm(data());", "call": "data", "inputs": {"items": []}},
        ]
        repair.scan(failure=(row["id"], "The fixture needs an empty list."))
        self.assertEqual(repair.pushed, {path: original.replace("data()", 'data({"items": []})')})
        self.assertEqual(repair.calls.count("/graphql"), 1)
        self.assertEqual(repair.jobs, 4)
        self.assertFalse(
            self.call("test_failure_reported", review=row["id"], evidence="retry")["ok"]
        )

    def test_documentation_findings_get_context_and_preserve_recorded_results(self) -> None:
        self.setup_project()
        host = Host(self)
        host.workflow = False
        host.bug()
        path = ".issues/APP-1/qa-report.md"
        notes = "## QA\nObserved the old behavior on Monday.\nResults: 2 passed\n"
        host.sources[path] = notes
        host.files.append(dict(host.files[0], filename=path))
        host.pr["changed_files"] = 2
        host.findings[0]["path"] = path
        correction = "The old observation predates the fix. Empty inputs now show a warning."
        update = {"path": path, "anchor": "old behavior", "note": correction}
        host.proposals = [
            {"notes": [{**update, "anchor": "nonexistent text"}]},
            {"notes": [update]},
        ]
        host.scan()
        self.assertEqual(
            host.pushed, {path: notes.replace("Monday.", "Monday.\n\n" + correction + "\n")}
        )
        self.assertIn("src/app.py", host.inputs[2]["changes"])
        self.assertEqual(host.jobs, 6)
        self.assertEqual(host.calls.count("/graphql"), 1)

    def test_prose_corrections_cannot_modify_instructions_or_configuration(self) -> None:
        self.setup_project()
        for path in [
            "AGENTS.md",
            "docs/SKILL.md",
            "requirements.txt",
            "docs/requirements.txt",
            "app.mdx",
        ]:
            host = Host(self)
            host.bug()
            host.workflow = False
            host.sources[path] = "Original instructions"
            host.files[0]["filename"] = path
            host.findings[0]["path"] = path
            host.proposals = [
                {"notes": [{"path": path, "anchor": "Original", "note": "Changed"}]}
            ] * 2
            host.scan(refresh=True)
            self.assertFalse(host.pushed)
            self.assertEqual(host.jobs, 2)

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
            args = {"project": "a", "refresh": False, "fix_repository": "acme/app"}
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
        self.commit_branch = ""
        self.next_commit = "d" * 40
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
        self.calls: list[str] = []
        self.findings: list[dict[str, str]] = []
        self.performance: list[dict[str, str]] = []
        self.ci = "success"
        self.proposals: list[dict[str, Any]] = []
        self.sources: dict[str, str] = {}
        self.absent: set[tuple[str, str]] = set()
        self.pushed: dict[str, str] = {}
        self.migrations: list[str] = []
        self.workflow = True
        self.verifier = ""
        self.dispatched = ""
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
            return {
                "sha": self.pr["head"]["sha"],
                "state": "pending",
                "statuses": [],
                "total_count": 0,
            }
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
            return self.files
        if "/git/trees/" in path:
            return {"tree": [{"path": "src/app.py", "type": "blob", "mode": "100644", "size": 9}]}
        if "/compare/" in path:
            return {"merge_base_commit": {"sha": "b" * 40}}
        if path.endswith("/contents/src/app.py?ref=" + "b" * 40):
            return {"encoding": "base64", "content": "cmV0dXJuIHgK"}
        if "/branches/" in path:
            return {"protected": self.protected, "commit": {"sha": self.pr["head"]["sha"]}}
        if "/contents/backend/mail/migrations?ref=" in path:
            return [{"name": name} for name in self.migrations]
        if path == "/repos/acme/app":
            return {"default_branch": "trunk"}
        if path.endswith("/contents/src/app.py?ref=" + "a" * 40):
            return {"encoding": "base64", "content": "cmV0dXJuIHkK"}
        if "/contents/.github/workflows/ship-verify.yml" in path:
            return (
                {
                    "type": "file",
                    "encoding": "base64",
                    "content": base64.b64encode(self.verifier.encode()).decode(),
                }
                if self.workflow
                else None
            )
        for name, content in self.sources.items():
            if "/contents/" + quote(name) + "?ref=" in path:
                if (name, path.split("?ref=")[1]) in self.absent:
                    return None
                return {
                    "encoding": "base64",
                    "content": base64.b64encode(content.encode()).decode(),
                }
        if path.endswith("/dispatches"):
            self.record_progress()
            assert body and body["ref"] == "release/next"
            self.dispatched = body["inputs"]["files"]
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
            self.record_progress()
            assert body
            self.pushed = {
                file["path"]: base64.b64decode(file["contents"]).decode()
                for file in body["variables"]["input"]["fileChanges"]["additions"]
            }
            self.commit_branch = body["variables"]["input"]["branch"]["branchName"]
            assert body["variables"]["input"]["expectedHeadOid"] == self.pr["head"]["sha"]
            self.pr = {**self.pr, "head": {**self.pr["head"], "sha": self.next_commit}}
            if self.after_push_changed:
                self.pr["head"]["sha"] = "e" * 40
            if not self.unresolved:
                self.findings = []
            return {"data": {"createCommitOnBranch": {"commit": {"oid": self.next_commit}}}}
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
        if "files" in self.inputs[-1] and self.proposals:
            return {
                "status": "done",
                "stop_reason": self.stop,
                "text": json.dumps(self.proposals.pop(0)),
            }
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
        if name == "board":
            return {"lanes": [{"cards": [{"key": "APP-1", "id": "1"}]}]}
        assert name == "card" and params["id"] == "1"
        changed = (
            self.change_during_verification and "/repos/acme/app/actions/runs/42" in self.calls
        )
        return {"key": "APP-1", "description": "New goal" if changed else self.requirement}

    def scan(
        self,
        refresh: bool = False,
        number: int = 7,
        error: str = "",
        failure: tuple[int, str] | None = None,
    ) -> None:

        with (
            patch("subprocess.Popen") as start,
            patch("board.query", side_effect=self.board),
            patch("worker.github", side_effect=self.github),
            patch("services.github", side_effect=self.github),
            patch("worker.connector", side_effect=self.connector),
            patch("time.sleep"),
        ):
            if failure:
                start.side_effect = lambda args, **kw: worker.run(
                    args[-3], int(args[-2]), True, feedback=kw["env"]["SHIP_FAILURE"]
                )
                assert self.test.call(
                    "test_failure_reported", review=failure[0], evidence=failure[1]
                )["ok"]
                return
            start.side_effect = lambda args, **kw: worker.run(
                args[-3], int(args[-2]), bool(int(args[-1]))
            )
            project = self.test.call("dashboard")["projects"][0]
            assert self.test.call(
                "pr_review_started",
                project="a",
                repository="acme/app",
                number=number,
                refresh=refresh,
                fix_repository=project["repository"],
            )["ok"]
            project = self.test.call("dashboard")["projects"][0]
            assert project["error"] == error, project
