"""Render a single PR conversation comment from the validated review fields."""

from board import Data
from repository_context import SECRET

MAX_BYTES = 60_000
READY_STATUSES = ("ready", "suggestions")
STATUS_LABELS = {
    "ready": "Ready for review",
    "findings": "Needs fixes",
    "suggestions": "Ready with suggestions",
    "partial": "Partial review",
    "no_code": "No reviewable changes",
    "blocked": "Blocked",
}
LABELS = {
    "standards": "Code and conventions",
    "requirements": "Board requirements",
    "security": "Security",
    "performance": "Performance",
    "coverage": "Test coverage",
    "ux": "Design and UX",
}


def needs_fixes(result: Data) -> bool:
    counts = result.get("severity") or {}
    levels = ("critical", "high", "medium", "low")
    threshold = result.get("policy", {}).get("severity", "medium")
    return any(counts.get(level, 0) > 0 for level in levels[: levels.index(threshold) + 1])


def complete_verdict(result: Data, head: str) -> str:
    if needs_fixes(result):
        return "findings"
    ci = result.get("ci") or {}
    if ci.get("state") != "passed" or ci.get("head") != head:
        return "ci"
    return "suggestions" if any(result.get("severity", {}).values()) else "ready"


# Numeric entities render as ordinary text, even for Markdown and GitHub mentions.
ESCAPES = str.maketrans({c: f"&#{ord(c)};" for c in r"&<>@#*[]`!~|\$:"})


def literal(value: str) -> str:
    """Keep untrusted report text on one line and out of Markdown syntax."""
    if SECRET.search(value):
        return "[sensitive text omitted]"
    return " ".join(value.split()).translate(ESCAPES)


def verdict_line(result: Data) -> str:
    status = result["status"]
    if status == "ci":
        if result["ci"]["state"] == "failed":
            return "**Verdict: NOT PASS** · CI failed or cancelled"
        if result.get("policy", {}).get("ci") == "strict":
            return "**Verdict: NOT PASS** · Passing CI required"
        return "**Verdict: PASS** · CI unverified"
    verdict = "PASS" if status in READY_STATUSES else "NOT PASS"
    return f"**Verdict: {verdict}** · {STATUS_LABELS[status]}"


def chunk_summary(scope: Data) -> str:
    done, total = scope["completed_chunks"], scope["chunks"]
    if done < total:
        return f"Review stopped at chunk {done + 1} of {total}."
    return f"Review completed for all {total} chunks."


def report_lines(result: Data) -> list[str]:
    lines: list[str] = []
    for warning in result.get("warnings", []):
        lines.append("**Optional step failed** · " + literal(warning))
    reports = [(label, result.get(key)) for key, label in LABELS.items()]
    reports.extend((r["label"], r) for r in result.get("extra", []))
    for heading, report in reports:
        if report:
            label = literal(heading)
            lines.append(f"### {label}\n{literal(report['summary'])}")
            for finding in report["findings"]:
                lines.append(
                    f"- **{finding['severity']}** · {literal(finding['path'])}  \n"
                    f"  {literal(finding['evidence'])}  \n"
                    f"  Regression check · {literal(finding['test'])}"
                )
    return lines


def render(head: str, result: Data) -> str:
    lines = [
        "## Ship review",
        verdict_line(result),
        f"Revision `{head}`",
    ]
    if scope := result.get("scope"):
        lines.append(
            f"**Scope** · {scope['reviewed']} of {scope['total']} reviewable files"
            f" · {scope.get('excluded', 0)} excluded"
        )
        if scope.get("chunks", 0) > 1:
            lines.append(chunk_summary(scope))
        if scope.get("list_incomplete"):
            lines.append(
                "GitHub returned an incomplete file list. Check the remaining changes manually."
            )
    if counts := result.get("severity"):
        lines.append(
            "**Findings** · "
            + " · ".join(
                f"{counts[level]} {level}"
                for level in ("critical", "high", "medium", "low")
                if level in counts
            )
        )
    lines.append("**CI** · " + result.get("ci", {}).get("summary", "Not checked."))
    if reason := result.get("reason"):
        lines.append(literal(reason))
    lines.extend(report_lines(result))
    if scope and scope["skipped"]:
        lines.append("### Manual review")
        lines.extend(f"- {literal(s['path'])} · {literal(s['reason'])}" for s in scope["skipped"])
    # Omit whole blocks so a long report cannot leave untrusted Markdown exposed.
    remaining = MAX_BYTES
    included = []
    for line in lines:
        size = len(line.encode()) + 2
        if size <= remaining:
            included.append(line)
            remaining -= size
    if len(included) < len(lines):
        included.append("Some details were omitted for length. See the full review in Ship.")
    return "\n\n".join(included)
