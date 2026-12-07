#!/usr/bin/env python3
"""Offline incident triage for Biblioteca Atemporal.

No network, no database connection, no shell commands or production changes.
This tool proposes the next *human-approved* diagnostic step. Its output cannot
be used as approval to restore, migrate or deploy production data.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ALLOWED = {
    "web_liveness": {"ok", "failed", "unknown"},
    "admin_api_readiness": {"ready", "failed", "unknown"},
    "data_integrity": {"verified", "suspected_issue", "unknown"},
    "backup_recovery_evidence": {"synthetic_only", "isolated_reviewed", "unverified"},
}
REQUIRED = set(ALLOWED)


class TriageError(ValueError):
    pass


def assess(observations: object) -> dict:
    if not isinstance(observations, dict) or set(observations) != REQUIRED:
        raise TriageError("Incident input must contain only the four permitted status fields")
    for field, allowed in ALLOWED.items():
        if not isinstance(observations[field], str) or observations[field] not in allowed:
            raise TriageError("Invalid incident status for " + field)

    if observations["data_integrity"] == "suspected_issue":
        category = "potential_data_integrity_incident"
        priority = "critical_human_review"
        action = ("Pause risky write operations by authorized procedure, preserve evidence, "
                  "verify independent backups and escalate before any restore.")
    elif observations["web_liveness"] == "failed":
        category = "frontend_unavailable"
        priority = "service_unavailable"
        action = ("Inspect Render frontend status and deploy logs with approved access. "
                  "Do not infer database loss or force a redeploy.")
    elif observations["admin_api_readiness"] == "failed":
        category = "api_unready"
        priority = "dependency_unavailable"
        action = ("Inspect API /ready and connectivity through authorized diagnostics. "
                  "Do not change secrets or database configuration automatically.")
    elif ("unknown" in (observations["web_liveness"],
                        observations["admin_api_readiness"],
                        observations["data_integrity"])):
        category = "insufficient_evidence"
        priority = "verification_required"
        action = ("Collect non-sensitive liveness, readiness, and data-integrity evidence "
                  "before choosing an incident response.")
    else:
        category = "basic_checks_passed"
        priority = "manual_functional_validation"
        action = ("Verify login, permissions, educational routes and actual data access "
                  "through a controlled test. Passing liveness is not disaster readiness.")

    blocked = [
        "No automatic Neon backup/export or restore",
        "No automatic Render deploy or database migration",
        "No production incident can be cleared from synthetic CI alone",
    ]
    if observations["backup_recovery_evidence"] != "isolated_reviewed":
        blocked.append("Production release/restore needs a separately approved recovery test")
    return {
        "mode": "offline-advisory-only",
        "incident_category": category,
        "priority": priority,
        "next_human_step": action,
        "automatic_changes": False,
        "production_release_approved": False,
        "blocking_controls": blocked,
    }


def read_observations(path: Path) -> dict:
    if path.is_symlink() or not path.is_file():
        raise TriageError("Incident checklist must be a regular file, not a symlink")
    try:
        if path.stat().st_size > 8192:
            raise TriageError("Incident checklist exceeds safe input size")
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError, UnicodeError) as error:
        raise TriageError("Incident checklist must be valid UTF-8 JSON") from error
    return data


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Classify a synthetic incident without network or production actions")
    parser.add_argument("--checklist", required=True, type=Path)
    args = parser.parse_args(argv)
    try:
        verdict = assess(read_observations(args.checklist))
    except TriageError as error:
        print("Contingency triage refused: " + str(error), file=sys.stderr)
        return 2
    print(json.dumps(verdict, ensure_ascii=False, sort_keys=True))
    return 0


if __name__ == "__main__":
    sys.exit(main())
