"""Context-aware Machinist RAG search engine.

Combines ChromaDB semantic vector retrieval with relational SQL tooling/run-time facts
and Revision Guard status so machinists receive grounded, cited answers referencing exact
historical setup sheets, travelers, and shift logs.
"""

from __future__ import annotations

import json
import re
import time
from typing import Any

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.config import settings
from app.models import EngineeringDocument, PartMaster, SearchLog
from app.services.vector_store import EngineeringVectorStore


KNOWN_MATERIALS = [
    ("titanium", "Titanium"),
    ("ti-6al-4v", "Ti-6Al-4V Titanium"),
    ("inconel", "Inconel 718"),
    ("718", "Inconel 718"),
    ("17-4ph", "17-4PH Stainless"),
    ("duplex", "Duplex 2205 Stainless"),
    ("stainless", "Stainless Steel"),
    ("7075", "7075-T651 Aluminum"),
    ("aluminum", "Aluminum"),
    ("4140", "4140 Pre-Hardened Steel"),
]


def _detect_part_in_query(db: Session, query: str) -> str | None:
    q_upper = query.upper()
    parts = list(db.scalars(select(PartMaster.part_number)))
    # Sort longest first so SFT-2190 matches before shorter tokens
    for pn in sorted(parts, key=len, reverse=True):
        if pn.upper() in q_upper:
            return pn
    # Regex fallback for Part #XXX-Y
    m = re.search(r"PART\s*#?\s*([A-Z0-9]+-[A-Z0-9]+)", q_upper)
    if m:
        candidate = m.group(1)
        for pn in parts:
            if pn.upper() == candidate:
                return pn
    return None


def _detect_material_in_query(query: str) -> str | None:
    low = query.lower()
    for token, label in KNOWN_MATERIALS:
        if token in low:
            return label
    return None


def _pick_best_excerpt(chunk_text: str, query: str) -> str:
    """Return a clean, readable excerpt from the matched Chroma chunk."""
    lines = [ln.strip() for ln in chunk_text.splitlines() if ln.strip()]
    # Skip the synthetic header line if present
    body_lines = lines[1:] if lines and lines[0].startswith("[") else lines
    if not body_lines:
        return chunk_text[:340]
    q_words = set(re.findall(r"[a-z0-9]{3,}", query.lower()))
    scored = []
    for idx, ln in enumerate(body_lines):
        words = set(re.findall(r"[a-z0-9]{3,}", ln.lower()))
        overlap = len(q_words & words)
        scored.append((overlap, idx, ln))
    scored.sort(key=lambda item: (-item[0], item[1]))
    top_indices = sorted(item[1] for item in scored[:4])
    excerpt = "\n".join(body_lines[i] for i in top_indices)
    return excerpt[:480]


