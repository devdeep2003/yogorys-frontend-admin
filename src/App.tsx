import { useEffect, useState } from "react";
import { toast, Toaster } from "sonner";
import { AdminGate } from "./components/AdminGate";
import { Button } from "./components/Button";
import { TopBar } from "./components/TopBar";
import { CandidatesPage } from "./pages/CandidatesPage";
import { ExportPage } from "./pages/ExportPage";
import { JudgesPage } from "./pages/JudgesPage";
import { ReleasesPage } from "./pages/ReleasesPage";
import { RoundsPage } from "./pages/RoundsPage";
import { ScoringPage } from "./pages/ScoringPage";
import { EVENT_TITLE, TAB_STORAGE_KEY } from "./utils/constants";
import { SLOW_EVENT, UNAUTHORISED_EVENT } from "./utils/events";
import { clearToken, getToken } from "./utils/token";
import { useAdminToken } from "./utils/useAdminToken";

const TABS = [
  { id: "candidates", label: "Candidates" },
  { id: "scoring", label: "Scoring" },
  { id: "rounds", label: "Title & CoC" },
  { id: "releases", label: "Result Releases" },
  { id: "judges", label: "Judges" },
  { id: "export", label: "Export" },
] as const;

type TabId = (typeof TABS)[number]["id"];

function isTab(value: string | null): value is TabId {
  return TABS.some((tab) => tab.id === value);
}

export default function App() {
  const token = useAdminToken();
  const [tab, setTab] = useState<TabId>(() => {
    const stored = sessionStorage.getItem(TAB_STORAGE_KEY);
    return isTab(stored) ? stored : "candidates";
  });
  const [deniedFor, setDeniedFor] = useState<string | null>(null);
  const unauthorised = deniedFor !== null && deniedFor === token;

  useEffect(() => {
    document.title = `${EVENT_TITLE} — Admin Panel`;
  }, []);

  useEffect(() => {
    const onDenied = () => setDeniedFor(getToken());
    const onSlow = () => {
      toast("The server is taking a while. It may be waking up.", {
        id: "server-slow",
        duration: 6000,
      });
    };
    window.addEventListener(UNAUTHORISED_EVENT, onDenied);
    window.addEventListener(SLOW_EVENT, onSlow);
    return () => {
      window.removeEventListener(UNAUTHORISED_EVENT, onDenied);
      window.removeEventListener(SLOW_EVENT, onSlow);
    };
  }, []);

  function selectTab(next: TabId) {
    setTab(next);
    sessionStorage.setItem(TAB_STORAGE_KEY, next);
  }

  return (
    <>
      <Toaster position="bottom-right" richColors closeButton offset={16} />
      {token ? (
        <div className="min-h-screen">
          <TopBar />
          {unauthorised ? (
            <div className="no-print border-b border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
              <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
                <p>Admin not authorised. The token was rejected.</p>
                <div className="flex gap-2">
                  <Button size="sm" variant="dangerSolid" onClick={clearToken}>
                    Change token
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => setDeniedFor(null)}>
                    Dismiss
                  </Button>
                </div>
              </div>
            </div>
          ) : null}
          <nav className="no-print sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
            <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-2">
              {TABS.map((item) => {
                const active = item.id === tab;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? "page" : undefined}
                    onClick={() => selectTab(item.id)}
                    className={`shrink-0 border-b-2 px-3 py-3 text-sm font-semibold ${
                      active
                        ? "border-orange-800 text-stone-950"
                        : "border-transparent text-stone-500 hover:text-stone-800"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </nav>
          <main className="mx-auto max-w-6xl px-4 py-6">
            {tab === "candidates" ? <CandidatesPage /> : null}
            {tab === "scoring" ? <ScoringPage /> : null}
            {tab === "rounds" ? <RoundsPage /> : null}
            {tab === "releases" ? <ReleasesPage /> : null}
            {tab === "judges" ? <JudgesPage /> : null}
            {tab === "export" ? <ExportPage /> : null}
          </main>
        </div>
      ) : (
        <AdminGate />
      )}
    </>
  );
}
