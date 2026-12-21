---
name: EN-101 Engineering Knowledge RAG & Revision Guard — UX/UI Specification
version: 2.0.0
aesthetic: precision-light-editorial-industrial
architecture: 3-zone-master-detail
principles:
  - impeccable-craft
  - anti-slop-discipline
  - inline-provenance
  - staged-human-signoff
---

# DESIGN.md — EN-101 UX/UI Design Specification

Visual and interaction specification for **EN-101: Engineering Knowledge RAG & Revision Guard**, engineered with **Impeccable** typographic craft and strict **Unslop** anti-AI-cliché discipline.

## 1. Anti-Slop Design Tenets

1. **Zero decorative AI tropes:** No sparkles icons, no gradient hero banners, no purple/cyan "AI glow" shadows, no chat-bubble gimmicks, and no redundant cards-inside-cards. Every pixel serves either a machinist lookup, an ECN lock decision, or source provenance.
2. **Spatial 3-Zone Master-Detail over Popups:** Source setup sheets, extracted tooling parameters, and raw OCR transcripts render in a **persistent docked Zone C Evidence Inspector** (`380px` on desktop) so machinists never lose sight of their search results, archive rows, or blocked shop orders behind modal curtains.
3. **Typography carries hierarchy, not heavy chrome:**
   - **Editorial Display Serif (`Source Serif 4`):** Crisp, authoritative page titles (`24px`, tight tracking `-0.02em`).
   - **Operational Sans (`IBM Plex Sans`):** High-legibility body, table headers, and form controls.
   - **Technical Mono (`IBM Plex Mono`, `tabular-nums`):** Part numbers (`402-B`), document codes (`SS-402B-02`), revisions (`Rev B → Rev C`), cutting parameters (`165 SFM`, `1260 RPM`, `15.8 IPM`), cycle times, and ECN identifiers.
   - **Micro Provenance Labels:** `10px–11px` uppercase tracked (`0.1em`) system-of-record tags (`FROM CHROMADB · 20 CHUNKS`, `FROM ERP PRODUCTION ORDERS`, `REVISION GUARD INTERLOCK`).
4. **Restrained Light-Mode Surfaces with Dynamic White-Label Accent:**
   - Canvas: `#F6F5F2` (warm technical drafting paper, never sterile `#FFFFFF` glare or generic `#0F172A` dark-mode slop).
   - Surface: `#FFFFFF` with `1px solid #E5E3DD` hairlines and zero heavy drop shadows.
   - Subtle Inset: `#F9F8F6` for table headers, code blocks, and filter strips.
   - Primary Ink: `#141413` · Secondary: `#4A4945` · Muted: `#7A7872`.
   - Semantic status pills strictly reserved for machine/revision truth:
     - **Current / Released:** `#ECFDF5` / `#065F46` / border `#A7F3D0`
     - **Revision Hold / Superseded:** `#FEF2F2` / `#991B1B` / border `#FECACA`
     - **Shift Caution / Warning:** `#FFFBEB` / `#92400E` / border `#FDE68A`
     - **Traveler / In-Progress:** `#EFF6FF` / `#1E40AF` / border `#BFDBFE`

## 2. Dynamic White-Label Presets (`frontend/src/lib/brand-theme.ts`)

Switching customer presets in Zone A updates CSS custom properties (`--brand`, `--brand-hover`, `--brand-soft`, `--brand-border`, `--brand-text`) instantaneously across active nav states, selected master rows (`border-l-[3px] border-l-[var(--brand)]`), citation chips, and primary CTAs:

| Customer Preset | Primary `--brand` | Soft Tint | Monogram | Connected ERP / PLM |
| :--- | :--- | :--- | :---: | :--- |
| **Acme Aerospace** *(default)* | Deep Blueprint `#0F5A73` | `#E6F2F6` | `AA` | `Teamcenter + Epicor` |
| **Current Tools** | Forged Amber `#C25E0A` | `#FEF3E6` | `CT` | `SAP PP + Windchill` |
| **Granite Flow Controls** | Precision Crimson `#B91C1C` | `#FEE2E2` | `GF` | `Arena PLM + JobBOSS` |

## 3. 3-Zone Desktop Shell Architecture

- **Zone A — Fixed Left Rail (`240px`, `#FFFFFF`, `border-r`):** Customer monogram + tenant switcher, 4 focused operational routes (`Machinist Search`, `Revision Guard` with live hold counter, `Knowledge Archive`, `Ingest Records`), dual-store telemetry card (ChromaDB chunks + SQL tooling rows), and operator profile chip.
- **Top Utility Strip — Compact FDE Sandbox Bar (`40px` height):** Understated hairline strip for demo choreography (`EN-101 SANDBOX`, one-click `Simulate 402-B Rev B → C`, `Reset 18-Record Seed`, and live vector backend indicator) kept cleanly out of primary page headers.
- **Zone B — Center Operational Workspace (`flex-1 min-w-0`):** Tight page header, crisp single-row KPI metrics separated by hairline dividers (not bulky boxed gradients), primary interactive workbench (search + feeds/speeds table, live production orders table, archive index, or ingestion studio).
- **Zone C — Persistent Right Evidence & Provenance Inspector (`380px` on `xl+`, slide-over drawer below `xl`):** Displays the currently selected historical document (`SS-402B-02`, `LOG-402B-01`, etc.) with revision currency banner, compact metadata grid, extracted tooling table, shop-floor findings, and monospace OCR transcript.