def _synthesize_grounded_answer(
    query: str,
    citations: list[dict[str, Any]],
    recommended_params: list[dict[str, Any]],
    revision_warnings: list[str],
    detected_part: str | None,
) -> str:
    if not citations:
        return (
            "No matching engineering records were found for this query. "
            "Try clearing filters, enabling superseded revisions, or ingesting the relevant setup sheet."
        )

    q_low = query.lower()
    wants_feeds = any(k in q_low for k in ["feed", "speed", "sfm", "rpm", "ipm", "ipt", "tool", "parameter"])
    wants_runtime = any(k in q_low for k in ["run time", "runtime", "cycle", "how long", "planned", "actual"])
    wants_troubleshoot = any(
        k in q_low for k in ["chatter", "taper", "why", "problem", "issue", "warn", "coolant", "scrap", "drift", "fix"]
    )

    lines: list[str] = []

    top = citations[0]
    scope = f"Part #{detected_part}" if detected_part else f"Part #{top['part_number']} ({top['material']})"
    active_setup = next(
        (c for c in citations if c["doc_type"] == "setup_sheet" and not c["is_superseded"]),
        None,
    )
    superseded_setups = [c for c in citations if c["doc_type"] == "setup_sheet" and c["is_superseded"]]
    shift_logs = [c for c in citations if c["doc_type"] == "shift_log"]
    travelers = [c for c in citations if c["doc_type"] == "traveler"]

    if active_setup:
        lines.append(
            f"**Current Proven Setup ({scope}):** Use **[{active_setup['doc_code']}]** "
            f"(Rev {active_setup['revision']} · {active_setup['machine']} · {active_setup['operation']})."
        )
    else:
        lines.append(
            f"**Top Historical Match ({scope}):** **[{top['doc_code']}]** "
            f"(Rev {top['revision']} · {top['doc_type'].replace('_', ' ').title()} · {top['machine']})."
        )

    # Feeds & speeds / tooling synthesis
    if recommended_params and (wants_feeds or not (wants_runtime and not wants_feeds)):
        lines.append("")
        lines.append("**Recommended Feeds, Speeds & Tooling:**")
        for p in recommended_params[:4]:
            rev_tag = " *(Superseded)*" if p["is_superseded"] else " *(Current Rev)*"
            metrics = []
            if p["sfm"] is not None:
                metrics.append(f"{p['sfm']:g} SFM")
            if p["rpm"] is not None:
                metrics.append(f"{p['rpm']} RPM")
            if p["feed_ipm"] is not None:
                metrics.append(f"{p['feed_ipm']:g} IPM")
            if p["feed_per_tooth"]:
                metrics.append(p["feed_per_tooth"])
            if p["depth_of_cut"]:
                metrics.append(p["depth_of_cut"])
            if p["coolant"]:
                metrics.append(p["coolant"])
            lines.append(
                f"- **{p['tool_number']}** ({p['tool_description']} — {p['operation_step'] or 'Machining'}): "
                f"{' · '.join(metrics)} — cited in **[{p['doc_code']}]**{rev_tag}"
            )

    # Actual vs Planned run times
    timed_docs = [c for c in citations if c["actual_run_time_min"] is not None or c["planned_cycle_time_min"] is not None]
    if timed_docs and (wants_runtime or travelers):
        lines.append("")
        lines.append("**Historical Run Times (Actual vs. Planned):**")
        for c in timed_docs[:3]:
            actual_str = f"{c['actual_run_time_min']:g} min/pc actual" if c["actual_run_time_min"] is not None else "n/a actual"
            plan_str = f"{c['planned_cycle_time_min']:g} min/pc planned" if c["planned_cycle_time_min"] is not None else ""
            delta = ""
            if c["actual_run_time_min"] is not None and c["planned_cycle_time_min"] is not None:
                diff = c["actual_run_time_min"] - c["planned_cycle_time_min"]
                delta = f" ({diff:+.1f} min variance)"
            lines.append(
                f"- **[{c['doc_code']}]** (Rev {c['revision']} {c['doc_type'].replace('_', ' ')}): "
                f"{actual_str}{(' vs ' + plan_str) if plan_str else ''}{delta}."
            )

    # Shop floor observations / shift logs / troubleshooting
    note_sources = shift_logs + ([active_setup] if active_setup else []) + travelers + superseded_setups
    seen_notes: set[str] = set()
    extracted_bullets: list[str] = []
    for c in note_sources:
        for finding in c.get("_key_findings", []):
            if finding not in seen_notes:
                seen_notes.add(finding)
                extracted_bullets.append(f"- {finding} **[{c['doc_code']}]**")
            if len(extracted_bullets) >= (4 if wants_troubleshoot else 3):
                break
        if len(extracted_bullets) >= (4 if wants_troubleshoot else 3):
            break

    if extracted_bullets:
        lines.append("")
        lines.append("**Shop-Floor Notes & Lessons Learned:**")
        lines.extend(extracted_bullets)

    if revision_warnings:
        lines.append("")
        lines.append("**Revision Guard Advisory:**")
        for w in revision_warnings:
            lines.append(f"- {w}")

    return "\n".join(lines)


