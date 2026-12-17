import { aggregateUsage } from "@/lib/aggregate";
import { loadUsageData } from "@/lib/load-data";
import { getAvailableServices, isValidDate, normalizeServiceId } from "@/lib/normalize";
import type { UsageApiResponse } from "@/lib/types";

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const serviceValues = url.searchParams.getAll("service");
    const fromValues = url.searchParams.getAll("from");
    const toValues = url.searchParams.getAll("to");
    if (serviceValues.length > 1 || fromValues.length > 1 || toValues.length > 1) {
      return Response.json({ error: "Each supported query parameter may appear only once." }, { status: 400 });
    }
    if ([...serviceValues, ...fromValues, ...toValues].some((value) => value.trim() === "")) {
      return Response.json({ error: "Query parameters must not be empty." }, { status: 400 });
    }
    const service = serviceValues[0]?.trim() || null;
    const from = fromValues[0]?.trim() || null;
    const to = toValues[0]?.trim() || null;
    if (from && !isValidDate(from)) return Response.json({ error: "'from' must be a real date in YYYY-MM-DD format." }, { status: 400 });
    if (to && !isValidDate(to)) return Response.json({ error: "'to' must be a real date in YYYY-MM-DD format." }, { status: 400 });
    if (from && to && from > to) return Response.json({ error: "'from' must be on or before 'to'." }, { status: 400 });

    const allRecords = await loadUsageData();
    const availableServices = getAvailableServices(allRecords);
    const serviceId = service ? normalizeServiceId(service) : null;
    if (serviceId && !availableServices.some((option) => option.id === serviceId)) {
      return Response.json({ error: `Unknown service '${service}'.`, availableServices }, { status: 400 });
    }
    const filtered = allRecords.filter((record) => {
      const idMatches = !serviceId || normalizeServiceId(record.service) === serviceId;
      return idMatches && (!from || record.date >= from) && (!to || record.date <= to);
    });
    const aggregated = aggregateUsage(filtered);
    // Warnings describe the full source dataset so a date/service filter cannot hide data issues.
    const allWarnings = aggregateUsage(allRecords).dataQualityWarnings;
    const body: UsageApiResponse = {
      filters: { service: serviceId, from, to },
      summary: aggregated.summary,
      dailyUsage: aggregated.dailyUsage,
      serviceBreakdown: aggregated.serviceBreakdown,
      p95Observations: aggregated.p95Observations,
      availableServices,
      dataQualityWarnings: allWarnings,
    };
    return Response.json(body);
  } catch (error) {
    console.error("GET /api/usage failed:", error);
    return Response.json({ error: "Unable to load usage data." }, { status: 500 });
  }
}
