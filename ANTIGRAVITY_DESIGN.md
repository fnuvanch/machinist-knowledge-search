# ANTIGRAVITY_DESIGN.md — EN-101 UI/UX Design Contract & Component Playbook

> **Agent Instructions:** Load this file before building or modifying any page, drawer, modal, table, form, or chart in `machinist-knowledge-search` (`en-101-engineering-knowledge-rag`) so every future feature matches the **FDE Suite 3-Zone Light-Mode SaaS** UI seamlessly. Keep visual tokens synchronized with [`DESIGN.md`](./DESIGN.md), [`frontend/src/index.css`](frontend/src/index.css), [`frontend/tailwind.config.js`](frontend/tailwind.config.js), and [`frontend/src/lib/brand-theme.ts`](frontend/src/lib/brand-theme.ts).

---

## 1. Visual Tokens & Dynamic White-Label Theming

### Base Light-Mode SaaS Tokens (`frontend/src/index.css`)

| Role | CSS Variable | Hex Value | Tailwind Equivalent |
| :--- | :--- | :--- | :--- |
| App Canvas | `--bg-canvas` | `#F8F9FB` | `bg-[#F8F9FB]` / `bg-canvas` |
| Card / Sidebar / Header | `--bg-surface` | `#FFFFFF` | `bg-white` |
| Subtle / Hover Surface | `--bg-surface-elevated` | `#F3F4F6` | `bg-slate-50` / `bg-slate-100` |
| Hairline Border | `--border-subtle` | `#E5E7EB` | `border-slate-200` (`1px solid`) |
| Strong Input Border | `--border-strong` | `#D1D5DB` | `border-slate-300` |
| Primary Ink | `--text-primary` | `#111827` | `text-slate-900` |
| Secondary Ink | `--text-secondary` | `#4B5563` | `text-slate-600` |
| Muted / Micro Ink | `--text-muted` | `#6B7280` | `text-slate-500` |

### Dynamic Customer Brand Variables (`frontend/src/lib/brand-theme.ts`)
Never hardcode customer brand colors (`amber-600`, `blue-700`, etc.) on primary CTAs, active nav highlights, selected master rows, active corpus scope pills, or outbound query bubbles. Always bind to CSS custom properties managed by `useBrandTheme()` (persisted in `localStorage` under `en101:brand-preset`, synchronized across tabs/components via `en101:brand-change`):

| Preset ID | Customer | Initials | Plant / Connected Knowledge Corpus | `--brand` | `--brand-hover` | `--brand-soft` | `--brand-border` | `--brand-text` |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| `current-tools` *(default)* | **Current Tools** | `CT` | Plant 04 · `Windchill + Shop SOPs` | `#D97706` | `#B45309` | `#FEF3C7` | `#FDE68A` | `#92400E` |
| `granite-flow` | **Granite Flow Controls** | `GF` | Plant 02 · `Arena PLM + JobBOSS` | `#BE123C` | `#9F1239` | `#FFE4E6` | `#FECDD3` | `#9F1239` |
| `apex-precision` | **Apex Precision** | `AP` | Plant 07 · `Teamcenter + Shop Travelers` | `#1D4ED8` | `#1E40AF` | `#DBEAFE` | `#BFDBFE` | `#1E40AF` |

```tsx
// Standard hook usage in any component
import { useBrandTheme } from "../lib/brand-theme";
const { preset, presetId, setBrandPreset, presets } = useBrandTheme();

// Safe CSS fallback for Tailwind arbitrary values
className="bg-[var(--brand,#D97706)] hover:bg-[var(--brand-hover,#B45309)] text-white"
```

### Typography Classes (`frontend/src/index.css`)
- **`.font-display-serif`**: `Source Serif 4`, Georgia, Cambria, serif — standardized on every desktop `<h1>` header (`font-display-serif text-2xl sm:text-[28px] font-normal tracking-tight text-slate-900`).
- **Body (`IBM Plex Sans`)**: Clean operational readability for search results, tooling descriptions, and shop-floor notes.
- **`.font-mono-num`**: `IBM Plex Mono` + `font-variant-numeric: tabular-nums` — mandatory on part numbers (`402-B`), document codes (`SS-402B-02`), revisions (`Rev B → Rev C`), cutting parameters (`165 SFM`, `1260 RPM`, `15.8 IPM`), cycle times, confidence scores, and ms latencies.
- **`.micro-label`**: `11px`, `font-weight: 600`, `uppercase`, `letter-spacing: 0.06em`, `#6B7280` — KPI titles, drawer section headers, and form labels.
- **`.provenance`**: `10px` monospace uppercase tracked (`0.07em`) inline source badges (`FROM WINDCHILL + SHOP SOPS`, `FROM OEM SETUP SHEET · REV B`, `SQL NORMALIZED`).
- **`.pulse-dot-stop`**: Subtle rose pulse animation reserved **strictly** for active Revision Guard release holds (`BLOCKED_REV_MISMATCH`), automatically disabled under `prefers-reduced-motion: reduce`.

