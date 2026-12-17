/** One record as it appears in the supplied JSON file. */
export interface UsageRecord {
  date: string;
  service: string;
  region: string;
  requests: number;
  errors: number;
  p95_ms: number | null;
  cost_usd: number;
}

export interface ServiceOption {
  id: string;
  label: string;
}

export interface DailyUsage {
  date: string;
  requests: number;
  errors: number;
  errorRatePercent: number | null;
}

export interface ServiceBreakdown {
  service: string;
  label: string;
  requests: number;
  errors: number;
  errorRatePercent: number | null;
  costUsd: number;
  recordCount: number;
}

export interface P95Observation {
  date: string;
  service: string;
  serviceLabel: string;
  region: string;
  valueMs: number | null;
}

export interface SummaryMetrics {
  totalRequests: number;
  totalErrors: number;
  weightedErrorRatePercent: number | null;
  recordCount: number;
}

export interface DataQualityWarning {
  code: "missing_p95" | "negative_cost" | "exact_duplicate" | "service_normalization";
  message: string;
  count: number;
  records?: Array<Record<string, string | number | null>>;
}

export interface UsageApiResponse {
  filters: { service: string | null; from: string | null; to: string | null };
  summary: SummaryMetrics;
  dailyUsage: DailyUsage[];
  serviceBreakdown: ServiceBreakdown[];
  p95Observations: P95Observation[];
  availableServices: ServiceOption[];
  dataQualityWarnings: DataQualityWarning[];
}
