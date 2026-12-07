"""Isolated API tests; no Neon, Render, Drive, or GitHub secrets required."""
import os
from contextlib import contextmanager
from uuid import UUID

os.environ.setdefault("DATABASE_URL","postgresql://invalid:invalid@127.0.0.1:1/biblioteca_test")
os.environ.setdefault("OIDC_ISSUER","https://issuer.example.test")
os.environ.setdefault("OIDC_AUDIENCE","biblioteca-admin-tests")
os.environ.setdefault("OIDC_JWKS_URL","https://issuer.example.test/.well-known/jwks.json")
os.environ.setdefault("ALLOWED_ORIGIN","https://admin.example.test")

from fastapi.testclient import TestClient
import app as api_module
from app import app, require_staff
api_module.ADMIN_API_ENABLED = True

client = TestClient(app)
DRAFT = {
    "title":"Ficha de demonstração",
    "summary":"Resumo de teste sem informações restritas",
    "content_type":"tema",
    "track_code":"04",
    "source_title":"Referência fictícia",
    "rights_status":"verificar",
    "access_level":"interno_escola",
}
ADMIN={"identity_subject":"admin-test","role":"administrator"}
CURATOR={"identity_subject":"curator-test","role":"curator"}

def setup_function():
    app.dependency_overrides.clear()

def teardown_function():
    app.dependency_overrides.clear()

def test_disabled_admin_api_returns_503(monkeypatch):
    monkeypatch.setattr(api_module, "ADMIN_API_ENABLED", False)
    response = client.get("/api/admin/records")
    assert response.status_code == 503

def test_health_does_not_expose_database_or_user_info():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"service":"biblioteca-admin","status":"running"}

def test_list_requires_authentication():
    response=client.get("/api/admin/records")
    assert response.status_code == 401

def test_create_requires_authentication():
    response=client.post("/api/admin/records",json=DRAFT)
    assert response.status_code == 401

def test_review_requires_authentication():
    response=client.post(
       "/api/admin/records/00000000-0000-0000-0000-000000000001/review",
       json={"stage":"rights","approved":True}
    )
    assert response.status_code == 401

def test_curator_cannot_approve():
    app.dependency_overrides[require_staff]=lambda:CURATOR
    response=client.post(
       "/api/admin/records/00000000-0000-0000-0000-000000000001/review",
       json={"stage":"methodology","approved":True}
    )
    assert response.status_code == 403

def test_draft_rejects_invalid_track():
    app.dependency_overrides[require_staff]=lambda:CURATOR
    response=client.post("/api/admin/records",json={**DRAFT,"track_code":"99"})
    assert response.status_code == 422

def test_draft_rejects_public_access():
    app.dependency_overrides[require_staff]=lambda:ADMIN
    response=client.post("/api/admin/records",json={**DRAFT,"access_level":"publico"})
    assert response.status_code == 422

def test_draft_rejects_unknown_rights_status():
    app.dependency_overrides[require_staff]=lambda:ADMIN
    response=client.post("/api/admin/records",json={**DRAFT,"rights_status":"automatically_approved"})
    assert response.status_code == 422

def test_no_public_publish_endpoint():
    app.dependency_overrides[require_staff]=lambda:ADMIN
    response=client.post("/api/admin/publish",json=DRAFT)
    assert response.status_code == 404

def test_cors_is_limited_to_approved_origin():
    response=client.options("/api/admin/records",headers={
       "Origin":"https://malicious.example.test",
       "Access-Control-Request-Method":"GET",
       "Access-Control-Request-Headers":"authorization"
    })
    assert response.headers.get("access-control-allow-origin") != "https://malicious.example.test"

def test_schema_discovery_not_public():
    assert client.get("/openapi.json").status_code == 404
    assert client.get("/docs").status_code == 404

def test_ready_requires_admin_configuration(monkeypatch):
    monkeypatch.setattr(api_module, "ADMIN_API_ENABLED", False)
    response = client.get("/ready")
    assert response.status_code == 503
    assert response.json()["detail"] == "Service not ready"

def test_ready_checks_database_with_safe_response(monkeypatch):
    monkeypatch.setattr(api_module, "ADMIN_API_ENABLED", True)
    @contextmanager
    def healthy_conn():
        class HealthyDB:
            def execute(self, statement):
                assert statement == "SELECT 1"
        yield HealthyDB()
    monkeypatch.setattr(api_module, "conn", healthy_conn)
    response = client.get("/ready")
    assert response.status_code == 200
    assert response.json() == {"service": "biblioteca-admin", "status": "ready"}

def test_ready_hides_database_failures(monkeypatch):
    monkeypatch.setattr(api_module, "ADMIN_API_ENABLED", True)
    @contextmanager
    def failed_conn():
        raise RuntimeError("secret connection string must not be disclosed")
        yield
    monkeypatch.setattr(api_module, "conn", failed_conn)
    response = client.get("/ready")
    assert response.status_code == 503
    assert response.json()["detail"] == "Service not ready"
    assert "secret" not in response.text


