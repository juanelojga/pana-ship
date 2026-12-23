"""Owner-only Ship handlers. Network work runs outside SQLite transactions."""

import json
import subprocess
import sys
import time
import uuid
from collections import Counter
from pathlib import Path
from sqlite3 import Connection, Row

import board
import review_comment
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
    """
    CREATE TABLE paco_requests(
        repository TEXT COLLATE NOCASE, number INTEGER, head TEXT,
        review INTEGER REFERENCES reviews(id), state TEXT NOT NULL,
        PRIMARY KEY(repository,number,head)
    );
    """,
    """
    ALTER TABLE paco_requests ADD COLUMN ticket_id INTEGER;
    ALTER TABLE paco_requests ADD COLUMN ticket_key TEXT;
    """,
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
                    error=(
                        "Ticket interrupted. Check Board for the reviewed commit."
                        if project["phase"] == "ticket"
                        else "Review interrupted. Start again to resume."
                    ),
                )
            rows = conn.execute(
                """SELECT r.id,r.number,r.head,r.base,r.created,1 AS current,
                CASE WHEN f.review!=r.id AND f.state='pending' THEN 'earlier_draft'
                     ELSE f.state END AS paco,
                f.ticket_key,
                json_remove(r.result,'$.standards','$.requirements','$.scope.sources',
                '$.scope.dependencies','$.scope.recovered','$.scope.limitations',
                '$.security','$.performance','$.coverage','$.ux','$.ci.checks',
                '$.trusted','$.push_fixes','$.fingerprint') AS result
                FROM reviews r JOIN queue q ON q.review=r.id
                LEFT JOIN paco_requests f ON f.repository=r.repository AND f.number=r.number
                AND f.head=r.head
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


def fix_review(conn: Connection, review: int) -> Row:
    row: Row | None = conn.execute(
        """SELECT r.*,p.prefix FROM reviews r JOIN queue q ON q.review=r.id
        JOIN projects p ON p.id=r.project AND p.repository=r.repository
        WHERE r.id=? AND p.active=1 AND (p.run='' OR p.updated<=?)""",
        (review, time.time() - LEASE),
    ).fetchone()
    if row:
        result = json.loads(row["result"])
        if (
            result.get("status") in ("findings", "partial")
            and result.get("severity")
            and result.get("comment_id")
            and result.get("ticket")
        ):
            return row
    raise Fail("Wait for reviews to finish and choose a posted review with findings.")


def revision(pr: board.Data) -> tuple[str, str, str, str, bool]:
    return (pr["head"]["sha"], pr["base"]["sha"], pr["head"]["ref"], pr["title"], pr["draft"])


def matches_revision(
    pr: board.Data, number: int, expected: tuple[str, str, str, str, bool]
) -> bool:
    return (
        pr["state"] == "open"
        and pr["number"] == number
        and pr["base"]["ref"] == BASE
        and revision(pr) == expected
    )


def check_fix_revision(row: Row) -> None:
    result = json.loads(row["result"])
    pr = services.github(f"/repos/{row['repository']}/pulls/{row['number']}")
    expected = (row["head"], row["base"], result["branch"], result["title"], result["draft"])
    if not matches_revision(pr, row["number"], expected) or (
        board.ticket_key(row["prefix"], pr) != result["ticket"]
    ):
        raise Fail("PR changed. Refresh PRs and review the changes.")


def live_fix_review() -> Row:
    owner()
    review = trick.payload("review", int)
    with trick.db() as conn:
        row = fix_review(conn, review)
    check_fix_revision(row)
    return row


@trick.handler("paco_request_prepared")
def paco_request_prepared() -> Result:
    row = live_fix_review()
    review = row["id"]
    repo, number, head = row["repository"], row["number"], row["head"]
    with trick.db() as conn:
        fix_review(conn, review)
        if not conn.execute(
            """INSERT INTO paco_requests(repository,number,head,review,state)
            VALUES (?,?,?,?,'pending')
            ON CONFLICT(repository,number,head) DO UPDATE SET review=excluded.review
            WHERE state='pending' AND review!=excluded.review""",
            (repo, number, head, review),
        ).rowcount:
            raise Fail("A Paco request already exists for this commit. Check Pana chat.")
    return {"repository": repo, "number": number, "head": head}


@trick.handler("paco_request_confirmed")
def paco_request_confirmed() -> Result:
    row = live_fix_review()
    with trick.db() as conn:
        fix_review(conn, row["id"])
        if not conn.execute(
            """UPDATE paco_requests SET state='confirmed'
            WHERE repository=? AND number=? AND head=? AND review=? AND state='pending'""",
            (row["repository"], row["number"], row["head"], row["id"]),
        ).rowcount:
            raise Fail("No pending Paco request for this review. Check Pana chat.")
    return None


@trick.handler("fix_ticket_preview")
def fix_ticket_preview() -> Result:
    owner()
    review = trick.param("review", int)
    with trick.db() as conn:
        row = fix_review(conn, review)
    return review_comment.fix_ticket(
        row["repository"], row["number"], row["head"], json.loads(row["result"])
    )


@trick.handler("fix_ticket_started")
def fix_ticket_started() -> Result:
    owner()
    review = trick.payload("review", int)
    replace = trick.payload("replace_pending", bool)
    run = uuid.uuid4().hex
    now = int(time.time())
    with trick.db() as conn:
        row = fix_review(conn, review)
        prior = conn.execute(
            """SELECT state FROM paco_requests
            WHERE repository=? AND number=? AND head=?""",
            (row["repository"], row["number"], row["head"]),
        ).fetchone()
        if prior and (prior["state"] != "pending" or not replace):
            raise Fail("A fix request already exists for this commit. Refresh Ship.")
        if not conn.execute(
            """UPDATE projects SET run=?,updated=?,active_pr=?,phase='ticket',error=''
            WHERE id=? AND NOT EXISTS (SELECT 1 FROM projects WHERE run!='' AND updated>?)""",
            (run, now, row["number"], row["project"], now - LEASE),
        ).rowcount:
            raise Fail("Wait for the current job to finish.")
    return launch(run, row["number"], "replace" if replace else "ticket")


# pana:handlers (npm run trick:add inserts new handlers above this line)

if __name__ == "__main__":
    trick.run()
