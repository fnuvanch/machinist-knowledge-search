<p align="center">
  <img src="docs/screenshots/machinist-search.png" alt="Machinist Knowledge Search: Part #402-B titanium feeds and speeds with inline citations and docked Evidence Inspector" />
</p>

<h1 align="center">Machinist Knowledge Search</h1>

<p align="center">
  <strong>Cited answers from shop records, plus a Revision Guard</strong><br />
  Ingest legacy setup sheets, scanned travelers, and shift logs. Search feeds &amp; speeds with citations. Block outdated shop orders automatically when revisions bump.
</p>

<p align="center">
  FastAPI · ChromaDB · SQLAlchemy (SQLite / Postgres) · React · TypeScript · Tailwind CSS · Docker Compose
</p>

<p align="center">
  <a href="#the-shop-problem">Shop problem</a> ·
  <a href="#product-ui">Product UI</a> ·
  <a href="#core-capabilities">Capabilities</a> ·
  <a href="DESIGN.md">DESIGN.md</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#seed-data">Seed data (18 records)</a> ·
  <a href="#run-locally">Run locally</a> ·
  <a href="#docker-compose">Docker Compose</a>
</p>

## The shop problem

Decades of machining tribal knowledge—what SFM actually stopped titanium pocket chatter, which shrink-fit holder doubled tool life, why Monday morning spindle warmup prevented `0.00035"` bearing journal drift—live trapped in binders of legacy setup sheets, scanned shop travelers, and handwritten shift turnover logs. Meanwhile, when Engineering bumps a drawing from **Rev B** to **Rev C**, active shop orders often keep running stale setup sheets until bad parts hit CMM inspection.

**Knowledge Search** solves both halves of the loop:
1. **Dual-store ingestion** parses legacy manufacturing artifacts into normalized relational records (`PartMaster`, `EngineeringDocument`, `ToolingRecord`) and semantic **ChromaDB** chunks.
2. **Context-aware machinist RAG** answers shop-floor questions with clickable inline citations (`[SS-402B-02]`), extracted cutting parameters, actual vs. planned run times, and live superseded-revision warnings.
3. **Revision Guard** links engineering records directly to a live **Production Orders** table—when a part's revision bumps (e.g., `402-B` Rev B → Rev C), outdated shop orders are automatically locked (`BLOCKED_REV_MISMATCH`) and return `HTTP 409 Conflict` on floor release until acknowledged and signed off.

## Product UI

Built on a **3-zone master-detail shell** (see [`DESIGN.md`](DESIGN.md)): fixed left rail with white-label customer theming (`Acme Aerospace`, `Current Tools`, `Granite Flow Controls`), center operational workspace, and a sticky right-hand **Evidence Inspector** displaying extracted tooling and raw OCR transcripts side-by-side.

<p align="center">
  <img src="docs/screenshots/machinist-search.png" alt="Machinist Knowledge Search with grounded titanium feeds and speeds and docked Evidence Inspector" width="49%" />
  <img src="docs/screenshots/revision-guard.png" alt="Revision Guard blocking outdated production orders with HTTP 409 release lock and live superseded status" width="49%" />
</p>

<p align="center">
  <img src="docs/screenshots/knowledge-archive.png" alt="Engineering Knowledge Archive with sticky side-by-side Evidence Inspector on handwritten shift log" width="49%" />
  <img src="docs/screenshots/ingest-records.png" alt="Dual-store Document Ingestion Pipeline writing SQL tooling rows and ChromaDB vectors" width="49%" />
</p>

## Core capabilities

| Module | What it does |
| --- | --- |
| **Document Ingestion Pipeline** | Upload `.txt`, `.md`, or `.pdf` legacy records (or paste OCR/shift notes). Extracts part numbers, revisions, material, machine, structured tooling rows (`SFM`, `RPM`, `IPM`, `IPT/IPR`, `DOC`, coolant), and actual vs. planned run times into SQL + ChromaDB. |
| **Machinist RAG Search** | Hybrid ChromaDB semantic search + relational SQL tooling/run-time lookup. Answers natural-language questions (e.g. *"What feeds and speeds worked best on Part #402-B in titanium?"*) with clickable `[DOC-CODE]` citations opening the full Evidence Drawer. |
| **Revision Guard** | Live Production Orders interlock. Bumping a part's revision (manually via ECN or automatically on new setup-sheet ingest) marks older setup sheets superseded in SQL &amp; ChromaDB, flags active mismatched orders, hard-blocks release (`409 Conflict`), and logs structured sign-off acknowledgements. |
| **Knowledge Archive** | Filterable dual-store explorer across all setup sheets, travelers, and shift logs with revision currency badges, run-time variances, tooling counts, and raw OCR transcripts. |

## Architecture

