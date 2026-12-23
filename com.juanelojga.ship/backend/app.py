"""Owner-only Ship handlers. Network work runs outside SQLite transactions."""

import json
import re
import subprocess
import sys
import time
import uuid
from collections import Counter
from pathlib import Path
from sqlite3 import Connection, Row

import board
import services
from pana_trick import Fail, Result, Trick
from repository_context import SECRET

MIGRATIONS = [
    """
CREATE TABLE projects(
 id TEXT PRIMARY KEY, prefix TEXT, repository TEXT, trusted TEXT DEFAULT '',
 active INTEGER DEFAULT 1, run TEXT DEFAULT '', updated INTEGER DEFAULT 0,
 error TEXT DEFAULT '', scanned INTEGER DEFAULT 0
);
CREATE TABLE reviews(
 id INTEGER PRIMARY KEY, project TEXT, repository TEXT, number INTEGER,
 head TEXT, base TEXT, created INTEGER, result TEXT
);
CREATE INDEX history ON reviews(project,repository,number,id);
CREATE TABLE queue(
 project TEXT, repository TEXT, number INTEGER, review INTEGER REFERENCES reviews(id),
 PRIMARY KEY(project,repository,number)
);
""",
    # A list of individual branches never grants permission across a repository.
    """
ALTER TABLE projects DROP COLUMN trusted;
ALTER TABLE projects ADD COLUMN push_fixes INTEGER NOT NULL DEFAULT 0;
""",
    "ALTER TABLE projects DROP COLUMN push_fixes;",
    """
    ALTER TABLE projects ADD COLUMN active_pr INTEGER;
    ALTER TABLE projects ADD COLUMN phase TEXT;
    """,
    """
    CREATE INDEX review_pushes ON reviews(project,repository,id)
    WHERE json_type(result,'$.fix')='text';
    """,
]
trick = Trick(MIGRATIONS)
LEASE = 1800
BASE = "release/next"
PAGE = 100
MAX_EVIDENCE = 2000


def owner() -> None:
    if trick.env.get("TRICK_CALLER_ROLE") != "owner":
        raise Fail("Only the owner can use Ship.")


@trick.handler("overview")
def overview() -> Result:
    owner()
    with trick.db() as conn:
        return {"count": conn.execute("SELECT COUNT(*) FROM reviews").fetchone()[0]}


@trick.handler("projects_synced")
def projects_synced() -> Result:
    owner()
    rows = board.projects()
    with trick.db() as conn:
        if conn.execute(
            "SELECT 1 FROM projects WHERE run!='' AND updated>?", (time.time() - LEASE,)
        ).fetchone():
            raise Fail("Wait for the current review to finish.")
        conn.execute("UPDATE projects SET active=0")
        conn.executemany(
            """INSERT INTO projects(id,prefix,repository) VALUES (?,?,?)
        ON CONFLICT(id) DO UPDATE SET active=1,prefix=excluded.prefix,
        repository=CASE WHEN projects.repository='' THEN excluded.repository
                        ELSE projects.repository END""",
            rows,
        )
    return {"count": len(rows)}


@trick.handler("project_saved")
def project_saved() -> Result:
    owner()
    project = trick.payload("project")
    repo = trick.payload("repository").strip()
    if not board.valid_repo(repo):
        raise Fail("Enter a GitHub repository as owner/name.")
    with trick.db() as conn:
        if not conn.execute(
            """UPDATE projects SET repository=?,
          scanned=CASE WHEN repository=? THEN scanned ELSE 0 END,error='',run=''
          WHERE id=? AND active=1 AND (run='' OR updated<=?)""",
            (repo, repo, project, time.time() - LEASE),
        ).rowcount:
            raise Fail("Select an available project and wait for any review to finish.")
    return None


def saved_review(row: Row) -> board.Data:
    result = json.loads(row["result"])
    if result.get("reason") == "Some files need manual review. Automatic fixes are off.":
        result["reason"] = (
            "This review skipped automatic fixes. Choose Review and fix again to try them."
        )
    ci = result.get("ci") or {}
    if result["status"] == "ready" and (
        ci.get("state") != "passed" or ci.get("head") != row["head"]
    ):
        result.update(
            status="ci", reason="Earlier review without passing CI evidence. Review again."
        )
    return {**dict(row), "result": result}


def dashboard_review(row: Row) -> board.Data:
    review = saved_review(row)
    scope = review["result"].get("scope")
    if scope:
        # Keep paths in review_history. Only the counts travel on every dashboard poll.
        scope["skip_reasons"] = dict(Counter(item["reason"] for item in scope.pop("skipped", [])))
    return review


