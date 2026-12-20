# Tech Pack Generator

`api/` is the back end: it stores tech packs, images and construction knowledge, and fills flats with
fabric. `web/` is the app you see in the browser.

## Run it

```
brew install uv
cd api
uv run uvicorn app.main:app --reload
```

Open http://localhost:8000 for the app, or http://localhost:8000/docs to try single requests.

Optional, in a second terminal:

```
cd api
uv run python scripts/import_knowledge.py
uv run python scripts/load_trench.py "/path/to/trench.pdf"
uv run python scripts/forget_pack.py "Coat 02"
```

The first imports descriptions and detail drawings from saved tech packs and never changes the text
of entries you reviewed. The second loads an example. Packs are stored under neutral names such as
"Coat 02", never a brand. The third removes everything that came only from one pack.

## Change the app's screens

This needs Node. `npm run dev` shows changes live at http://localhost:5173 while the back end runs.
`npm run build` updates the copy that the back end serves.

```
cd web
npm install
npm run dev
```

After changing the back end's fields, `npm run types` updates `web/src/lib/schema.d.ts`.

Tests: `uv run pytest` in `api`, `npm test` in `web`.

## What happens when the browser asks for something

1. The browser sends a **request**, for example `GET /styles/abc`.
2. A **route** (`app/routes/`) receives it and checks that the style belongs to you.
3. **Domain** code (`app/domain/`) applies the rules: numbering, checks, ranking.
4. The **database** (`data/tech_packs.db`) reads or saves rows.
5. The route sends back **JSON**, and the browser draws it.

| File | Job |
|---|---|
| `app/models.py` | What a tech pack is made of: the tables |
| `app/schemas.py` | What the API sends back |
| `app/domain/images.py` | Turns PNG, JPEG, PDF and SVG into one clean PNG |
| `app/domain/fill.py` | Fills a flat with a colour or fabric photo |
| `app/domain/pdf.py` | Takes arrows and text off a finished tech pack PDF |
| `app/domain/figures.py` | Finds front and back in one image |
| `app/domain/checks.py` | Decides which values need a human check |
| `app/domain/knowledge.py` | Finds and ranks descriptions and BOM items |
| `app/workspace.py` | Says who is asking. Login plugs in here |
| `migrations/` | History of changes to the tables. Applied at start-up |

## Tables

A table is a sheet: columns are fields, rows are records. `id` names a row, and `style_id` says
which tech pack a row belongs to.

| Table | One row is |
|---|---|
| `collection` | A group of tech packs |
| `style` | One tech pack: the header fields |
| `asset` | One uploaded image. The file is in `data/files`, the row holds its size and owner |
| `figure` | Which image is the front, back, inner front or inner back, its crop, contrast areas and lines drawn on top |
| `detail` | One round close-up: where it is cut from, and the lines drawn on top |
| `page` | One page: its type, title and order |
| `material` | One BOM line. The `main` line also fills the garment and the header's main fabric |
| `callout` | One description, or one label, and the points its arrows touch |
| `measurement` | One dimension, its tolerance and its lines |
| `knowledge` | One reusable description or BOM item |

Look inside with the free app DB Browser for SQLite: open `data/tech_packs.db`.

Every assumed value has `source = inferred`. It stays in the pack's `to_confirm` list until you
confirm or change it.

## Adding a field

1. Add it to the class in `app/models.py`, with a default value.
2. `PYTHONPATH=. uv run alembic revision --autogenerate -m "add lining weight"`
3. Read the new file in `migrations/versions/`, then restart the server.

## Security

In place:

- Runs on your computer only. Unknown hosts are refused.
- Uploads are judged by content, limited in size and pixels, and redrawn as a new PNG, which removes
  scripts and photo location data. Originals are kept but never served.
- SVGs that link to other files are refused.
- Requests sent by other websites are refused.
- Every query is limited to the owner's workspace.
- `data/` and `.env` are never committed.

Required before anyone else uses it:

- Login through a provider, connected in `app/workspace.py`. Never store passwords yourself.
- HTTPS, request limits, encrypted backups.
- Image conversion in a separate process with a time limit.
- Deleting a style must also delete its images. Today the files stay in `data/files`.
- `uv run --with pip-audit pip-audit` on every change, to catch libraries with known holes.

`scripts/trench.json` and `scripts/knowledge_from_packs.json` hold clients' construction notes. Keep the repo private.
