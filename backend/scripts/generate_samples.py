"""Write all 18 seeded legacy manufacturing records and 2 un-ingested incoming demo
files into the repository's samples/ directory so users can inspect or upload them.
"""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BACKEND = ROOT / "backend"
sys.path.insert(0, str(BACKEND))

from app.seed_data import INCOMING_DEMO_FILES, SAMPLE_DOCUMENTS  # noqa: E402


def main() -> None:
    samples_dir = ROOT / "samples"
    incoming_dir = samples_dir / "incoming"
    samples_dir.mkdir(parents=True, exist_ok=True)
    incoming_dir.mkdir(parents=True, exist_ok=True)

    for doc in SAMPLE_DOCUMENTS:
        target = samples_dir / doc["filename"]
        target.write_text(doc["raw_text"].strip() + "\n", encoding="utf-8")

    for inc in INCOMING_DEMO_FILES:
        target = incoming_dir / inc["filename"]
        target.write_text(inc["content"].strip() + "\n", encoding="utf-8")

    print(
        f"Generated {len(SAMPLE_DOCUMENTS)} legacy manufacturing sample records in {samples_dir} "
        f"and {len(INCOMING_DEMO_FILES)} incoming demo files in {incoming_dir}."
    )


if __name__ == "__main__":
    main()
