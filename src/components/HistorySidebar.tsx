import { useMemo, useState } from "react";
import { Clock, Search, Trash2, X } from "lucide-react";
import type { AuditRecord } from "../types/audit";
import { extractHostname, formatAuditDate } from "../utils/auditLogic";

interface HistorySidebarProps {
  records: AuditRecord[];
  activeRecordId: string | null;
  onSelect: (record: AuditRecord) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onCloseMobile?: () => void;
  isMobileDrawer?: boolean;
}

export function HistorySidebar({
  records,
  activeRecordId,
  onSelect,
  onDelete,
  onClearAll,
  onCloseMobile,
  isMobileDrawer = false,
}: HistorySidebarProps) {
  const [query, setQuery] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (item) =>
        item.report.url.toLowerCase().includes(q) ||
        extractHostname(item.report.url).toLowerCase().includes(q)
    );
  }, [records, query]);

  return (
    <aside
      aria-label="Recent audits"
      className={`flex h-full flex-col bg-white ${
        isMobileDrawer
          ? "w-full max-w-xs border-r border-slate-200 shadow-xl"
          : "w-[268px] shrink-0 border-r border-slate-200"
      }`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3.5">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-slate-400" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-slate-900">
            Recent audits
          </h2>
          {records.length > 0 && (
            <span className="font-mono text-xs tabular-nums text-slate-500">
              {records.length}
            </span>
          )}
        </div>
        {isMobileDrawer && onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close audit history"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {records.length > 0 && (
        <div className="border-b border-slate-100 px-3 py-2.5">
          <div className="relative">
            <label htmlFor="history-search" className="sr-only">
              Filter saved audits
            </label>
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="history-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter domains..."
              className="h-9 w-full rounded-md border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-2 py-2">
        {records.length === 0 ? (
          <div className="px-3 py-8 text-center">
            <p className="text-xs font-medium text-slate-700">
              No saved audits yet
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Completed website audits are saved locally in this browser for
              quick comparison.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-3 py-8 text-center">
            <p className="text-xs text-slate-500">
              No domains match &ldquo;{query.trim()}&rdquo;.
            </p>
          </div>
        ) : (
          <ul className="space-y-0.5" role="list">
            {filtered.map((item) => {
              const host = extractHostname(item.report.url);
              const isActive = item.id === activeRecordId;
              const findingsCount =
                item.report.seoFindings.length +
                item.report.uxAndConversionIssues.length;

              return (
                <li key={item.id} className="group relative flex items-center">
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(item);
                      if (onCloseMobile) onCloseMobile();
                    }}
                    className={`flex min-h-[44px] w-full flex-col items-start rounded-md px-2.5 py-2 pr-9 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      isActive
                        ? "bg-blue-50 text-blue-950"
                        : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <span className="w-full truncate text-sm font-medium">
                      {host}
                    </span>
                    <span className="mt-0.5 flex w-full items-center gap-1.5 truncate text-[11px] text-slate-500 tabular-nums">
                      <span>{formatAuditDate(item.analyzedAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {item.isSample
                          ? "Sample"
                          : `${findingsCount} notes`}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(item.id);
                    }}
                    aria-label={`Delete audit for ${host}`}
                    className="absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded text-slate-400 opacity-100 transition-colors hover:bg-red-50 hover:text-red-700 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {records.length > 0 && (
        <div className="border-t border-slate-200 px-3 py-2.5">
          {confirmClear ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-slate-600">Clear history?</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap shrink-0"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="rounded bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-red-700 whitespace-nowrap shrink-0"
                >
                  Clear all
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="flex h-9 w-full items-center justify-center rounded-md text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap"
            >
              Clear saved history
            </button>
          )}
        </div>
      )}
    </aside>
  );
}
