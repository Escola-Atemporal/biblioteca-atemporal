"""No-real-data tests for backup evidence and retention decisions."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
import subprocess
import sys

import pytest
from scripts import backup_evidence as evidence

UTC = timezone.utc


@pytest.fixture()
def fixture(tmp_path: Path):
    archive = tmp_path / "ci-synthetic.dump"
    archive.write_bytes(b"synthetic pg archive\n" + bytes(range(128)))
    captured = datetime.now(UTC).replace(microsecond=0)
    manifest = tmp_path / "ci-synthetic.manifest.json"
    evidence.private_json_write(
        manifest, evidence.build_manifest(archive, captured),
    )
    return archive, manifest, captured


def test_roundtrip_hash_and_private_manifest(fixture):
    archive, manifest, _ = fixture
    result = evidence.verify_archive(archive, manifest, max_age_hours=1)
    assert result["ok"] is True
    assert result["scope"].startswith("byte-integrity-only")
    doc = json.loads(manifest.read_text())
    assert doc["version"] == 1
    assert doc["classification"] == "ci-synthetic"
    assert "ci-synthetic.dump" not in json.dumps(doc)
    assert "postgresql:" not in json.dumps(doc)
    assert len(doc["sha256"]) == 64
    if os.name == "posix":
        assert (manifest.stat().st_mode & 0o777) == 0o600


def test_modified_archive_is_rejected_even_if_size_is_unchanged(fixture):
    archive, manifest, _ = fixture
    data = archive.read_bytes()
    archive.write_bytes(b"X" + data[1:])
    assert archive.stat().st_size == len(data)
    with pytest.raises(evidence.EvidenceError, match="checksum"):
        evidence.verify_archive(archive, manifest)


def test_manifest_modified_digest_does_not_match(fixture):
    archive, manifest, _ = fixture
    data = json.loads(manifest.read_text())
    data["sha256"] = "0" * 64
    evidence.private_json_write(manifest, data)
    with pytest.raises(evidence.EvidenceError, match="checksum"):
        evidence.verify_archive(archive, manifest)


def test_symlinks_and_empty_files_refused(tmp_path, fixture):
    archive, manifest, _ = fixture
    link = tmp_path / "indirection.dump"
    link.symlink_to(archive)
    with pytest.raises(evidence.EvidenceError, match="symlink"):
        evidence.verify_archive(link, manifest)
    with pytest.raises(evidence.EvidenceError, match="symlink"):
        evidence.build_manifest(link, datetime.now(UTC))
    blank = tmp_path / "blank.dump"
    blank.touch()
    with pytest.raises(evidence.EvidenceError, match="nonempty"):
        evidence.build_manifest(blank, datetime.now(UTC))


def test_stale_or_future_archive_fails_closed(fixture):
    archive, manifest, current = fixture
    with pytest.raises(evidence.EvidenceError, match="maximum age"):
        evidence.verify_archive(
            archive, manifest, at=current + timedelta(hours=25),
            max_age_hours=24,
        )
    with pytest.raises(evidence.EvidenceError, match="future"):
        evidence.build_manifest(archive, datetime.now(UTC) + timedelta(days=1))
    with pytest.raises(evidence.EvidenceError, match="timezone"):
        evidence.utc_time("2026-12-07T09:00:00")


def test_retention_preview_requires_explicit_approval_and_never_deletes(tmp_path, fixture):
    archive, current_manifest, now = fixture
    policy = tmp_path / "retention-policy.json"
    policy.write_text(json.dumps({"status": "draft", "keep_days": 7, "approved_by": "ci"}))
    with pytest.raises(evidence.EvidenceError, match="approved"):
        evidence.retention_preview(tmp_path, policy, now)

    policy.write_text(json.dumps({"status": "approved", "keep_days": 7, "approved_by": "ci-only"}))
    old = tmp_path / "old.manifest.json"
    evidence.private_json_write(
        old, evidence.build_manifest(archive, now - timedelta(days=8)),
    )
    held = tmp_path / "held.manifest.json"
    doc = evidence.build_manifest(archive, now - timedelta(days=90))
    doc["legal_hold"] = True
    evidence.private_json_write(held, doc)

    result = evidence.retention_preview(tmp_path, policy, now)
    assert result == {
        "mode": "dry-run-only", "files_deleted": 0,
        "retain": 1, "expired_candidate": 1, "legal_hold": 1,
    }
    assert all(p.exists() for p in (archive, current_manifest, old, held, policy))


def test_retention_invalid_policy_or_future_manifest_refused(tmp_path, fixture):
    archive, manifest, now = fixture
    policy = tmp_path / "policy.json"
    for keep in (-1, 0, 3651, True, None):
        policy.write_text(json.dumps({
            "status": "approved", "keep_days": keep, "approved_by": "ci-only"
        }))
        with pytest.raises(evidence.EvidenceError):
            evidence.retention_preview(tmp_path, policy, now)
    policy.write_text(json.dumps({
        "status": "approved", "keep_days": 5, "approved_by": "ci-only"
    }))
    future = tmp_path / "future.manifest.json"
    doc = evidence.build_manifest(archive, now)
    doc["captured_at"] = evidence.iso(now + timedelta(days=3))
    evidence.private_json_write(future, doc)
    with pytest.raises(evidence.EvidenceError, match="future"):
        evidence.retention_preview(tmp_path, policy, now)


def test_rpo_rto_is_an_explicit_scenario_not_a_production_measure(fixture):
    archive, manifest, _ = fixture
    capture = datetime(2026, 12, 7, 10, 0, tzinfo=UTC)
    evidence.private_json_write(manifest, evidence.build_manifest(archive, capture))
    incident = capture + timedelta(minutes=20)
    service_up = incident + timedelta(minutes=50)
    result = evidence.rpo_rto_scenario(manifest, incident, service_up, 30, 60)
    assert result["rpo_minutes_scenario"] == 20
    assert result["rto_minutes_scenario"] == 50
    assert result["meets_rpo_scenario"] is True
    assert result["meets_rto_scenario"] is True
    assert result["mode"] == "scenario-only-not-measured-production"
    misses = evidence.rpo_rto_scenario(manifest, incident, service_up, 5, 10)
    assert misses["meets_rpo_scenario"] is False
    assert misses["meets_rto_scenario"] is False
    with pytest.raises(evidence.EvidenceError):
        evidence.rpo_rto_scenario(manifest, service_up, incident, 5, 10)


def test_cli_has_no_deletion_or_upload_mode_and_rejects_draft_policy(fixture, tmp_path):
    archive, manifest, now = fixture
    runner = Path(evidence.__file__)
    show = subprocess.run([sys.executable, str(runner), "--help"],
                          capture_output=True, text=True, check=True)
    assert "retention-preview" in show.stdout
    assert "delete" not in show.stdout.lower()
    assert "upload" not in show.stdout.lower()
    policy = tmp_path / "policy.json"
    policy.write_text('{"status":"draft","keep_days":7}')
    failed = subprocess.run(
        [sys.executable, str(runner), "retention-preview", "--directory",
         str(tmp_path), "--policy", str(policy)],
        capture_output=True, text=True,
    )
    assert failed.returncode == 2
    assert "approved" in failed.stderr
    assert archive.exists()
    assert manifest.exists()
