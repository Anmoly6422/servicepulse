import type { DataQualityWarning, ServiceOption, UsageRecord } from "@/lib/types";

const EXPECTED_KEYS = ["date", "service", "region", "requests", "errors", "p95_ms", "cost_usd"] as const;
const DISPLAY_LABELS: Record<string, string> = {
  "auth-api": "Auth API",
  "payments-api": "Payments API",
  search: "Search",
  notifications: "Notifications",
  reports: "Reports",
  "media-resize": "Media Resize",
  "web-gateway": "Web Gateway",
  ledger: "Ledger",
};

export function normalizeServiceId(service: string): string {
  return service.trim().toLowerCase();
}

export function serviceLabel(serviceId: string): string {
  return DISPLAY_LABELS[serviceId] ?? serviceId;
}

/** Validate structure while returning each record unchanged. */
export function validateRecords(value: unknown): UsageRecord[] {
  if (!Array.isArray(value)) throw new Error("Dataset root must be an array.");

  return value.map((item: unknown, index: number) => {
    const row = index + 1;
    if (item === null || typeof item !== "object" || Array.isArray(item)) {
      throw new Error(`Record ${row} must be an object.`);
    }
    const record = item as Record<string, unknown>;
    const missing = EXPECTED_KEYS.filter((key) => !(key in record));
    const extra = Object.keys(record).filter((key) => !(EXPECTED_KEYS as readonly string[]).includes(key));
    if (missing.length || extra.length) {
      throw new Error(`Record ${row} has an invalid shape (missing: ${missing.join(", ") || "none"}; extra: ${extra.join(", ") || "none"}).`);
    }
    if (typeof record.date !== "string" || !isValidDate(record.date)) throw new Error(`Record ${row} has an invalid date.`);
    if (typeof record.service !== "string" || !record.service.trim()) throw new Error(`Record ${row} has an invalid service.`);
    if (typeof record.region !== "string" || !record.region.trim()) throw new Error(`Record ${row} has an invalid region.`);
    for (const key of ["requests", "errors", "cost_usd"] as const) {
      if (typeof record[key] !== "number" || !Number.isFinite(record[key])) throw new Error(`Record ${row} has an invalid ${key}.`);
    }
    if (!Number.isInteger(record.requests) || (record.requests as number) < 0) throw new Error(`Record ${row} has invalid requests.`);
    if (!Number.isInteger(record.errors) || (record.errors as number) < 0) throw new Error(`Record ${row} has invalid errors.`);
    if (record.p95_ms !== null && (typeof record.p95_ms !== "number" || !Number.isFinite(record.p95_ms) || record.p95_ms < 0)) {
      throw new Error(`Record ${row} has an invalid p95_ms.`);
    }
    // Validation is a guard; the cast does not alter values such as null or negative cost.
    return record as unknown as UsageRecord;
  });
}

export function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function getAvailableServices(records: UsageRecord[]): ServiceOption[] {
  const ids = new Set(records.map((record) => normalizeServiceId(record.service)));
  return [...ids].sort().map((id) => ({ id, label: serviceLabel(id) }));
}

export function getNormalizationWarnings(records: UsageRecord[]): DataQualityWarning[] {
  const variants = new Map<string, Set<string>>();
  for (const record of records) {
    const id = normalizeServiceId(record.service);
    const labels = variants.get(id) ?? new Set<string>();
    labels.add(record.service);
    variants.set(id, labels);
  }
  return [...variants.entries()]
    .filter(([, labels]) => labels.size > 1)
    .map(([id, labels]) => ({
      code: "service_normalization",
      message: `Service labels ${[...labels].map((label) => `“${label}”`).join(" and ")} are grouped as ${serviceLabel(id)}; original labels remain unchanged.`,
      count: labels.size,
    }));
}
