import unittest
from unittest.mock import call, patch

import checks
from board import Data
from pana_trick import Fail

ROOT = "/repos/acme/app"
HEAD = "a" * 40
COMMIT = f"{ROOT}/commits/{HEAD}"


def job(name: str, conclusion: str | None = "success", run: int = 1) -> Data:
    return {
        "id": run,
        "name": name,
        "status": "completed" if conclusion else "in_progress",
        "conclusion": conclusion,
        "head_sha": HEAD,
    }


def runs(*items: Data) -> Data:
    return {"total_count": len(items), "check_runs": list(items)}


def statuses(*items: Data, state: str = "pending") -> Data:
    return {"total_count": len(items), "sha": HEAD, "statuses": list(items), "state": state}


class Checks(unittest.TestCase):
    def test_reports_only_latest_head_checks_and_combined_statuses(self) -> None:
        data = runs(
            job("Ship / Coverage"),
            job("Ship / Browser", run=2),
            job("Ship / Visual", run=3),
            {**job("check", run=4), "output": {"summary": "Security passed"}},
        )
        legacy = statuses(
            {"context": "Ship / Security", "state": "success", "description": "private"},
            state="success",
        )
        with patch("services.github", side_effect=[data, legacy]) as github:
            result = checks.collect(ROOT, HEAD)
        self.assertEqual(
            github.call_args_list,
            [
                call(f"{COMMIT}/check-runs?filter=latest&per_page=100&page=1"),
                call(f"{COMMIT}/status?per_page=100&page=1"),
            ],
        )
        self.assertEqual(result["state"], "passed")
        self.assertEqual(result["head"], HEAD)
        self.assertCountEqual(
            result["checks"],
            [
                {"name": "Ship / Coverage", "kind": "coverage", "state": "passed"},
                {"name": "Ship / Browser", "kind": "browser", "state": "passed"},
                {"name": "Ship / Visual", "kind": "visual", "state": "passed"},
                {"name": "Ship / Security", "kind": "security", "state": "passed"},
                {"name": "check", "kind": "ci", "state": "passed"},
            ],
        )
        self.assertNotIn("private", str(result))

    def test_non_successful_results_never_pass(self) -> None:
        for data, legacy, expected in [
            (runs(), statuses(), "missing"),
            (runs(job("test", None)), statuses(), "pending"),
            (runs(job("test", "skipped")), statuses(), "missing"),
            (runs(job("test", "neutral")), statuses(), "missing"),
            (runs(job("test", "failure")), statuses(), "failed"),
            (runs(job("test", "cancelled")), statuses(), "failed"),
            (runs(job("test", "timed_out")), statuses(), "failed"),
            (runs(job("test", "new_conclusion")), statuses(), "unknown"),
            (runs(job("test")), statuses({"context": "audit", "state": "pending"}), "pending"),
            (
                runs(job("test", None)),
                statuses({"context": "audit", "state": "error"}, state="failure"),
                "failed",
            ),
        ]:
            with (
                self.subTest(data=data, legacy=legacy),
                patch("services.github", side_effect=[data, legacy]),
            ):
                self.assertEqual(checks.collect(ROOT, HEAD)["state"], expected)

    def test_unavailable_incomplete_or_unrelated_evidence_cannot_pass(self) -> None:
        passed = runs(job("build"))
        other = "b" * 40
        for data, legacy in [
            (passed, Fail("private details")),
            (Fail("private details"), statuses()),
            (passed, {**statuses(), "sha": other}),
            (runs({**job("build"), "head_sha": other}), statuses()),
            (passed, {"sha": HEAD, "statuses": []}),
            ({**passed, "total_count": 2}, statuses()),
            (passed, statuses({"context": "audit", "state": "success"}, state="failure")),
            (runs({}), statuses()),
            (None, statuses()),
        ]:
            with (
                self.subTest(data=data, legacy=legacy),
                patch("services.github", side_effect=[data, legacy]),
            ):
                result = checks.collect(ROOT, HEAD)
                self.assertEqual(result["state"], "unknown")
                self.assertNotIn("private", str(result))

    def test_invalid_commit_never_reaches_github(self) -> None:
        with patch("services.github") as github:
            result = checks.collect(ROOT, "main?filter=all")
        self.assertEqual(result["state"], "unknown")
        github.assert_not_called()

    def test_failure_on_a_later_page_is_visible(self) -> None:
        first = runs(*(job(f"test {n}", run=n) for n in range(1, 101)))
        last = runs(job("Ship / Browser", "failure", 101))
        legacy = statuses(
            *({"context": f"build {n}", "state": "success"} for n in range(100)), state="success"
        )
        final = statuses({"context": "audit", "state": "success"}, state="success")
        pages = [{**page, "total_count": 101} for page in (first, last, legacy, final)]
        with patch("services.github", side_effect=pages) as github:
            result = checks.collect(ROOT, HEAD)
        self.assertEqual(result["state"], "failed")
        self.assertIn(
            {"name": "Ship / Browser", "kind": "browser", "state": "failed"}, result["checks"]
        )
        self.assertEqual(len(result["checks"]), 202)
        github.assert_any_call(f"{COMMIT}/check-runs?filter=latest&per_page=100&page=2")
        github.assert_any_call(f"{COMMIT}/status?per_page=100&page=2")

    def test_recognizes_only_dedicated_names_and_keeps_display_metadata_small(self) -> None:
        data = runs(
            job("CodeQL"),
            job("Browser tests", run=2),
            job("Visual regression", run=3),
            job("No coverage or security checks", run=4),
            job("\nShip / Browser\u202e" + "x" * 500, run=5),
        )
        legacy = statuses({"context": "codecov/patch", "state": "success"}, state="success")
        with patch("services.github", side_effect=[data, legacy]):
            items = checks.collect(ROOT, HEAD)["checks"]
        self.assertEqual(
            [entry["kind"] for entry in items],
            ["security", "browser", "visual", "ci", "ci", "coverage"],
        )
        self.assertLessEqual(len(items[4]["name"]), 100)
        self.assertTrue(items[4]["name"].isprintable())

    def test_preserves_visible_evidence_when_the_other_api_is_inaccessible(self) -> None:
        legacy = statuses({"context": "audit", "state": "success"}, state="success")
        with patch("services.github", side_effect=[Fail("no access"), legacy]):
            result = checks.collect(ROOT, HEAD)
        self.assertEqual(result["state"], "unknown")
        self.assertEqual(result["checks"], [{"name": "audit", "kind": "ci", "state": "passed"}])

    def test_inaccessible_source_does_not_hide_a_reported_failure(self) -> None:
        failure = statuses({"context": "build", "state": "failure"}, state="failure")
        for responses in (
            [Fail("no access"), failure],
            [runs(job("test", "failure")), Fail("no access")],
        ):
            with patch("services.github", side_effect=responses):
                self.assertEqual(checks.collect(ROOT, HEAD)["state"], "failed")

    def test_same_name_in_another_workflow_does_not_hide_a_failure(self) -> None:
        data = runs(job("build", "failure"), job("build", "success", 2))
        with patch("services.github", side_effect=[data, statuses()]):
            result = checks.collect(ROOT, HEAD)
        self.assertEqual(result["state"], "failed")
        self.assertEqual(len(result["checks"]), 2)
