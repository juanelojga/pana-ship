"""Owner-only Ship handlers. Network work runs outside SQLite transactions."""

import json
import subprocess
import sys
import time
import uuid
from collections import Counter
from pathlib import Path
from sqlite3 import Row

import board
import services
from pana_trick import Fail, Result, Trick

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
    "DROP INDEX IF EXISTS review_pushes;",
]
trick = Trick(MIGRATIONS)
LEASE = 1800
BASE = "release/next"
PAGE = 100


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
    # Historical reports remain readable, without obsolete actions or retry instructions.
    result.pop("fix", None)
    result.pop("verification", None)
    if result["status"] == "fixed":
        result["status"] = "historical"
    if result.get("reason") and any(
        term in result["reason"].lower() for term in ("fix", "push", "verifier")
    ):
        result["reason"] = "Earlier review. Review this PR again for a current verdict."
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
        WHERE p.active=1 AND q.review=? ORDER BY current DESC, r.id DESC LIMIT 6""",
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
    return launch(run, number, str(int(refresh)))


def launch(run: str, number: int, mode: str) -> Result:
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
            env={k: v for k, v in trick.env.items() if not k.startswith("TRICK_PAYLOAD_")},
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


@trick.handler("ci_refreshed")
def ci_refreshed() -> Result:
    owner()
    review = trick.payload("review", int)
    run = uuid.uuid4().hex
    now = int(time.time())
    with trick.db() as conn:
        selected = conn.execute(
            """SELECT q.project,q.repository,q.number FROM queue q
            JOIN reviews r ON r.id=q.review
            WHERE q.review=? AND json_extract(r.result,'$.complete')=1
            AND json_extract(r.result,'$.status') IN ('ci','ready','findings')
            AND json_type(r.result,'$.ci')='object'""",
            (review,),
        ).fetchone()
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
                    "ci",
                    selected["project"],
                    selected["repository"],
                    now - LEASE,
                ),
            ).rowcount
        ):
            raise Fail("Select a current completed review and wait for any running review.")
    return launch(run, selected["number"], "ci")


# pana:handlers (npm run trick:add inserts new handlers above this line)

if __name__ == "__main__":
    trick.run()
