import { useCallback, useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { api } from "./api";
import type { VerificationStatus } from "./components/EvidenceInspector";
import { Layout } from "./components/Layout";
import { ArchivePage } from "./pages/ArchivePage";
import { IngestPage } from "./pages/IngestPage";
import { RevisionGuardPage } from "./pages/RevisionGuardPage";
import { SearchPage } from "./pages/SearchPage";
import type {
  DashboardSummary,
  PartMaster,
  ProductionOrder,
  RevisionAlert,
  SearchResponse,
} from "./types";

export default function App() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [parts, setParts] = useState<PartMaster[]>([]);
  const [orders, setOrders] = useState<ProductionOrder[]>([]);
  const [alerts, setAlerts] = useState<RevisionAlert[]>([]);
  const [activeDocCode, setActiveDocCode] = useState<string | null>("SS-402B-02");
  const [latestSearch, setLatestSearch] = useState<SearchResponse | null>(null);
  const [includeSuperseded, setIncludeSuperseded] = useState(true);
  const [engineerAuditView, setEngineerAuditView] = useState(true);
  const [verifications, setVerifications] = useState<Record<string, VerificationStatus>>({});
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [resetEpoch, setResetEpoch] = useState(0);
  const [resetting, setResetting] = useState(false);
  const [bumping, setBumping] = useState(false);

  const refreshAll = useCallback(async () => {
    const [sum, pts, ords, alts] = await Promise.all([
      api.getDashboard(),
      api.listParts(),
      api.listOrders(),
      api.listAlerts(),
    ]);
    setSummary(sum);
    setParts(pts);
    setOrders(ords);
    setAlerts(alts);
    setRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const handleSelectDoc = useCallback((docCode: string, openMobile = false) => {
    setActiveDocCode(docCode);
    if (openMobile) setMobileInspectorOpen(true);
  }, []);

  const handleVerifyAnswer = useCallback(
    (status: VerificationStatus) => {
      if (!latestSearch) return;
      setVerifications((prev) => ({
        ...prev,
        [latestSearch.query]: status,
      }));
    },
    [latestSearch]
  );

  async function handleQuickBump402B() {
    setBumping(true);
    try {
      await api.bumpRevision("402-B", {
        new_revision: "C",
        ecn_number: "ECN-2026-0412",
        change_summary:
          "Enlarged pocket corner fillet R0.125 -> R0.188 to eliminate fatigue riser; tightened main spool bore concentricity to 0.0003 in TIR.",
        bumped_by: "Elena Rostova, PE",
      });
      await refreshAll();
    } finally {
      setBumping(false);
    }
  }

  async function handleResetDemo() {
    setResetting(true);
    try {
      await api.resetDemo();
      await refreshAll();
      setActiveDocCode("SS-402B-02");
      setVerifications({});
      setResetEpoch((e) => e + 1);
    } finally {
      setResetting(false);
    }
  }

  const currentVerification = latestSearch ? verifications[latestSearch.query] : undefined;

  return (
    <Layout
      summary={summary}
      parts={parts}
      activeDocCode={activeDocCode}
      refreshKey={refreshKey}
      latestSearch={latestSearch}
      includeSuperseded={includeSuperseded}
      onToggleIncludeSuperseded={setIncludeSuperseded}
      engineerAuditView={engineerAuditView}
      onToggleEngineerAuditView={setEngineerAuditView}
      verificationStatus={currentVerification}
      onVerifyAnswer={handleVerifyAnswer}
      onSelectDoc={handleSelectDoc}
      mobileInspectorOpen={mobileInspectorOpen}
      onOpenMobileInspector={() => setMobileInspectorOpen(true)}
      onCloseMobileInspector={() => setMobileInspectorOpen(false)}
      onQuickBump402B={handleQuickBump402B}
      onResetDemo={handleResetDemo}
      bumping={bumping}
      resetting={resetting}
    >
      <Routes>
        <Route
          path="/"
          element={
            <SearchPage
              summary={summary}
              parts={parts}
              activeDocCode={activeDocCode}
              includeSuperseded={includeSuperseded}
              onToggleIncludeSuperseded={setIncludeSuperseded}
              onSearchResult={setLatestSearch}
              onSelectDoc={handleSelectDoc}
            />
          }
        />
        <Route
          path="/revision-guard"
          element={
            <RevisionGuardPage
              parts={parts}
              orders={orders}
              alerts={alerts}
              activeDocCode={activeDocCode}
              onRefresh={refreshAll}
              onSelectDoc={handleSelectDoc}
            />
          }
        />
        <Route
          path="/archive"
          element={
            <ArchivePage
              parts={parts}
              summary={summary}
              refreshKey={refreshKey}
              activeDocCode={activeDocCode}
              includeSuperseded={includeSuperseded}
              onToggleIncludeSuperseded={setIncludeSuperseded}
              onSelectDoc={handleSelectDoc}
            />
          }
        />
        <Route
          path="/ingest"
          element={
            <IngestPage
              resetEpoch={resetEpoch}
              onIngested={refreshAll}
              onSelectDoc={handleSelectDoc}
            />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}
