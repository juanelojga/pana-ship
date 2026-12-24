"""Integration tests: install.sh, then the handlers the way Pana runs them
(bash scripts/run.sh, TRICK_* variables, 30 s, one JSON document on stdout),
plus the manifest checks the validator and the installer make."""

import json
import os
import subprocess
import tempfile
import unittest
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
RUN = ROOT / "scripts" / "run.sh"
MANIFEST = json.loads((ROOT / "manifest.json").read_text())
TYPES = {"string", "integer", "number", "boolean"}


class Handlers(unittest.TestCase):
    def setUp(self) -> None:
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.data = Path(tmp.name) / "data"  # install.sh creates it
        self.env = {**os.environ, "TRICK_CALLER_ROLE": "owner", "TRICK_APP_SUPPORT": str(self.data)}
        for _ in range(2):  # install.sh must be safe to run again
            subprocess.run(["bash", ROOT / "install.sh"], env=self.env, check=True, timeout=30)

    def run_handler(self, kind: str, name: str, /, **values: object) -> dict[str, Any]:
        env = {**self.env, f"TRICK_{kind}": name}
        for key, value in values.items():
            if kind == "EVENT":
                env[f"TRICK_PAYLOAD_{key.upper()}"] = json.dumps(value)
            else:
                env[f"TRICK_PARAM_{key.upper()}"] = str(value)
        out = subprocess.run(
            ["bash", RUN],
            env=env,
            capture_output=True,
            text=True,
            check=True,
            timeout=30,
        )
        reply: dict[str, Any] = json.loads(out.stdout)  # the server's "invalid JSON" check
        return reply

    def test_overview_counts(self) -> None:
        self.assertEqual(self.run_handler("QUERY", "overview"), {"ok": True, "count": 0})

    def test_install_and_uninstall_ignore_another_tricks_support_folder(self) -> None:
        foreign = self.data.parent / "com.pana.backstage"
        foreign.mkdir()
        marker = foreign / "keep"
        marker.touch()
        env = {**self.env, "TRICK_APP_SUPPORT": str(foreign)}
        for script in ["install.sh", "uninstall.sh"]:
            subprocess.run(["bash", ROOT / script], env=env, check=True, timeout=30)
            self.assertEqual(list(foreign.iterdir()), [marker])

    def test_uninstall_removes_the_data(self) -> None:
        self.assertTrue(self.data.is_dir())
        subprocess.run(["bash", ROOT / "uninstall.sh"], env=self.env, check=True, timeout=30)
        self.assertFalse(self.data.exists())

    def test_projects_synced_replies(self) -> None:
        self.env["TRICK_CALLER_ROLE"] = "guest"
        self.assertEqual(
            self.run_handler("EVENT", "projects_synced"),
            {"ok": False, "error": "Only the owner can use Ship."},
        )

    def test_project_saved_replies(self) -> None:
        reply = self.run_handler("EVENT", "project_saved", project="a", repository="demo")
        self.assertEqual(reply, {"ok": False, "error": "Enter a GitHub repository as owner/name."})

    def test_dashboard_replies(self) -> None:
        self.assertEqual(
            self.run_handler("QUERY", "dashboard"), {"ok": True, "projects": [], "revision": 0}
        )

    def test_review_history_replies(self) -> None:
        reply = self.run_handler("QUERY", "review_history", review="1")
        self.assertEqual(reply, {"ok": False, "error": "Review changed. Refresh the queue."})

    def test_open_pulls_replies(self) -> None:
        reply = self.run_handler("QUERY", "open_pulls", project="a", page="1")
        self.assertEqual(reply, {"ok": False, "error": "Choose a connected project."})

    def test_pr_review_started_replies(self) -> None:
        reply = self.run_handler(
            "EVENT",
            "pr_review_started",
            approval="a" * 64,
            project="a",
            repository="acme/app",
            number=7,
            refresh=False,
        )
        self.assertEqual(
            reply, {"ok": False, "error": "Choose a connected project with no review running."}
        )

    def test_ci_refreshed_replies(self) -> None:
        reply = self.run_handler("EVENT", "ci_refreshed", review=1)
        self.assertEqual(
            reply,
            {
                "ok": False,
                "error": "Select a current completed review and wait for any running review.",
            },
        )

    def test_paco_request_prepared_replies(self) -> None:
        reply = self.run_handler("EVENT", "paco_request_prepared", review=1)
        self.assertEqual(
            reply,
            {
                "ok": False,
                "error": "Choose a posted review with blocking findings.",
            },
        )

    def test_paco_request_confirmed_replies(self) -> None:
        reply = self.run_handler("EVENT", "paco_request_confirmed", review=1)
        self.assertEqual(
            reply,
            {
                "ok": False,
                "error": "Choose a posted review with blocking findings.",
            },
        )

    def test_pr_squash_merged_replies(self) -> None:
        self.env["TRICK_CALLER_ROLE"] = "guest"
        reply = self.run_handler(
            "EVENT",
            "pr_squash_merged",
            project="a",
            repository="acme/app",
            number=7,
            head="a" * 40,
            base="c" * 40,
        )
        self.assertEqual(reply, {"ok": False, "error": "Only the owner can use Ship."})

    def test_partial_review_retried_replies(self) -> None:
        reply = self.run_handler("EVENT", "partial_review_retried", review=1)
        self.assertEqual(
            reply,
            {
                "ok": False,
                "error": "Select a current posted review and wait for any running review.",
            },
        )

    def test_configuration_replies(self) -> None:
        state = self.run_handler("QUERY", "configuration")
        self.assertEqual(state["settings"]["provider"], "pana")
        self.assertEqual(
            self.run_handler(
                "EVENT", "settings_saved", revision=0, settings=json.dumps(state["settings"])
            ),
            {"ok": True},
        )

    def test_provider_saved_replies(self) -> None:
        reply = self.run_handler(
            "EVENT", "provider_saved", revision=0, provider="{}", key="", test=True
        )
        self.assertEqual(reply, {"ok": False, "error": "Invalid connection."})

    def test_provider_removed_replies(self) -> None:
        self.assertEqual(
            self.run_handler("EVENT", "provider_removed", revision=0, provider="none"),
            {"ok": False, "error": "Select a saved connection."},
        )

    def test_review_job_replies(self) -> None:
        self.assertEqual(
            self.run_handler("QUERY", "review_job", job="x"),
            {"ok": False, "error": "Unknown or expired job."},
        )

    def test_review_returned_replies(self) -> None:
        self.assertEqual(
            self.run_handler("EVENT", "review_returned", job="x", report="{}"),
            {"ok": False, "error": "Unknown or expired job."},
        )

    def test_workflow_started_replies(self) -> None:
        reply = self.run_handler(
            "EVENT",
            "workflow_started",
            approval="a" * 64,
            project="a",
            repository="demo/app",
            number=1,
            revision=0,
            workflow="standard",
            retry=0,
            notify=True,
        )
        self.assertEqual(
            reply, {"ok": False, "error": "Choose a connected project with no review running."}
        )

    def test_publication_decided_replies(self) -> None:
        reply = self.run_handler(
            "EVENT",
            "publication_decided",
            review=1,
            publish=True,
            body="Review",
            draft_revision="stale",
        )
        self.assertEqual(
            reply,
            {
                "ok": False,
                "error": "Choose a current unpublished draft and wait for any review to finish.",
            },
        )

    def test_review_estimate_replies(self) -> None:
        reply = self.run_handler(
            "QUERY",
            "review_estimate",
            project="a",
            repository="demo/app",
            number="4",
            workflow="standard",
        )
        self.assertEqual(reply, {"ok": False, "error": "Choose a connected project."})

    def test_paco_send_requested_replies(self) -> None:
        reply = self.run_handler("EVENT", "paco_send_requested", review=1)
        self.assertEqual(
            reply, {"ok": False, "error": "Choose a posted review with blocking findings."}
        )

    def test_paco_send_claimed_replies(self) -> None:
        reply = self.run_handler("EVENT", "paco_send_claimed", request="unknown")
        self.assertEqual(
            reply, {"ok": False, "error": "No matching active Paco request. Check Pana chat."}
        )

    def test_paco_sent_replies(self) -> None:
        reply = self.run_handler("EVENT", "paco_sent", request="unknown", channel="other", ts="x")
        self.assertEqual(reply, {"ok": False, "error": "Invalid Slack receipt."})

    def test_direct_paco_rejects_guests(self) -> None:
        self.env["TRICK_CALLER_ROLE"] = "guest"
        for event in (
            "paco_send_requested",
            "paco_send_claimed",
            "paco_sent",
            "paco_conflict_confirmed",
        ):
            self.assertEqual(
                self.run_handler("EVENT", event),
                {"ok": False, "error": "Only the owner can use Ship."},
            )

    def test_run_status_replies(self) -> None:
        reply = self.run_handler("QUERY", "run_status", run="x")
        self.assertEqual(reply, {"ok": False, "error": "Unknown review run."})

    def test_review_preflight_replies(self) -> None:
        reply = self.run_handler(
            "QUERY", "review_preflight", project="APP", number="4", workflow="@default"
        )
        self.assertEqual(reply, {"ok": False, "error": "Choose a connected project."})

    def test_paco_conflict_draft_replies(self) -> None:
        reply = self.run_handler(
            "QUERY", "paco_conflict_draft", project="a", number="7", approval="revision"
        )
        self.assertEqual(reply, {"ok": False, "error": "Choose a connected project."})

    def test_paco_conflict_confirmed_replies(self) -> None:
        reply = self.run_handler(
            "EVENT", "paco_conflict_confirmed", project="a", number=7, approval="revision"
        )
        self.assertEqual(reply, {"ok": False, "error": "Choose a connected project."})

    # pana:tests (npm run trick:add inserts handler tests above this line)


