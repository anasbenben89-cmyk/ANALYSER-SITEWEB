export function ReportSkeleton({ targetUrl }: { targetUrl: string }) {
  return (
    <section
      aria-busy="true"
      aria-live="polite"
      className="rounded-lg border border-slate-200 bg-white"
    >
      <div className="border-b border-slate-200 px-6 py-5">
        <p className="text-xs font-medium text-blue-700">
          Retrieving page content and auditing structure
        </p>
        <p className="mt-1 truncate font-mono text-sm text-slate-600">
          {targetUrl}
        </p>
      </div>

      <div className="animate-audit-pulse space-y-8 p-6">
        <div className="space-y-2.5">
          <div className="h-3.5 w-32 rounded bg-slate-200" />
          <div className="h-4 w-full max-w-3xl rounded bg-slate-100" />
          <div className="h-4 w-5/6 max-w-2xl rounded bg-slate-100" />
        </div>

        <div className="grid gap-6 border-t border-slate-100 pt-6 md:grid-cols-2">
          <div className="space-y-2">
            <div className="h-3.5 w-28 rounded bg-slate-200" />
            <div className="h-4 w-full rounded bg-slate-100" />
            <div className="h-4 w-4/5 rounded bg-slate-100" />
          </div>
          <div className="space-y-2">
            <div className="h-3.5 w-28 rounded bg-slate-200" />
            <div className="h-4 w-full rounded bg-slate-100" />
            <div className="h-4 w-3/4 rounded bg-slate-100" />
          </div>
        </div>

        <div className="space-y-3 border-t border-slate-100 pt-6">
          <div className="h-4 w-36 rounded bg-slate-200" />
          {[0, 1, 2].map((row) => (
            <div
              key={row}
              className="flex items-start gap-4 border-b border-slate-100 pb-3 last:border-b-0"
            >
              <div className="h-4 w-6 shrink-0 rounded bg-slate-100" />
              <div className="h-4 flex-1 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
