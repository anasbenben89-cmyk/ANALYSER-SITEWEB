import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";
import {
  parseWebsiteAudit,
  sanitizeExternalUrl,
  validateAndNormalizeUrl,
} from "./src/utils/auditLogic";
import type { AuditSource } from "./src/types/audit";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = "gemini-helium";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const AUDIT_SCHEMA = {
  type: "object",
  properties: {
    url: { type: "string", description: "The audited public URL." },
    summary: {
      type: "string",
      description:
        "A concise executive summary grounded strictly in the retrieved page content.",
    },
    valueProposition: {
      type: "string",
      description:
        "What the website offers and how clearly it communicates its primary benefit.",
    },
    targetAudience: {
      type: "string",
      description:
        "Who the page is written for based on visible copy, navigation, and calls to action.",
    },
    seoFindings: {
      type: "array",
      items: { type: "string" },
      description:
        "Specific, observable on-page SEO findings (title, headings, copy depth, clarity, internal link labels, meta cues).",
    },
    uxAndConversionIssues: {
      type: "array",
      items: { type: "string" },
      description:
        "Observable usability, hierarchy, trust, and conversion friction points found on the page.",
    },
    topRecommendations: {
      type: "array",
      items: { type: "string" },
      description:
        "Prioritized, actionable improvements tied directly to the findings above.",
    },
  },
  required: [
    "url",
    "summary",
    "valueProposition",
    "targetAudience",
    "seoFindings",
    "uxAndConversionIssues",
    "topRecommendations",
  ],
};

function getHttpStatus(error: unknown): number | undefined {
  if (!error || typeof error !== "object") return undefined;
  const err = error as Record<string, unknown>;
  if (typeof err.status === "number") return err.status;
  if (typeof err.statusCode === "number") return err.statusCode;
  return undefined;
}

function isTransientError(error: unknown): boolean {
  const status = getHttpStatus(error);
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

async function runAuditWithRetry(normalizedUrl: string) {
  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await ai.interactions.create({
        model: MODEL_NAME,
        input: `Audit this public website thoroughly for clarity, SEO, UX, and conversion: ${normalizedUrl}`,
        system_instruction:
          "You are a senior web strategist. Ground your audit strictly in the actual page content retrieved via URL context. Do not invent traffic numbers, Core Web Vitals, bounce rates, or scores you cannot directly observe. Be specific, direct, and actionable. Provide 3 to 6 concise items in each findings array.",
        tools: [{ type: "url_context" }],
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: AUDIT_SCHEMA,
        },
      });
    } catch (error) {
      lastError = error;
      if (attempt < maxAttempts && isTransientError(error)) {
        await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
        continue;
      }
      throw error;
    }
  }

  throw lastError;
}

function extractSources(steps: unknown): AuditSource[] {
  if (!Array.isArray(steps)) return [];
  const seen = new Set<string>();
  const sources: AuditSource[] = [];

  for (const step of steps) {
    if (!step || typeof step !== "object") continue;
    const s = step as Record<string, unknown>;
    if (s.type !== "model_output" || !Array.isArray(s.content)) continue;

    for (const block of s.content) {
      if (!block || typeof block !== "object") continue;
      const b = block as Record<string, unknown>;
      if (b.type !== "text" || !Array.isArray(b.annotations)) continue;

      for (const ann of b.annotations) {
        if (!ann || typeof ann !== "object") continue;
        const a = ann as Record<string, unknown>;
        if (a.type === "url_citation" && typeof a.url === "string") {
          const safe = sanitizeExternalUrl(a.url);
          if (safe && !seen.has(safe)) {
            seen.add(safe);
            sources.push({
              url: safe,
              title: typeof a.title === "string" ? a.title.trim() : undefined,
            });
          }
        }
      }
    }
  }

  return sources;
}

function toUserFacingError(error: unknown): { status: number; message: string } {
  const status = getHttpStatus(error);
  const rawMessage = error instanceof Error ? error.message : String(error ?? "");
  const lower = rawMessage.toLowerCase();

  if (
    status === 403 ||
    lower.includes("permission_denied") ||
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid")
  ) {
    return {
      status: 502,
      message:
        "Unable to connect to the analysis service. Please verify your API key in Settings > Secrets.",
    };
  }

  if (status === 429 || lower.includes("resource_exhausted") || lower.includes("quota")) {
    return {
      status: 429,
      message:
        "The analysis service is currently rate-limited. Wait a moment and try again, or check quota in Settings > Secrets.",
    };
  }

  if (status === 404 || lower.includes("not_found")) {
    return {
      status: 502,
      message:
        "The requested analysis model is temporarily unavailable. Please try again shortly.",
    };
  }

  if (
    rawMessage.includes("empty report") ||
    rawMessage.includes("unreadable report") ||
    rawMessage.includes("invalid report") ||
    rawMessage.includes("missing required strategy sections") ||
    rawMessage.includes("did not include any findings")
  ) {
    return {
      status: 502,
      message:
        "The site could not be parsed into a complete audit report. Confirm the URL is publicly reachable and try again.",
    };
  }

  return {
    status: 502,
    message:
      "We couldn't complete the website audit right now. Make sure the URL is publicly accessible and try again.",
  };
}

async function startServer() {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "32kb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/analyze", async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          "Website analysis is not configured yet. Add GEMINI_API_KEY in Settings > Secrets and retry.",
      });
      return;
    }

    const rawUrl = typeof req.body?.url === "string" ? req.body.url : "";
    const validation = validateAndNormalizeUrl(rawUrl);
    if (!validation.valid || !validation.normalizedUrl) {
      res.status(400).json({
        error: validation.error ?? "Enter a valid public website URL.",
      });
      return;
    }

    try {
      const interaction = await runAuditWithRetry(validation.normalizedUrl);
      const outputText = interaction.output_text;

      if (!outputText) {
        res.status(502).json({
          error:
            "The analysis service returned an empty response. Ensure the target page is publicly accessible and try again.",
        });
        return;
      }

      const report = parseWebsiteAudit(outputText, validation.normalizedUrl);
      const sources = extractSources(interaction.steps);

      res.json({
        report,
        analyzedAt: new Date().toISOString(),
        sources,
      });
    } catch (error) {
      console.error("Audit API error:", error instanceof Error ? error.message : error);
      const mapped = toUserFacingError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  const isProduction = process.env.NODE_ENV === "production";
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Clearpage server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