### Zero-Dependency CSS Motion Contract (`frontend/src/index.css`)
Inspired by `transitions.dev`, `beUI`, `BoardUI`, `AffectUI`, and inline SVG path-drawing — **0 runtime animation dependencies**. Never use `transition-all`; always use targeted property transitions or the shared `.t-*` primitives:

- **Physics Tokens on `:root`**:
  - `--ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1)`
  - `--ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1)`
  - `--dur-fast: 140ms` | `--dur-base: 220ms`

| Utility Class | Behavior | Where to Apply |
| :--- | :--- | :--- |
| `.t-press` | Targeted `140ms` transform/color transition + `scale(0.98)` active press | All interactive buttons, corpus scope pills, citation chips, copy buttons, binary switches |
| `.t-focus` | `:focus-visible` `2px solid var(--brand, #d97706)` ring (`outline-offset: 2px`) | All buttons, links, inputs, selects, selectable master rows, and chart bars |
| `.t-panel-swap` | `200ms` fade + `4px` rise (`key={docCode}` / `key={query}`) | Zone C RAG thread and source provenance card when switching selected record |
| `.t-drawer-in` | `220ms` fade + `-4px` slide-in | Revision advisories, operation banners, modals, tooltips, and mobile slide-over drawers |
| `.t-backdrop-in` | `180ms` opacity fade | Modal and mobile drawer scrims |
| `.t-score-pop` | `240ms` spring micro-scale (`1 → 1.06 → 1`) | Keyed query latency, grounding confidence pills, and live Revision Guard hold counters |
| `.t-flow-path` | `900ms` SVG `stroke-dashoffset` draw-in (`dasharray: 120`) | Inline SVG retrieval pipeline (`Query → Hybrid Index → Cited Answer`) and ingest pipeline arrows |

- **Mandatory Accessibility Guard:** `@media (prefers-reduced-motion: reduce)` in `frontend/src/index.css` disables all `.t-*` and `.pulse-dot-stop` animations and removes `.t-press` scale transforms.

---

## 2. Layout Blueprints & Tailwind Class Recipes

### A. 3-Zone Master-Detail Desktop Shell (`Layout.tsx` + `EvidenceInspector.tsx`)
All routes (`/`, `/revision-guard`, `/archive`, `/ingest`) inherit **Zone A** (`240px`) and **Zone C** (`390px` sticky on `xl+`) from `Layout.tsx`:

```tsx
{/* Zone A: Fixed 240px left sidebar on lg+ */}
<aside className="hidden border-r border-slate-200 bg-white lg:block lg:w-[240px] lg:shrink-0">
  {/* Top: Brand monogram (var(--brand)) + Customer Workspace <select> + nav with 2.5px left brand bar */}
  {/* Bottom: SYSTEM OF RECORD card (rounded-lg border border-slate-200 bg-slate-50/80 p-3) + ER User Chip */}
</aside>

{/* Zone B: Main Workspace */}
<main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-7">
  <div className="mx-auto max-w-[1040px]">{children}</div>
</main>

{/* Zone C: Sticky Context & Provenance Drawer (390px on xl+) */}
<aside className="hidden xl:sticky xl:top-10 xl:flex xl:h-[calc(100vh-40px)] xl:w-[390px] xl:shrink-0 xl:flex-col border-l border-slate-200 bg-[#F8F9FB]">
  {/* Modular stacked white cards: RAG Thread + Callout + Binary Scope Toggles + Selected Source Inspector */}
</aside>
```

### B. 4-Card Equal-Height KPI Strip (Zone B)
Always 4 equal-height crisp white cards on a `1px solid #E5E7EB` hairline — zero gradient borders or colored icon boxes:
```tsx
<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
  <div className="rounded-xl border border-slate-200 bg-white p-4">
    <p className="micro-label">Indexed Records</p>
    <p className="mt-2 font-mono-num text-2xl font-bold text-slate-900">18</p>
    <p className="mt-1 text-xs text-slate-500">9 setup · 5 trav · 4 logs</p>
  </div>
</div>
```

### C. Semantic Status Pills (`Badge.tsx`) & Master Row Treatment

| Semantic State | Tailwind Class Recipe |
| :--- | :--- |
| **Current Rev / Released / Verified / Copied** | `inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800` |
| **Shift Log / Caution / Review / Gap Flagged** | `inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800` |
| **Setup Sheet / In Progress / Hybrid Index** | `inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-800` |
| **Superseded / Hold · Rev Mismatch / 409 Lock** | `inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-800` |
| **Shop Traveler / Ready / Neutral** | `inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700` |

**Selectable Master Row Treatment:**
```tsx
className={
  isSelected
    ? "border-l-[3px] border-l-[var(--brand,#D97706)] bg-[var(--brand-soft,#FEF3C7)]/40 cursor-pointer"
    : "border-l-[3px] border-l-transparent hover:bg-slate-50 cursor-pointer transition-colors"
}
```