def test_admin_endpoints_never_cache_denials_and_invalid_tokens():
    """No authentication failures, validation errors or staff records may be cached."""
    paths = [
        ("get", "/api/admin/records", None),
        ("post", "/api/admin/records", DRAFT),
        ("post", "/api/admin/records/00000000-0000-0000-0000-000000000001/review",
         {"stage": "rights", "approved": True}),
    ]
    for method, path, body in paths:
        response = getattr(client, method)(path, json=body) if body else client.get(path)
        assert response.status_code == 401
        assert response.headers.get("cache-control") == "private, no-store"
        assert response.headers.get("x-content-type-options") == "nosniff"
        assert response.headers.get("referrer-policy") == "no-referrer"
        assert "postgresql:" not in response.text

        forged = getattr(client, method)(
            path, headers={"Authorization": "Bearer fabricated-ci-token"}, json=body
        ) if body else client.get(
            path, headers={"Authorization": "Bearer fabricated-ci-token"}
        )
        assert forged.status_code == 401
        assert forged.headers.get("cache-control") == "private, no-store"
        assert "fabricated-ci-token" not in forged.text


def test_admin_record_validation_errors_are_not_cached():
    app.dependency_overrides[require_staff] = lambda: ADMIN
    response = client.post("/api/admin/records", json={**DRAFT, "access_level": "publico"})
    assert response.status_code == 422
    assert response.headers.get("cache-control") == "private, no-store"
    assert response.headers.get("x-content-type-options") == "nosniff"


def test_curator_can_only_read_and_create_drafts_not_approve(monkeypatch):
    """Uses a fake transaction in a disposable unit test, never real DB records."""
    class FakeCursor:
        def __init__(self):
            self.rows = []
        def execute(self, statement, params=None):
            self.rows.append((statement, params))
            return self
        def fetchall(self):
            return []
        def fetchone(self):
            return {"id": "00000000-0000-0000-0000-000000000001",
                    "editorial_status": "inventariado"}
        @contextmanager
        def transaction(self):
            yield
    fake = FakeCursor()
    @contextmanager
    def fake_conn():
        yield fake
    monkeypatch.setattr(api_module, "conn", fake_conn)
    app.dependency_overrides[require_staff] = lambda: CURATOR

    listing = client.get("/api/admin/records")
    assert listing.status_code == 200
    assert listing.json() == {"items": []}
    assert listing.headers["cache-control"] == "private, no-store"
    created = client.post("/api/admin/records", json=DRAFT)
    assert created.status_code == 201
    assert created.headers["cache-control"] == "private, no-store"
    assert created.json()["editorial_status"] == "inventariado"
    reviewed = client.post(
        "/api/admin/records/00000000-0000-0000-0000-000000000001/review",
        json={"stage": "rights", "approved": True}
    )
    assert reviewed.status_code == 403
    assert reviewed.headers["cache-control"] == "private, no-store"


def test_admin_review_requires_privilege_and_never_publishes(monkeypatch):
    class FakeCursor:
        def execute(self, statement, params=None):
            return self
        def fetchone(self):
            return {"id": UUID("00000000-0000-0000-0000-000000000001"),
                    "editorial_status": "inventariado"}
        @contextmanager
        def transaction(self):
            yield
    @contextmanager
    def fake_conn():
        yield FakeCursor()
    monkeypatch.setattr(api_module, "conn", fake_conn)
    app.dependency_overrides[require_staff] = lambda: ADMIN
    response = client.post(
        "/api/admin/records/00000000-0000-0000-0000-000000000001/review",
        json={"stage": "methodology", "approved": True}
    )
    assert response.status_code == 200
    assert response.json()["published"] is False
    assert response.headers["cache-control"] == "private, no-store"


def test_health_liveness_is_explicitly_uncached_and_minimal():
    """The liveness contract must not imply login or database readiness."""
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"service": "biblioteca-admin", "status": "running"}
    assert response.headers.get("cache-control") == "no-store"
    assert response.headers.get("x-content-type-options") == "nosniff"
    assert "DATABASE_URL" not in response.text


def test_ready_unconfigured_503_cannot_be_cached(monkeypatch):
    monkeypatch.setattr(api_module, "ADMIN_API_ENABLED", False)
    response = client.get("/ready")
    assert response.status_code == 503
    assert response.json() == {"detail": "Service not ready"}
    assert response.headers.get("cache-control") == "no-store"
    assert response.headers.get("x-content-type-options") == "nosniff"


def test_ready_success_and_failure_are_safe_non_cacheable(monkeypatch):
    monkeypatch.setattr(api_module, "ADMIN_API_ENABLED", True)

    @contextmanager
    def healthy_connection():
        class FakeDB:
            def execute(self, statement):
                assert statement == "SELECT 1"
                return 1
        yield FakeDB()

    monkeypatch.setattr(api_module, "conn", healthy_connection)
    success = client.get("/ready")
    assert success.status_code == 200
    assert success.json() == {"service": "biblioteca-admin", "status": "ready"}
    assert success.headers.get("cache-control") == "no-store"
    assert success.headers.get("x-content-type-options") == "nosniff"

    @contextmanager
    def unavailable_connection():
        raise RuntimeError("CI_PRIVATE_DB_PASSWORD_MUST_NOT_LEAK")
        yield

    monkeypatch.setattr(api_module, "conn", unavailable_connection)
    failed = client.get("/ready")
    assert failed.status_code == 503
    assert failed.json() == {"detail": "Service not ready"}
    assert failed.headers.get("cache-control") == "no-store"
    assert failed.headers.get("x-content-type-options") == "nosniff"
    assert "CI_PRIVATE_DB_PASSWORD_MUST_NOT_LEAK" not in failed.text
