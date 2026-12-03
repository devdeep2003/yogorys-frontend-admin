import { request } from "./client";

export interface HealthReport {
  elapsedMs: number;
}

export async function checkHealth(): Promise<HealthReport> {
  const started = performance.now();
  await request<unknown>("/health", { auth: false });
  return { elapsedMs: Math.round(performance.now() - started) };
}
