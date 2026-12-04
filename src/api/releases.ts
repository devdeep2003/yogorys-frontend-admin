import { ApiError, request } from "./client";
import type { ReleaseStatus } from "../types";

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function readCount(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function parseRelease(value: unknown): ReleaseStatus | null {
  const record = asRecord(value);
  if (!record || typeof record.release_key !== "string" || !record.release_key.trim()) return null;
  return {
    release_key: record.release_key,
    is_released: record.is_released === true,
    released_at: typeof record.released_at === "string" && record.released_at.trim() ? record.released_at : null,
    total_candidates: readCount(record.total_candidates),
    unscored_count: readCount(record.unscored_count),
  };
}

export async function getReleases(): Promise<ReleaseStatus[]> {
  const data = await request<unknown>("/admin/releases");
  const record = asRecord(data);
  const list = Array.isArray(data) ? data : Array.isArray(record?.releases) ? record.releases : null;
  if (!list) throw new ApiError(500, "Unexpected releases response from the server.");
  return list.map(parseRelease).filter((row): row is ReleaseStatus => row !== null);
}

export function releaseBracket(releaseKey: string, force = false): Promise<ReleaseStatus> {
  const query = force ? "?force=true" : "";
  return request<ReleaseStatus>(`/admin/releases/${encodeURIComponent(releaseKey)}/release${query}`, {
    method: "POST",
  });
}

export function unreleaseBracket(releaseKey: string): Promise<ReleaseStatus> {
  return request<ReleaseStatus>(`/admin/releases/${encodeURIComponent(releaseKey)}/unrelease`, {
    method: "POST",
  });
}
