export const GROUPS = ["A", "B", "C", "D", "E", "F", "G", "SeniorM"] as const;
export const GENDERS = ["M", "F"] as const;
export const TITLE_OPTIONS = [
  { value: "yog_kumar", label: "Yog Kumar" },
  { value: "yog_kumari", label: "Yog Kumari" },
  { value: "yog_sundar", label: "Yog Sundar" },
  { value: "yog_sundari", label: "Yog Sundari" },
] as const;
export const JUDGE_STATUSES = ["active", "cleared"] as const;
export const ROUND_TYPES = ["group", "title", "coc"] as const;

export type GroupName = (typeof GROUPS)[number];
export type Gender = (typeof GENDERS)[number];
export type TitleName = (typeof TITLE_OPTIONS)[number]["value"];
export type JudgeStatus = (typeof JUDGE_STATUSES)[number];
export type RoundType = (typeof ROUND_TYPES)[number];

export interface Candidate {
  id: number;
  chest_number: number;
  name: string;
  group_name: string;
  gender: string;
  institute?: string | null;
  judge_1_total?: number | null;
  judge_2_total?: number | null;
  judge_3_total?: number | null;
  judge_4_total?: number | null;
  asana_4_score?: number | null;
  total_score?: number | null;
  actual_score?: number | null;
  tie_breaker_score?: number | null;
}

export interface CandidateCreate {
  name: string;
  chest_number: number;
  group_name: GroupName;
  gender: Gender;
  institute: string;
}

export interface CandidateUpdate {
  name?: string | null;
  group_name?: GroupName | null;
  gender?: Gender | null;
  institute?: string | null;
}

export interface GroupScoreInput {
  chest_number: number;
  judge_1_score: number;
  judge_2_score: number;
  judge_3_score: number;
  judge_4_score: number;
  asana_4_score: number;
}

export interface FiveJudgeScoreInput {
  chest_number: number;
  judge_1_score: number;
  judge_2_score: number;
  judge_3_score: number;
  judge_4_score: number;
  judge_5_score: number;
}

export interface RoundCandidate {
  id: number;
  chest_number: number;
  name: string;
  group_name: string;
  gender: string;
  institute?: string | null;
  judge_1_total?: number | null;
  judge_2_total?: number | null;
  judge_3_total?: number | null;
  judge_4_total?: number | null;
  judge_5_total?: number | null;
  total_score?: number | null;
  actual_score?: number | null;
  won_title?: boolean | null;
}

export interface Judge {
  id: number;
  judge_name: string;
  group_judge_id_match?: unknown;
}

export interface LiveGroupUpdate {
  judge_id: number;
  group_name: GroupName;
  gender?: Gender | null;
  judge_slot?: number | null;
  status?: JudgeStatus;
}

export interface ReleaseStatus {
  release_key: string;
  is_released: boolean;
  released_at: string | null;
  total_candidates: number;
  unscored_count: number;
}
