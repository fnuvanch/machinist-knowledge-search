import { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import {
  Archive,
  Database,
  RotateCcw,
  Search,
  ShieldAlert,
  Upload,
} from "lucide-react";
import type { DashboardSummary } from "../types";

interface LayoutProps {
  summary: DashboardSummary | null;
  onResetDemo: () => Promise<void>;
  resetting: boolean;
  children: ReactNode;
}

export function Layout({ summary, onResetDemo, resetting, children }: LayoutProps) {
  const blockedCount = summary?.blocked_orders_count ?? 0;

  const navItems = [
    { to: "/", label: "Machinist Search", icon: Search, badge: null },
    {
      to: "/revision-guard",
      label: "Revision Guard",
      icon: ShieldAlert,
      badge: blockedCount > 0 ? blockedCount : null,
    },
    {
      to: "/archive",
      label: "Knowledge Archive",
      icon: Archive,
      badge: summary ? summary.total_documents : null,
    },
    { to: "/ingest", label: "Ingest Records", icon: Upload, badge: null },
  ];

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <div className="mx-auto flex min-h-screen max-w-app flex-col lg:flex-row">
        {/* Left Navigation Rail */}
        <aside className="flex w-full shrink-0 flex-col border-b border-line bg-rail lg:w-64 lg:border-b-0 lg:border-r">
          <div className="border-b border-line px-5 py-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-control bg-accent font-mono text-xs font-bold text-white shadow-raise">
                EN
              </div>
              <div>
                <div className="font-mono text-xs font-semibold uppercase tracking-wider text-accent-ink">
                  EN-101
                </div>
                <div className="font-serif text-base font-semibold leading-tight text-ink">
                  Knowledge RAG
                </div>
              </div>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-muted">
              Legacy manufacturing setup sheets, travelers &amp; shift logs wired to Revision Guard.
            </p>
          </div>

          <nav className="flex flex-row gap-1 overflow-x-auto p-3 lg:flex-col lg:flex-1">
            {navItems.map(({ to, label, icon: Icon, badge }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                className={({ isActive }) =>
                  `flex items-center justify-between gap-2 whitespace-nowrap rounded-control px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? "bg-accent-soft text-accent-ink shadow-raise"
                      : "text-secondary hover:bg-raised hover:text-ink"
                  }`
                }
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  {label}
                </span>
                {badge !== null && (
                  <span
                    className={`rounded-pill px-2 py-0.5 font-mono text-[11px] font-semibold tabular ${
                      to === "/revision-guard"
                        ? "bg-bad-soft text-bad"
                        : "bg-surface text-muted ring-1 ring-line"
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>

          {/* System Telemetry & Demo Reset */}
          <div className="hidden border-t border-line p-4 space-y-3 lg:block">
            {summary && (
              <div className="rounded-control border border-line bg-surface p-3 text-xs space-y-1.5">
                <div className="flex items-center gap-1.5 font-semibold text-secondary">
                  <Database className="h-3.5 w-3.5 text-accent" />
                  Dual-Store Status
                </div>
                <div className="flex justify-between text-muted">
                  <span>Vector store</span>
                  <span className="font-mono text-[11px] text-ink">
                    {summary.vector_chunks_count} chunks
                  </span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>Tooling rows</span>
                  <span className="font-mono text-[11px] text-ink">
                    {summary.total_tooling_records}
                  </span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>Engine</span>
                  <span className="font-mono text-[10px] text-accent-ink truncate max-w-[115px]">
                    {summary.vector_backend}
                  </span>
                </div>
              </div>
            )}

            <button
              onClick={onResetDemo}
              disabled={resetting}
              className="flex w-full items-center justify-center gap-2 rounded-control border border-line bg-surface px-3 py-2 text-xs font-medium text-secondary hover:bg-raised hover:text-ink disabled:opacity-50"
            >
              <RotateCcw className={`h-3.5 w-3.5 ${resetting ? "animate-spin" : ""}`} />
              {resetting ? "Resetting Seed Data..." : "Reset 18-Record Demo"}
            </button>
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 min-w-0 px-5 py-6 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
