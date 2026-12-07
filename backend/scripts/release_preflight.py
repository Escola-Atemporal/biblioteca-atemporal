#!/usr/bin/env python3
"""Offline release/rollback evidence checker for Biblioteca Atemporal.

It cannot connect to Render, Neon, GitHub, Gmail or the internet.
Even when all self-reported checks are true, this is NOT authorization to
deploy or roll back. This is an operator review aid, not an enforcement
substitute for protected branches, environments and real backups.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import re
import sys

SHA = re.compile(r"^[0-9a-f]{40}$")
SERVICES = {
    "frontend": "srv-dc83j3nlk1mc738c9nn0",
    "api": "srv-dc83j9bm8hqs73e36o50",
}
CHECKS = (
    "frontend_ci_passed",
    "backend_ci_passed",
    "authorization_qa_passed",
    "visual_qa_passed",
    "email_recovery_qa_passed",
    "independent_backup_verified",
    "isolated_neon_restore_verified",
    "rpo_rto_approved_and_measured",
    "database_migration_reviewed",
    "rollback_drill_reviewed",
    "incident_owner_assigned",
    "institutional_release_authorization",
)
TOP_KEYS = {"schema_version", "execution_mode", "evidence_scope",
            "candidate_sha", "services", "checks"}
SERVICE_KEYS = {"role", "service_id", "deployed_sha", "rollback_sha"}


class PreflightError(ValueError):
    """Only errors with fixed, nonsensitive messages should be displayed."""


def verify_state(raw: object) -> dict:
    if not isinstance(raw, dict) or set(raw) != TOP_KEYS:
        raise PreflightError("Invalid release checklist schema")
    if type(raw["schema_version"]) is not int or raw["schema_version"] != 1 or raw["execution_mode"] != "plan_only":
        raise PreflightError("Only schema v1 plan-only checklists are supported")
    if not isinstance(raw["evidence_scope"], str) or raw["evidence_scope"] not in {"ci_synthetic", "operator_unverified"}:
        raise PreflightError("Unrecognized evidence scope")
    if not isinstance(raw["candidate_sha"], str) or not SHA.fullmatch(raw["candidate_sha"]):
        raise PreflightError("Candidate commit must be a full Git SHA-1")
    services = raw["services"]
    if not isinstance(services, list) or len(services) != 2:
        raise PreflightError("Exactly frontend and API services are required")
    found = set()
    for service in services:
        if not isinstance(service, dict) or set(service) != SERVICE_KEYS:
            raise PreflightError("Invalid service descriptor")
        role = service.get("role")
        if not isinstance(role, str) or role not in SERVICES or role in found:
            raise PreflightError("Missing or duplicated service role")
        if service["service_id"] != SERVICES[role]:
            raise PreflightError("Service ID mismatch")
        for key in ("deployed_sha", "rollback_sha"):
            value = service[key]
            if not isinstance(value, str) or not SHA.fullmatch(value):
                raise PreflightError("Invalid rollback commit metadata")
        if service["deployed_sha"] == service["rollback_sha"]:
            raise PreflightError("Rollback candidate must differ from live commit")
        found.add(role)
    if found != set(SERVICES):
        raise PreflightError("Checklist must include both services")
    checks = raw["checks"]
    if not isinstance(checks, dict) or set(checks) != set(CHECKS):
        raise PreflightError("Missing or extra release readiness controls")
    if any(type(checks[k]) is not bool for k in CHECKS):
        raise PreflightError("Each release control must be a boolean")
    missing = [key for key in CHECKS if not checks[key]]
    return {
        "mode": "offline_advisory_only",
        "result": "blocked" if missing else "human_review_required",
        "evidence_scope": raw["evidence_scope"],
        "unverified_controls": missing,
        "rollback_sequence": [
            {
                "service": role,
                "action": "manual_render_release_review_only",
                "requires": "human authorization, confirmed prior deploy, backup and data compatibility",
            }
            for role in ("frontend", "api")
        ],
        "production_release_authorized": False,
        "rollback_executed": False,
        "deploy_executed": False,
        "database_changed": False,
        "caution": (
            "A declaration is not proof. Verify actual CI run, independent backup, "
            "Neon isolated restore, secrets, environment, roles, and API/frontend "
            "compatibility before a separately authorized action."
        ),
    }


def load_checklist(path: Path) -> dict:
    if path.is_symlink() or not path.is_file():
        raise PreflightError("Checklist must be a regular file")
    try:
        if path.stat().st_size > 16_384:
            raise PreflightError("Checklist exceeds safe input size")
        value = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError, UnicodeError) as error:
        raise PreflightError("Checklist must be readable UTF-8 JSON") from error
    return value


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Offline release preflight: no deploy, rollback or network calls"
    )
    parser.add_argument("--checklist", type=Path, required=True)
    parser.add_argument("--expect-blocked", action="store_true",
                        help="CI check: require at least one blocking control")
    args = parser.parse_args(argv)
    try:
        verdict = verify_state(load_checklist(args.checklist))
    except PreflightError as error:
        print("Release preflight refused: " + str(error), file=sys.stderr)
        return 2
    if args.expect_blocked and verdict["result"] != "blocked":
        print("Release preflight refused: synthetic checklist was not blocked", file=sys.stderr)
        return 3
    print(json.dumps(verdict, sort_keys=True, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
