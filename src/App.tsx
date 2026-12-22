import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, History, Plus, RefreshCw } from "lucide-react";
import { AuditForm } from "./components/AuditForm";
import { AuditReportView } from "./components/AuditReportView";
import { HistorySidebar } from "./components/HistorySidebar";
import { ReportSkeleton } from "./components/ReportSkeleton";
import { SAMPLE_AUDIT_RECORD } from "./data/sampleAudit";
import type { AnalyzeApiResponse, AuditRecord } from "./types/audit";
import { validateAndNormalizeUrl } from "./utils/auditLogic";
import {
  loadAuditHistory,
  saveAuditHistory,
  upsertAuditRecord,
} from "./utils/storage";

const AUDIT_CRITERIA = [
  {
    index: "01",
    title: "Messaging & clarity",
    description:
      "Evaluates the value proposition, primary headline intent, and target audience alignment from live copy.",
  },
  {
    index: "02",
    title: "On-page SEO signals",
    description:
      "Inspects observable title wording, heading structure, link anchor labels, and content completeness.",
  },
  {
    index: "03",
    title: "UX & conversion friction",
    description:
      "Identifies hierarchy bottlenecks, vague calls to action, and missing trust or next-step cues.",
  },
  {
    index: "04",
    title: "Prioritized next steps",
    description:
      "Delivers concrete, ordered recommendations tied strictly to the retrieved page with no invented scores.",
  },
];

export default function App() {
  const [urlInput, setUrlInput] = useState("https://example.com");
  const [history, setHistory] = useState<AuditRecord[]>(() =>
    loadAuditHistory()
  );
  const [activeRecord, setActiveRecord] = useState<AuditRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [pendingUrl, setPendingUrl] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    saveAuditHistory(history);
  }, [history]);

  async function runAudit(rawUrl: string) {
    const check = validateAndNormalizeUrl(rawUrl);
    if (!check.valid || !check.normalizedUrl) {
      setValidationError(check.error ?? "Enter a valid public website URL.");
      return;
    }

    const normalizedUrl = check.normalizedUrl;
    setUrlInput(normalizedUrl);
    setValidationError(null);
    setApiError(null);
    setPendingUrl(normalizedUrl);
    setLoading(true);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: normalizedUrl }),
      });

      const payload = (await response.json().catch(() => ({}))) as Partial<
        AnalyzeApiResponse & { error?: string }
      >;

      if (!response.ok || !payload.report) {
        throw new Error(
          payload.error ||
            "Unable to complete the website audit. Please try again."
        );
      }

      const record: AuditRecord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        report: payload.report,
        analyzedAt: payload.analyzedAt || new Date().toISOString(),
        sources: Array.isArray(payload.sources) ? payload.sources : [],
      };

      setActiveRecord(record);
      setHistory((prev) => upsertAuditRecord(prev, record));
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : "Unable to complete the website audit right now."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    void runAudit(urlInput);
  }

  function handleNewAudit() {
    setActiveRecord(null);
    setApiError(null);
    setValidationError(null);
    setUrlInput("https://example.com");
  }

  function handleDeleteRecord(id: string) {
    setHistory((prev) => prev.filter((item) => item.id !== id));
    if (activeRecord?.id === id) {
      setActiveRecord(null);
    }
  }

  function handleClearHistory() {
    setHistory([]);
    if (activeRecord && !activeRecord.isSample) {
      setActiveRecord(null);
    }
  }

  function handleViewSample() {
    setValidationError(null);
    setApiError(null);
    setActiveRecord(SAMPLE_AUDIT_RECORD);
    setUrlInput(SAMPLE_AUDIT_RECORD.report.url);
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-8 border-b border-slate-200 bg-white px-4 sm:px-6">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleNewAudit();
          }}
          className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          Clearpage
        </a>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open recent audits"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 lg:hidden whitespace-nowrap shrink-0"
          >
            <History className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            <span>History</span>
            {history.length > 0 && (
              <span className="font-mono tabular-nums text-slate-500">
                ({history.length})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={handleNewAudit}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-slate-900 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New audit</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Desktop History Sidebar */}
        <div className="hidden lg:flex lg:shrink-0">
          <HistorySidebar
            records={history}
            activeRecordId={activeRecord?.id ?? null}
            onSelect={(rec) => {
              setApiError(null);
              setValidationError(null);
              setActiveRecord(rec);
              setUrlInput(rec.report.url);
            }}
            onDelete={handleDeleteRecord}
            onClearAll={handleClearHistory}
          />
        </div>

        {/* Mobile History Drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-900/40"
              onClick={() => setDrawerOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 flex h-full w-full max-w-xs">
              <HistorySidebar
                records={history}
                activeRecordId={activeRecord?.id ?? null}
                onSelect={(rec) => {
                  setApiError(null);
                  setValidationError(null);
                  setActiveRecord(rec);
                  setUrlInput(rec.report.url);
                }}
                onDelete={handleDeleteRecord}
                onClearAll={handleClearHistory}
                onCloseMobile={() => setDrawerOpen(false)}
                isMobileDrawer
              />
            </div>
          </div>
        )}

        {/* Main Workspace */}
        <main
          id="top"
          className="flex-1 overflow-y-auto px-4 py-5 sm:px-8 sm:py-6 lg:px-10"
        >
          <div className="mx-auto max-w-4xl space-y-5">
            {/* Heading & Input Panel */}
            <section className="rounded-lg border border-slate-200 bg-white p-5 sm:p-6">
              <div className="max-w-2xl">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance]">
                  Website Analyzer
                </h1>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">
                  Submit any public URL to audit clarity, on-page SEO, UX
                  friction, and conversion priorities directly from live page
                  content.
                </p>
              </div>

              <div className="mt-4">
                <AuditForm
                  url={urlInput}
                  onUrlChange={(value) => {
                    setUrlInput(value);
                    if (validationError) setValidationError(null);
                  }}
                  onSubmit={handleFormSubmit}
                  loading={loading}
                  validationError={validationError}
                />
              </div>
            </section>

            {/* Error Banner */}
            {apiError && !loading && (
              <div
                role="alert"
                className="flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-red-700"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-semibold text-red-900">
                      Audit could not be completed
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-red-800">
                      {apiError}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void runAudit(urlInput)}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-red-300 bg-white px-3.5 text-xs font-medium text-red-800 transition-colors hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Retry</span>
                </button>
              </div>
            )}

            {/* Loading State */}
            {loading && <ReportSkeleton targetUrl={pendingUrl || urlInput} />}

            {/* Report View */}
            {!loading && activeRecord && (
              <AuditReportView
                record={activeRecord}
                onReanalyze={(target) => void runAudit(target)}
                loading={loading}
              />
            )}

            {/* Empty / Scope Overview State */}
            {!loading && !activeRecord && (
              <section className="rounded-lg border border-slate-200 bg-white px-6 py-7">
                <div className="flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      What every audit covers
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Every finding is grounded in the retrieved page with no
                      fabricated metrics.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleViewSample}
                    className="inline-flex h-9 items-center justify-center rounded-md border border-slate-200 bg-slate-50 px-3.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0"
                  >
                    Preview sample report
                  </button>
                </div>

                <dl className="mt-5 grid gap-x-8 gap-y-6 sm:grid-cols-2">
                  {AUDIT_CRITERIA.map((item) => (
                    <div key={item.index} className="flex gap-3.5">
                      <dt className="font-mono text-xs font-medium tabular-nums text-slate-400 pt-0.5">
                        {item.index}
                      </dt>
                      <dd>
                        <h3 className="text-sm font-semibold text-slate-900">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                          {item.description}
                        </p>
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