```mermaid
flowchart LR
  A[Setup Sheets / Scanned Travelers / Shift Logs] --> B[Extraction Pipeline]
  B --> C[(Relational DB: SQLite / Postgres)]
  B --> D[(ChromaDB Vector Store)]
  E[Machinist Query] --> F[Hybrid RAG Retriever]
  C --> F
  D --> F
  F --> G[Grounded Cited Answer + Evidence Drawer]
  H[ECN Revision Bump: Rev B → Rev C] --> I[Revision Guard Engine]
  I -->|Mark Superseded| C
  I -->|Update Metadata| D
  I -->|Flag & Hard-Block 409| J[(Live Production Orders)]
  J -->|Acknowledge & Sign Off| K[Release to Shop Floor]
```

### Repository layout

```text
machinist-knowledge-search/
├── README.md
├── .env.example
├── docker-compose.yml
├── samples/                          # 18 seeded legacy setup sheets, travelers & shift logs
│   └── incoming/                     # 2 un-ingested demo files (incl. Part 402-B Rev C ECN)
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── pytest.ini
│   ├── app/
│   │   ├── main.py                   # FastAPI app, lifespan seeding, health & dashboard APIs
│   │   ├── config.py                 # Pydantic settings (SQLite/Postgres, ChromaDB, LLM mode)
│   │   ├── db.py                     # SQLAlchemy engine & session management
│   │   ├── models.py                 # PartMaster, EngineeringDocument, ToolingRecord, ProductionOrder, RevisionAlert
│   │   ├── schemas.py                # Pydantic v2 API contracts
│   │   ├── seed_data.py              # 18 realistic manufacturing records + 6 parts + 8 live shop orders
│   │   ├── seed.py                   # Idempotent SQL + ChromaDB startup seeder
│   │   ├── routers/
│   │   │   ├── documents.py          # Archive listing, detail, text/file ingestion
│   │   │   ├── search.py             # Context-aware machinist RAG & search history
│   │   │   └── revision_guard.py     # Parts, ECN revision bumps, orders, release gate, alert sign-off
│   │   └── services/
│   │       ├── extractor.py          # Structured manufacturing field & tooling parser
│   │       ├── vector_store.py       # Persistent/HTTP ChromaDB wrapper with offline domain embeddings
│   │       ├── ingestion.py          # Dual-store persistence + optional Revision Guard promotion
│   │       ├── rag.py                # Hybrid retrieval, citation synthesis, optional OpenAI live mode
│   │       └── revision_guard.py     # Automated mismatch sweep, HTTP 409 lock, acknowledgement audit
│   ├── scripts/
│   │   └── generate_samples.py       # Materializes all 18 records + 2 incoming files into samples/
│   └── tests/
│       ├── test_ingestion_and_rag.py
│       └── test_revision_guard.py
└── frontend/
    ├── Dockerfile
    ├── package.json
    ├── vite.config.ts
    └── src/
        ├── App.tsx
        ├── api.ts
        ├── types.ts
        ├── components/               # Layout, EvidenceDrawer, Status Badges
        └── pages/                    # SearchPage, RevisionGuardPage, ArchivePage, IngestPage
```

## Seed data

Startup automatically seeds **18 realistic legacy manufacturing records** (also saved in [`samples/`](samples/)), **6 engineering part masters**, and **8 live production orders**:

| Part # | Component &amp; Material | Seeded Records | Active Rev | Revision Guard State |
| --- | --- | --- | --- | --- |
| `402-B` | Titanium Hydraulic Actuator Block (`Ti-6Al-4V`) | `SS-402B-01` (Rev A), `SS-402B-02` (Rev B), `TRV-402B-01`, `LOG-402B-01` | **Rev B** | 2 active orders (`WO-2026-4102`, `WO-2026-4118`) ready to test **Rev B → Rev C** ECN bump |
| `718-A` | High-Pressure Fuel Manifold (`Inconel 718`) | `SS-718A-01` (Rev B), `SS-718A-02` (Rev C), `TRV-718A-01`, `LOG-718A-01` | **Rev C** | `WO-2026-4088` **BLOCKED** (still on Rev B) |
| `IMP-8840` | 5-Axis Cryogenic Impeller (`17-4PH H900`) | `SS-8840-01`, `TRV-8840-01`, `LOG-8840-01` | **Rev B** | `WO-2026-4130` active (Rev B OK) |
| `SFT-2190` | Precision Servo Spindle Shaft (`4140 30 HRC`) | `SS-2190-01` (Rev C), `SS-2190-02` (Rev D), `TRV-2190-01`, `LOG-2190-01` | **Rev D** | `WO-2026-4094` **BLOCKED** (still on Rev C) |
| `HSG-5520` | Avionics Gimbal Housing (`7075-T651`) | `SS-5520-01`, `TRV-5520-01` | **Rev B** | `WO-2026-4134` released (Rev B OK) |
| `VLV-309` | Subsea Check Valve Body (`Duplex 2205`) | `SS-309-01` | **Rev A** | `WO-2026-4141` ready (Rev A OK) |

