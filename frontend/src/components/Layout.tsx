import { ReactNode, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Archive,
  Building2,
  GitBranch,
  Menu,
  PanelRightOpen,
  RotateCcw,
  Search,
  ShieldAlert,
  Upload,
  X,
} from "lucide-react";
import { useBrandTheme, type BrandPresetId } from "../lib/brand-theme";
import type { DashboardSummary, PartMaster, SearchResponse } from "../types";
import { EvidenceInspector, type VerificationStatus } from "./EvidenceInspector";

interface LayoutProps {
  summary: DashboardSummary | null;
  parts: PartMaster[];
  activeDocCode: string | null;
  refreshKey: number;
  latestSearch: SearchResponse | null;
  includeSuperseded: boolean;
  onToggleIncludeSuperseded: (next: boolean) => void;
  engineerAuditView: boolean;
  onToggleEngineerAuditView: (next: boolean) => void;
  verificationStatus?: VerificationStatus;
  onVerifyAnswer?: (status: VerificationStatus) => void;
  onSelectDoc: (docCode: string, openMobile?: boolean) => void;
  mobileInspectorOpen: boolean;
  onOpenMobileInspector: () => void;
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
  latestSearch,
  includeSuperseded,
  onToggleIncludeSuperseded,
  engineerAuditView,
  onToggleEngineerAuditView,
  verificationStatus,
  onVerifyAnswer,
  onSelectDoc,
  mobileInspectorOpen,
  onOpenMobileInspector,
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
    { to: "/", label: "Machinist Search", icon: Search, badge: null, critical: false },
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
      <div className="flex h-full flex-col justify-between bg-white">
        <div>
          {/* Customer Brand Header + Live White-Label Tenant Switcher */}
          <div className="border-b border-slate-200 px-4 py-4">
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono-num text-xs font-bold text-white"
                style={{ backgroundColor: "var(--brand, #D97706)" }}
              >
                {preset.initials}
              </div>
              <div className="min-w-0">
                <div className="truncate text-[13px] font-semibold leading-tight text-slate-900">
                  {preset.name}
                </div>
                <div className="mt-0.5 font-mono-num text-[10px] text-slate-500">
                  EN-101 · Machinist RAG
                </div>
              </div>
            </div>

