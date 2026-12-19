import pytest


@pytest.fixture
def learn(client):
    def send(text, **fields):
        entry = {"kind": "callout", "element": "collar", "reviewed": True, "text": text, **fields}
        return client.post("/knowledge", json=entry).json()

    return send


@pytest.fixture
def suggest(client, style):
    def ask(**params):
        response = client.get(f"/styles/{style['id']}/suggestions", params=params)
        return [entry["text"] for entry in response.json()]

    return ask


def test_the_most_specific_match_comes_first(add, learn, suggest):
    add("materials", role="main", name="Navy pig suede", construction="Suede")
    learn("Any garment")
    learn("Suede coat", garment_type="coat", fabric="suede")
    learn("Coat", garment_type="coat")
    assert suggest(kind="callout", element="collar") == ["Suede coat", "Coat", "Any garment"]


def test_entries_for_other_garments_fabrics_or_elements_are_left_out(add, learn, suggest):
    add("materials", role="main", name="Navy pig suede", construction="suede")
    learn("Dress collar", garment_type="dress")
    learn("Jersey collar", fabric="jersey")
    learn("Belt", element="belt")
    learn("Shoulder pads", kind="bom", element=None)
    assert suggest(kind="callout", element="collar") == []


def test_reviewed_entries_beat_unreviewed_ones(learn, suggest):
    learn("Unreviewed", reviewed=False)
    learn("Reviewed")
    assert suggest(kind="callout", element="collar") == ["Reviewed", "Unreviewed"]


def test_hidden_bom_items_are_suggested_by_garment_type(learn, suggest):
    learn("Shoulder pads", kind="bom", element=None, garment_type="coat")
    learn("Bra wire", kind="bom", element=None, garment_type="swim & lingerie")
    assert suggest(kind="bom") == ["Shoulder pads"]


def test_bom_items_tied_to_a_part_appear_only_when_that_part_is_on_the_style(add, learn, suggest):
    learn("Epaulette button", kind="bom", element="epaulette")
    assert suggest(kind="bom") == []
    add("callouts", text="Epaulettes edgestitched", element="epaulette")
    assert suggest(kind="bom") == ["Epaulette button"]


def test_callouts_of_a_finished_pack_become_unreviewed_knowledge(client, style, add, suggest):
    add("callouts", text="Funnel neck bagged out in self", element="collar")
    add("callouts", text="Sleeves fully lined")
    url = f"/styles/{style['id']}/knowledge"
    learnt = client.post(url).json()
    assert [(e["element"], e["garment_type"], e["reviewed"]) for e in learnt] == [
        ("collar", "coat", False)
    ]
    assert client.post(url).json() == []
    assert suggest(kind="callout", element="collar") == ["Funnel neck bagged out in self"]
