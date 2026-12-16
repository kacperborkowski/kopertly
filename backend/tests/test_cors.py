import pytest
from fastapi.testclient import TestClient

FRONTEND = "http://localhost:5173"


def test_allows_frontend_origin(client: TestClient) -> None:
    response = client.get("/health", headers={"Origin": FRONTEND})

    assert response.headers["access-control-allow-origin"] == FRONTEND


def test_answers_preflight_for_frontend(client: TestClient) -> None:
    response = client.options(
        "/categories",
        headers={
            "Origin": FRONTEND,
            "Access-Control-Request-Method": "PATCH",
            "Access-Control-Request-Headers": "content-type",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == FRONTEND
    assert "PATCH" in response.headers["access-control-allow-methods"]


def test_rejects_unknown_origin(client: TestClient) -> None:
    response = client.get("/health", headers={"Origin": "https://evil.example"})

    assert "access-control-allow-origin" not in response.headers


@pytest.mark.parametrize(
    "origin", ["http://localhost:5174", "http://127.0.0.1:3000", "http://localhost"]
)
def test_allows_localhost_on_any_port(client: TestClient, origin: str) -> None:
    response = client.get("/health", headers={"Origin": origin})

    assert response.headers["access-control-allow-origin"] == origin


@pytest.mark.parametrize(
    "origin", ["http://localhost.evil.example", "https://localhost:5173", "http://192.168.0.5:5173"]
)
def test_rejects_lookalike_origins(client: TestClient, origin: str) -> None:
    response = client.get("/health", headers={"Origin": origin})

    assert "access-control-allow-origin" not in response.headers
