import type { ServiceBreakdown } from "@/lib/types";
import { currencyFormat, formatPercent, numberFormat } from "@/components/dashboard/format";

export function ServiceTable({ services }: { services: ServiceBreakdown[] }) {
  if (services.length === 0) return <div className="section-empty">No services match these filters.</div>;

  return (
    <div className="table-scroll">
      <table className="service-table">
        <thead>
          <tr>
            <th scope="col">Service</th>
            <th scope="col">Requests</th>
            <th scope="col">Errors</th>
            <th scope="col">Weighted error rate</th>
            <th scope="col">Recorded cost</th>
            <th scope="col">Records</th>
          </tr>
        </thead>
        <tbody>
          {services.map((service) => (
            <tr key={service.service}>
              <th scope="row"><span className="service-mark" />{service.label}</th>
              <td>{numberFormat.format(service.requests)}</td>
              <td>{numberFormat.format(service.errors)}</td>
              <td><span className="rate-pill">{formatPercent(service.errorRatePercent)}</span></td>
              <td>{currencyFormat.format(service.costUsd)}</td>
              <td>{numberFormat.format(service.recordCount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
