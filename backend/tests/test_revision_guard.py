from __future__ import annotations


def test_revision_guard_blocks_outdated_orders_on_bump_and_unlocks_after_ack(client):
    # 1. Initially Part 402-B is Rev B with 2 active unblocked orders
    orders_before = client.get("/api/orders", params={"part_number": "402-B"}).json()
    assert len(orders_before) == 2
    assert all(o["release_blocked"] is False for o in orders_before)

    # 2. Bump Part 402-B from Rev B -> Rev C
    bump = client.post(
        "/api/parts/402-B/bump-revision",
        json={
            "new_revision": "C",
            "ecn_number": "ECN-2026-0412",
            "change_summary": "Enlarged pocket fillet to R0.188 and tightened bore TIR to 0.0003 in.",
            "bumped_by": "Elena Rostova, PE",
        },
    )
    assert bump.status_code == 200
    bump_data = bump.json()
    assert bump_data["part"]["current_revision"] == "C"
    assert len(bump_data["flagged_orders"]) == 2
    assert len(bump_data["alerts_created"]) == 2
    assert "SS-402B-02" in bump_data["superseded_doc_codes"]

    flagged_order = bump_data["flagged_orders"][0]
    assert flagged_order["status"] == "BLOCKED_REV_MISMATCH"
    assert flagged_order["release_blocked"] is True

    # 3. Attempting to release a blocked order MUST return HTTP 409 Conflict
    blocked_release = client.post(f"/api/orders/{flagged_order['id']}/release")
    assert blocked_release.status_code == 409
    assert blocked_release.json()["detail"]["code"] == "REVISION_GUARD_BLOCKED"

    # 4. Acknowledge the alert for that order
    alert_id = flagged_order["open_alert_id"]
    assert alert_id is not None
    ack = client.post(
        f"/api/revision-guard/alerts/{alert_id}/acknowledge",
        json={
            "acknowledged_by": "Marcus Vega (Lead Machinist)",
            "acknowledgement_note": "Updated CNC program to Rev C fillet geometry and verified fixture.",
            "resolution_action": "update_to_latest_setup_sheet",
        },
    )
    assert ack.status_code == 200
    ack_data = ack.json()
    assert ack_data["alert"]["status"] == "ACKNOWLEDGED"
    assert ack_data["order"]["release_blocked"] is False
    assert ack_data["order"]["assigned_revision"] == "C"
    assert ack_data["order"]["status"] == "READY"

    # 5. Now releasing the order MUST succeed
    release_ok = client.post(
        f"/api/orders/{flagged_order['id']}/release",
        json={"released_by": "Shift Supervisor"},
    )
    assert release_ok.status_code == 200
    assert release_ok.json()["status"] == "RELEASED"


def test_ingesting_new_rev_with_promote_flag_triggers_revision_guard(client):
    rev_c_setup = """ACME PRECISION AEROSPACE — PRODUCTION CNC SETUP SHEET
Document ID: SS-402B-03
Part Number: 402-B
Revision: C
Material: Ti-6Al-4V Grade 5 Titanium
Machine: Haas UMC-750
Operation: OP20 Enlarged R0.188 Fillet & Spool Bore
Author: Elena Rostova, PE
Date: 2026-03-19
Planned Cycle Time: 37.0 min
Actual Run Time: 37.5 min

TOOLING & FEEDS / SPEEDS:
- T04 | 3/8" 5-Flute AlTiN End Mill | Finish R0.188 Corner Fillets | 170 SFM | 1730 RPM | 19.0 IPM | 0.0022 IPT | DOC 0.025" | 1000 PSI TSC
"""
    res = client.post(
        "/api/documents/ingest/text",
        json={
            "filename": "SS-402B-03_RevC.txt",
            "raw_text": rev_c_setup,
            "promote_part_revision": True,
            "ecn_number": "ECN-2026-0412",
            "change_summary": "Promoted to Rev C from uploaded setup sheet.",
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["revision_bumped"] is True
    assert body["orders_flagged"] == 2
    assert body["document"]["is_superseded"] is False
