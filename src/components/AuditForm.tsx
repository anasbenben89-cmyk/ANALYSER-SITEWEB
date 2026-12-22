import type { FormEvent } from "react";
import { AlertCircle, ArrowRight, Globe, Loader2 } from "lucide-react";

interface AuditFormProps {
  url: string;
  onUrlChange: (value: string) => void;
  onSubmit: (e: FormEvent) => void;
  loading: boolean;
  validationError: string | null;
}

const QUICK_URLS = [
  "https://example.com",
  "https://www.iana.org",
  "https://www.w3.org",
];

export function AuditForm({
  url,
  onUrlChange,
  onSubmit,
  loading,
  validationError,
}: AuditFormProps) {
  return (
    <form onSubmit={onSubmit} noValidate className="w-full">
      <label
        htmlFor="audit-url-input"
        className="mb-2 block text-sm font-medium text-slate-800"
      >
        Public website URL
      </label>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-stretch">
        <div className="relative flex-1">
          <Globe
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="audit-url-input"
            name="url"
            type="url"
            inputMode="url"
            autoComplete="url"
            value={url}
            onChange={(e) => onUrlChange(e.target.value)}
            placeholder="https://example.com"
            disabled={loading}
            aria-invalid={validationError ? "true" : "false"}
            aria-describedby={validationError ? "url-validation-error" : "url-helper-hint"}
            className={`h-11 w-full rounded-lg border bg-white pl-10 pr-4 font-mono text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
              validationError
                ? "border-red-400 focus:border-red-600 focus:ring-red-600/20"
                : "border-slate-300 focus:border-blue-700 focus:ring-blue-600/20"
            }`}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-blue-700/70 whitespace-nowrap shrink-0"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Analyzing...</span>
            </>
          ) : (
            <>
              <span>Analyze Website</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </div>

      {validationError ? (
        <p
          id="url-validation-error"
          role="alert"
          className="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-700"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{validationError}</span>
        </p>
      ) : (
        <div
          id="url-helper-hint"
          className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500"
        >
          <span>Try:</span>
          {QUICK_URLS.map((example) => (
            <button
              key={example}
              type="button"
              disabled={loading}
              onClick={() => onUrlChange(example)}
              className="font-mono text-xs text-slate-700 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-blue-700 hover:decoration-blue-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {example.replace(/^https?:\/\/(www\.)?/, "")}
            </button>
          ))}
        </div>
      )}
    </form>
  );
}
