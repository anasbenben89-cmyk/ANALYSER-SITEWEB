import type { AuditRecord } from "../types/audit";

export const SAMPLE_AUDIT_RECORD: AuditRecord = {
  id: "sample-example-com",
  analyzedAt: "2026-12-22T15:30:00.000Z",
  isSample: true,
  sources: [
    {
      url: "https://example.com/",
      title: "Example Domain",
    },
  ],
  report: {
    url: "https://example.com/",
    summary:
      "Example Domain serves a minimal, single-paragraph static page reserved strictly for documentation and testing examples. It loads immediately with clean markup, though it intentionally omits product navigation, structured metadata, and user onboarding cues.",
    valueProposition:
      "Provides a stable, universally recognized domain name that authors and developers can cite safely in documentation without requesting prior permission.",
    targetAudience:
      "Technical writers, software engineers, educators, and standards authors who need a neutral placeholder URL for examples.",
    seoFindings: [
      "The HTML <title> accurately names the page ('Example Domain'), keeping search snippets unambiguous.",
      "The primary heading matches the page intent clearly using a single top-level H1 element.",
      "No meta description is declared, leaving search engines to auto-generate snippets from the body sentence.",
      "Canonical URL, Open Graph tags, and structured data markup are absent, reducing rich preview consistency when shared.",
    ],
    uxAndConversionIssues: [
      "The sole outbound link ('More information...') uses vague anchor text that does not tell readers they are navigating to IANA documentation.",
      "The page lacks a visual cue distinguishing informational copy from the actionable link beyond standard browser color styling.",
      "There is no guidance or quick-copy helper for developers referencing the domain in tutorials or RFCs.",
    ],
    topRecommendations: [
      "Replace the generic 'More information...' link text with descriptive copy such as 'Read IANA example domain documentation'.",
      "Add a concise meta description summarizing that the domain is reserved for documentation use.",
      "Define explicit Open Graph title and description tags so links render consistently across chat and social tools.",
      "Ensure the outbound link has strong contrast and a clear hover and keyboard focus indicator.",
    ],
  },
};
