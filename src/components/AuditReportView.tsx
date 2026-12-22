import { useMemo, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  RefreshCw,
  Search,
} from "lucide-react";
import type { AuditRecord, AuditSectionFilter } from "../types/audit";
import {
  extractHostname,
  filterAuditItems,
  formatAuditAsMarkdown,
  formatAuditDate,
  sanitizeExternalUrl,
} from "../utils/auditLogic";

interface AuditReportViewProps {
  record: AuditRecord;
  onReanalyze: (url: string) => void;
  loading: boolean;
}

const SECTION_TABS: Array<{ id: AuditSectionFilter; label: string }> = [
  { id: "all", label: "All sections" },
  { id: "seo", label: "SEO findings" },
  { id: "ux", label: "UX & conversion" },
  { id: "recommendations", label: "Recommendations" },
];

export function AuditReportView({
  record,
  onReanalyze,
  loading,
}: AuditReportViewProps) {
  const { report, analyzedAt, sources, isSample } = record;
  const [sectionFilter, setSectionFilter] =
    useState<AuditSectionFilter>("all");
  const [keywordQuery, setKeywordQuery] = useState("");
  const [copied, setCopied] = useState(false);

  const safeReportUrl = sanitizeExternalUrl(report.url);
  const hostname = extractHostname(report.url);

  const filteredSeo = useMemo(
    () => filterAuditItems(report.seoFindings, keywordQuery),
    [report.seoFindings, keywordQuery]
  );
  const filteredUx = useMemo(
    () => filterAuditItems(report.uxAndConversionIssues, keywordQuery),
    [report.uxAndConversionIssues, keywordQuery]
  );
  const filteredRecs = useMemo(
    () => filterAuditItems(report.topRecommendations, keywordQuery),
    [report.topRecommendations, keywordQuery]
  );

  async function handleCopyMarkdown() {
    const markdown = formatAuditAsMarkdown(record);
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = markdown;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(record, null, 2)], {
      type: "application/json",
    });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `audit-${hostname.replace(/[^a-z0-9.-]/gi, "-")}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(objectUrl);
  }

  const showSeo = sectionFilter === "all" || sectionFilter === "seo";
  const showUx = sectionFilter === "all" || sectionFilter === "ux";
  const showRecs =
    sectionFilter === "all" || sectionFilter === "recommendations";

  const visibleCount =
    (showSeo ? filteredSeo.length : 0) +
    (showUx ? filteredUx.length : 0) +
    (showRecs ? filteredRecs.length : 0);

  return (
    <article className="rounded-lg border border-slate-200 bg-white">
      {/* Report Header */}
      <header className="flex flex-col gap-3.5 border-b border-slate-200 px-5 py-4 sm:px-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              {hostname}
            </h2>
            {isSample && (
              <span className="text-xs font-medium text-amber-700">
                Sample preview
              </span>
            )}
          </div>

          <div className="mt-1">
            {safeReportUrl ? (
              <a
                href={safeReportUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex max-w-full items-center gap-1 font-mono text-xs text-slate-600 transition-colors hover:text-blue-700"
              >
                <span className="truncate">{report.url}</span>
                <ExternalLink
                  className="h-3 w-3 shrink-0"
                  aria-hidden="true"
                />
              </a>
            ) : (
              <span className="font-mono text-xs text-slate-600">
                {report.url}
              </span>
            )}
          </div>

          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 tabular-nums">
            <span className="whitespace-nowrap">
              {formatAuditDate(analyzedAt)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">
              {report.seoFindings.length} SEO
            </span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">
              {report.uxAndConversionIssues.length} UX
            </span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">
              {report.topRecommendations.length} actions
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 sm:flex-nowrap">
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 sm:px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                <span className="text-emerald-700">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                <span className="sm:hidden">Copy</span>
                <span className="hidden sm:inline">Copy Markdown</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 sm:px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span className="sm:hidden">JSON</span>
            <span className="hidden sm:inline">Export JSON</span>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => onReanalyze(report.url)}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 sm:px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span className="sm:hidden">{isSample ? "Run live" : "Re-run"}</span>
            <span className="hidden sm:inline">
              {isSample ? "Run live audit" : "Re-analyze"}
            </span>
          </button>
        </div>
      </header>

      {/* Executive Strategy Overview */}
      <section
        aria-label="Executive overview"
        className="border-b border-slate-200 px-5 py-5 sm:px-6"
      >
        <div className="max-w-3xl">
          <h3 className="text-xs font-semibold tracking-wide text-slate-500">
            Executive summary
          </h3>
          <p className="mt-1.5 text-[15px] leading-relaxed text-slate-800">
            {report.summary}
          </p>
        </div>

        <div className="mt-5 grid gap-5 border-t border-slate-100 pt-5 md:grid-cols-2 md:gap-8">
          <div>
            <h3 className="text-xs font-semibold tracking-wide text-slate-500">
              Value proposition
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
              {report.valueProposition}
            </p>
          </div>
          <div className="md:border-l md:border-slate-100 md:pl-8">
            <h3 className="text-xs font-semibold tracking-wide text-slate-500">
              Target audience
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
              {report.targetAudience}
            </p>
          </div>
        </div>
      </section>

      {/* Interactive Filter Toolbar */}
      <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50/70 px-5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div
          role="tablist"
          aria-label="Filter report sections"
          className="flex flex-wrap items-center gap-1"
        >
          {SECTION_TABS.map((tab) => {
            const active = sectionFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSectionFilter(tab.id)}
                className={`h-8 rounded-md px-2.5 sm:px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0 ${
                  active
                    ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-52">
          <label htmlFor="findings-search" className="sr-only">
            Filter findings by keyword
          </label>
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="findings-search"
            type="search"
            value={keywordQuery}
            onChange={(e) => setKeywordQuery(e.target.value)}
            placeholder="Filter findings..."
            className="h-8 w-full rounded-md border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </div>
      </div>

      {/* Findings Sections */}
      <div className="divide-y divide-slate-200 px-5 sm:px-6">
        {visibleCount === 0 && (
          <div className="py-10 text-center">
            <p className="text-sm text-slate-600">
              No findings match &ldquo;{keywordQuery.trim()}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => setKeywordQuery("")}
              className="mt-2 text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline"
            >
              Clear keyword filter
            </button>
          </div>
        )}

        {showSeo && filteredSeo.length > 0 && (
          <FindingSection
            title="SEO findings"
            subtitle="Observable title, heading, metadata, and link signals"
            items={filteredSeo}
          />
        )}

        {showUx && filteredUx.length > 0 && (
          <FindingSection
            title="UX & conversion issues"
            subtitle="Hierarchy, clarity, trust, and action friction observed on the page"
            items={filteredUx}
          />
        )}

        {showRecs && filteredRecs.length > 0 && (
          <FindingSection
            title="Top recommendations"
            subtitle="Prioritized next steps grounded directly in the audit findings"
            items={filteredRecs}
          />
        )}
      </div>

      {/* Grounded Sources */}
      {sources.length > 0 && (
        <footer className="border-t border-slate-200 bg-slate-50/50 px-5 py-4 sm:px-6">
          <h3 className="text-xs font-semibold text-slate-500">
            Retrieved page context
          </h3>
          <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-xs">
            {sources.map((source) => {
              const safe = sanitizeExternalUrl(source.url);
              if (!safe) return null;
              return (
                <li key={safe}>
                  <a
                    href={safe}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-slate-600 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-blue-700"
                  >
                    <span>{source.title || extractHostname(safe)}</span>
                    <ExternalLink
                      className="h-3 w-3 text-slate-400"
                      aria-hidden="true"
                    />
                  </a>
                </li>
              );
            })}
          </ul>
        </footer>
      )}
    </article>
  );
}

interface FindingSectionProps {
  title: string;
  subtitle: string;
  items: string[];
}

function FindingSection({ title, subtitle, items }: FindingSectionProps) {
  return (
    <section className="py-5">
      <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
        </div>
        <span className="font-mono text-xs tabular-nums text-slate-500">
          {items.length} {items.length === 1 ? "item" : "items"}
        </span>
      </div>

      <ol className="mt-4 divide-y divide-slate-100">
        {items.map((item, idx) => (
          <li key={`${idx}-${item.slice(0, 24)}`} className="flex gap-4 py-3">
            <span className="w-6 shrink-0 pt-0.5 font-mono text-xs tabular-nums text-slate-400">
              {String(idx + 1).padStart(2, "0")}
            </span>
            <p className="max-w-3xl text-sm leading-relaxed text-slate-700">
              {item}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