@unittest.skipIf(ROOT.name == "svelte-trick", "the unscaffolded template")
class Manifest(unittest.TestCase):
    """What validate_trick and the installer check (docs/testing.md §2)."""

    def test_required_fields_and_folder_name(self) -> None:
        for key in ("id", "name", "version", "entrypoint"):
            self.assertIn(key, MANIFEST)
        self.assertEqual(MANIFEST["id"], ROOT.name.removesuffix(".beta"))
        self.assertTrue((ROOT / MANIFEST["entrypoint"]).is_file(), "run npm run trick:build")

    def test_scripts_exist_and_are_executable(self) -> None:
        handlers = [
            s["handler"] for k in ("events", "queries") for s in MANIFEST.get(k, {}).values()
        ]
        for path in [*handlers, "install.sh", "uninstall.sh"]:
            self.assertTrue(os.access(ROOT / path, os.X_OK), f"{path} missing or not executable")

    def test_schema_types(self) -> None:
        for name, ev in MANIFEST.get("events", {}).items():
            for field, kind in ev.get("schema", {}).items():
                self.assertIn(kind, TYPES, f"{name}.{field}")
        for name, q in MANIFEST.get("queries", {}).items():
            for field, kind in q.get("params", {}).items():
                self.assertEqual(kind, "string", f"query param {name}.{field} arrives as a string")


if __name__ == "__main__":
    unittest.main()
