from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient
import pytest

from lib.auth import ROLE_PERMISSIONS, require_roles
from routers.auth import router as auth_router


app = FastAPI()
app.include_router(auth_router)
app.get("/owner-only", dependencies=[Depends(require_roles("dono"))])(lambda: {"ok": True})
app.get(
    "/management",
    dependencies=[Depends(require_roles("dono", "gerente"))],
)(lambda: {"ok": True})


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("ADMIN_SECRET", "test-session-secret-long-enough-for-hs256")
    monkeypatch.setenv("ADMIN_PASSWORD", "default-owner-test-password")
    monkeypatch.setenv("MANAGER_PASSWORD", "default-manager-test-password")
    monkeypatch.setenv("STAFF_PASSWORD", "default-staff-test-password")
    return TestClient(app)


@pytest.mark.parametrize(
    ("role", "password"),
    [
        ("dono", "owner-test-password"),
        ("gerente", "manager-test-password"),
        ("funcionario", "staff-test-password"),
    ],
)
def test_login_returns_role_permissions_and_session(client, monkeypatch, role, password):
    env_by_role = {
        "dono": "ADMIN_PASSWORD",
        "gerente": "MANAGER_PASSWORD",
        "funcionario": "STAFF_PASSWORD",
    }
    monkeypatch.setenv(env_by_role[role], password)

    response = client.post("/auth/login", json={"password": password, "role": role})

    assert response.status_code == 200
    assert response.json() == {
        "authenticated": True,
        "role": role,
        "permissions": ROLE_PERMISSIONS[role],
    }
    assert "httponly" in response.headers["set-cookie"].lower()
    assert client.get("/auth/me").json() == response.json()


def test_login_without_role_infers_unique_matching_password(client, monkeypatch):
    monkeypatch.setenv("ADMIN_PASSWORD", "owner-test-password")
    response = client.post("/auth/login", json={"password": "owner-test-password"})

    assert response.status_code == 200
    assert response.json()["role"] == "dono"
    assert response.json()["permissions"] == ROLE_PERMISSIONS["dono"]


def test_login_requires_role_when_passwords_are_shared(client, monkeypatch):
    for env_name in ("ADMIN_PASSWORD", "MANAGER_PASSWORD", "STAFF_PASSWORD"):
        monkeypatch.setenv(env_name, "shared-test-password")

    response = client.post("/auth/login", json={"password": "shared-test-password"})

    assert response.status_code == 401


def test_unauthenticated_me_returns_empty_permissions(client):
    assert client.get("/auth/me").json() == {
        "authenticated": False,
        "role": None,
        "permissions": [],
    }


def test_login_rejects_password_for_another_selected_role(client, monkeypatch):
    monkeypatch.setenv("MANAGER_PASSWORD", "manager-test-password")

    response = client.post(
        "/auth/login",
        json={"password": "manager-test-password", "role": "funcionario"},
    )

    assert response.status_code == 401


def test_role_dependencies_allow_only_configured_roles(client, monkeypatch):
    monkeypatch.setenv("MANAGER_PASSWORD", "manager-test-password")
    login = client.post(
        "/auth/login",
        json={"password": "manager-test-password", "role": "gerente"},
    )
    assert login.status_code == 200

    assert client.get("/owner-only").status_code == 403
    assert client.get("/management").status_code == 200
