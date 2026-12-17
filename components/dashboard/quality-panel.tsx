import type { DataQualityWarning, P95Observation } from "@/lib/types";
import { currencyFormat, formatDate, numberFormat } from "@/components/dashboard/format";

const titles: Record<DataQualityWarning["code"], string> = {
  missing_p95: "Missing latency observations",
  negative_cost: "Negative cost value",
  exact_duplicate: "Exact duplicate candidate",
  service_normalization: "Service labels grouped",
};

const descriptions: Record<DataQualityWarning["code"], string> = {
  missing_p95: "Latency was not recorded for these entries. It is shown as missing, not zero.",
  negative_cost: "This negative cost is preserved in the totals and may need review.",
  exact_duplicate: "This matching record remains included in all totals.",
  service_normalization: "Capitalization variants are grouped under one service name; source labels are preserved.",
};

export function QualityPanel({ warnings, observations }: { warnings: DataQualityWarning[]; observations: P95Observation[] }) {
  const latestObservations = observations.slice(-8).reverse();

  return (
    <div className="quality-grid">
      <section aria-labelledby="quality-heading">
        <div className="quality-heading-row">
          <span className="section-icon warning-icon" aria-hidden="true">!</span>
          <div>
            <h3 id="quality-heading" className="subsection-title">Data-quality notes</h3>
            <p className="subsection-description">Items to keep in mind when reading the dashboard.</p>
          </div>
        </div>
        {warnings.length === 0 ? (
          <div className="quality-clear"><span aria-hidden="true">✓</span> No data-quality warnings for the source dataset.</div>
        ) : (
          <ul className="warning-list">
            {warnings.map((warning) => (
              <li className="warning-item" key={warning.code}>
                <span className="warning-count">{numberFormat.format(warning.count)}</span>
                <div>
                  <p className="warning-title">{titles[warning.code]}</p>
                  <p className="warning-description">{descriptions[warning.code]}</p>
                  {warning.records?.slice(0, 2).map((record, index) => (
                    <p className="warning-record" key={`${warning.code}-${index}`}>
                      {[record.date, record.service, record.region, typeof record.cost_usd === "number" ? currencyFormat.format(record.cost_usd) : null, warning.code === "missing_p95" ? "p95 —" : null].filter(Boolean).join(" · ")}
                    </p>
                  ))}
                  {warning.count > 2 && <p className="warning-record">And {warning.count - 2} more records or labels</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="p95-heading" className="latency-section">
        <div className="quality-heading-row">
          <span className="section-icon latency-icon" aria-hidden="true">↗</span>
          <div>
            <h3 id="p95-heading" className="subsection-title">Recorded p95 latency</h3>
            <p className="subsection-description">Latest 8 observations in this selection. Values are shown individually, not averaged.</p>
          </div>
        </div>
        {latestObservations.length === 0 ? (
          <div className="section-empty">No latency observations match these filters.</div>
        ) : (
          <div className="latency-list">
            {latestObservations.map((observation, index) => (
              <div className="latency-row" key={`${observation.date}-${observation.service}-${observation.region}-${index}`}>
                <div><span className="latency-service">{observation.serviceLabel}</span><span className="latency-region">{observation.region}</span></div>
                <span className="latency-date">{formatDate(observation.date, { month: "short", day: "numeric" })}</span>
                <strong>{observation.valueMs === null ? "—" : `${numberFormat.format(observation.valueMs)} ms`}</strong>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
