# ServicePulse

**[Live Demo](https://servicepulse-anmol-yadav-s-projects.vercel.app/)** · **[View the GitHub repository](https://github.com/Anmoly6422/servicepulse)**

ServicePulse is a full-stack service usage analytics dashboard built with Next.js, TypeScript, and interactive data visualizations. It helps users explore 30 days of historical usage across eight normalized services using the supplied JSON dataset. It does not connect to live servers or collect new telemetry.

## Project overview

Service usage measurements are easier to review when request volume, errors, costs, latency observations, and data caveats are available in one place. ServicePulse reads the supplied usage records, validates and aggregates them on the server, and displays the results in a filterable dashboard.

The objective is to make it easy to compare usage by service and date while keeping unusual or missing source values visible. The application analyzes historical data; it is not a live monitoring system.

## Features

- Service usage analytics across the 30-day dataset.
- Summary metrics for total requests, total errors, weighted error rate, and number of records.
- Daily request usage trends.
- Service-wise breakdown of requests, errors, weighted error rate, recorded cost, and record count.
- Service and inclusive date-range filters.
- Data-quality warnings for missing p95 values, negative costs, exact duplicate candidates, and service-name normalization.
- The latest eight individual p95 observations for the current filters. Observations are not averaged together.
- Responsive layout with loading, error, and empty-result states.

## Screenshot

<!-- Screenshot placeholder: add an actual dashboard screenshot here when one is available. -->

_A dashboard screenshot has not been added yet._

## Technology stack

- Next.js 16 App Router and React 19
- TypeScript
- Tailwind CSS 4, with project-specific CSS for the dashboard
- Vitest for data-processing tests
- A small SVG chart for daily requests; Recharts is not installed in this project

## Project structure

```text
app/
  api/usage/route.ts       # GET endpoint for filtered usage data
  globals.css              # Dashboard and responsive styles
  layout.tsx               # Root layout and page metadata
  page.tsx                 # Dashboard route
components/
  dashboard/
    dashboard.tsx          # Filter state, API requests, and dashboard composition
    format.ts              # Number, currency, date, and percentage formatting
    kpi-card.tsx           # Summary metric card
    quality-panel.tsx      # Data-quality notices and p95 observations
    request-trend-chart.tsx # Daily requests SVG chart
    service-table.tsx      # Service-level breakdown table
data/
  service-usage.json       # Supplied source data (241 records)
lib/
  aggregate.ts             # Summary, daily, service, latency, and warning calculations
  load-data.ts             # Reads and validates the local JSON file
  normalize.ts             # Record validation and service-label normalization
  types.ts                 # Shared data and API response types
  aggregate.test.ts        # Vitest tests for data processing
vitest.config.ts           # Vitest configuration
```

## Architecture and data flow

The dashboard is a client component because its service and date controls are interactive. When a filter changes, it sends a request to `/api/usage` with the selected query parameters. The API response updates the KPI cards, chart, service table, and p95 observations.

The API route validates the query parameters, loads `data/service-usage.json` on the server, validates each record, applies the filters, and calls the aggregation functions in `lib/aggregate.ts`. The browser never imports or reads the source JSON directly.

Data-quality warnings describe the full source dataset, even when service or date filters are selected. The API keeps them dataset-wide so a filter cannot hide a source-data issue. p95 observations and the usage totals follow the selected filters.

## API

### `GET /api/usage`

Returns summary metrics, daily totals, a service breakdown, p95 observations, available services, and data-quality warnings. If no service is selected, the response covers all services.

Optional query parameters:

| Parameter | Format | Behavior |
| --- | --- | --- |
| `service` | Service ID or original source label | Filters by service. Matching is case-insensitive after trimming; `Payments-API` and `payments-api` resolve to the same service. |
| `from` | `YYYY-MM-DD` | Includes records on or after this date. |
| `to` | `YYYY-MM-DD` | Includes records on or before this date. |

Example requests:

```text
/api/usage
/api/usage?service=search
/api/usage?from=2026-10-10&to=2026-10-20
/api/usage?service=Payments-API&from=2026-10-10&to=2026-10-20
```

The main success response fields are:

- `filters`: the normalized service ID and supplied date filters.
- `summary`: `totalRequests`, `totalErrors`, `weightedErrorRatePercent`, and `recordCount`.
- `dailyUsage`: daily request and error totals with daily error rates.
- `serviceBreakdown`: per-service request and error totals, weighted error rate, cost sum, and record count.
- `p95Observations`: individual date/service/region observations. `valueMs` remains `null` when no p95 value was recorded.
- `availableServices`: normalized service IDs and display labels.
- `dataQualityWarnings`: warnings for the complete source dataset.

Error responses:

- **400 Bad Request** for an invalid calendar date or date format, `from` after `to`, an empty or repeated supported parameter, or an unknown service.
- **500 Internal Server Error** for an unexpected server or data-loading error.

## KPI definitions

| KPI | Calculation | Meaning |
| --- | --- | --- |
| Total Requests | Sum of `requests` for the selected records | Recorded request count in the current view |
| Total Errors | Sum of `errors` for the selected records | Recorded error count in the current view |
| Weighted Error Rate | `total errors / total requests × 100` | Error percentage weighted by request volume; this is not an average of per-record percentages |
| Number of Records | Count of selected source rows | Number of dataset records included, including retained duplicate candidates |

If there are no requests, the API returns a `null` error rate rather than dividing by zero. The dashboard displays missing values with an em dash (`—`).

## Data-quality decisions

- **Missing `p95_ms`:** Kept as `null`, included in the p95 observations, reported as a warning, and displayed as `—`. It is never filled with zero.
- **Negative `cost_usd`:** Preserved, included in cost totals, and reported as a warning. The application does not assume whether it represents an adjustment or an error.
- **Exact duplicate candidate:** Retained in calculations and reported as a warning. It is not removed automatically.
- **Service capitalization:** Service IDs are normalized for filtering and aggregation, so `Payments-API` and `payments-api` are grouped as one service with the display label **Payments API**. The raw dataset labels are not changed, and the normalization is reported as a warning.

## Setup and installation

Install [Node.js 20.9 or newer](https://nodejs.org/) and npm. From the project root, install the packages listed in the lockfile:

```bash
npm install
```

The application expects the supplied JSON file at:

```text
data/service-usage.json
```

If that file is not present in your checkout, download the original [ServicePulse dataset](https://hiring.id8devhub.com/datasets/service-usage.json) and save it at that path. The application does not create replacement data.

### Windows PowerShell note

If PowerShell blocks the `npm` script because of its execution policy, use `npm.cmd` in the commands below. For example:

```powershell
npm.cmd install
```

On macOS, Linux, and PowerShell environments where `npm` works, use `npm` as shown.

## Run the project

Start the development server:

```bash
npm run dev
```

On Windows PowerShell, if needed:

```powershell
npm.cmd run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the dashboard. The API is available at [http://localhost:3000/api/usage](http://localhost:3000/api/usage).

To create a production build and run it locally:

```bash
npm run build
npm start
```

## Tests and checks

Run the Vitest data-processing tests:

```bash
npm test
```

Run TypeScript checking:

```bash
npx tsc --noEmit
```

Create a production build:

```bash
npm run build
```

The current tests cover weighted aggregation and service normalization, preservation of null p95/negative cost/duplicate records, and rejection of malformed records.

## Limitations and assumptions

- The dashboard analyzes a fixed historical JSON file. It is not connected to live service monitoring or a database.
- The dataset contains 241 rows from October 1 through October 30, 2026. The eight displayed services result from the approved case-insensitive grouping of the two payments labels.
- Field names indicate counts, milliseconds, and USD, but the dataset does not define exactly how requests, errors, p95 latency, or cost were measured.
- Warnings are dataset-wide and do not disappear when filters are applied. Totals, daily usage, service breakdown, and p95 observations do follow the current filters.
- The dashboard shows individual p95 observations; it does not calculate a pooled p95 from separate records or regions.
- A date filter outside the dataset range can return no records. Missing values remain missing rather than being estimated.
