from fastapi.testclient import TestClient

from app import app

client = TestClient(app)


def test_html_pages_and_static_assets():
    for path, expected in [
        ("/", 'href="/privacy"'),
        ("/register", "Create your account"),
        ("/login", "Welcome back"),
        ("/terms", "Acceptance of Terms"),
        ("/privacy", "Data We Collect"),
    ]:
        res = client.get(path)
        assert res.status_code == 200
        assert "text/html" in res.headers["content-type"]
        assert expected in res.text
        assert "/static/css/style.css" in res.text
        assert "/static/js/main.js" in res.text

    assert client.get("/static/css/style.css").status_code == 200
    assert client.get("/static/js/main.js").status_code == 200

    terms_html = client.get("/terms").text
    assert "Important &amp; Confidential" in terms_html
    assert "I accept and Agreed To Proceed with Conditions" in terms_html

    privacy_html = client.get("/privacy").text
    assert "Privacy and Concerns" in privacy_html
    assert "Important — Red-Zone" not in privacy_html
    assert "Third Party Services" in privacy_html
    assert "I accept and Agreed To Proceed with Conditions" in privacy_html


def test_placeholder_routes_and_validation():
    for path, expected in [
        ("/logout", "Logout — coming in Step 3"),
        ("/profile", "Profile page — coming in Step 4"),
        ("/expenses/add", "Add expense — coming in Step 7"),
        ("/expenses/1/edit", "Edit expense — coming in Step 8"),
        ("/expenses/1/delete", "Delete expense — coming in Step 9"),
    ]:
        res = client.get(path)
        assert res.status_code == 200
        assert res.text == expected

    assert client.get("/expenses/not-an-int/edit").status_code == 422