def attach_pushes(conn: Connection, project: board.Data) -> None:
    """Walk Ship commits backwards from each reviewed head, including saved reviews."""
    reviews = {r["number"]: r for r in project["reviews"]}
    heads = {}
    for number, review in reviews.items():
        review["pushes"] = []
        heads[number] = review["head"]
    for row in conn.execute(
        """SELECT number,head,json_extract(result,'$.fix') AS pushed,
           json_extract(result,'$.verification') AS verification
           FROM reviews WHERE project=? AND repository=? AND json_type(result,'$.fix')='text'
           ORDER BY id DESC""",
        (project["id"], project["repository"]),
    ):
        number = row["number"]
        if heads.get(number) == row["pushed"]:
            if not reviews[number]["pushes"]:
                reviews[number]["push_verified"] = bool(row["verification"])
            reviews[number]["pushes"].append(row["pushed"])
            heads[number] = row["head"]


@trick.handler("dashboard")
def dashboard() -> Result:
    owner()
    with trick.db() as conn:
        projects = []
        for row in conn.execute("SELECT * FROM projects WHERE active=1 ORDER BY prefix"):
            project = dict(row)
            if project["run"] and project["updated"] <= time.time() - LEASE:
                project.update(
                    run="",
                    active_pr=None,
                    phase=None,
                    error="Review interrupted. Start again to resume.",
                )
            rows = conn.execute(
                """SELECT r.id,r.number,r.head,r.base,r.created,1 AS current,
                json_remove(r.result,'$.standards','$.requirements','$.scope.sources',
                '$.scope.dependencies','$.scope.recovered','$.scope.limitations',
                '$.security','$.performance','$.coverage','$.ux','$.ci.checks',
                '$.trusted','$.push_fixes','$.fingerprint') AS result
                FROM reviews r JOIN queue q ON q.review=r.id
                WHERE q.project=? AND q.repository=? ORDER BY r.number DESC""",
                (row["id"], row["repository"]),
            )
            project["reviews"] = [dashboard_review(r) for r in rows]
            attach_pushes(conn, project)
            projects.append(project)
    return {"projects": projects}


@trick.handler("review_history")
def review_history() -> Result:
    owner()
    review = trick.param("review", int)
    with trick.db() as conn:
        rows = conn.execute(
            """SELECT r.id,r.number,r.head,r.base,r.created,r.id=q.review AS current,
        json_remove(r.result,'$.trusted','$.push_fixes','$.fingerprint') AS result
        FROM queue q JOIN reviews r USING(project,repository,number)
        JOIN projects p ON p.id=q.project AND p.repository=q.repository
        WHERE p.active=1 AND q.review=? ORDER BY r.id DESC LIMIT 6""",
            (review,),
        ).fetchall()
    if not rows:
        raise Fail("Review changed. Refresh the queue.")
    return {"reviews": [saved_review(r) for r in rows]}


@trick.handler("open_pulls")
def open_pulls() -> Result:
    owner()
    project = trick.param("project")
    page = trick.param("page", int)
    if page < 1:
        raise Fail("Choose a positive page number.")
    with trick.db() as conn:
        row = conn.execute(
            "SELECT repository,prefix FROM projects WHERE id=? AND active=1 AND repository!=''",
            (project,),
        ).fetchone()
    if not row:
        raise Fail("Choose a connected project.")
    repo = row["repository"]
    items = services.github(
        f"/repos/{repo}/pulls?state=open&base=release%2Fnext&per_page={PAGE}&page={page}"
    )
    if not isinstance(items, list):
        raise Fail("GitHub did not return a complete list.")
    pulls = [
        {
            "number": pr["number"],
            "head": pr["head"]["sha"],
            "base": pr["base"]["sha"],
            "title": pr["title"],
            "draft": pr["draft"],
            "ticket": board.ticket_key(row["prefix"], pr),
        }
        for pr in items
        if pr["state"] == "open" and pr["base"]["ref"] == BASE
    ]
    return {"repository": repo, "pulls": pulls, "more": len(items) == PAGE}


@trick.handler("pr_review_started")
def pr_review_started() -> Result:
    owner()
    project = trick.payload("project")
    repository = trick.payload("repository")
    number = trick.payload("number", int)
    refresh = trick.payload("refresh", bool)
    fix_repository = trick.payload("fix_repository")
    if number < 1:
        raise Fail("Choose a positive PR number.")
    run = uuid.uuid4().hex
    now = int(time.time())
    with trick.db() as conn:
        if not conn.execute(
            """UPDATE projects SET run=?,updated=?,active_pr=?,phase='reviewing',error=''
          WHERE id=? AND active=1 AND repository=? AND repository!=''
          AND NOT EXISTS (SELECT 1 FROM projects WHERE run!='' AND updated>?)""",
            (run, now, number, project, repository, now - LEASE),
        ).rowcount:
            raise Fail("Choose a connected project with no review running.")
        if fix_repository != repository:
            raise Fail("The fix must target the selected repository.")
    return launch(run, number, str(int(refresh)))


