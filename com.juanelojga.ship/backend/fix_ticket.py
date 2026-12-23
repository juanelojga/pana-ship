"""Create one Board follow-up for a reviewed PR. A To Do move can start coding."""

import json
import re
from sqlite3 import Row

import board
import review_comment
from app import check_fix_revision, trick
from pana_trick import Fail


def destination(view: board.Data) -> tuple[str, int]:
    member = view["board"].get("me_id")
    if (
        not isinstance(member, str)
        or not member
        or view["board"].get("my_role") not in ("edit", "admin", "owner")
        or not any(m["id"] == member for m in view.get("members", []))
    ):
        raise Fail("Check your Board membership and edit access.")
    cycles = [c["id"] for c in view.get("cycles", []) if c.get("is_active") is True]
    if len(cycles) != 1 or type(cycles[0]) is not int:
        raise Fail("Board needs exactly one active cycle.")
    return member, cycles[0]


def reserve(run: str, row: Row, *, replace: bool) -> None:
    with trick.db() as db:
        if not db.execute(
            """INSERT INTO paco_requests(repository,number,head,review,state)
            SELECT r.repository,r.number,r.head,r.id,'board_pending'
            FROM reviews r JOIN queue q ON q.review=r.id JOIN projects p ON p.id=r.project
            WHERE r.id=? AND p.run=?
            ON CONFLICT(repository,number,head) DO UPDATE
              SET state='board_pending',review=excluded.review
            WHERE state='pending' AND ?""",
            (row["id"], run, replace),
        ).rowcount:
            raise Fail("A fix request already exists for this commit. Refresh Ship.")


def record(review: int, card: board.Data, *, done: bool = False) -> None:
    with trick.db() as db:
        db.execute(
            """UPDATE paco_requests SET ticket_id=?, ticket_key=?,state=?
                   WHERE review=? AND state='board_pending'""",
            (card["id"], card["key"], "board_done" if done else "board_pending", review),
        )


def matching_card(view: board.Data, title: str, row: Row) -> board.Data | None:
    matches = [
        c["id"]
        for lane in view["lanes"]
        for c in lane["cards"]
        if str(c.get("title", "")).casefold() == title.casefold()
    ]
    if not matches:
        return None
    if len(matches) == 1:
        candidate = board.query("card", id=str(matches[0]))
        if (
            card_identity(candidate, row["prefix"])
            and candidate["id"] == matches[0]
            and candidate.get("board_id") == int(row["project"])
            and candidate.get("title", "").casefold() == title.casefold()
            and "Reviewed commit: " + row["head"] in candidate.get("description", "").splitlines()
        ):
            return candidate
    raise Fail("Ambiguous ticket match. Check Board before taking further action.")


def card_identity(card: board.Data, prefix: str) -> bool:
    return (
        type(card.get("id")) is int
        and card["id"] > 0
        and isinstance(card.get("key"), str)
        and bool(re.fullmatch(re.escape(prefix) + r"-[0-9]+", card["key"]))
    )


def add_card(row: Row, draft: dict[str, str], cycle: int) -> board.Data:
    project = int(row["project"])
    try:
        card = board.event(
            "card_added", board_id=project, lane_key="backlog", cycle_id=cycle, **draft
        )
        if not card_identity(card, row["prefix"]):
            raise Fail("Board did not confirm the ticket.")
    except Fail as exc:
        # A lost reply may hide a successful create. Look up the title and full revision.
        found = matching_card(board.query("board", board_id=str(project)), draft["title"], row)
        if found:
            record(row["id"], found)
        raise Fail("Creation unconfirmed. Check Board for the ticket before continuing.") from exc
    record(row["id"], card)
    return card


def read_card(expected: board.Data) -> board.Data:
    card = board.query("card", id=str(expected["id"]))
    if any(card.get(k) != v for k, v in expected.items()):
        raise Fail("Ticket details changed. Check the card in Board.")
    return card


def create(run: str, number: int, *, replace: bool) -> None:
    with trick.db() as db:
        row = db.execute(
            """SELECT r.*,p.prefix FROM projects p JOIN queue q ON p.id=q.project
                    AND p.repository=q.repository JOIN reviews r ON r.id=q.review
                    WHERE p.run=? AND p.phase='ticket' AND q.number=?""",
            (run, number),
        ).fetchone()
    if not row:
        raise Fail("Review changed. Refresh Ship.")
    draft = review_comment.fix_ticket(
        row["repository"], number, row["head"], json.loads(row["result"])
    )
    project = int(row["project"])
    view = board.query("board", board_id=str(project))
    member, cycle = destination(view)
    existing = matching_card(view, draft["title"], row)
    check_fix_revision(row)
    reserve(run, row, replace=replace)
    if existing:
        ready = (
            existing.get("lane_key") == "todo"
            and existing.get("assignees") == [member]
            and existing.get("cycle_id") == cycle
        )
        record(row["id"], existing, done=ready)
        if not ready:
            raise Fail("A matching ticket already exists. Check its status in Board.")
        return
    card = add_card(row, draft, cycle)
    if card.get("intake_required"):
        raise Fail("Board requires intake. Check the new card in Board.")
    expected: board.Data = {
        **draft,
        "id": card["id"],
        "key": card["key"],
        "board_id": project,
        "lane_key": "backlog",
    }
    initial = read_card(expected)
    if initial.get("assignees") and initial["assignees"] != [member]:
        raise Fail("Check the assignment in Board.")
    board.event("card_updated", id=card["id"], assignees=[member])
    if initial.get("cycle_id") != cycle:
        board.event("card_cycle_set", id=card["id"], cycle_id=cycle)
    expected.update(assignees=[member], cycle_id=cycle)
    read_card(expected)
    if destination(board.query("board", board_id=str(project))) != (member, cycle):
        raise Fail("Board membership or cycle changed. Check the ticket in Backlog.")
    check_fix_revision(row)
    board.event("card_moved", id=card["id"], lane_key="todo")
    read_card({**expected, "lane_key": "todo"})
    record(row["id"], card, done=True)
