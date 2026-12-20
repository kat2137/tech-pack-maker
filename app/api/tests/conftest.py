from io import BytesIO

import cv2
import numpy as np
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.config import Settings
from app.main import create_app
from app.workspace import current_workspace


def png_bytes(size=(200, 300), color="white"):
    buffer = BytesIO()
    Image.new("RGB", size, color).save(buffer, "PNG")
    return buffer.getvalue()


def drawing(size=(400, 300), boxes=((50, 50, 250, 350),), gap=0):
    width, height = size[1], size[0]
    canvas = np.full((height, width, 3), 255, np.uint8)
    for left, top, right, bottom in boxes:
        cv2.rectangle(canvas, (left, top), (right, bottom), (0, 0, 0), 3)
        if gap:
            canvas[top - 3 : top + 4, left + 60 : left + 60 + gap] = 255
    return cv2.imencode(".png", canvas)[1].tobytes()


@pytest.fixture
def app(tmp_path):
    return create_app(Settings(data_dir=tmp_path, max_upload_bytes=200_000, max_pixels=4_000_000))


@pytest.fixture
def client(app):
    with TestClient(app, base_url="http://localhost/api/") as test_client:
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