### D. Native Chat / SMS-Style RAG Thread & Provenance Verification (Zone C)
- **Outbound Query Bubble**: Right-aligned `ml-auto max-w-[90%] rounded-2xl rounded-br-sm bg-[var(--brand,#D97706)] px-3.5 py-2.5 text-xs text-white`.
- **Grounded Answer Bubble**: Left-aligned `mr-auto max-w-[94%] rounded-2xl rounded-bl-sm bg-slate-100 px-3.5 py-2.5 text-xs text-slate-800` containing clickable `[DOC-CODE · SOP REV B]` chips and `.font-mono-num` delivery metadata (`Delivered · <ms> · <n> cited sources`).
- **Emerald Copy-State Morphing**: Clicking `Copy` / `Copy ref` morphs the button cleanly into a soft emerald pill (`border-emerald-200 bg-emerald-50 text-emerald-800` with check icon) for `1.8s`.
- **Confidence-Flagged Answer Verification**: Displays `<ConfidencePill animatePop />` (`% grounding`) paired with one-click `Accept` and `Flag gap` (`aria-pressed`) actions.
- **Knowledge Gap / Index Coverage Callout**: Soft amber advisory (`border-amber-200 bg-amber-50/90`) when superseded docs appear or a gap is flagged; soft emerald callout (`border-emerald-200 bg-emerald-50/90`) when index coverage is verified current.
- **Binary Scope Toggles**: Clean hairline-divided `role="switch"` controls for `Include superseded revisions` (live-wired to search & archive) and `Full engineering audit view`.

### E. EvilCharts-Style Zero-Dep SVG Visuals (`RetrievalChart.tsx`)
1. **SVG `<defs>` Hatch & Gradients:** Superseded citations use diagonal rose hatch `#rag-prior-hatch`; top/selected current citations use vertical `var(--brand)` gradient `#rag-brand-grad`.
2. **Dashed Horizontal Gridlines Only:** `strokeDasharray="3 3" stroke="#E5E7EB"` — never render vertical cage lines.
3. **Tabular Tooltip:** Crisp white `rounded-lg border border-slate-200 shadow-md` tooltip showing doc code, relevance %, revision status, and actual run time or work center.
4. **Pipeline Flow Schematic:** `RetrievalPipelineStrip` animates `Query → Hybrid Index → Cited Answer` using `.t-flow-path`.

---

## 3. Four Signature AI-Native Interaction Patterns

1. **Confidence-Flagged Verification:** Every synthesized RAG answer displays grounding confidence (`% grounding`) with explicit `Accept` / `Flag gap` controls — never present retrieved parameters as unquestionable truth.
2. **Staged Human-in-the-Loop Revision Sign-Off:** Bumping a part revision or clearing a `BLOCKED_REV_MISMATCH` (`HTTP 409`) shop-order hold requires an explicit staged dialog with disposition action, operator name, and audit note.
3. **Live Binary Corpus & Role Scoping:** Machinists and engineers can toggle superseded-revision visibility and audit depth directly in Zone C without losing their active query or table selection.
4. **Inline Provenance:** Every workspace, citation chip, tooling table, and Zone C card carries a `.provenance` tag (`FROM WINDCHILL + SHOP SOPS`, `FROM OEM SETUP SHEET · REV B`, `SQL NORMALIZED`).

---

## 4. Do / Don't Anti-Slop Redlines

| Do | Don't |
| :--- | :--- |
| Use `#F8F9FB` canvas + `#FFFFFF` cards with `1px solid #E5E7EB` hairlines. | Never add neon dark-mode leftovers, purple/cyan AI gradients, or glow shadows. |
| Keep cards flat and modular with internal `divide-y divide-slate-200` hairlines. | Never nest rounded cards inside rounded cards ("cards-in-cards"). |
| Use **one** solid `var(--brand)` primary CTA per page/modal; keep secondary actions subtle outline/tinted. | Never place competing bright green, bright blue, and solid red buttons next to each other. |
| Use `.t-press`, `.t-focus`, `cursor-pointer`, `aria-selected`, and `aria-pressed` on interactive controls. | Never write `transition-all` or add runtime animation libraries (`framer-motion`, `lottie-web`, `animejs`). |
| Write crisp shop-floor English (`Click a row to inspect source`, `Superseded revision cited`). | Never use stiff robotic labels (`SELECT ROW TO INSPECT SOURCE`, `PROVENANCE VERIFIED`). |

---

## 5. Pre-Ship Visual QA Checklist

- [ ] **Typecheck & Build:** `npm run build` (`tsc --noEmit && vite build`) passes with 0 errors.
- [ ] **Backend Tests:** `pytest -q` in `backend/` passes with 0 failures.
- [ ] **Desktop 3-Zone (`1440×900`):** Zone A (`240px`), Zone B, and Zone C (`390px`) align cleanly with zero horizontal overflow, Source Serif 4 editorial `<h1>` (`font-normal`), and crisp SVG bars/tooltips.
- [ ] **All 3 White-Label Tenants:** Switching between **Current Tools** (`#D97706`), **Granite Flow Controls** (`#BE123C`), and **Apex Precision** (`#1D4ED8`) re-themes primary CTAs, active nav bars, selected rows, System of Record card, and Zone C outbound query bubbles cleanly.
- [ ] **Zero Runtime Noise:** Zero browser console errors and zero uncaught exceptions across `/`, `/revision-guard`, `/archive`, and `/ingest`.
