import type { RoundType } from "../types";

export function formatScore(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "—";
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

export function formatCell(value: unknown): string {
  if (value == null || value === "") return "—";
  if (typeof value === "number") return formatScore(value);
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function labelize(key: string): string {
  return key
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function parseRequiredNumber(raw: string, label: string): number {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error(`${label} is required.`);
  const value = Number(trimmed);
  if (!Number.isFinite(value)) throw new Error(`${label} must be a number.`);
  return value;
}

export function parseRequiredInteger(raw: string, label: string): number {
  const value = parseRequiredNumber(raw, label);
  if (!Number.isInteger(value)) throw new Error(`${label} must be a whole number.`);
  if (value < 0) throw new Error(`${label} cannot be negative.`);
  return value;
}

export function roundLabel(round: RoundType): string {
  if (round === "group") return "Group round";
  if (round === "title") return "Title round";
  return "Champion of Champions";
}

export interface FlatRow {
  label: string;
  value: string;
}

export function flattenRecord(value: unknown, prefix = ""): FlatRow[] {
  if (value == null || value === "") return [];
  if (typeof value !== "object") {
    return [{ label: prefix || "Value", value: formatCell(value) }];
  }
  if (Array.isArray(value)) {
    return [{ label: prefix || "Value", value: value.map((item) => formatCell(item)).join(", ") }];
  }

  const rows: FlatRow[] = [];
  for (const [key, child] of Object.entries(value)) {
    const label = prefix ? `${prefix} · ${key}` : key;
    if (child && typeof child === "object") {
      rows.push(...flattenRecord(child, label));
    } else if (child != null && child !== "") {
      rows.push({ label, value: formatCell(child) });
    }
  }
  return rows;
}

export interface SeedSummary {
  count: number | null;
  chests: string[];
  raw: unknown;
}

export function readSeedResult(data: unknown): SeedSummary {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { count: null, chests: [], raw: data };
  }
  const record = data as Record<string, unknown>;
  const count = typeof record.added_count === "number" ? record.added_count : null;
  const list = record.added_candidate_chest_numbers;
  const chests = Array.isArray(list) ? list.map((item) => String(item)) : [];
  return { count, chests, raw: data };
}

const PREFERRED_COLUMNS = [
  "chest_number",
  "name",
  "group_name",
  "gender",
  "institute",
  "total_score",
  "actual_score",
  "tie_breaker_score",
  "won_title",
  "judge_1_total",
  "judge_2_total",
  "judge_3_total",
  "judge_4_total",
  "judge_5_total",
  "asana_4_score",
];

export function rowsFromExport(data: unknown): Record<string, unknown>[] | null {
  if (Array.isArray(data) && data.every(isRecord)) return data;
  if (!isRecord(data)) return null;
  for (const key of ["results", "candidates", "data", "items", "rows"]) {
    const value = data[key];
    if (Array.isArray(value) && value.every(isRecord)) return value;
  }
  return null;
}

export function columnOrder(rows: Record<string, unknown>[]): string[] {
  const present = new Set<string>();
  for (const row of rows) {
    for (const key of Object.keys(row)) present.add(key);
  }
  const preferred = PREFERRED_COLUMNS.filter((key) => present.has(key));
  const rest = [...present].filter((key) => !preferred.includes(key) && key !== "id");
  return [...preferred, ...rest];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
