export interface WebsiteAudit {
  url: string;
  summary: string;
  valueProposition: string;
  targetAudience: string;
  seoFindings: string[];
  uxAndConversionIssues: string[];
  topRecommendations: string[];
}

export interface AuditSource {
  url: string;
  title?: string;
}

export interface AuditRecord {
  id: string;
  report: WebsiteAudit;
  analyzedAt: string;
  sources: AuditSource[];
  isSample?: boolean;
}

export type AuditSectionFilter =
  | "all"
  | "seo"
  | "ux"
  | "recommendations";

export interface AnalyzeApiResponse {
  report: WebsiteAudit;
  analyzedAt: string;
  sources: AuditSource[];
}