def launch(run: str, number: int, mode: str, *, feedback: str = "") -> Result:
    host_python = "/opt/mano/system/.venv/bin/python"
    try:
        subprocess.Popen(  # noqa: S603
            [
                host_python if Path(host_python).exists() else sys.executable,
                str(Path(__file__).with_name("worker.py").resolve()),
                run,
                str(number),
                mode,
            ],
            env={
                **{k: v for k, v in trick.env.items() if not k.startswith("TRICK_PAYLOAD_")},
                "SHIP_FAILURE": feedback,
            },
            start_new_session=True,
            stdin=subprocess.DEVNULL,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
    except OSError:
        with trick.db() as conn:
            conn.execute("UPDATE projects SET run='',active_pr=NULL,phase=NULL WHERE run=?", (run,))
        raise Fail("Could not start the review worker.") from None
    return {"run": run}


@trick.handler("pr_squash_merged")
def pr_squash_merged() -> Result:
    owner()
    project = trick.payload("project")
    repository = trick.payload("repository")
    number = trick.payload("number", int)
    head = trick.payload("head")
    base = trick.payload("base")
    if number < 1 or not all(re.fullmatch("[a-f0-9]{40}", sha) for sha in (head, base)):
        raise Fail("Refresh open PRs and select a valid revision.")
    with trick.db() as conn:
        available = conn.execute(
            """SELECT 1 FROM projects WHERE id=? AND active=1 AND repository=? AND repository!=''
            AND (run='' OR updated<=?)""",
            (project, repository, time.time() - LEASE),
        ).fetchone()
    if not available:
        raise Fail("Check the repository and wait for any review to finish.")
    path = f"/repos/{repository}/pulls/{number}"
    pr = services.github(path, timeout=10)
    if (
        pr["number"] != number
        or pr["state"] != "open"
        or pr["draft"] is not False
        or pr["base"]["ref"] != BASE
        or pr["base"]["sha"] != base
        or pr["head"]["sha"] != head
    ):
        raise Fail("PR or target changed. Refresh open PRs and check the revision.")
    try:
        reply = services.github(
            path + "/merge", {"merge_method": "squash", "sha": head}, method="PUT", timeout=12
        )
    except Fail as exc:
        raise Fail(
            "Merge unconfirmed. Check the PR and required checks on GitHub before retrying."
        ) from exc
    if not isinstance(reply, dict) or reply.get("merged") is not True or not reply.get("sha"):
        raise Fail("GitHub did not confirm the merge. Check the PR on GitHub.")
    return {"sha": reply["sha"]}


@trick.handler("ci_refreshed")
def ci_refreshed() -> Result:
    owner()
    review = trick.payload("review", int)
    return restart(review)


@trick.handler("test_failure_reported")
def test_failure_reported() -> Result:
    owner()
    evidence = trick.payload("evidence").strip()
    if not evidence or len(evidence) > MAX_EVIDENCE or SECRET.search(evidence):
        raise Fail("Describe the test failure without secrets in 2,000 characters or fewer.")
    return restart(trick.payload("review", int), evidence)


def restart(review: int, evidence: str = "") -> Result:
    run = uuid.uuid4().hex
    now = int(time.time())
    with trick.db() as conn:
        selected = conn.execute(
            """SELECT q.project,q.repository,q.number,r.head FROM queue q
            JOIN reviews r ON r.id=q.review
            WHERE q.review=? AND json_extract(r.result,'$.complete')=1
            AND json_extract(r.result,'$.status') IN ('ci','ready','findings')
            AND json_type(r.result,'$.ci')='object'""",
            (review,),
        ).fetchone()
        if (
            evidence
            and selected
            and not conn.execute(
                """SELECT 1 FROM reviews WHERE project=? AND repository=? AND number=?
               AND json_type(result,'$.fix')='text' AND json_extract(result,'$.fix')=?
               AND json_extract(result,'$.verification') IS NULL""",
                (selected["project"], selected["repository"], selected["number"], selected["head"]),
            ).fetchone()
        ):
            raise Fail("Choose an unverified Ship commit.")
        if (
            not selected
            or not conn.execute(
                """UPDATE projects SET run=?,updated=?,active_pr=?,phase=?,error=''
            WHERE id=? AND active=1 AND repository=? AND NOT EXISTS
            (SELECT 1 FROM projects WHERE run!='' AND updated>?)""",
                (
                    run,
                    now,
                    selected["number"],
                    "preparing" if evidence else "ci",
                    selected["project"],
                    selected["repository"],
                    now - LEASE,
                ),
            ).rowcount
        ):
            raise Fail("Select a current completed review and wait for any running review.")
    if evidence:
        return launch(
            run,
            selected["number"],
            "repair",
            feedback=json.dumps({"review": review, "evidence": evidence}),
        )
    return launch(run, selected["number"], "ci")


# pana:handlers (npm run trick:add inserts new handlers above this line)

if __name__ == "__main__":
    trick.run()
