import type { RoundType } from "../types";
import { EVENT_TITLE } from "../utils/constants";
import { downloadBlob } from "../utils/download";
import { roundLabel } from "../utils/format";
import { assertOk, authorizedFetch, request } from "./client";

export async function downloadResultsCsv(round: RoundType) {
  const params = new URLSearchParams({ round_type: round, export_format: "csv" });
  const response = await authorizedFetch(`/admin/export-results?${params.toString()}`);
  await assertOk(response);
  const blob = await response.blob();
  downloadBlob(blob, `${EVENT_TITLE} - ${roundLabel(round)}.csv`);
}

export function fetchResultsJson(round: RoundType): Promise<unknown> {
  const params = new URLSearchParams({ round_type: round, export_format: "json" });
  return request<unknown>(`/admin/export-results?${params.toString()}`);
}
