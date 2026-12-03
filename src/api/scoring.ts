import type { Candidate, FiveJudgeScoreInput, GroupScoreInput, RoundCandidate } from "../types";
import { request } from "./client";

export function submitGroupScore(input: GroupScoreInput): Promise<Candidate> {
  return request<Candidate>("/admin/group/score", { method: "POST", body: input });
}

export function submitTitleScore(input: FiveJudgeScoreInput): Promise<RoundCandidate> {
  return request<RoundCandidate>("/admin/title-round/score", { method: "POST", body: input });
}

export function submitCocScore(input: FiveJudgeScoreInput): Promise<RoundCandidate> {
  return request<RoundCandidate>("/admin/champion-of-champion-round/score", { method: "POST", body: input });
}
