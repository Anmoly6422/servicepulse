import { readFile } from "node:fs/promises";
import path from "node:path";
import { validateRecords } from "@/lib/normalize";
import type { UsageRecord } from "@/lib/types";

/** Read and validate the checked-in source dataset on the server. */
export async function loadUsageData(): Promise<UsageRecord[]> {
  const filePath = path.join(process.cwd(), "data", "service-usage.json");
  const contents = await readFile(filePath, "utf8");
  let parsed: unknown;
  try {
    parsed = JSON.parse(contents) as unknown;
  } catch (error) {
    throw new Error("data/service-usage.json is not valid JSON.", { cause: error });
  }
  return validateRecords(parsed);
}
