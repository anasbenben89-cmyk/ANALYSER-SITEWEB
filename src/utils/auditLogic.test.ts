import test from "node:test";
import assert from "node:assert/strict";
import {
  extractHostname,
  filterAuditItems,
  formatAuditAsMarkdown,
  parseWebsiteAudit,
  sanitizeExternalUrl,
  validateAndNormalizeUrl,
} from "./auditLogic";

test("validateAndNormalizeUrl accepts valid https and schemeless URLs", () => {
  const withScheme = validateAndNormalizeUrl("https://example.com/pricing");
  assert.equal(withScheme.valid, true);
  assert.equal(withScheme.normalizedUrl, "https://example.com/pricing");

  const withoutScheme = validateAndNormalizeUrl("  example.org  ");
  assert.equal(withoutScheme.valid, true);
  assert.equal(withoutScheme.normalizedUrl, "https://example.org/");
});

test("validateAndNormalizeUrl rejects empty, non-http, credentialed, and private URLs", () => {
  assert.equal(validateAndNormalizeUrl("   ").valid, false);
  assert.equal(validateAndNormalizeUrl("ftp://example.com").valid, false);
  assert.equal(validateAndNormalizeUrl("javascript:alert(1)").valid, false);
  assert.equal(validateAndNormalizeUrl("https://user:pass@example.com").valid, false);
  assert.equal(validateAndNormalizeUrl("http://localhost:3000").valid, false);
  assert.equal(validateAndNormalizeUrl("http://127.0.0.1").valid, false);
  assert.equal(validateAndNormalizeUrl("http://169.254.169.254/latest").valid, false);
  assert.equal(validateAndNormalizeUrl("http://192.168.1.1").valid, false);
  assert.equal(validateAndNormalizeUrl("http://10.0.0.5").valid, false);
  assert.equal(validateAndNormalizeUrl("http://172.16.0.1").valid, false);
  assert.equal(validateAndNormalizeUrl("http://intranet").valid, false);
});

test("parseWebsiteAudit parses valid and code-fenced JSON responses", () => {
  const payload = JSON.stringify({
    url: "https://example.com/",
    summary: "A concise placeholder domain.",
    valueProposition: "Illustrates documentation examples safely.",
    targetAudience: "Developers and technical writers.",
    seoFindings: ["  Clear page title.  ", ""],
    uxAndConversionIssues: ["No primary navigation link hierarchy."],
    topRecommendations: ["Add descriptive meta tags."],
  });

  const parsed = parseWebsiteAudit("```json\n" + payload + "\n```", "https://fallback.test/");
  assert.equal(parsed.url, "https://example.com/");
  assert.deepEqual(parsed.seoFindings, ["Clear page title."]);
  assert.equal(parsed.uxAndConversionIssues.length, 1);
  assert.equal(parsed.topRecommendations.length, 1);
});

test("parseWebsiteAudit falls back to normalized URL if model returns unsafe scheme", () => {
  const payload = JSON.stringify({
    url: "javascript:alert(1)",
    summary: "Summary text.",
    valueProposition: "Value text.",
    targetAudience: "Audience text.",
    seoFindings: ["One finding."],
    uxAndConversionIssues: [],
    topRecommendations: [],
  });

  const parsed = parseWebsiteAudit(payload, "https://example.com/");
  assert.equal(parsed.url, "https://example.com/");
});

test("parseWebsiteAudit throws on invalid or incomplete JSON", () => {
  assert.throws(() => parseWebsiteAudit("", "https://example.com/"));
  assert.throws(() => parseWebsiteAudit("not json", "https://example.com/"));
  assert.throws(() =>
    parseWebsiteAudit(
      JSON.stringify({ url: "https://example.com/", summary: "Only summary" }),
      "https://example.com/"
    )
  );
});

test("filterAuditItems filters case-insensitively and handles blank queries", () => {
  const items = ["Add meta description", "Improve CTA contrast", "Compress hero image"];
  assert.deepEqual(filterAuditItems(items, ""), items);
  assert.deepEqual(filterAuditItems(items, "CTA"), ["Improve CTA contrast"]);
  assert.deepEqual(filterAuditItems(items, "missing"), []);
});

test("sanitizeExternalUrl and extractHostname behave safely", () => {
  assert.equal(sanitizeExternalUrl("https://www.example.com/docs"), "https://www.example.com/docs");
  assert.equal(sanitizeExternalUrl("javascript:void(0)"), null);
  assert.equal(sanitizeExternalUrl("data:text/html,hi"), null);
  assert.equal(extractHostname("https://www.example.com/about"), "example.com");
});

test("formatAuditAsMarkdown outputs structured sections", () => {
  const md = formatAuditAsMarkdown({
    id: "1",
    analyzedAt: "2026-12-22T15:00:00.000Z",
    sources: [{ url: "https://example.com/", title: "Example Domain" }],
    report: {
      url: "https://example.com/",
      summary: "Clear summary.",
      valueProposition: "Strong value.",
      targetAudience: "Engineers.",
      seoFindings: ["Title tag present."],
      uxAndConversionIssues: ["No clear next step."],
      topRecommendations: ["Add a direct action link."],
    },
  });

  assert.match(md, /# Website Audit: example\.com/);
  assert.match(md, /## SEO Findings/);
  assert.match(md, /1\. Title tag present\./);
  assert.match(md, /\[Example Domain\]\(https:\/\/example\.com\/\)/);
});
