import { useState } from "react";
import type { FormEvent } from "react";
import { submitCocScore, submitGroupScore, submitTitleScore } from "../api/scoring";
import { ScoreSummary } from "../components/ScoreSummary";
import { Button } from "../components/Button";
import { ChestNumberInput } from "../components/ChestNumberInput";
import { Field, NumberInput } from "../components/Field";
import { PageIntro, SectionCard } from "../components/SectionCard";
import type { Candidate, FiveJudgeScoreInput, RoundCandidate } from "../types";
import { parseRequiredInteger, parseRequiredNumber } from "../utils/format";
import { runAction } from "../utils/notify";

export function ScoringPage() {
  return (
    <div>
      <PageIntro
        title="Scoring"
        subtitle="Enter scores as they come in. Group scoring uses four judges plus the fourth asana. Title and Champion of Champions use five judges."
      />
      <div className="grid gap-4">
        <GroupScoreCard />
        <div className="grid gap-4 xl:grid-cols-2">
          <FiveJudgeCard
            title="Title round"
            hint="Five judge scores for a title-round candidate."
            successMessage="Title round score saved."
            onSubmit={submitTitleScore}
          />
          <FiveJudgeCard
            title="Champion of Champions"
            hint="Five judge scores for a Champion of Champions candidate."
            successMessage="Champion of Champions score saved."
            onSubmit={submitCocScore}
          />
        </div>
      </div>
    </div>
  );
}

function GroupScoreCard() {
  const [chest, setChest] = useState("");
  const [scores, setScores] = useState(["", "", "", "", ""]);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Candidate | null>(null);
  const labels = ["Judge 1", "Judge 2", "Judge 3", "Judge 4", "Asana 4 score"];

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const saved = await runAction(
      () =>
        submitGroupScore({
          chest_number: parseRequiredInteger(chest, "Chest number"),
          judge_1_score: parseRequiredNumber(scores[0] ?? "", "Judge 1"),
          judge_2_score: parseRequiredNumber(scores[1] ?? "", "Judge 2"),
          judge_3_score: parseRequiredNumber(scores[2] ?? "", "Judge 3"),
          judge_4_score: parseRequiredNumber(scores[3] ?? "", "Judge 4"),
          asana_4_score: parseRequiredNumber(scores[4] ?? "", "Asana 4 score"),
        }),
      "Group score saved.",
    );
    setBusy(false);
    if (!saved) return;
    setResult(saved);
    setChest("");
    setScores(["", "", "", "", ""]);
  }

  return (
    <SectionCard title="Group scoring" hint="All five values are required. The form clears after a successful save.">
      <form onSubmit={onSubmit} autoComplete="off" className="grid gap-4">
        {result ? (
          <ScoreSummary
            chestNumber={result.chest_number}
            name={result.name}
            totalScore={result.total_score}
            actualScore={result.actual_score}
            tieBreakerScore={result.tie_breaker_score}
            showTieBreaker
          />
        ) : null}
        <Field label="Chest number">
          <ChestNumberInput required value={chest} onChange={setChest} />
        </Field>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          {labels.map((label, index) => (
            <Field key={label} label={label}>
              <NumberInput
                required
                value={scores[index] ?? ""}
                onChange={(event) => {
                  const next = [...scores];
                  next[index] = event.target.value;
                  setScores(next);
                }}
              />
            </Field>
          ))}
        </div>
        <div>
          <Button type="submit" disabled={busy}>
            {busy ? "Saving…" : "Save group score"}
          </Button>
        </div>
      </form>
    </SectionCard>
  );
}

function FiveJudgeCard({
  title,
  hint,
  successMessage,
  onSubmit,
}: {
  title: string;
  hint: string;
  successMessage: string;
  onSubmit: (input: FiveJudgeScoreInput) => Promise<RoundCandidate>;
}) {
  const [chest, setChest] = useState("");
  const [scores, setScores] = useState(["", "", "", "", ""]);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<RoundCandidate | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const saved = await runAction(
      () =>
        onSubmit({
          chest_number: parseRequiredInteger(chest, "Chest number"),
          judge_1_score: parseRequiredNumber(scores[0] ?? "", "Judge 1"),
          judge_2_score: parseRequiredNumber(scores[1] ?? "", "Judge 2"),
          judge_3_score: parseRequiredNumber(scores[2] ?? "", "Judge 3"),
          judge_4_score: parseRequiredNumber(scores[3] ?? "", "Judge 4"),
          judge_5_score: parseRequiredNumber(scores[4] ?? "", "Judge 5"),
        }),
      successMessage,
    );
    setBusy(false);
    if (!saved) return;
    setResult(saved);
    setChest("");
    setScores(["", "", "", "", ""]);
  }

  return (
    <SectionCard title={title} hint={hint}>
      <form onSubmit={handleSubmit} autoComplete="off" className="grid gap-4">
        {result ? (
          <ScoreSummary
            chestNumber={result.chest_number}
            name={result.name}
            totalScore={result.total_score}
            actualScore={result.actual_score}
            wonTitle={result.won_title}
          />
        ) : null}
        <Field label="Chest number">
          <ChestNumberInput required value={chest} onChange={setChest} />
        </Field>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {scores.map((score, index) => (
            <Field key={index} label={`Judge ${index + 1}`}>
              <NumberInput
                required
                value={score}
                onChange={(event) => {
                  const next = [...scores];
                  next[index] = event.target.value;
                  setScores(next);
                }}
              />
            </Field>
          ))}
        </div>
        <div>
          <Button type="submit" disabled={busy}>
            {busy ? "Saving…" : "Save score"}
          </Button>
        </div>
      </form>
    </SectionCard>
  );
}
