"""Offline disaster-playbook decision matrix, using synthetic inputs only."""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

import pytest

from scripts import contingency_triage as triage


@pytest.fixture
def healthy():
    return {
        "web_liveness": "ok",
        "admin_api_readiness": "ready",
        "data_integrity": "verified",
        "backup_recovery_evidence": "synthetic_only",
    }


def test_healthy_liveness_never_means_production_recovery_approved(healthy):
    verdict = triage.assess(healthy)
    assert verdict["incident_category"] == "basic_checks_passed"
    assert verdict["production_release_approved"] is False
    assert verdict["automatic_changes"] is False
    assert "login" in verdict["next_human_step"]


def test_failure_of_web_has_distinct_response(healthy):
    healthy["web_liveness"] = "failed"
    verdict = triage.assess(healthy)
    assert verdict["incident_category"] == "frontend_unavailable"
    assert "Render" in verdict["next_human_step"]
    assert "redeploy" in verdict["next_human_step"]
    assert not verdict["production_release_approved"]


def test_api_not_ready_does_not_imply_data_loss(healthy):
    healthy["admin_api_readiness"] = "failed"
    verdict = triage.assess(healthy)
    assert verdict["incident_category"] == "api_unready"
    assert "secrets" in verdict["next_human_step"]
    assert "No automatic Neon backup/export or restore" in verdict["blocking_controls"]


def test_data_integrity_incident_takes_precedence_over_web_failures(healthy):
    healthy.update({
        "web_liveness": "failed",
        "admin_api_readiness": "failed",
        "data_integrity": "suspected_issue",
    })
    verdict = triage.assess(healthy)
    assert verdict["incident_category"] == "potential_data_integrity_incident"
    assert verdict["priority"] == "critical_human_review"
    assert "preserve evidence" in verdict["next_human_step"]


def test_unknown_fields_force_verification(healthy):
    healthy["web_liveness"] = "unknown"
    verdict = triage.assess(healthy)
    assert verdict["incident_category"] == "insufficient_evidence"
    assert verdict["production_release_approved"] is False


def test_even_operator_declared_reviewed_backup_never_authorizes_release(healthy):
    healthy["backup_recovery_evidence"] = "isolated_reviewed"
    verdict = triage.assess(healthy)
    assert verdict["production_release_approved"] is False
    assert verdict["automatic_changes"] is False


@pytest.mark.parametrize("bad", [
    None, [], {}, {"web_liveness": "ok"},
    {"web_liveness": "ok", "admin_api_readiness": "ready", "data_integrity": "verified",
     "backup_recovery_evidence": "synthetic_only", "database_url": "secret"},
])
def test_missing_or_additional_fields_fail_closed(bad):
    with pytest.raises(triage.TriageError):
        triage.assess(bad)


@pytest.mark.parametrize("column,value", [
    ("web_liveness", "HTTP 200"), ("admin_api_readiness", "green"),
    ("data_integrity", None), ("backup_recovery_evidence", True),
])
def test_invalid_observation_is_rejected(healthy, column, value):
    healthy[column] = value
    with pytest.raises(triage.TriageError):
        triage.assess(healthy)


def test_cli_fixture_offline_and_no_sensitive_echo(healthy, tmp_path: Path):
    path = tmp_path / "synthetic-incident.json"
    path.write_text(json.dumps(healthy), encoding="utf-8")
    process = subprocess.run(
        [sys.executable, str(Path(triage.__file__)), "--checklist", str(path)],
        capture_output=True, text=True, check=False, timeout=15,
    )
    assert process.returncode == 0
    result = json.loads(process.stdout)
    assert result["mode"] == "offline-advisory-only"
    assert result["production_release_approved"] is False
    assert "DATABASE_URL" not in process.stdout

    path.write_text(json.dumps({**healthy, "api_secret": "never-print-this"}), encoding="utf-8")
    rejected = subprocess.run(
        [sys.executable, str(Path(triage.__file__)), "--checklist", str(path)],
        capture_output=True, text=True, check=False, timeout=15,
    )
    assert rejected.returncode == 2
    assert "never-print-this" not in (rejected.stdout + rejected.stderr)
