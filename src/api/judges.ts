import type { Judge, LiveGroupUpdate } from "../types";
import { expectArray, request } from "./client";

export async function listJudges(): Promise<Judge[]> {
  const data = await request<unknown>("/admin/judges");
  return expectArray<Judge>(data, "judge list");
}

export function createJudge(judgeName: string): Promise<Judge> {
  return request<Judge>("/admin/judges", { method: "POST", body: { judge_name: judgeName } });
}

export function updateLiveGroup(input: LiveGroupUpdate): Promise<Judge> {
  return request<Judge>("/admin/judges/live-group", { method: "POST", body: input });
}
