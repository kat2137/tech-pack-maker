import pytest


def test_another_workspace_cannot_reach_a_style(client, style, as_workspace):
    as_workspace("someone-else")
    url = f"/styles/{style['id']}"
    assert client.get("/styles").json() == []
    assert client.get(url).status_code == 404
    assert client.put(url, json={"name": "Stolen"}).status_code == 404
    assert client.delete(url).status_code == 404
    assert client.post(f"{url}/callouts", json={"text": "Hi"}).status_code == 404


def test_another_workspace_cannot_read_an_image(client, upload, as_workspace):
    asset = upload().json()
    as_workspace("someone-else")
    assert client.get(f"/assets/{asset['id']}/image").status_code == 404


@pytest.mark.parametrize(
    ("method", "path", "body"),
    [
        ("put", "figures/front", {}),
        ("post", "materials", {"role": "main", "name": "Suede"}),
    ],
)
def test_a_style_cannot_borrow_another_workspaces_image(
    client, style, upload, as_workspace, method, path, body
):
    as_workspace("someone-else")
    stolen = upload().json()["id"]
    as_workspace("local")
    key = "asset_id" if path.startswith("figures") else "swatch_asset_id"
    url = f"/styles/{style['id']}/{path}"
    assert client.request(method, url, json={**body, key: stolen}).status_code == 404


def test_a_row_cannot_be_edited_through_another_style(client, add):
    callout = add("callouts", text="Belt edgestitched")
    other = client.post("/styles", json={"name": "Other"}).json()
    url = f"/styles/{other['id']}/callouts/{callout['id']}"
    assert client.put(url, json=callout).status_code == 404


def test_requests_for_an_unknown_host_are_refused(client):
    assert client.get("/styles", headers={"host": "evil.example"}).status_code == 400


def test_another_website_cannot_send_changes(client):
    headers = {"origin": "https://evil.example"}
    assert client.post("/styles", json={"name": "Hi"}, headers=headers).status_code == 403
    own = {"origin": "http://localhost:8000"}
    assert client.post("/styles", json={"name": "Hi"}, headers=own).status_code == 201
