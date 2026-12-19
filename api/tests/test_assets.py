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