Two additional un-ingested files in [`samples/incoming/`](samples/incoming/) (`SS-402B-03_SetupSheet_RevC_ECN.txt` and `LOG-309-01_ShiftLog_TapLife.txt`) can be loaded in one click from the **Ingest Records** page.

## Demo walkthrough

1. **Machinist Search (`/`)**: Ask *"What feeds and speeds worked best on Part #402-B in titanium?"* → Knowledge Search cites `[SS-402B-02]` (`165 SFM`, `1260 RPM`, `15.8 IPM`, `1000 PSI TSC`) and `[LOG-402B-01]` (2nd-shift taper fix), while flagging `[SS-402B-01]` as superseded. Click any `[DOC-CODE]` badge to open the **Evidence Drawer**.
2. **Revision Guard (`/revision-guard`)**: Click **Simulate Rev B → Rev C Bump** for Part `#402-B`. Both active shop orders (`WO-2026-4102`, `WO-2026-4118`) lock immediately. Click **Test Lock** to observe the real `HTTP 409 Conflict` Revision Guard refusal, then click **Acknowledge** to sign off and **Release** the order to the floor.
3. **Ingest Records (`/ingest`)**: Load `SS-402B-03_SetupSheet_RevC_ECN.txt` (or upload your own `.txt`/`.pdf`), check **Promote Part Revision & Trigger Revision Guard Sweep**, and inspect the live SQL + ChromaDB extraction report.
4. **Reset Demo**: Click **Reset 18-Record Demo** in the left rail anytime to restore the clean seeded state.

## Run locally

### Backend (FastAPI + ChromaDB + SQLite)

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Startup automatically initializes the database, seeds all 18 legacy records into SQLite and persistent ChromaDB (`backend/data/chroma`), and loads the 8 live production orders.

### Frontend (React + Vite + Tailwind)

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Vite proxies `/api` to FastAPI on port `8000`.

## Docker Compose

```bash
# Default: FastAPI + persistent ChromaDB + SQLite + React frontend
docker compose up --build

# Optional: run with Postgres
DATABASE_URL=postgresql+psycopg2://en101:en101@postgres:5432/en101 \
  docker compose --profile postgres up --build

# Optional: run with standalone ChromaDB HTTP server
CHROMA_HOST=chromadb CHROMA_PORT=8000 \
  docker compose --profile chroma up --build
```

## Offline grounded mode vs. live LLM mode

- **`LLM_MODE=grounded` (default):** Works 100% offline with zero external API keys or model downloads. Uses persistent ChromaDB with deterministic manufacturing-domain embeddings (synonym-aware for alloys, `SFM`/`RPM`/`IPM`, chatter, coolant, and cycle times) plus grounded extractive synthesis with inline citations.
- **`LLM_MODE=live`:** Set `LLM_MODE=live` and `OPENAI_API_KEY` in `.env` to synthesize cited machinist answers via OpenAI (`OPENAI_MODEL=gpt-4o-mini` by default), with automatic fallback to grounded synthesis if unreachable.

## API overview

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Service status, ChromaDB backend, chunk &amp; blocked-order counts |
| `GET` | `/api/dashboard` | Summary metrics across records, tooling rows, chunks, and orders |
| `GET` | `/api/documents` | Filterable archive (`part_number`, `doc_type`, `include_superseded`, `search`) |
| `GET` | `/api/documents/by-code/{doc_code}` | Fetch full document transcript + extracted tooling table |
| `POST` | `/api/documents/ingest/text` | Extract &amp; dual-store pasted OCR/shift log text |
| `POST` | `/api/documents/ingest/file` | Multipart `.txt`/`.md`/`.pdf` ingestion with optional revision promotion |
| `POST` | `/api/search` | Hybrid ChromaDB + SQL machinist RAG search with citations &amp; rev warnings |
| `GET` | `/api/parts` | Part masters, active revisions, and ECN history |
| `POST` | `/api/parts/{part_number}/bump-revision` | Bump part revision, supersede old docs, flag &amp; block outdated shop orders |
| `GET` | `/api/orders` | Live Production Orders table with mismatch &amp; block status |
| `POST` | `/api/orders/{order_id}/release` | Release order to floor (`409 Conflict` if blocked by Revision Guard) |
| `GET` | `/api/revision-guard/alerts` | List open and acknowledged Revision Guard alerts |
| `POST` | `/api/revision-guard/alerts/{alert_id}/acknowledge` | Sign off revision impact &amp; clear order release hold |
| `POST` | `/api/demo/reset` | Reset database and ChromaDB to the clean 18-record seeded demo state |

Interactive Swagger docs: [http://localhost:8000/docs](http://localhost:8000/docs)

## Testing

```bash
cd backend
source venv/bin/activate
pytest -q
```
