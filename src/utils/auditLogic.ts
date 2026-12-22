import type { AuditRecord, WebsiteAudit } from "../types/audit";

const MAX_URL_LENGTH = 2048;

export interface UrlValidationResult {
  valid: boolean;
  normalizedUrl?: string;
  error?: string;
}

function isIpv4PrivateOrReserved(hostname: string): boolean {
  const parts = hostname.split(".");
  if (parts.length !== 4) return false;
  const nums = parts.map((p) => (/^\d+$/.test(p) ? Number(p) : -1));
  if (nums.some((n) => n < 0 || n > 255)) return false;

  const [a, b] = nums;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

function isBlockedHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!lower) return true;
  if (
    lower === "localhost" ||
    lower === "0.0.0.0" ||
    lower === "::1" ||
    lower === "::" ||
    lower.endsWith(".localhost") ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal")
  ) {
    return true;
  }
  if (
    lower.startsWith("fc") ||
    lower.startsWith("fd") ||
    lower.startsWith("fe80:")
  ) {
    return true;
  }
  if (isIpv4PrivateOrReserved(lower)) return true;
  return false;
}

export function validateAndNormalizeUrl(rawInput: string): UrlValidationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { valid: false, error: "Enter a website URL to analyze." };
  }
  if (trimmed.length > MAX_URL_LENGTH) {
    return {
      valid: false,
      error: "URL is too long. Use a standard web address under 2,048 characters.",
    };
  }

  let candidate = trimmed;
  if (!/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return {
      valid: false,
      error: "Enter a valid public website URL, such as https://example.com.",
    };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return {
      valid: false,
      error: "Only http:// and https:// public website URLs are supported.",
    };
  }

  if (parsed.username || parsed.password) {
    return {
      valid: false,
      error: "URLs containing embedded credentials are not supported.",
    };
  }

  const host = parsed.hostname;
  if (!host.includes(".") || isBlockedHostname(host)) {
    return {
      valid: false,
      error: "Enter a publicly accessible domain name (private or local addresses cannot be audited).",
    };
  }

  return { valid: true, normalizedUrl: parsed.toString() };
}

export function sanitizeExternalUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function extractHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, "");
  } catch {
    return url;
  }
}

function stripJsonFences(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function parseWebsiteAudit(
  rawText: string,
  fallbackUrl: string
): WebsiteAudit {
  const cleaned = stripJsonFences(rawText);
  if (!cleaned) {
    throw new Error("The analysis service returned an empty report.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error("The analysis service returned an unreadable report format.");
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("The analysis service returned an invalid report structure.");
  }

  const record = parsed as Record<string, unknown>;

  const summary = typeof record.summary === "string" ? record.summary.trim() : "";
  const valueProposition =
    typeof record.valueProposition === "string"
      ? record.valueProposition.trim()
      : "";
  const targetAudience =
    typeof record.targetAudience === "string" ? record.targetAudience.trim() : "";

  if (!summary || !valueProposition || !targetAudience) {
    throw new Error("The audit report was missing required strategy sections.");
  }

  const candidateUrl =
    typeof record.url === "string" ? record.url.trim() : fallbackUrl;
  const safeUrl = sanitizeExternalUrl(candidateUrl) ?? fallbackUrl;

  const seoFindings = normalizeStringArray(record.seoFindings);
  const uxAndConversionIssues = normalizeStringArray(
    record.uxAndConversionIssues
  );
  const topRecommendations = normalizeStringArray(record.topRecommendations);

  if (
    seoFindings.length === 0 &&
    uxAndConversionIssues.length === 0 &&
    topRecommendations.length === 0
  ) {
    throw new Error("The audit report did not include any findings.");
  }

  return {
    url: safeUrl,
    summary,
    valueProposition,
    targetAudience,
    seoFindings,
    uxAndConversionIssues,
    topRecommendations,
  };
}

export function filterAuditItems(items: string[], query: string): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items.filter((item) => item.toLowerCase().includes(q));
}

export function formatAuditDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatAuditAsMarkdown(record: AuditRecord): string {
  const { report, analyzedAt, sources, isSample } = record;
  const lines: string[] = [
    `# Website Audit: ${extractHostname(report.url)}`,
    "",
    `- **URL:** ${report.url}`,
    `- **Analyzed:** ${formatAuditDate(analyzedAt)}${isSample ? " (Sample preview)" : ""}`,
    "",
    "## Executive Summary",
    report.summary,
    "",
    "## Value Proposition",
    report.valueProposition,
    "",
    "## Target Audience",
    report.targetAudience,
    "",
    "## SEO Findings",
    ...report.seoFindings.map((item, idx) => `${idx + 1}. ${item}`),
    "",
    "## UX & Conversion Issues",
    ...report.uxAndConversionIssues.map((item, idx) => `${idx + 1}. ${item}`),
    "",
    "## Top Recommendations",
    ...report.topRecommendations.map((item, idx) => `${idx + 1}. ${item}`),
  ];

  if (sources.length > 0) {
    lines.push("", "## Retrieved Sources");
    for (const source of sources) {
      lines.push(
        source.title ? `- [${source.title}](${source.url})` : `- ${source.url}`
      );
    }
  }

  return lines.join("\n");
}
