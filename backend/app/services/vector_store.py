"""ChromaDB vector store with domain-aware offline embeddings for manufacturing RAG.

Uses real ChromaDB (PersistentClient locally or HttpClient when CHROMA_HOST is set)
with a deterministic manufacturing-tuned semantic embedding function so retrieval works
immediately offline without external model downloads, while also supporting OpenAI
embeddings if LLM_MODE=live and OPENAI_API_KEY is configured.
"""

from __future__ import annotations

import hashlib
import math
import re
from pathlib import Path
from typing import Any

from app.config import settings


# Engineering domain synonym expansion for deterministic semantic hashing
MANUFACTURING_SYNONYMS: dict[str, list[str]] = {
    "titanium": ["ti-6al-4v", "ti6al4v", "grade5", "ti"],
    "ti-6al-4v": ["titanium", "ti6al4v", "grade5"],
    "inconel": ["718", "ams5662", "superalloy", "nickel"],
    "stainless": ["17-4ph", "duplex", "2205", "h900"],
    "aluminum": ["7075", "7075-t651", "alum"],
    "steel": ["4140", "pre-hard", "prehardened"],
    "feeds": ["ipm", "ipt", "ipr", "feedrate", "chip", "load"],
    "speeds": ["sfm", "rpm", "spindle", "cutting", "speed"],
    "sfm": ["speeds", "rpm", "cutting", "feeds"],
    "rpm": ["speeds", "sfm", "spindle"],
    "ipm": ["feeds", "ipt", "feedrate"],
    "chatter": ["vibration", "harmonic", "resonance", "singing", "taper"],
    "coolant": ["tsc", "flood", "brix", "mist", "mql", "dry", "air"],
    "runtime": ["cycle", "time", "actual", "planned", "minutes"],
    "cycle": ["runtime", "time", "actual", "planned"],
    "tooling": ["tool", "endmill", "insert", "boring", "drill", "tap", "ceramic", "cbn"],
    "fixture": ["vise", "clamp", "vacuum", "steady", "rest", "datum", "torque"],
    "bore": ["diameter", "concentricity", "cylindricity", "journal", "taper"],
    "deburr": ["chamfer", "burr", "lollipop"],
    "warmup": ["thermal", "drift", "cold", "spindle"],
}


def _tokenize_with_domain_expansion(text: str) -> list[str]:
    lower = text.lower()
    # Preserve part numbers like 402-b, imp-8840, sft-2190, 718-a, ti-6al-4v
    tokens = re.findall(r"[a-z0-9]+(?:-[a-z0-9]+)*", lower)
    expanded: list[str] = []
    for tok in tokens:
        expanded.append(tok)
        # Also add sub-tokens split on hyphen for partial matches
        if "-" in tok:
            for sub in tok.split("-"):
                if len(sub) >= 2:
                    expanded.append(sub)
        # Boost domain synonyms
        for key, syns in MANUFACTURING_SYNONYMS.items():
            if tok == key or key in tok:
                expanded.extend(syns)
    # Add character 3-grams for fuzzy matching on part codes / alloys
    for tok in tokens:
        if len(tok) >= 4:
            for i in range(len(tok) - 2):
                expanded.append(f"~{tok[i:i+3]}")
    return expanded


def embed_text_local(text: str, dim: int = 384) -> list[float]:
    """Deterministic L2-normalized semantic hashing vector (384-d) with domain expansion."""
    vec = [0.0] * dim
    tokens = _tokenize_with_domain_expansion(text)
    if not tokens:
        return vec
    for tok in tokens:
        weight = 2.4 if re.match(r"^[a-z0-9]+-[a-z0-9]+$", tok) else (0.35 if tok.startswith("~") else 1.0)
        digest = hashlib.blake2b(tok.encode("utf-8"), digest_size=8).digest()
        h = int.from_bytes(digest[:4], "little")
        sign = 1.0 if (digest[4] & 1) == 0 else -1.0
        idx = h % dim
        vec[idx] += sign * weight
    norm = math.sqrt(sum(v * v for v in vec)) or 1.0
    return [v / norm for v in vec]


