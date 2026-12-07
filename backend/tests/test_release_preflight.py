"""Dry-run-only release and rollback policy tests, with no production access."""
from __future__ import annotations

import copy
import json
from pathlib import Path
import subprocess
import sys

import pytest

from scripts import release_preflight as preflight


@pytest.fixture()
def review_input():
    return {
        "schema_version": 1,
        "execution_mode": "plan_only",
        "evidence_scope": "ci_synthetic",
        "candidate_sha": "a" * 40,
        "services": [
            {
                "role": "frontend",
                "service_id": "srv-dc83j3nlk1mc738c9nn0",
                "deployed_sha": "b" * 40,
                "rollback_sha": "c" * 40,
            },
            {
                "role": "api",
                "service_id": "srv-dc83j9bm8hqs73e36o50",
                "deployed_sha": "b" * 40,
                "rollback_sha": "d" * 40,
            },
        ],
        "checks": {key: True for key in preflight.CHECKS},
    }


def test_no_conditions_can_authorize_a_production_deploy(review_input):
    verdict = preflight.verify_state(review_input)
    assert verdict["result"] == "human_review_required"
    assert verdict["production_release_authorized"] is False
    assert verdict["rollback_executed"] is False
    assert verdict["deploy_executed"] is False
    assert verdict["database_changed"] is False
    assert [x["service"] for x in verdict["rollback_sequence"]] == ["frontend", "api"]


def test_unapproved_release_has_explicit_blockers(review_input):
    review_input["checks"]["independent_backup_verified"] = False
    review_input["checks"]["isolated_neon_restore_verified"] = False
    review_input["checks"]["institutional_release_authorization"] = False
    verdict = preflight.verify_state(review_input)
    assert verdict["result"] == "blocked"
    assert set(verdict["unverified_controls"]) == {
        "independent_backup_verified",
        "isolated_neon_restore_verified",
        "institutional_release_authorization",
    }
    assert verdict["production_release_authorized"] is False


@pytest.mark.parametrize("missing", [
    "independent_backup_verified",
    "isolated_neon_restore_verified",
    "rpo_rto_approved_and_measured",
    "frontend_ci_passed",
    "backend_ci_passed",
    "authorization_qa_passed",
    "visual_qa_passed",
    "email_recovery_qa_passed",
    "database_migration_reviewed",
    "rollback_drill_reviewed",
    "incident_owner_assigned",
    "institutional_release_authorization",
])
def test_each_required_gate_independently_blocks_the_release(review_input, missing):
    review_input["checks"][missing] = False
    verdict = preflight.verify_state(review_input)
    assert verdict["result"] == "blocked"
    assert missing in verdict["unverified_controls"]


@pytest.mark.parametrize("mutation", [
    lambda d: d["services"].pop(),
    lambda d: d["services"][0].update(role="api"),
    lambda d: d["services"][0].update(service_id="srv-incorrect"),
    lambda d: d["services"][1].update(rollback_sha="b" * 40),
    lambda d: d["services"][0].update(deployed_sha="invalid"),
    lambda d: d.update(candidate_sha="zz" * 20),
    lambda d: d.update(execution_mode="execute"),
    lambda d: d.update(evidence_scope="approved"),
    lambda d: d["checks"].update(institutional_release_authorization="true"),
    lambda d: d["checks"].update(unknown_override=True),
    lambda d: d["checks"].pop("backend_ci_passed"),
    lambda d: d.update(secret_token="never-show-token"),
])
def test_malformed_or_overprivileged_release_input_fails_closed(review_input, mutation):
    mutation(review_input)
    with pytest.raises(preflight.PreflightError):
        preflight.verify_state(review_input)


def test_no_unexpected_input_types(review_input):
    for raw in (None, [], 10, "", {"schema_version": 1}):
        with pytest.raises(preflight.PreflightError):
            preflight.verify_state(raw)
    with pytest.raises(preflight.PreflightError):
        preflight.verify_state({**review_input, "schema_version": True})


def test_cli_rejects_external_or_secret_fields_without_echo(tmp_path, review_input):
    path = tmp_path / "fake-release.json"
    path.write_text(json.dumps({**review_input, "api_key": "never-show-token"}), encoding="utf-8")
    response = subprocess.run(
        [sys.executable, str(Path(preflight.__file__)), "--checklist", str(path)],
        capture_output=True, text=True, check=False, timeout=15,
    )
    assert response.returncode == 2
    assert "never-show-token" not in response.stdout + response.stderr


def test_ci_demo_must_be_blocked_and_does_not_modify_files(tmp_path, review_input):
    review_input["checks"]["isolated_neon_restore_verified"] = False
    path = tmp_path / "synthetic-release.json"
    path.write_text(json.dumps(review_input), encoding="utf-8")
    original = path.read_bytes()
    response = subprocess.run(
        [
            sys.executable, str(Path(preflight.__file__)),
            "--checklist", str(path), "--expect-blocked",
        ],
        capture_output=True, text=True, check=False, timeout=15,
    )
    assert response.returncode == 0
    result = json.loads(response.stdout)
    assert result["mode"] == "offline_advisory_only"
    assert result["result"] == "blocked"
    assert result["production_release_authorized"] is False
    assert path.read_bytes() == original


def test_ci_refuses_demo_when_all_checks_are_declared_true(tmp_path, review_input):
    path = tmp_path / "claimed-approval.json"
    path.write_text(json.dumps(review_input), encoding="utf-8")
    response = subprocess.run(
        [
            sys.executable, str(Path(preflight.__file__)),
            "--checklist", str(path), "--expect-blocked",
        ],
        capture_output=True, text=True, check=False, timeout=15,
    )
    assert response.returncode == 3
    assert "not blocked" in response.stderr
