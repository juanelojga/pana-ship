"""When a saved assessment still answers for a PR. The worker and the preflight must agree."""

import json

import board
from board import Data, MissingRequirements, Tickets, fingerprint, ticket_key
from pana_trick import Trick

COMMENT_VERSION = 1


def workflow_fingerprint(snapshot: Data) -> str:
    return fingerprint(
        {
            **snapshot,
            "steps": [
                {**s, "provider": {k: v for k, v in s["provider"].items() if k != "credential"}}
                for s in snapshot["steps"]
            ],
        }
    )


def ticket_matches(tickets: Tickets, key: str, result: Data, *, ci_only: bool) -> bool:
    try:
        return result.get("fingerprint") == fingerprint(tickets.get(key))
    except MissingRequirements:
        if ci_only:
            raise
        # A fresh review can report the missing ticket as a blocked verdict.
        return False


def matching_review(
    trick: Trick, project: Data, pr: Data, tickets: Tickets, *, ci_only: bool
) -> tuple[int, Data] | None:
    key = ticket_key(project["prefix"], pr)
    with trick.db() as db:
        rows = db.execute(
            """SELECT r.id,r.result FROM reviews r JOIN queue q USING(project,repository,number)
               WHERE r.project=? AND r.repository=? AND r.number=? AND r.head=? AND r.base=?
               AND json_extract(r.result,'$.branch')=? AND json_extract(r.result,'$.title')=?
               AND json_extract(r.result,'$.draft')=? AND (?=0 OR q.review=r.id)
               AND json_extract(r.result,'$.status') IN
                   ('ready','ci','findings','suggestions','partial','no_code','blocked')
               ORDER BY r.id DESC""",
            (project["id"], project["repository"], pr["number"], *board.revision(pr), ci_only),
        ).fetchall()
    for row in rows:
        old = json.loads(row["result"])
        if old["status"] == "blocked":
            # A blocked retry supersedes older assessments of this revision.
            return None
        scope = old.get("scope") or {}
        if (
            old.get("ticket") != key
            or not scope.get("includes_text")
            or old.get("changed_files", pr["changed_files"]) != pr["changed_files"]
            or (not ci_only and old.get("comment_version") != COMMENT_VERSION)
        ):
            continue
        if not ci_only and old.get("workflow_hash") != workflow_fingerprint(project["snapshot"]):
            continue
        if key and ticket_matches(tickets, key, old, ci_only=ci_only):
            return row["id"], old
    return None
