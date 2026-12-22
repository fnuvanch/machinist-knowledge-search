---
name: EN-101 Engineering Knowledge RAG & Revision Guard — UX/UI Specification
version: 3.0.0
aesthetic: fde-suite-light-editorial-industrial
architecture: 3-zone-master-detail
principles:
  - impeccable-craft
  - anti-slop-discipline
  - inline-provenance
  - confidence-flagged-verification
  - staged-human-signoff
---

# DESIGN.md — EN-101 UX/UI Design Specification

Visual and interaction specification for **EN-101: Machinist Knowledge Search & Revision Guard**, aligned with the **FDE Suite 3-Zone Light-Mode SaaS** system (see [`ANTIGRAVITY_DESIGN.md`](./ANTIGRAVITY_DESIGN.md) for component recipes and QA checklist).

## 1. Anti-Slop Design Tenets

1. **Zero decorative AI tropes:** No sparkles icons, no gradient hero banners, no purple/cyan "AI glow" shadows, and no redundant cards-inside-cards. Every pixel serves either a machinist lookup, an ECN lock decision, or source provenance.
2. **Spatial 3-Zone Master-Detail over Popups:** Grounded RAG threads, confidence verification, corpus scope toggles, extracted tooling parameters, and raw OCR transcripts render in a **persistent sticky Zone C Context & Provenance Drawer** (`390px` on `xl+`) so machinists never lose sight of their search results, archive rows, or blocked shop orders.
3. **Typography carries hierarchy, not heavy chrome:**
   - **Editorial Display Serif (`Source Serif 4`, `.font-display-serif`):** Crisp, authoritative `<h1>` page titles (`text-2xl sm:text-[28px] font-normal tracking-tight`).
   - **Operational Sans (`IBM Plex Sans`):** High-legibility body, table headers, and form controls.
   - **Technical Mono (`IBM Plex Mono`, `.font-mono-num`):** Part numbers (`402-B`), document codes (`SS-402B-02`), revisions (`Rev B → Rev C`), cutting parameters (`165 SFM`, `1260 RPM`, `15.8 IPM`), cycle times, confidence scores, and ms latencies.
   - **Micro Provenance Labels (`.micro-label` / `.provenance`):** `10px–11px` uppercase tracked system-of-record tags (`FROM WINDCHILL + SHOP SOPS`, `FROM OEM SETUP SHEET · REV B`, `SQL NORMALIZED`).
4. **Clean Light-Mode SaaS Surfaces with Dynamic White-Label Accent:**
   - Canvas: `#F8F9FB` · Surface: `#FFFFFF` with `1px solid #E5E7EB` hairlines · Subtle Surface: `#F3F4F6`.
   - Primary Ink: `#111827` · Secondary: `#4B5563` · Muted: `#6B7280`.
   - Semantic soft-tinted status pills strictly reserved for machine/revision truth:
     - **Current / Released / Verified:** Emerald (`#ECFDF5` / `#065F46` / border `#A7F3D0`)
     - **Revision Hold / Superseded:** Rose (`#FFF1F2` / `#9F1239` / border `#FECDD3`)
     - **Shift Log / Caution / Review:** Amber (`#FFFBEB` / `#92400E` / border `#FDE68A`)
     - **Setup Sheet / In Progress:** Indigo (`#EEF2FF` / `#3730A3` / border `#C7D2FE`)
5. **Zero-Dependency CSS Motion Contract:** Targeted transitions and micro-interactions (`.t-press`, `.t-focus`, `.t-panel-swap`, `.t-drawer-in`, `.t-backdrop-in`, `.t-score-pop`, `.t-flow-path`) with strict `@media (prefers-reduced-motion: reduce)` guards and zero `transition-all`.

## 2. Dynamic White-Label Presets (`frontend/src/lib/brand-theme.ts`)

Switching customer presets in Zone A updates CSS custom properties (`--brand`, `--brand-hover`, `--brand-soft`, `--brand-border`, `--brand-text`) instantaneously across active nav indicators, selected master rows (`border-l-[3px] border-l-[var(--brand)]`), outbound query bubbles, citation chips, and primary CTAs (persisted in `localStorage` under `en101:brand-preset`):

| Customer Preset | Primary `--brand` | Soft Tint | Monogram | Connected Knowledge Corpus |
| :--- | :--- | :--- | :---: | :--- |
| **Current Tools** *(default)* | Amber `#D97706` | `#FEF3C7` | `CT` | `Windchill + Shop SOPs` |
| **Granite Flow Controls** | Crimson `#BE123C` | `#FFE4E6` | `GF` | `Arena PLM + JobBOSS` |
| **Apex Precision** | Cobalt `#1D4ED8` | `#DBEAFE` | `AP` | `Teamcenter + Shop Travelers` |

## 3. 3-Zone Desktop Shell Architecture

- **Zone A — Fixed Left Rail (`240px`, `#FFFFFF`, `border-r`):** Customer monogram + live tenant switcher, 4 focused operational routes (`Machinist Search`, `Revision Guard` with live hold badge, `Knowledge Archive`, `Ingest Records`) with `2.5px` left `var(--brand)` active bar, bottom-pinned **System of Record** card (live ChromaDB + SQL doc/chunk/tool counts), and user profile chip (`Elena Rostova, PE`).
- **Top Utility Strip — Compact FDE Sandbox Bar (`40px` height):** Understated hairline strip for demo choreography (`EN-101 Sandbox`, `Simulate 402-B Rev B → C`, `Reset seed`, and mobile Context Drawer trigger).
- **Zone B — Center Operational Workspace (`flex-1 min-w-0`):** Editorial serif header, 4-card equal-height KPI strip, inline SVG retrieval pipeline flow (`Query → Hybrid Index → Cited Answer`), query composer with corpus scope filters, grounded answer panel with emerald copy-state morphing, EvilCharts-style SVG citation relevance distribution chart, and selectable tooling/record tables.
- **Zone C — Persistent Right Context & Action Drawer (`390px` on `xl+`, slide-over below `xl`):** Modular stacked white cards featuring a native SMS-style RAG answer & citation thread, confidence-flagged verification (`Accept` / `Flag gap`), soft amber/emerald Knowledge Gap & Index Coverage callout, live binary corpus/role scope switches, and the selected Source Provenance Inspector.