def _try_live_llm_synthesis(query: str, citations: list[dict[str, Any]]) -> str | None:
    if settings.llm_mode.lower() != "live" or not settings.openai_api_key:
        return None
    context_blocks = []
    for c in citations[:5]:
        tool_summary = "; ".join(
            f"{t['tool_number']} {t['tool_description']} ({t['sfm']} SFM, {t['rpm']} RPM, {t['feed_ipm']} IPM, {t['coolant']})"
            for t in c["tooling_records"]
        )
        context_blocks.append(
            f"SOURCE [{c['doc_code']}] (Type={c['doc_type']}, Part={c['part_number']}, Rev={c['revision']}, "
            f"Superseded={c['is_superseded']}, Material={c['material']}, Machine={c['machine']}, "
            f"ActualRunMin={c['actual_run_time_min']}, PlannedMin={c['planned_cycle_time_min']}):\n"
            f"Tooling: {tool_summary or 'None'}\n"
            f"Excerpt:\n{c['matched_excerpt']}"
        )

    prompt = (
        "You are EN-101, a senior manufacturing engineering assistant answering a CNC machinist's question. "
        "Answer concisely using ONLY the provided historical setup sheets, shop travelers, and shift logs. "
        "Cite every claim with inline bracketed document codes like [SS-402B-02]. "
        "Explicitly warn if a cited setup sheet is superseded by a newer revision.\n\n"
        f"Question: {query}\n\n"
        + "\n\n---\n\n".join(context_blocks)
    )
    try:
        resp = httpx.post(
            "https://api.openai.com/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {settings.openai_api_key}",
                "Content-Type": "application/json",
            },
            json={
                "model": settings.openai_model,
                "temperature": 0.1,
                "messages": [{"role": "user", "content": prompt}],
            },
            timeout=15.0,
        )
        resp.raise_for_status()
        return resp.json()["choices"][0]["message"]["content"].strip()
    except Exception:
        return None


