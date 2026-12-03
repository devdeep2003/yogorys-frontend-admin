import type { RoundCandidate, TitleName } from "../types";
import { expectArray, request } from "./client";

export function seedTitleRound(): Promise<unknown> {
  return request<unknown>("/admin/seed-title-round-candidates", { method: "POST" });
}

export function seedCocRound(): Promise<unknown> {
  return request<unknown>("/admin/seed-coc-round-candidates", { method: "POST" });
}

export async function getTitleCandidates(title?: TitleName | ""): Promise<RoundCandidate[]> {
  const params = new URLSearchParams();
  if (title) params.set("title", title);
  const query = params.toString();
  const data = await request<unknown>(`/admin/title-round/candidates${query ? `?${query}` : ""}`);
  return expectArray<RoundCandidate>(data, "title round");
}

export async function getCocCandidates(): Promise<RoundCandidate[]> {
  const data = await request<unknown>("/admin/coc-round/candidates");
  return expectArray<RoundCandidate>(data, "champion of champions");
}

export function declareTitleWinner(chestNumber: number): Promise<RoundCandidate> {
  return request<RoundCandidate>(`/admin/title-round/declare-winner/${chestNumber}`, { method: "POST" });
}

export function declareCocWinner(chestNumber: number): Promise<RoundCandidate> {
  return request<RoundCandidate>(`/admin/coc-round/declare-winner/${chestNumber}`, { method: "POST" });
}

export function addTitleCandidate(chestNumber: number): Promise<RoundCandidate> {
  return request<RoundCandidate>(`/admin/title-round/add/${chestNumber}`, { method: "POST" });
}

export function addCocCandidate(chestNumber: number): Promise<RoundCandidate> {
  return request<RoundCandidate>(`/admin/coc-round/add/${chestNumber}`, { method: "POST" });
}

export function removeTitleCandidate(chestNumber: number): Promise<unknown> {
  return request<unknown>(`/admin/title-round/remove/${chestNumber}`, { method: "DELETE" });
}

export function removeCocCandidate(chestNumber: number): Promise<unknown> {
  return request<unknown>(`/admin/coc-round/remove/${chestNumber}`, { method: "DELETE" });
}
