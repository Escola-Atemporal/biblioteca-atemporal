#!/usr/bin/env python3
"""Offline-only backup evidence: checksum, dry-run retention and RPO/RTO scenario.

No database connection, uploads, deletion, cloud SDK, or backup scheduling.
The manifest proves byte consistency only, NOT successful data restoration.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import stat
import sys
import tempfile
from datetime import datetime, timedelta, timezone

UTC = timezone.utc
HEX_SHA256 = re.compile(r"^[0-9a-f]{64}$")
FORMAT_VERSION = 1
SCOPE = "byte-integrity-only; restore and source authenticity not verified"


class EvidenceError(ValueError):
    """Never include secrets or local filenames in user-facing errors."""


def utc_time(value: str) -> datetime:
    try:
        result = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except (ValueError, TypeError) as err:
        raise EvidenceError("Timestamp must be ISO 8601 with UTC offset") from err
    if result.tzinfo is None or result.utcoffset() is None:
        raise EvidenceError("Timestamp must include a timezone")
    return result.astimezone(UTC)


def iso(value: datetime) -> str:
    return value.astimezone(UTC).isoformat().replace("+00:00", "Z")


def safe_sha256(path: Path) -> tuple[int, str]:
    """Hash a regular non-symlink file and check it was stable during reading."""
    if path.is_symlink():
        raise EvidenceError("Archive symlinks are not permitted")
    flags = os.O_RDONLY | getattr(os, "O_NOFOLLOW", 0)
    try:
        fd = os.open(path, flags)
        try:
            before = os.fstat(fd)
            if not stat.S_ISREG(before.st_mode) or before.st_size < 1:
                raise EvidenceError("Archive must be a nonempty regular file")
            sha = hashlib.sha256()
            with os.fdopen(os.dup(fd), "rb") as stream:
                while block := stream.read(1024 * 1024):
                    sha.update(block)
            after = os.fstat(fd)
            if ((before.st_size, before.st_mtime_ns, before.st_ino) !=
                    (after.st_size, after.st_mtime_ns, after.st_ino)):
                raise EvidenceError("Archive changed during verification")
            return before.st_size, sha.hexdigest()
        finally:
            os.close(fd)
    except OSError as err:
        raise EvidenceError("Archive could not be opened safely") from err


def build_manifest(archive: Path, captured: datetime, label: str = "ci-synthetic") -> dict:
    if label not in {"ci-synthetic", "operator-unverified"}:
        raise EvidenceError("Invalid evidence classification")
    if captured > datetime.now(UTC) + timedelta(minutes=5):
        raise EvidenceError("Capture timestamp cannot be in the future")
    length, digest = safe_sha256(archive)
    return {
        "version": FORMAT_VERSION,
        "classification": label,
        "captured_at": iso(captured),
        "bytes": length,
        "sha256": digest,
        "legal_hold": False,
        "scope": SCOPE,
    }


def private_json_write(destination: Path, payload: dict) -> None:
    if not destination.parent.is_dir():
        raise EvidenceError("Manifest parent directory is unavailable")
    temporary = None
    try:
        fd, filename = tempfile.mkstemp(prefix=".evidence-", dir=destination.parent)
        temporary = Path(filename)
        with os.fdopen(fd, "w", encoding="utf-8") as stream:
            os.fchmod(stream.fileno(), 0o600)
            json.dump(payload, stream, indent=2, sort_keys=True, ensure_ascii=False)
            stream.write("\n")
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temporary, destination)
    except OSError as err:
        raise EvidenceError("Manifest could not be written privately") from err
    finally:
        if temporary is not None:
            temporary.unlink(missing_ok=True)


def read_manifest(path: Path) -> dict:
    if path.is_symlink() or not path.is_file():
        raise EvidenceError("Manifest must be a regular file, not a symlink")
    try:
        with path.open(encoding="utf-8") as stream:
            data = json.load(stream)
    except (OSError, ValueError) as err:
        raise EvidenceError("Manifest unreadable") from err
    if not isinstance(data, dict):
        raise EvidenceError("Manifest must be an object")
    if (data.get("version") != FORMAT_VERSION or
            data.get("classification") not in {"ci-synthetic", "operator-unverified"} or
            not isinstance(data.get("bytes"), int) or isinstance(data.get("bytes"), bool) or
            data["bytes"] < 1 or
            not isinstance(data.get("sha256"), str) or
            not HEX_SHA256.fullmatch(data["sha256"]) or
            data.get("scope") != SCOPE or
            not isinstance(data.get("legal_hold"), bool)):
        raise EvidenceError("Invalid or unsupported manifest metadata")
    utc_time(data.get("captured_at"))
    return data


def verify_archive(archive: Path, manifest: Path, at: datetime | None = None,
                   max_age_hours: float | None = None) -> dict:
    record = read_manifest(manifest)
    length, sha = safe_sha256(archive)
    if length != record["bytes"] or sha != record["sha256"]:
        raise EvidenceError("Archive does not match recorded byte checksum")
    now = at or datetime.now(UTC)
    capture = utc_time(record["captured_at"])
    if capture > now + timedelta(minutes=5):
        raise EvidenceError("Manifest capture timestamp is in the future")
    if max_age_hours is not None:
        if not (0 < max_age_hours <= 24 * 3650):
            raise EvidenceError("Maximum archive age must be positive and bounded")
        if now - capture > timedelta(hours=max_age_hours):
            raise EvidenceError("Archive exceeded maximum age")
    return {
        "ok": True, "scope": SCOPE, "bytes_verified": length,
        "classification": record["classification"],
    }


def retention_preview(directory: Path, policy: Path, at: datetime) -> dict:
    """Propose decisions only. This function does not delete anything."""
    if policy.is_symlink() or not policy.is_file():
        raise EvidenceError("Retention policy must be a regular file")
    try:
        data = json.loads(policy.read_text(encoding="utf-8"))
    except (OSError, ValueError) as err:
        raise EvidenceError("Retention policy unreadable") from err
    if not isinstance(data, dict) or data.get("status") != "approved":
        raise EvidenceError("A reviewed, approved retention policy is required")
    keep = data.get("keep_days")
    if isinstance(keep, bool) or not isinstance(keep, int) or not 1 <= keep <= 3650:
        raise EvidenceError("Policy keep_days must be between 1 and 3650")
    if not isinstance(data.get("approved_by"), str) or not data["approved_by"].strip():
        raise EvidenceError("Policy must identify an approving authority")
    if not directory.is_dir() or directory.is_symlink():
        raise EvidenceError("Manifest directory unavailable")
    totals = {"retain": 0, "expired_candidate": 0, "legal_hold": 0}
    for path in sorted(directory.glob("*.manifest.json")):
        record = read_manifest(path)
        recorded = utc_time(record["captured_at"])
        if recorded > at + timedelta(minutes=5):
            raise EvidenceError("Manifest capture timestamp is in the future")
        if record["legal_hold"]:
            totals["legal_hold"] += 1
        elif at - recorded > timedelta(days=keep):
            totals["expired_candidate"] += 1
        else:
            totals["retain"] += 1
    return {"mode": "dry-run-only", "files_deleted": 0, **totals}


def rpo_rto_scenario(manifest: Path, incident: datetime, restored: datetime,
                     target_rpo_minutes: int, target_rto_minutes: int) -> dict:
    """Scenario math; no production recovery time can be inferred from an archive."""
    if min(target_rpo_minutes, target_rto_minutes) <= 0:
        raise EvidenceError("Targets must be positive")
    capture = utc_time(read_manifest(manifest)["captured_at"])
    if not capture <= incident <= restored:
        raise EvidenceError("Scenario timestamps are out of order")
    rpo = (incident - capture).total_seconds() / 60
    rto = (restored - incident).total_seconds() / 60
    return {
        "mode": "scenario-only-not-measured-production",
        "rpo_minutes_scenario": round(rpo, 3),
        "rto_minutes_scenario": round(rto, 3),
        "meets_rpo_scenario": rpo <= target_rpo_minutes,
        "meets_rto_scenario": rto <= target_rto_minutes,
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Verify archive integrity and preview policies offline")
    cmd = parser.add_subparsers(dest="command", required=True)
    create = cmd.add_parser("manifest", help="create private SHA256 manifest for an existing archive")
    create.add_argument("--archive", type=Path, required=True)
    create.add_argument("--out", type=Path, required=True)
    create.add_argument("--captured-at", help="ISO 8601 timestamp, defaults to now")
    create.add_argument("--classification", default="ci-synthetic",
                        choices=["ci-synthetic", "operator-unverified"])
    verify = cmd.add_parser("verify", help="check archive bytes and optional freshness")
    verify.add_argument("--archive", type=Path, required=True)
    verify.add_argument("--manifest", type=Path, required=True)
    verify.add_argument("--max-age-hours", type=float)
    preview = cmd.add_parser("retention-preview", help="plan only; NEVER removes files")
    preview.add_argument("--directory", type=Path, required=True)
    preview.add_argument("--policy", type=Path, required=True)
    preview.add_argument("--at", help="ISO 8601 timestamp, defaults to now")
    scenario = cmd.add_parser("rpo-rto-scenario", help="purely illustrative calculations")
    scenario.add_argument("--manifest", type=Path, required=True)
    scenario.add_argument("--incident-at", required=True)
    scenario.add_argument("--service-restored-at", required=True)
    scenario.add_argument("--target-rpo-minutes", type=int, required=True)
    scenario.add_argument("--target-rto-minutes", type=int, required=True)
    args = parser.parse_args(argv)
    try:
        if args.command == "manifest":
            captured = utc_time(args.captured_at) if args.captured_at else datetime.now(UTC)
            item = build_manifest(args.archive, captured, args.classification)
            private_json_write(args.out, item)
            result = {"ok": True, "mode": "manifest-created", "scope": SCOPE}
        elif args.command == "verify":
            result = verify_archive(args.archive, args.manifest,
                                    max_age_hours=args.max_age_hours)
        elif args.command == "retention-preview":
            current = utc_time(args.at) if args.at else datetime.now(UTC)
            result = retention_preview(args.directory, args.policy, current)
        else:
            result = rpo_rto_scenario(
                args.manifest, utc_time(args.incident_at),
                utc_time(args.service_restored_at),
                args.target_rpo_minutes, args.target_rto_minutes,
            )
    except EvidenceError as err:
        print(f"Evidence verification failed: {err}", file=sys.stderr)
        return 2
    print(json.dumps(result, ensure_ascii=False, sort_keys=True))
    return 0


if __name__ == "__main__":
    sys.exit(main())
