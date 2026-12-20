import pytest


@pytest.fixture
def shoulder_pads(add):
    return add("materials", role="trim", name="Shoulder pads", source="inferred")


def to_confirm(pack):
    return [item["label"] for item in pack()["to_confirm"]]


def test_only_inferred_values_need_checking(add, pack, shoulder_pads):
    add("materials", role="main", name="Navy suede")
    add("callouts", text="Collar topstitched", source="observed")
    assert to_confirm(pack) == ["Shoulder pads"]


def test_confirming_clears_the_check_and_keeps_the_source(client, style, pack, shoulder_pads):
    url = f"/styles/{style['id']}/materials/{shoulder_pads['id']}"
    saved = client.put(url, json={**shoulder_pads, "confirmed": True}).json()
    assert to_confirm(pack) == []
    assert saved["source"] == "inferred"


def test_changing_an_assumed_value_makes_it_yours(client, style, pack, shoulder_pads):
    url = f"/styles/{style['id']}/materials/{shoulder_pads['id']}"
    saved = client.put(url, json={**shoulder_pads, "name": "Raglan shoulder pads"}).json()
    assert (saved["source"], to_confirm(pack)) == ("manual", [])


def test_moving_a_row_does_not_count_as_checking_it(client, style, pack, shoulder_pads):
    url = f"/styles/{style['id']}/materials/{shoulder_pads['id']}"
    client.put(url, json={**shoulder_pads, "position": 9})
    assert to_confirm(pack) == ["Shoulder pads"]
