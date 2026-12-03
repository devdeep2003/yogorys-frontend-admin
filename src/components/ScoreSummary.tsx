import { formatScore } from "../utils/format";

export function ScoreSummary({
  chestNumber,
  name,
  totalScore,
  actualScore,
  tieBreakerScore,
  showTieBreaker = false,
  wonTitle,
}: {
  chestNumber: number;
  name?: string;
  totalScore?: number | null;
  actualScore?: number | null;
  tieBreakerScore?: number | null;
  showTieBreaker?: boolean;
  wonTitle?: boolean | null;
}) {
  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
      <p className="text-sm font-medium text-emerald-950">
        Saved for {name ? name : "candidate"} · chest {chestNumber}
        {wonTitle ? " · winner" : ""}
      </p>
      <dl className={`mt-3 grid gap-3 ${showTieBreaker ? "grid-cols-3" : "grid-cols-2"}`}>
        <Stat label="Total score" value={formatScore(totalScore)} />
        <Stat label="Actual score" value={formatScore(actualScore)} />
        {showTieBreaker ? <Stat label="Tie-breaker" value={formatScore(tieBreakerScore)} /> : null}
      </dl>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-emerald-800">{label}</dt>
      <dd className="mt-1 text-xl font-semibold tabular-nums text-emerald-950">{value}</dd>
    </div>
  );
}
