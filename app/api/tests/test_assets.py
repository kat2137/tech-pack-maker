from io import BytesIO

import pypdfium2
from conftest import png_bytes
from PIL import Image


def fetch(client, asset):
    return client.get(f"/assets/{asset['id']}/image")


def test_png_comes_back_as_png_with_its_size(client, upload):
    asset = upload().json()
    image = Image.open(BytesIO(fetch(client, asset).content))
    assert (asset["width"], asset["height"]) == (200, 300)
    assert (image.format, image.size) == ("PNG", (200, 300))


def test_jpeg_metadata_is_removed(client, upload):
    exif = Image.Exif()
    exif[0x010F] = "SecretCameraMaker"
    buffer = BytesIO()
    Image.new("RGB", (50, 50)).save(buffer, "JPEG", exif=exif)
    asset = upload(buffer.getvalue(), "photo.jpg").json()
    assert b"SecretCameraMaker" not in fetch(client, asset).content


def test_first_pdf_page_becomes_an_image(client, upload):
    document = pypdfium2.PdfDocument.new()
    document.new_page(400, 200)
    buffer = BytesIO()
    document.save(buffer)
    asset = upload(buffer.getvalue(), "flat.pdf").json()
    assert asset["width"] == 2 * asset["height"]


def test_svg_becomes_an_image(client, upload):
    svg = (
        b'<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"><script>x()</script></svg>'
    )
    asset = upload(svg, "flat.svg").json()
    response = fetch(client, asset)
    assert asset["width"] == 2 * asset["height"]
    assert response.headers["content-type"] == "image/png"
    assert b"script" not in response.content


def test_svg_that_reads_other_files_is_rejected(upload):
    svg = b'<svg xmlns="http://www.w3.org/2000/svg" ><image href="/etc/x.png"/></svg>'
    assert upload(svg, "flat.svg").status_code == 422


def test_svg_with_entities_is_rejected(upload):
    svg = b'<!DOCTYPE svg [<!ENTITY a "b">]><svg xmlns="http://www.w3.org/2000/svg">&a;</svg>'
    assert upload(svg, "flat.svg").status_code == 422


def test_file_type_is_judged_by_content_not_name(upload):
    assert upload(b"#!/bin/sh\nrm -rf /", "flat.png").status_code == 422


def test_truncated_image_is_rejected(upload):
    assert upload(png_bytes()[:60]).status_code == 422


def test_file_over_the_size_limit_is_rejected(upload):
    assert upload(b"0" * 200_001).status_code == 413


def test_image_with_too_many_pixels_is_rejected(upload):
    bomb = png_bytes((5000, 5000))
    assert len(bomb) < 200_000
    assert upload(bomb).status_code == 422


def test_very_tall_svg_stays_within_the_size_limit(upload):
    svg = b'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 10"/>'
    asset = upload(svg, "flat.svg").json()
    assert max(asset["width"], asset["height"]) == 3000


def sheet_pdf(pages=1):
    commands = (
        b"1 1 1 rg 0 0 0 RG 2 w 50 50 100 150 re B "
        b"0.8 0.1 0.1 RG 160 100 m 260 100 l S "
        b"BT /F1 24 Tf 170 150 Td (NOTE) Tj ET"
    )
    kids = b" ".join(b"%d 0 R" % (4 + 2 * n) for n in range(pages))
    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Count %d /Kids [%s] >>" % (pages, kids),
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    ]
    for n in range(pages):
        objects += [
            b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 250] /Contents %d 0 R "
            b"/Resources << /Font << /F1 3 0 R >> >> >>" % (5 + 2 * n),
            b"<< /Length %d >> stream\n%s\nendstream" % (len(commands), commands),
        ]
    body = b"%PDF-1.4\n"
    offsets = []
    for number, content in enumerate(objects, 1):
        offsets.append(len(body))
        body += b"%d 0 obj\n%s\nendobj\n" % (number, content)
    table = b"".join(b"%010d 00000 n \n" % offset for offset in offsets)
    size = len(objects) + 1
    tail = b"trailer << /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF" % (size, len(body))
    return body + b"xref\n0 %d\n0000000000 65535 f \n" % size + table + tail


def ink_right_of_the_drawing(client, asset):
    image = Image.open(BytesIO(fetch(client, asset).content)).convert("L")
    strip = image.crop((int(image.width * 0.54), 0, image.width, image.height))
    return strip.getextrema()[0] < 200


def test_arrows_and_text_can_be_removed_from_a_pdf(client):
    def send(clean):
        files = {"file": ("pack.pdf", sheet_pdf())}
        return client.post("/assets", files=files, params={"clean": clean}).json()

    assert ink_right_of_the_drawing(client, send(False))
    cleaned = send(True)
    assert not ink_right_of_the_drawing(client, cleaned)
    assert len(cleaned["figures"]) == 1


def test_a_page_of_a_pdf_can_be_chosen(client):
    files = {"file": ("pack.pdf", sheet_pdf(pages=3))}
    assert client.post("/assets", files=files, params={"page": 3}).json()["page_count"] == 3
    assert client.post("/assets", files=files, params={"page": 4}).status_code == 422
