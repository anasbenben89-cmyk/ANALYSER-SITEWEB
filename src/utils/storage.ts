import type { AuditRecord } from "../types/audit";

const STORAGE_KEY = "clearpage_audit_history_v1";
const MAX_HISTORY_ITEMS = 25;

export function loadAuditHistory(): AuditRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is AuditRecord =>
        Boolean(entry) &&
        typeof entry === "object" &&
        typeof entry.id === "string" &&
        typeof entry.analyzedAt === "string" &&
        entry.report &&
        typeof entry.report.url === "string" &&
        typeof entry.report.summary === "string"
    );
  } catch {
    return [];
  }
}

export function saveAuditHistory(records: AuditRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    const trimmed = records.slice(0, MAX_HISTORY_ITEMS);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors so live UI remains responsive.
  }
}

export function upsertAuditRecord(
  existing: AuditRecord[],
  incoming: AuditRecord
): AuditRecord[] {
  const withoutDuplicate = existing.filter((item) => item.id !== incoming.id);
  return [incoming, ...withoutDuplicate].slice(0, MAX_HISTORY_ITEMS);
}
