import pytest


@pytest.fixture
def library(client):
    for text, role, garment in (
        ("Shoulder pads", "trim", "coat"),
        ("Care label", "label", None),
        ("Bra wire", "trim", "bra"),
    ):
        entry = {"kind": "bom", "text": text, "role": role, "garment_type": garment}
        client.post("/knowledge", json={**entry, "placement": "Inside"})


def assume(client, style, **params):
    return client.post(f"/styles/{style['id']}/materials/assume", params=params)


def test_usual_items_are_added_as_assumed(client, style, library, pack):
    assert assume(client, style).status_code == 201
    rows = {(row["name"], row["placement"], row["source"]) for row in pack()["materials"]}
    assert rows == {("Shoulder pads", "Inside", "inferred"), ("Care label", "Inside", "inferred")}


def test_items_already_listed_are_not_added_twice(client, style, library, add, pack):
    add("materials", role="trim", name="shoulder pads")
    assume(client, style)
    assume(client, style)
    assert sorted(row["name"] for row in pack()["materials"]) == ["Care label", "shoulder pads"]


def test_only_labels_can_be_asked_for(client, style, library, pack):
    assume(client, style, role="label")
    assert [row["name"] for row in pack()["materials"]] == ["Care label"]


def test_an_arrow_for_a_label_goes_when_the_label_goes(client, style, add, pack):
    label = add("materials", role="label", name="Brand label", size="4 x 1.5 cm")
    add("callouts", material_id=label["id"], targets=[{"view": "back", "x": 0.5, "y": 0.1}])
    client.delete(f"/styles/{style['id']}/materials/{label['id']}")
    assert pack()["callouts"] == []


def test_an_arrow_cannot_use_another_styles_label(client, style):
    other = client.post("/styles", json={"name": "Other"}).json()
    label = {"role": "label", "name": "Theirs"}
    foreign = client.post(f"/styles/{other['id']}/materials", json=label).json()
    body = {"material_id": foreign["id"]}
    assert client.post(f"/styles/{style['id']}/callouts", json=body).status_code == 404