def search_engineering_knowledge(
    db: Session,
    vector_store: EngineeringVectorStore,
    query: str,
    part_number: str | None = None,
    doc_type: str | None = None,
    material: str | None = None,
    include_superseded: bool = True,
    top_k: int = 6,
) -> dict[str, Any]:
    t0 = time.perf_counter()

    detected_part = part_number or _detect_part_in_query(db, query)
    detected_material = material or _detect_material_in_query(query)

    # 1. ChromaDB semantic vector search
    raw_hits = vector_store.query(
        query_text=query,
        top_k=max(top_k * 3, 12),
        part_number=detected_part,
        doc_type=doc_type,
        include_superseded=include_superseded,
    )

    # If strict part filter returned nothing, relax and search globally
    if not raw_hits and detected_part and not part_number:
        raw_hits = vector_store.query(
            query_text=query,
            top_k=max(top_k * 3, 12),
            doc_type=doc_type,
            include_superseded=include_superseded,
        )

    # Collapse chunk hits per doc_code keeping highest semantic score
    best_by_code: dict[str, dict[str, Any]] = {}
    for hit in raw_hits:
        code = hit["metadata"]["doc_code"]
        if code not in best_by_code or hit["score"] > best_by_code[code]["score"]:
            best_by_code[code] = hit

    # 2. Enrich with relational SQL data (exact tooling, run times, part current rev)
    parts_map = {
        p.part_number.upper(): p for p in db.scalars(select(PartMaster))
    }

    doc_codes = list(best_by_code.keys())
    docs_stmt = (
        select(EngineeringDocument)
        .options(joinedload(EngineeringDocument.tooling_records))
        .where(EngineeringDocument.doc_code.in_(doc_codes) if doc_codes else False)
    )
    docs_by_code = {d.doc_code: d for d in db.scalars(docs_stmt).unique()}

    # If detected_part is explicitly known, ensure all matching SQL docs for that part are considered
    if detected_part:
        sql_part_docs = list(
            db.scalars(
                select(EngineeringDocument)
                .options(joinedload(EngineeringDocument.tooling_records))
                .where(EngineeringDocument.part_number == detected_part)
            ).unique()
        )
        for d in sql_part_docs:
            if doc_type and d.doc_type != doc_type:
                continue
            if not include_superseded and d.is_superseded:
                continue
            if d.doc_code not in docs_by_code:
                docs_by_code[d.doc_code] = d
                best_by_code[d.doc_code] = {
                    "text": d.raw_text[:550],
                    "metadata": {"doc_code": d.doc_code},
                    "score": 0.42,
                }

    citations: list[dict[str, Any]] = []
    for code, doc in docs_by_code.items():
        if material and material.lower() not in doc.material.lower():
            continue
        hit = best_by_code[code]
        score = float(hit["score"])

        # Re-rank boosts: current revision > superseded, setup sheets boosted for feed/speed queries
        part_obj = parts_map.get(doc.part_number.upper())
        current_rev = part_obj.current_revision if part_obj else doc.revision
        if detected_part and doc.part_number.upper() == detected_part.upper():
            score += 0.25
        if detected_material and any(
            w in doc.material.lower() for w in detected_material.lower().split() if len(w) >= 3
        ):
            score += 0.12
        if not doc.is_superseded:
            score += 0.08
        else:
            score -= 0.06
        if doc.doc_type == "setup_sheet" and any(
            k in query.lower() for k in ["feed", "speed", "sfm", "rpm", "tool", "setup"]
        ):
            score += 0.10

        score = round(min(0.99, max(0.05, score)), 3)

        tooling_out = [
            {
                "id": t.id,
                "tool_number": t.tool_number,
                "tool_description": t.tool_description,
                "operation_step": t.operation_step,
                "sfm": t.sfm,
                "rpm": t.rpm,
                "feed_ipm": t.feed_ipm,
                "feed_per_tooth": t.feed_per_tooth,
                "depth_of_cut": t.depth_of_cut,
                "coolant": t.coolant,
            }
            for t in doc.tooling_records
        ]

        try:
            key_findings = json.loads(doc.key_findings_json or "[]")
        except Exception:
            key_findings = []

        citations.append(
            {
                "doc_id": doc.id,
                "doc_code": doc.doc_code,
                "title": doc.title,
                "doc_type": doc.doc_type,
                "part_number": doc.part_number,
                "revision": doc.revision,
                "current_part_revision": current_rev,
                "is_superseded": doc.is_superseded,
                "material": doc.material,
                "machine": doc.machine,
                "operation": doc.operation,
                "recorded_date": doc.recorded_date,
                "actual_run_time_min": doc.actual_run_time_min,
                "planned_cycle_time_min": doc.planned_cycle_time_min,
                "relevance_score": score,
                "matched_excerpt": _pick_best_excerpt(hit["text"], query),
                "tooling_records": tooling_out,
                "_key_findings": key_findings,
            }
        )

    citations.sort(key=lambda c: c["relevance_score"], reverse=True)
    citations = citations[:top_k]

    # Build structured recommended parameters table (prioritize non-superseded setup sheets)
    recommended_params: list[dict[str, Any]] = []
    ordered_for_params = sorted(
        citations,
        key=lambda c: (c["is_superseded"], c["doc_type"] != "setup_sheet", -c["relevance_score"]),
    )
    for c in ordered_for_params:
        for t in c["tooling_records"]:
            if t["sfm"] is None and t["rpm"] is None and t["feed_ipm"] is None:
                continue
            recommended_params.append(
                {
                    "doc_code": c["doc_code"],
                    "part_number": c["part_number"],
                    "revision": c["revision"],
                    "is_superseded": c["is_superseded"],
                    **t,
                }
            )
        if len(recommended_params) >= 8:
            break

    # Revision Guard warnings if any cited doc is superseded
    revision_warnings: list[str] = []
    seen_warn_parts: set[str] = set()
    for c in citations:
        if c["is_superseded"] and c["part_number"] not in seen_warn_parts:
            seen_warn_parts.add(c["part_number"])
            revision_warnings.append(
                f"Document [{c['doc_code']}] is Rev {c['revision']} (SUPERSEDED). "
                f"Part #{c['part_number']} is currently released at Rev {c['current_part_revision']} — "
                "verify Revision Guard before loading program on the machine."
            )

    # Synthesize answer (live LLM if enabled + key set, else grounded deterministic RAG)
    live_answer = _try_live_llm_synthesis(query, citations)
    if live_answer:
        answer = live_answer
        used_mode = "live-llm"
    else:
        answer = _synthesize_grounded_answer(
            query=query,
            citations=citations,
            recommended_params=recommended_params,
            revision_warnings=revision_warnings,
            detected_part=detected_part,
        )
        used_mode = "grounded-rag"

    latency_ms = int((time.perf_counter() - t0) * 1000)

    # Strip internal _key_findings before returning
    clean_citations = [{k: v for k, v in c.items() if not k.startswith("_")} for c in citations]

    # Persist search audit log
    db.add(
        SearchLog(
            query=query,
            answer_preview=answer[:400],
            cited_doc_codes_json=json.dumps([c["doc_code"] for c in clean_citations]),
            filters_json=json.dumps(
                {
                    "part_number": part_number,
                    "doc_type": doc_type,
                    "material": material,
                    "include_superseded": include_superseded,
                }
            ),
            latency_ms=latency_ms,
            mode=used_mode,
        )
    )
    db.commit()

    return {
        "query": query,
        "answer": answer,
        "mode": used_mode,
        "detected_part_number": detected_part,
        "detected_material": detected_material,
        "revision_warnings": revision_warnings,
        "citations": clean_citations,
        "recommended_parameters": recommended_params,
        "latency_ms": latency_ms,
    }
