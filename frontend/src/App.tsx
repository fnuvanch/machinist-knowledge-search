import { useCallback, useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { api } from "./api";
import { EvidenceDrawer } from "./components/EvidenceDrawer";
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
} from "./types";

export default function App() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [parts, setParts] = useState<PartMaster[]>([]);
  const [orders, setOrders] = useState<ProductionOrder[]>([]);
  const [alerts, setAlerts] = useState<RevisionAlert[]>([]);
  const [inspectDocCode, setInspectDocCode] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [resetting, setResetting] = useState(false);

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

  async function handleResetDemo() {
    setResetting(true);
    try {
      await api.resetDemo();
      await refreshAll();
    } finally {
      setResetting(false);
    }
  }

  return (
    <Layout summary={summary} onResetDemo={handleResetDemo} resetting={resetting}>
      <Routes>
        <Route
          path="/"
          element={
            <SearchPage
              summary={summary}
              parts={parts}
              onInspectDoc={setInspectDocCode}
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
              onRefresh={refreshAll}
              onInspectDoc={setInspectDocCode}
            />
          }
        />
        <Route
          path="/archive"
          element={
            <ArchivePage
              parts={parts}
              refreshKey={refreshKey}
              onInspectDoc={setInspectDocCode}
            />
          }
        />
        <Route
          path="/ingest"
          element={
            <IngestPage
              onIngested={refreshAll}
              onInspectDoc={setInspectDocCode}
            />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <EvidenceDrawer
        docCode={inspectDocCode}
        onClose={() => setInspectDocCode(null)}
      />
    </Layout>
  );
}
