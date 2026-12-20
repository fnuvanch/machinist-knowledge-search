from __future__ import annotations


def test_seed_catalog_has_18_records_and_dashboard_stats(client):
    res = client.get("/api/dashboard")
    assert res.status_code == 200
    data = res.json()
    assert data["total_documents"] == 18
    assert data["setup_sheets_count"] >= 8
    assert data["travelers_count"] >= 5
    assert data["shift_logs_count"] >= 4
    assert data["total_tooling_records"] >= 20
    assert data["vector_chunks_count"] >= 18
    assert data["parts_count"] == 6
    assert data["blocked_orders_count"] == 2  # WO-2026-4088 (718-A) & WO-2026-4094 (SFT-2190)
    assert data["vector_backend"] == "chromadb-persistent"


def test_machinist_rag_query_part_402b_titanium(client):
    res = client.post(
        "/api/search",
        json={"query": "What feeds and speeds worked best on Part #402-B in titanium?"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["detected_part_number"] == "402-B"
    assert "SS-402B-02" in body["answer"]
    assert "165 SFM" in body["answer"]
    assert len(body["citations"]) >= 3
    # Active Rev B setup sheet should rank above superseded Rev A
    cited_codes = [c["doc_code"] for c in body["citations"]]
    assert "SS-402B-02" in cited_codes
    assert any(p["sfm"] == 165.0 and p["doc_code"] == "SS-402B-02" for p in body["recommended_parameters"])


def test_machinist_rag_shift_log_chatter_lookup(client):
    res = client.post(
        "/api/search",
        json={"query": "Why did IMP-8840 have splitter blade chatter on 2nd shift?"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["detected_part_number"] == "IMP-8840"
    cited_codes = [c["doc_code"] for c in body["citations"]]
    assert "LOG-8840-01" in cited_codes or "SS-8840-01" in cited_codes
    assert "3,650" in body["answer"] or "3650" in body["answer"]


def test_ingest_text_extracts_tooling_and_indexes_into_vector_store(client):
    payload = {
        "filename": "SS-990X-01_Test.txt",
        "raw_text": """ACME PRECISION AEROSPACE — CNC SETUP SHEET
Document ID: SS-990X-01
Part Number: 990-X
Revision: A
Material: Ti-6Al-4V Grade 5 Titanium
Machine: Haas UMC-750
Operation: OP10 Rough Flange
Author: Test Eng
Date: 2026-03-19
Planned Cycle Time: 25.0 min
Actual Run Time: 26.5 min

TOOLING & FEEDS / SPEEDS:
- T03 | 1/2" 5-Flute AlTiN End Mill | Rough Pocket | 175 SFM | 1335 RPM | 16.0 IPM | 0.0024 IPT | DOC 0.400" | 1000 PSI TSC

SHOP NOTES:
Critical: maintain 1000 PSI TSC coolant to prevent titanium edge buildup.
""",
    }
    res = client.post("/api/documents/ingest/text", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert data["part_created"] is True
    assert data["vector_chunks_indexed"] >= 1
    doc = data["document"]
    assert doc["doc_code"] == "SS-990X-01"
    assert doc["part_number"] == "990-X"
    assert doc["revision"] == "A"
    assert doc["actual_run_time_min"] == 26.5
    assert len(doc["tooling_records"]) == 1
    assert doc["tooling_records"][0]["sfm"] == 175.0

    # Immediately searchable in RAG
    search_res = client.post(
        "/api/search",
        json={"query": "What SFM and IPM for Part #990-X rough flange?"},
    )
    assert search_res.status_code == 200
    assert "SS-990X-01" in [c["doc_code"] for c in search_res.json()["citations"]]


def test_ingest_multipart_file_upload(client):
    sample_bytes = b"""HANDWRITTEN SHIFT TURNOVER LOG
Document ID: LOG-309-TEST
Part Number: VLV-309
Revision: A
Material: Duplex 2205 Stainless Steel
Machine: Okuma Genos M560-V
Operation: OP10 NPT Tap
Author: M. Alverez
Date: 2026-03-19
Actual Run Time: 33.5 min

SHIFT HANDOVER NOTES:
Warning: brush neat sulfurized tapping oil on T12 before each 1/2-14 NPT hole to hold torque under 45%.
"""
    res = client.post(
        "/api/documents/ingest/file",
        files={"file": ("LOG-309-TEST.txt", sample_bytes, "text/plain")},
        data={"doc_type_hint": "shift_log", "promote_part_revision": "false"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["document"]["doc_type"] == "shift_log"
    assert body["document"]["part_number"] == "VLV-309"
    assert body["vector_chunks_indexed"] >= 1