            <div className="mt-3.5">
              <label
                htmlFor="tenant-preset-select"
                className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500"
              >
                <Building2 className="h-3 w-3" />
                Customer Workspace
              </label>
              <select
                id="tenant-preset-select"
                value={presetId}
                onChange={(e) => setBrandPreset(e.target.value as BrandPresetId)}
                className="t-focus mt-1 w-full cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900 hover:border-slate-300 focus:border-[var(--brand,#D97706)] focus:bg-white focus:outline-none"
              >
                {presets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Primary Navigation with 2.5px left brand indicator + soft fill */}
          <nav className="space-y-1 px-3 py-3.5" aria-label="Primary navigation">
            <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Engineering Ops
            </div>
            {navItems.map(({ to, label, icon: Icon, badge, critical }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                onClick={onSelect}
                className={({ isActive }) =>
                  `t-press t-focus relative flex cursor-pointer items-center justify-between gap-2 rounded-lg py-2 pl-3 pr-2.5 text-[13px] ${
                    isActive
                      ? "bg-[var(--brand-soft,#FEF3C7)] font-semibold text-[var(--brand-text,#92400E)]"
                      : "font-medium text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-1.5 left-0 top-1.5 w-[2.5px] rounded-r-full"
                        style={{ backgroundColor: "var(--brand, #D97706)" }}
                      />
                    )}
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Icon
                        className="h-4 w-4 shrink-0"
                        style={{
                          color: isActive ? "var(--brand, #D97706)" : "#6B7280",
                        }}
                      />
                      <span className="truncate">{label}</span>
                    </span>
                    {badge !== null && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 font-mono-num text-[10px] font-semibold ${
                          critical
                            ? "border border-rose-200 bg-rose-50 text-rose-800"
                            : "border border-slate-200 bg-slate-100 text-slate-600"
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

        {/* Bottom-Pinned System of Record Card + User Profile Chip */}
        <div className="space-y-3 border-t border-slate-200 p-3.5">
          <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/80 p-3 text-xs">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              System of Record
            </div>
            <div className="font-semibold text-slate-900">{preset.erp}</div>
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
              <span>ChromaDB + SQL live</span>
            </div>
            {summary && (
              <div className="border-t border-slate-200 pt-1.5 font-mono-num text-[10px] text-slate-500">
                {summary.total_documents} docs · {summary.vector_chunks_count} chunks ·{" "}
                {summary.total_tooling_records} tools
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5 px-1">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-100 font-mono-num text-[11px] font-semibold text-slate-700">
              ER
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-slate-900">
                Elena Rostova, PE
              </div>
              <div className="truncate text-[11px] text-slate-500">Mfg Engineering Lead</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#F8F9FB] text-slate-900">
      {/* Zone A: Fixed Left Sidebar (240px on lg+) */}
      <aside className="hidden border-r border-slate-200 bg-white lg:block lg:w-[240px] lg:shrink-0">
        <div className="sticky top-0 h-screen overflow-y-auto">{renderSidebar()}</div>
      </aside>

      {/* Mobile Nav Drawer (< lg) */}
      {navDrawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="t-drawer-in relative z-10 w-[260px] border-r border-slate-200 bg-white shadow-xl">
            <div className="flex h-11 items-center justify-between border-b border-slate-200 px-4">
              <span className="micro-label">Navigation</span>
              <button
                type="button"
                onClick={() => setNavDrawerOpen(false)}
                className="t-press t-focus cursor-pointer rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                aria-label="Close navigation"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="h-[calc(100vh-44px)] overflow-y-auto">
              {renderSidebar(() => setNavDrawerOpen(false))}
            </div>
          </div>
          <div
            className="t-backdrop-in flex-1 bg-slate-900/35"
            onClick={() => setNavDrawerOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Right Column: Slim FDE Utility Strip + Zone B + Zone C */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-10 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setNavDrawerOpen(true)}
              className="t-press t-focus cursor-pointer rounded-lg p-1 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="font-mono-num text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              EN-101 Sandbox
            </span>
            <span className="hidden text-slate-300 sm:inline">|</span>
            <span className="hidden truncate text-xs text-slate-500 sm:inline">
              {preset.plantLabel} · {preset.erp}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {canSimulateBump && (
              <button
                type="button"
                disabled={bumping}
                onClick={() => void triggerDemoBump()}
                className="t-press t-focus inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--brand-border,#FDE68A)] bg-[var(--brand-soft,#FEF3C7)] px-2.5 py-1 text-[11px] font-semibold text-[var(--brand-text,#92400E)] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <GitBranch className="h-3 w-3" />
                {bumping ? "Applying ECN..." : "Simulate 402-B Rev B → C"}
              </button>
            )}

            <button
              type="button"
              disabled={resetting}
              onClick={() => void onResetDemo()}
              className="t-press t-focus inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RotateCcw className={`h-3 w-3 ${resetting ? "animate-spin" : ""}`} />
              Reset seed
            </button>

            <button
              type="button"
              onClick={onOpenMobileInspector}
              className="t-press t-focus inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 xl:hidden"
              aria-label="Open context drawer"
            >
              <PanelRightOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Context</span>
            </button>
          </div>
        </header>

        {/* Zone B + Zone C Body */}
        <div className="flex min-h-[calc(100vh-40px)] min-w-0 flex-1">
          <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-7">
            <div className="mx-auto max-w-[1040px]">{children}</div>
          </main>

          <EvidenceInspector
            docCode={activeDocCode}
            refreshKey={refreshKey}
            latestSearch={latestSearch}
            includeSuperseded={includeSuperseded}
            onToggleIncludeSuperseded={onToggleIncludeSuperseded}
            engineerAuditView={engineerAuditView}
            onToggleEngineerAuditView={onToggleEngineerAuditView}
            verificationStatus={verificationStatus}
            onVerifyAnswer={onVerifyAnswer}
            onSelectDoc={onSelectDoc}
            mobileOpen={mobileInspectorOpen}
            onCloseMobile={onCloseMobileInspector}
          />
        </div>
      </div>
    </div>
  );
}
