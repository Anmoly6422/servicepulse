import type { DailyUsage } from "@/lib/types";
import { formatDate, numberFormat } from "@/components/dashboard/format";

interface RequestTrendChartProps {
  data: DailyUsage[];
}

const chart = { left: 66, right: 866, top: 25, bottom: 228, width: 900, height: 280 };

export function RequestTrendChart({ data }: RequestTrendChartProps) {
  if (data.length === 0) {
    return <div className="chart-empty">No daily request data is available for this selection.</div>;
  }

  const max = Math.max(...data.map((day) => day.requests), 1);
  const step = max / 4;
  const points = data.map((day, index) => {
    const x = data.length === 1 ? (chart.left + chart.right) / 2 : chart.left + (index * (chart.right - chart.left)) / (data.length - 1);
    const y = chart.bottom - (day.requests / max) * (chart.bottom - chart.top);
    return { x, y, day };
  });
  const line = points.map(({ x, y }, index) => `${index === 0 ? "M" : "L"}${x},${y}`).join(" ");
  const area = `${line} L${points.at(-1)?.x},${chart.bottom} L${points[0].x},${chart.bottom} Z`;

  return (
    <div className="chart-scroll">
      <svg className="trend-chart" viewBox={`0 0 ${chart.width} ${chart.height}`} role="img" aria-label="Daily total requests line chart">
        <defs>
          <linearGradient id="requests-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#3979ed" stopOpacity=".2" />
            <stop offset="100%" stopColor="#3979ed" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((tick) => {
          const y = chart.bottom - (tick * (chart.bottom - chart.top)) / 4;
          return (
            <g key={tick}>
              <line x1={chart.left} x2={chart.right} y1={y} y2={y} stroke="#e9edf4" strokeDasharray={tick === 0 ? undefined : "4 5"} />
              <text x={chart.left - 12} y={y + 4} textAnchor="end" className="chart-axis-label">{numberFormat.format(Math.round((step * tick) / 1000) * 1000)}</text>
            </g>
          );
        })}
        <path d={area} fill="url(#requests-fill)" />
        <path d={line} fill="none" stroke="#3979ed" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {points.map(({ x, y, day }) => (
          <circle key={day.date} cx={x} cy={y} r="4" fill="#fff" stroke="#3979ed" strokeWidth="2.5">
            <title>{`${formatDate(day.date, { year: "numeric", month: "long", day: "numeric" })}: ${numberFormat.format(day.requests)} requests`}</title>
          </circle>
        ))}
        {points.filter((_, index) => index === 0 || index === points.length - 1 || index % Math.ceil(points.length / 6) === 0).map(({ x, day }) => (
          <text key={`${day.date}-label`} x={x} y="258" textAnchor="middle" className="chart-axis-label">{formatDate(day.date)}</text>
        ))}
      </svg>
    </div>
  );
}
