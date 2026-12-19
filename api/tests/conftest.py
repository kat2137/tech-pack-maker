from io import BytesIO

import pytest
from app.config import Settings
from app.main import create_app
from app.workspace import current_workspace
from fastapi.testclient import TestClient
from PIL import Image


def png_bytes(size=(200, 300), color="white"):
    buffer = BytesIO()
    Image.new("RGB", size, color).save(buffer, "PNG")
    return buffer.getvalue()


@pytest.fixture
def app(tmp_path):
    return create_app(Settings(data_dir=tmp_path, max_upload_bytes=200_000, max_pixels=4_000_000))


@pytest.fixture
def client(app):
    with TestClient(app, base_url="http://localhost") as test_client:
        yield test_client


@pytest.fixture
def as_workspace(app):
    def switch(workspace_id):
        app.dependency_overrides[current_workspace] = lambda: workspace_id

    yield switch
    app.dependency_overrides.clear()


@pytest.fixture
def style(client):
    return client.post("/styles", json={"name": "Suede trench", "garment_type": "coat"}).json()


@pytest.fixture
def upload(client):
    def send(data=None, name="flat.png"):
        return client.post("/assets", files={"file": (name, data or png_bytes())})

    return send


@pytest.fixture
def add(client, style):
    def send(collection, **fields):
        response = client.post(f"/styles/{style['id']}/{collection}", json=fields)
        assert response.status_code == 201, response.text
        return response.json()

    return send


@pytest.fixture
def pack(client, style):
    return lambda: client.get(f"/styles/{style['id']}").json()
