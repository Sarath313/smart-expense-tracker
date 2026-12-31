
import logging

from fastapi.testclient import TestClient

from app.main import app


def test_middleware_logs_successful_request(caplog):
    caplog.set_level(logging.INFO)

    with TestClient(app) as client:
        response = client.get("/")

    assert response.status_code == 200

    assert "GET / - Status: 200" in caplog.text
    assert "Duration:" in caplog.text


def test_middleware_logs_unauthorized_request(caplog):
    caplog.set_level(logging.INFO)

    with TestClient(app) as client:
        response = client.get("/expenses/")

    assert response.status_code == 401

    assert "GET /expenses/ - Status: 401" in caplog.text
    assert "Duration:" in caplog.text


def test_middleware_logs_request_method_and_path(caplog):
    caplog.set_level(logging.INFO)

    with TestClient(app) as client:
        response = client.get("/docs")

    assert response.status_code == 200

    assert "GET /docs - Status: 200" in caplog.text


def test_middleware_logs_unexpected_exception(caplog):
    caplog.set_level(logging.ERROR)

    # Create a temporary route that raises an exception.
    @app.get("/test-middleware-error")
    def test_error_endpoint():
        raise RuntimeError("Simulated application error")

    try:
        with TestClient(
            app,
            raise_server_exceptions=False
        ) as client:
            response = client.get("/test-middleware-error")

        assert response.status_code == 500

        assert (
            "GET /test-middleware-error - Request failed"
            in caplog.text
        )

    finally:
        # Remove the temporary route after testing.
        app.router.routes = [
            route
            for route in app.router.routes
            if getattr(route, "path", None) != "/test-middleware-error"
        ]
