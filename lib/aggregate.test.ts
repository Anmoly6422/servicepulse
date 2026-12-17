import { describe, expect, it } from "vitest";
import { aggregateUsage, getDataQualityWarnings } from "@/lib/aggregate";
import { normalizeServiceId, validateRecords } from "@/lib/normalize";
import type { UsageRecord } from "@/lib/types";

const record = (overrides: Partial<UsageRecord> = {}): UsageRecord => ({
  date: "2026-10-01", service: "payments-api", region: "ap-south-1", requests: 100, errors: 2,
  p95_ms: 120, cost_usd: 1.5, ...overrides,
});

describe("usage data processing", () => {
  it("aggregates weighted error rate and merges service casing without changing source records", () => {
    const rows = [record(), record({ service: "Payments-API", requests: 300, errors: 3 })];
    const result = aggregateUsage(rows);
    expect(result.summary).toEqual({ totalRequests: 400, totalErrors: 5, weightedErrorRatePercent: 1.25, recordCount: 2 });
    expect(result.serviceBreakdown).toHaveLength(1);
    expect(result.serviceBreakdown[0]).toMatchObject({ service: "payments-api", label: "Payments API", requests: 400 });
    expect(rows[1].service).toBe("Payments-API");
    expect(normalizeServiceId(rows[1].service)).toBe("payments-api");
  });

  it("preserves missing p95 and negative cost and warns on exact duplicates", () => {
    const row = record({ p95_ms: null, cost_usd: -130.28 });
    const result = aggregateUsage([row, { ...row }]);
    expect(result.p95Observations.map((item) => item.valueMs)).toEqual([null, null]);
    expect(result.serviceBreakdown[0].costUsd).toBe(-260.56);
    expect(result.dataQualityWarnings.map((warning) => warning.code)).toEqual(expect.arrayContaining([
      "missing_p95", "negative_cost", "exact_duplicate",
    ]));
    expect(result.dataQualityWarnings.find((warning) => warning.code === "exact_duplicate")?.count).toBe(2);
  });

  it("rejects malformed records instead of repairing them", () => {
    expect(() => validateRecords([{ ...record(), requests: "100" }])).toThrow(/invalid requests/i);
    expect(() => validateRecords([{ ...record(), p95_ms: undefined }])).toThrow(/invalid p95_ms/i);
  });
});