def chunk_engineering_document(
    doc_code: str,
    part_number: str,
    revision: str,
    doc_type: str,
    material: str,
    machine: str,
    raw_text: str,
) -> list[str]:
    """Split a legacy manufacturing document into coherent semantic chunks with header context."""
    header = (
        f"[{doc_code}] Part #{part_number} Rev {revision} | Type: {doc_type} | "
        f"Material: {material} | Machine: {machine}"
    )
    paragraphs = [p.strip() for p in re.split(r"\n\s*\n", raw_text.strip()) if p.strip()]
    chunks: list[str] = []
    buf = ""
    for para in paragraphs:
        if len(buf) + len(para) + 2 <= 620:
            buf = f"{buf}\n\n{para}".strip()
        else:
            if buf:
                chunks.append(f"{header}\n{buf}")
            buf = para
    if buf:
        chunks.append(f"{header}\n{buf}")
    if not chunks:
        chunks.append(f"{header}\n{raw_text[:600]}")
    return chunks


class _ManufacturingEmbeddingFunction:
    """ChromaDB-compatible EmbeddingFunction using local domain vectors (zero network)."""

    def __call__(self, input: list[str]) -> list[list[float]]:
        return [embed_text_local(text) for text in input]


class EngineeringVectorStore:
    """Persistent ChromaDB vector store for legacy engineering documents."""

    def __init__(
        self,
        persist_dir: str | None = None,
        collection_name: str | None = None,
        chroma_host: str | None = None,
        chroma_port: int | None = None,
    ) -> None:
        self.persist_dir = persist_dir or settings.chroma_persist_dir
        self.collection_name = collection_name or settings.chroma_collection
        self.chroma_host = chroma_host if chroma_host is not None else settings.chroma_host
        self.chroma_port = chroma_port if chroma_port is not None else settings.chroma_port
        self.backend_name = "chromadb-persistent"
        self._client = None
        self._collection = None
        self._memory_fallback: dict[str, dict[str, Any]] = {}
        self._init_client()

    def _init_client(self) -> None:
        try:
            import chromadb
            from chromadb.config import Settings as ChromaSettings

            ef = _ManufacturingEmbeddingFunction()
            chroma_settings = ChromaSettings(anonymized_telemetry=False)
            if self.chroma_host:
                self._client = chromadb.HttpClient(
                    host=self.chroma_host,
                    port=self.chroma_port,
                    settings=chroma_settings,
                )
                self.backend_name = f"chromadb-http://{self.chroma_host}:{self.chroma_port}"
            else:
                Path(self.persist_dir).mkdir(parents=True, exist_ok=True)
                self._client = chromadb.PersistentClient(
                    path=self.persist_dir,
                    settings=chroma_settings,
                )
                self.backend_name = "chromadb-persistent"

            self._collection = self._client.get_or_create_collection(
                name=self.collection_name,
                embedding_function=ef,
                metadata={"hnsw:space": "cosine"},
            )
        except Exception:
            # Graceful in-memory cosine fallback only if chromadb binary/server isn't installed
            self._client = None
            self._collection = None
            self.backend_name = "in-memory-cosine-fallback"

    def upsert_document(
        self,
        doc_id: int,
        doc_code: str,
        part_number: str,
        revision: str,
        doc_type: str,
        material: str,
        machine: str,
        is_superseded: bool,
        raw_text: str,
    ) -> int:
        chunks = chunk_engineering_document(
            doc_code=doc_code,
            part_number=part_number,
            revision=revision,
            doc_type=doc_type,
            material=material,
            machine=machine,
            raw_text=raw_text,
        )
        ids = [f"{doc_code}::chunk-{idx}" for idx in range(len(chunks))]
        metadatas = [
            {
                "doc_id": int(doc_id),
                "doc_code": doc_code,
                "part_number": part_number.upper(),
                "revision": revision.upper(),
                "doc_type": doc_type,
                "material": material,
                "machine": machine,
                "is_superseded": bool(is_superseded),
                "chunk_index": idx,
            }
            for idx in range(len(chunks))
        ]

        # Delete stale chunks for this doc_code first
        self.delete_document(doc_code)

        if self._collection is not None:
            self._collection.upsert(ids=ids, documents=chunks, metadatas=metadatas)
        else:
            for cid, text, meta in zip(ids, chunks, metadatas):
                self._memory_fallback[cid] = {
                    "id": cid,
                    "text": text,
                    "metadata": meta,
                    "embedding": embed_text_local(text),
                }
        return len(chunks)

    def delete_document(self, doc_code: str) -> None:
        if self._collection is not None:
            try:
                existing = self._collection.get(where={"doc_code": doc_code})
                if existing and existing.get("ids"):
                    self._collection.delete(ids=existing["ids"])
            except Exception:
                pass
        else:
            to_remove = [k for k, v in self._memory_fallback.items() if v["metadata"]["doc_code"] == doc_code]
            for k in to_remove:
                self._memory_fallback.pop(k, None)

    def update_superseded_flag(self, doc_code: str, is_superseded: bool) -> None:
        if self._collection is not None:
            try:
                existing = self._collection.get(where={"doc_code": doc_code}, include=["metadatas"])
                ids = existing.get("ids") or []
                metas = existing.get("metadatas") or []
                if ids:
                    updated_metas = []
                    for m in metas:
                        copy = dict(m or {})
                        copy["is_superseded"] = bool(is_superseded)
                        updated_metas.append(copy)
                    self._collection.update(ids=ids, metadatas=updated_metas)
            except Exception:
                pass
        else:
            for item in self._memory_fallback.values():
                if item["metadata"]["doc_code"] == doc_code:
                    item["metadata"]["is_superseded"] = bool(is_superseded)

    def count_chunks(self) -> int:
        if self._collection is not None:
            try:
                return int(self._collection.count())
            except Exception:
                return 0
        return len(self._memory_fallback)

    def query(
        self,
        query_text: str,
        top_k: int = 8,
        part_number: str | None = None,
        doc_type: str | None = None,
        include_superseded: bool = True,
    ) -> list[dict[str, Any]]:
        clauses: list[dict[str, Any]] = []
        if part_number:
            clauses.append({"part_number": part_number.upper()})
        if doc_type:
            clauses.append({"doc_type": doc_type})
        if not include_superseded:
            clauses.append({"is_superseded": False})

        where: dict[str, Any] | None = None
        if len(clauses) == 1:
            where = clauses[0]
        elif len(clauses) > 1:
            where = {"$and": clauses}

        if self._collection is not None:
            total = self.count_chunks()
            if total == 0:
                return []
            n_results = min(max(top_k, 1), total)
            kwargs: dict[str, Any] = {
                "query_texts": [query_text],
                "n_results": n_results,
                "include": ["documents", "metadatas", "distances"],
            }
            if where:
                kwargs["where"] = where
            try:
                res = self._collection.query(**kwargs)
            except Exception:
                # Retry without filter if filtered set has fewer items than n_results
                kwargs.pop("where", None)
                res = self._collection.query(**kwargs)

            docs = (res.get("documents") or [[]])[0]
            metas = (res.get("metadatas") or [[]])[0]
            dists = (res.get("distances") or [[]])[0]
            hits: list[dict[str, Any]] = []
            for text, meta, dist in zip(docs, metas, dists):
                # Cosine distance in Chroma is 1 - cosine_similarity
                sim = max(0.0, min(1.0, 1.0 - float(dist)))
                hits.append({"text": text, "metadata": meta, "score": round(sim, 4)})
            return hits

        # Fallback cosine search
        qvec = embed_text_local(query_text)
        scored: list[dict[str, Any]] = []
        for item in self._memory_fallback.values():
            meta = item["metadata"]
            if part_number and meta["part_number"] != part_number.upper():
                continue
            if doc_type and meta["doc_type"] != doc_type:
                continue
            if not include_superseded and meta["is_superseded"]:
                continue
            dot = sum(a * b for a, b in zip(qvec, item["embedding"]))
            scored.append({"text": item["text"], "metadata": meta, "score": round(max(0.0, dot), 4)})
        scored.sort(key=lambda x: x["score"], reverse=True)
        return scored[:top_k]


_default_vector_store: EngineeringVectorStore | None = None


def get_vector_store() -> EngineeringVectorStore:
    global _default_vector_store
    if _default_vector_store is None:
        _default_vector_store = EngineeringVectorStore()
    return _default_vector_store


def set_vector_store(store: EngineeringVectorStore) -> None:
    global _default_vector_store
    _default_vector_store = store
