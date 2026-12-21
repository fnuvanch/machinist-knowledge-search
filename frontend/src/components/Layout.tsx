import { ReactNode, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Archive,
  Building2,
  GitBranch,
  Menu,
  RotateCcw,
  Search,
  ShieldAlert,
  Upload,
  X,
} from "lucide-react";
import { useBrandTheme, type BrandPresetId } from "../lib/brand-theme";
import type { DashboardSummary, PartMaster } from "../types";
import { EvidenceInspector } from "./EvidenceInspector";

interface LayoutProps {
  summary: DashboardSummary | null;
  parts: PartMaster[];
  activeDocCode: string | null;
  refreshKey: number;
  mobileInspectorOpen: boolean;
  onCloseMobileInspector: () => void;
  onQuickBump402B: () => Promise<void>;
  onResetDemo: () => Promise<void>;
  bumping: boolean;
  resetting: boolean;
  children: ReactNode;
}

export function Layout({
  summary,
  parts,
  activeDocCode,
  refreshKey,
  mobileInspectorOpen,
  onCloseMobileInspector,
  onQuickBump402B,
  onResetDemo,
  bumping,
  resetting,
  children,
}: LayoutProps) {
  const { preset, presetId, setBrandPreset, presets } = useBrandTheme();
  const [navDrawerOpen, setNavDrawerOpen] = useState(false);
  const navigate = useNavigate();

  const blockedCount = summary?.blocked_orders_count ?? 0;
  const part402 = parts.find((p) => p.part_number === "402-B");
  const canSimulateBump = part402?.current_revision === "B";

  const navItems = [
    { to: "/", label: "Machinist Search", icon: Search, badge: null },
    {
      to: "/revision-guard",
      label: "Revision Guard",
      icon: ShieldAlert,
      badge: blockedCount > 0 ? blockedCount : null,
      critical: true,
    },
    {
      to: "/archive",
      label: "Knowledge Archive",
      icon: Archive,
      badge: summary ? summary.total_documents : null,
      critical: false,
    },
    { to: "/ingest", label: "Ingest Records", icon: Upload, badge: null, critical: false },
  ];

  async function triggerDemoBump() {
    await onQuickBump402B();
    navigate("/revision-guard");
  }

  function renderSidebar(onSelect?: () => void) {
    return (
      <div className="flex h-full flex-col justify-between bg-surface">
        <div>
          {/* Customer Brand Header + White-Label Switcher */}
          <div className="border-b border-line px-4 py-4">
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control font-mono text-xs font-bold text-white"
                style={{ backgroundColor: "var(--brand)" }}
              >
                {preset.initials}
              </div>
              <div className="min-w-0">
                <div className="truncate text-[13px] font-semibold leading-tight text-ink">
                  {preset.name}
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-muted">
                  EN-101 · Engineering RAG
                </div>
              </div>
            </div>

            <div className="mt-3">
              <label
                htmlFor="tenant-preset-select"
                className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted"
              >
                <Building2 className="h-3 w-3" />
                White-Label Customer
              </label>
              <select
                id="tenant-preset-select"
                value={presetId}
                onChange={(e) => setBrandPreset(e.target.value as BrandPresetId)}
                className="mt-1 w-full cursor-pointer rounded-control border border-line bg-subtle px-2.5 py-1.5 text-xs font-medium text-ink focus:border-brand focus:bg-surface focus:outline-none"
              >
                {presets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Primary Navigation */}
          <nav className="space-y-0.5 px-3 py-3" aria-label="Primary navigation">
            <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
              Engineering Ops
            </div>
            {navItems.map(({ to, label, icon: Icon, badge, critical }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                onClick={onSelect}
                className={({ isActive }) =>
                  `flex items-center justify-between gap-2 rounded-control px-2.5 py-2 text-[13px] transition-colors ${
                    isActive
                      ? "bg-brand-soft font-semibold text-brand-text"
                      : "font-medium text-secondary hover:bg-subtle hover:text-ink"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? "text-brand" : "text-muted"
                        }`}
                      />
                      <span className="truncate">{label}</span>
                    </span>
                    {badge !== null && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular ${
                          critical
                            ? "border border-red-200 bg-red-50 text-red-800"
                            : "border border-line bg-subtle text-muted"
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Bottom: System of Record + Engineer Chip */}
        <div className="space-y-3 border-t border-line p-3.5">
          <div className="rounded-control border border-line bg-subtle p-3 text-xs space-y-1.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted">
              System of Record
            </div>
            <div className="font-medium text-ink">{preset.erp}</div>
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
              <span>ChromaDB + SQL synced</span>
            </div>
            {summary && (
              <div className="pt-1 border-t border-line font-mono text-[10px] text-muted tabular">
                {summary.vector_chunks_count} chunks · {summary.total_tooling_records} tools ·{" "}
                {summary.parts_count} parts
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5 px-1">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line bg-subtle font-mono text-[11px] font-semibold text-secondary">
              ER
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-ink">Elena Rostova, PE</div>
              <div className="truncate text-[11px] text-muted">Mfg Engineering Lead</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      {/* Zone A: Fixed Left Sidebar (lg+) */}
      <aside className="hidden lg:block lg:w-[240px] lg:shrink-0 border-r border-line bg-surface">
        <div className="sticky top-0 h-screen overflow-y-auto">{renderSidebar()}</div>
      </aside>

      {/* Mobile Nav Drawer */}
      {navDrawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-[260px] border-r border-line bg-surface shadow-xl">
            <div className="flex h-11 items-center justify-between border-b border-line px-4">
              <span className="micro">Navigation</span>
              <button
                type="button"
                onClick={() => setNavDrawerOpen(false)}
                className="rounded p-1 text-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="h-[calc(100vh-44px)] overflow-y-auto">
              {renderSidebar(() => setNavDrawerOpen(false))}
            </div>
          </div>
          <div className="flex-1 bg-ink/30" onClick={() => setNavDrawerOpen(false)} />
        </div>
      )}

      {/* Right Side: Slim FDE Utility Strip + Zone B + Zone C */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact FDE Sandbox Strip */}
        <header className="sticky top-0 z-20 flex h-10 shrink-0 items-center justify-between gap-3 border-b border-line bg-surface px-4 lg:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setNavDrawerOpen(true)}
              className="rounded-control p-1 text-secondary hover:bg-subtle lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
              EN-101 Sandbox
            </span>
            <span className="hidden text-line sm:inline">|</span>
            <span className="hidden truncate text-xs text-muted sm:inline">
              {preset.plantLabel} · {summary?.vector_backend ?? "chromadb-persistent"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {canSimulateBump && (
              <button
                type="button"
                disabled={bumping}
                onClick={() => void triggerDemoBump()}
                className="inline-flex items-center gap-1.5 rounded-control border border-brand-border bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-brand-text hover:opacity-90 disabled:opacity-50"
              >
                <GitBranch className="h-3 w-3" />
                {bumping ? "Applying ECN..." : "Trigger 402-B Rev B → C"}
              </button>
            )}

            <button
              type="button"
              disabled={resetting}
              onClick={() => void onResetDemo()}
              className="inline-flex items-center gap-1.5 rounded-control border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-secondary hover:bg-subtle hover:text-ink disabled:opacity-50"
            >
              <RotateCcw className={`h-3 w-3 ${resetting ? "animate-spin" : ""}`} />
              Reset Seed
            </button>
          </div>
        </header>

        {/* Zone B + Zone C Body */}
        <div className="flex min-h-[calc(100vh-40px)] flex-1 min-w-0">
          {/* Zone B: Main Operational Workspace */}
          <main className="min-w-0 flex-1 px-5 py-6 lg:px-7">{children}</main>

          {/* Zone C: Docked Evidence & Provenance Inspector */}
          <EvidenceInspector
            docCode={activeDocCode}
            refreshKey={refreshKey}
            mobileOpen={mobileInspectorOpen}
            onCloseMobile={onCloseMobileInspector}
          />
        </div>
      </div>
    </div>
  );
}
