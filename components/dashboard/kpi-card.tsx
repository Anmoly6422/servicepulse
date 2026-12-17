interface KpiCardProps {
  label: string;
  value: string;
  detail: string;
  tone: "blue" | "violet" | "amber" | "teal";
  icon: "requests" | "errors" | "rate" | "records";
}

const iconPath: Record<KpiCardProps["icon"], string> = {
  requests: "M4 7h16M4 12h16M4 17h10",
  errors: "M12 3 2.8 19h18.4L12 3Zm0 6v4m0 3h.01",
  rate: "M4 17 9 12l3 3 8-9M15 6h5v5",
  records: "M5 4h14v16H5zM8 8h8M8 12h8M8 16h5",
};

export function KpiCard({ label, value, detail, tone, icon }: KpiCardProps) {
  return (
    <article className="kpi-card">
      <div className={`kpi-icon kpi-icon-${tone}`} aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d={iconPath[icon]} />
        </svg>
      </div>
      <p className="kpi-label">{label}</p>
      <p className="kpi-value">{value}</p>
      <p className="kpi-detail">{detail}</p>
    </article>
  );
}
