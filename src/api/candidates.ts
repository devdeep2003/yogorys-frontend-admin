import type { Candidate, CandidateCreate, CandidateUpdate, Gender, GroupName } from "../types";
import { expectArray, request } from "./client";

export async function getCandidates(filters: {
  group_name?: GroupName | "";
  gender?: Gender | "";
}): Promise<Candidate[]> {
  const params = new URLSearchParams();
  if (filters.group_name) params.set("group_name", filters.group_name);
  if (filters.gender) params.set("gender", filters.gender);
  const query = params.toString();
  const data = await request<unknown>(`/admin/getCandidates${query ? `?${query}` : ""}`);
  return expectArray<Candidate>(data, "candidate list");
}

const LIST_CACHE_MS = 15_000;
let cachedList: { at: number; rows: Candidate[] } | null = null;
let pendingList: Promise<Candidate[]> | null = null;
let listGeneration = 0;

export function invalidateCandidateList() {
  listGeneration += 1;
  cachedList = null;
}

async function loadAllCandidates(): Promise<Candidate[]> {
  if (cachedList && Date.now() - cachedList.at < LIST_CACHE_MS) return cachedList.rows;
  const generation = listGeneration;
  if (!pendingList) {
    pendingList = getCandidates({}).finally(() => {
      pendingList = null;
    });
  }
  const rows = await pendingList;
  if (generation === listGeneration) cachedList = { at: Date.now(), rows };
  return rows;
}

export async function findCandidateByChest(chestNumber: number): Promise<Candidate | null> {
  const rows = await loadAllCandidates();
  return rows.find((candidate) => candidate.chest_number === chestNumber) ?? null;
}

export async function createCandidate(input: CandidateCreate): Promise<Candidate> {
  const created = await request<Candidate>("/admin/createCandidate", { method: "POST", body: input });
  invalidateCandidateList();
  return created;
}

export async function updateCandidate(chestNumber: number, input: CandidateUpdate): Promise<Candidate> {
  const updated = await request<Candidate>(`/admin/candidates/${chestNumber}`, { method: "PATCH", body: input });
  invalidateCandidateList();
  return updated;
}

export async function deleteCandidate(chestNumber: number): Promise<unknown> {
  const result = await request<unknown>(`/admin/candidates/${chestNumber}`, { method: "DELETE" });
  invalidateCandidateList();
  return result;
}
