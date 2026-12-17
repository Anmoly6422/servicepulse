import { getNormalizationWarnings, normalizeServiceId, serviceLabel } from "@/lib/normalize";
import type { DataQualityWarning, DailyUsage, P95Observation, ServiceBreakdown, SummaryMetrics, UsageRecord } from "@/lib/types";

export interface AggregationResult {
  summary: SummaryMetrics;
  dailyUsage: DailyUsage[];
  serviceBreakdown: ServiceBreakdown[];
  p95Observations: P95Observation[];
  dataQualityWarnings: DataQualityWarning[];
}

function errorRate(errors: number, requests: number): number | null {
  return requests === 0 ? null : (errors / requests) * 100;
}

function exactDuplicateWarnings(records: UsageRecord[]): DataQualityWarning[] {
  const groups = new Map<string, { record: UsageRecord; count: number }>();
  for (const record of records) {
    const key = JSON.stringify(record);
    const group = groups.get(key);
    if (group) group.count += 1;
    else groups.set(key, { record, count: 1 });
  }
  return [...groups.values()].filter((group) => group.count > 1).map(({ record, count }) => ({
    code: "exact_duplicate",
    message: "Exact duplicate candidate retained in all totals.",
    count,
    records: [{ date: record.date, service: record.service, region: record.region }],
  }));
}

export function getDataQualityWarnings(records: UsageRecord[]): DataQualityWarning[] {
  const warnings: DataQualityWarning[] = [];
  const missingP95 = records.filter((record) => record.p95_ms === null);
  if (missingP95.length) warnings.push({
    code: "missing_p95",
    message: "p95 latency was not recorded for these rows; null values are preserved.",
    count: missingP95.length,
    records: missingP95.map(({ date, service, region }) => ({ date, service, region })),
  });
  const negativeCost = records.filter((record) => record.cost_usd < 0);
  if (negativeCost.length) warnings.push({
    code: "negative_cost",
    message: "Negative cost values are preserved and included in cost totals.",
    count: negativeCost.length,
    records: negativeCost.map(({ date, service, region, cost_usd }) => ({ date, service, region, cost_usd })),
  });
  warnings.push(...exactDuplicateWarnings(records), ...getNormalizationWarnings(records));
  return warnings;
}

export function aggregateUsage(records: UsageRecord[]): AggregationResult {
  const totalRequests = records.reduce((sum, record) => sum + record.requests, 0);
  const totalErrors = records.reduce((sum, record) => sum + record.errors, 0);

  const daily = new Map<string, { requests: number; errors: number }>();
  const service = new Map<string, { requests: number; errors: number; costUsd: number; recordCount: number }>();
  for (const record of records) {
    const day = daily.get(record.date) ?? { requests: 0, errors: 0 };
    day.requests += record.requests;
    day.errors += record.errors;
    daily.set(record.date, day);

    const id = normalizeServiceId(record.service);
    const current = service.get(id) ?? { requests: 0, errors: 0, costUsd: 0, recordCount: 0 };
    current.requests += record.requests;
    current.errors += record.errors;
    current.costUsd += record.cost_usd;
    current.recordCount += 1;
    service.set(id, current);
  }

  return {
    summary: { totalRequests, totalErrors, weightedErrorRatePercent: errorRate(totalErrors, totalRequests), recordCount: records.length },
    dailyUsage: [...daily.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, values]) => ({ date, ...values, errorRatePercent: errorRate(values.errors, values.requests) })),
    serviceBreakdown: [...service.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([id, values]) => ({
      service: id, label: serviceLabel(id), ...values, errorRatePercent: errorRate(values.errors, values.requests),
    })),
    p95Observations: records.map((record) => ({
      date: record.date, service: normalizeServiceId(record.service), serviceLabel: serviceLabel(normalizeServiceId(record.service)),
      region: record.region, valueMs: record.p95_ms,
    })).sort((a, b) => a.date.localeCompare(b.date) || a.service.localeCompare(b.service) || a.region.localeCompare(b.region)),
    dataQualityWarnings: getDataQualityWarnings(records),
  };
}
