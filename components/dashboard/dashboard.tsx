"use client";

import { useEffect, useState } from "react";
import type { UsageApiResponse } from "@/lib/types";
import { formatPercent, numberFormat } from "@/components/dashboard/format";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { QualityPanel } from "@/components/dashboard/quality-panel";
import { RequestTrendChart } from "@/components/dashboard/request-trend-chart";
import { ServiceTable } from "@/components/dashboard/service-table";

export function Dashboard() {
  const [service, setService] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [data, setData] = useState<UsageApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (service) params.set("service", service);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    const query = params.size ? `?${params.toString()}` : "";

    async function fetchUsage() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/usage${query}`, { signal: controller.signal });
        const body = (await response.json()) as UsageApiResponse | { error?: string };
        if (!response.ok) throw new Error("error" in body && body.error ? body.error : "The dashboard data could not be loaded.");
        setData(body as UsageApiResponse);
      } catch (cause) {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setError(cause instanceof Error ? cause.message : "The dashboard data could not be loaded.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void fetchUsage();
    return () => controller.abort();
  }, [service, from, to, reloadKey]);

  const hasData = Boolean(data && data.summary.recordCount > 0);

  return (
    <main className="dashboard-shell">
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark" aria-hidden="true"><span /><span /><span /></div>
          <span className="brand-name">Service<span>Pulse</span></span>
        </div>
        <div className="topbar-meta"><span className="live-dot" /> Usage overview <span className="meta-divider">/</span> 30-day dataset</div>
      </header>

      <div className="dashboard-content">
        <section className="page-heading">
          <div>
            <p className="eyebrow">OPERATIONS</p>
            <h1>Service overview</h1>
            <p className="page-description">A clear view of request volume, reliability and recorded usage costs across your services.</p>
          </div>
          <div className="data-status"><span className="status-check">✓</span><span>Dataset connected</span></div>
        </section>

        <section className="filter-bar" aria-label="Dashboard filters">
          <div className="filter-heading"><span className="filter-symbol" aria-hidden="true">≡</span><span>Filter results</span></div>
          <label className="filter-control service-control">
            <span>Service</span>
            <select value={service} onChange={(event) => setService(event.target.value)} disabled={!data}>
              <option value="">All services</option>
              {data?.availableServices.map((option) => <option value={option.id} key={option.id}>{option.label}</option>)}
            </select>
          </label>
          <label className="filter-control">
            <span>From</span>
            <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} disabled={!data} />
          </label>
          <label className="filter-control">
            <span>To</span>
            <input type="date" value={to} onChange={(event) => setTo(event.target.value)} disabled={!data} />
          </label>
          {(service || from || to) && <button className="clear-filters" onClick={() => { setService(""); setFrom(""); setTo(""); }}>Clear filters</button>}
        </section>

        {loading && !data ? (
          <section className="state-card" aria-live="polite"><span className="spinner" />Loading service usage…</section>
        ) : error ? (
          <section className="state-card error-state" role="alert">
            <div><strong>We couldn’t load the dashboard.</strong><p>{error}</p></div>
            <button className="retry-button" onClick={() => setReloadKey((key) => key + 1)}>Try again</button>
          </section>
        ) : !hasData ? (
          <section className="state-card empty-state"><strong>No records match these filters.</strong><p>Try another service or a wider date range.</p></section>
        ) : data ? (
          <>
            {error && <div className="inline-error" role="alert">Could not refresh results: {error}</div>}
            <section className={`kpi-grid ${loading ? "is-refreshing" : ""}`} aria-label="Summary metrics" aria-busy={loading}>
              <KpiCard label="Total Requests" value={numberFormat.format(data.summary.totalRequests)} detail="Requests in selected period" tone="blue" icon="requests" />
              <KpiCard label="Total Errors" value={numberFormat.format(data.summary.totalErrors)} detail="Recorded error count" tone="violet" icon="errors" />
              <KpiCard label="Weighted Error Rate" value={formatPercent(data.summary.weightedErrorRatePercent)} detail="Total errors ÷ total requests" tone="amber" icon="rate" />
              <KpiCard label="Number of Records" value={numberFormat.format(data.summary.recordCount)} detail="Rows included in this view" tone="teal" icon="records" />
            </section>

            <section className={`panel trend-panel ${loading ? "is-refreshing" : ""}`} aria-busy={loading}>
              <div className="panel-heading">
                <div><p className="eyebrow">TRAFFIC</p><h2>Daily request trend</h2><p className="panel-description">Total requests recorded each day</p></div>
                <div className="chart-legend"><span /> Requests</div>
              </div>
              <RequestTrendChart data={data.dailyUsage} />
            </section>

            <section className={`panel table-panel ${loading ? "is-refreshing" : ""}`} aria-busy={loading}>
              <div className="panel-heading table-heading">
                <div><p className="eyebrow">BREAKDOWN</p><h2>Service performance</h2><p className="panel-description">Usage, reliability and recorded cost by service</p></div>
                <span className="service-count">{data.serviceBreakdown.length} {data.serviceBreakdown.length === 1 ? "service" : "services"}</span>
              </div>
              <ServiceTable services={data.serviceBreakdown} />
            </section>

            <section className={`panel insights-panel ${loading ? "is-refreshing" : ""}`} aria-busy={loading}>
              <div className="panel-heading insights-heading">
                <div><p className="eyebrow">DATA CONTEXT</p><h2>Insights &amp; data quality</h2><p className="panel-description">Warnings cover the source dataset; latency observations follow the selected filters.</p></div>
                <span className="warning-total">{data.dataQualityWarnings.length} {data.dataQualityWarnings.length === 1 ? "notice" : "notices"}</span>
              </div>
              <QualityPanel warnings={data.dataQualityWarnings} observations={data.p95Observations} />
            </section>
          </>
        ) : null}

        <footer className="page-footer"><span>ServicePulse</span><span>Operational usage data · October 2026</span></footer>
      </div>
    </main>
  );
}
