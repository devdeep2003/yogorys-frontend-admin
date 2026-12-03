import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  addCocCandidate,
  addTitleCandidate,
  declareCocWinner,
  declareTitleWinner,
  getCocCandidates,
  getTitleCandidates,
  removeCocCandidate,
  removeTitleCandidate,
  seedCocRound,
  seedTitleRound,
} from "../api/rounds";
import { Button } from "../components/Button";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { ChestNumberInput } from "../components/ChestNumberInput";
import { Field, SelectInput } from "../components/Field";
import {
  EmptyState,
  PageIntro,
  SectionCard,
  SlowNotice,
  TableWrap,
  tdClass,
  thClass,
} from "../components/SectionCard";
import { TITLE_OPTIONS, type RoundCandidate, type TitleName } from "../types";
import { formatScore, parseRequiredInteger, readSeedResult } from "../utils/format";
import { errorMessage, notifyError, runAction } from "../utils/notify";
import { useSlowNotice } from "../utils/useSlowNotice";

interface ConfirmState {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  run: () => Promise<unknown>;
}

export function RoundsPage() {
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [titleSeed, setTitleSeed] = useState<unknown>(null);
  const [cocSeed, setCocSeed] = useState<unknown>(null);

  async function runConfirm() {
    if (!confirm) return;
    setConfirmBusy(true);
    const result = await confirm.run();
    setConfirmBusy(false);
    if (result !== null) setConfirm(null);
  }

  return (
    <div>
      <PageIntro
        title="Title & Champion of Champions"
        subtitle="Seed each round from the group results, then add, remove, or declare a winner when a tie is broken off screen."
      />
      <div className="grid gap-4">
        <SectionCard title="Seed rounds" hint="Seeding adds the qualifying candidates. Check the count before you move on.">
          <div className="grid gap-3 sm:grid-cols-2">
            <Button
              onClick={() =>
                setConfirm({
                  title: "Seed title round",
                  message: "Seed the title round from the current group results?",
                  confirmLabel: "Seed title round",
                  run: async () => {
                    const result = await runAction(seedTitleRound, "Title round seeded.");
                    if (result !== null) setTitleSeed(result ?? {});
                    return result;
                  },
                })
              }
            >
              Seed Title Round
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                setConfirm({
                  title: "Seed Champion of Champions",
                  message: "Seed the Champion of Champions round from the current results?",
                  confirmLabel: "Seed CoC round",
                  run: async () => {
                    const result = await runAction(seedCocRound, "Champion of Champions round seeded.");
                    if (result !== null) setCocSeed(result ?? {});
                    return result;
                  },
                })
              }
            >
              Seed CoC Round
            </Button>
          </div>
          <div className="mt-4 grid gap-3 lg:grid-cols-2">
            <SeedResult title="Title round" data={titleSeed} />
            <SeedResult title="Champion of Champions" data={cocSeed} />
          </div>
        </SectionCard>

        <TitleRoundPanel
          ask={setConfirm}
        />
        <CocRoundPanel ask={setConfirm} />
      </div>

      <ConfirmDialog
        open={confirm !== null}
        title={confirm?.title ?? ""}
        message={confirm?.message ?? ""}
        confirmLabel={confirm?.confirmLabel ?? "Confirm"}
        danger={confirm?.danger}
        busy={confirmBusy}
        onConfirm={() => void runConfirm()}
        onClose={() => {
          if (!confirmBusy) setConfirm(null);
        }}
      />
    </div>
  );
}

function SeedResult({ title, data }: { title: string; data: unknown }) {
  if (data == null) return null;
  const summary = readSeedResult(data);
  const showRaw = summary.count == null && summary.chests.length === 0;
  return (
    <div className="rounded-xl bg-stone-50 p-4 text-sm">
      <p className="font-semibold text-stone-900">{title}</p>
      <p className="mt-2 text-stone-700">
        Added count: <span className="font-semibold tabular-nums">{summary.count ?? "—"}</span>
      </p>
      <p className="mt-1 text-stone-700">
        Chest numbers: {summary.chests.length > 0 ? summary.chests.join(", ") : "—"}
      </p>
      {showRaw ? (
        <pre className="mt-2 overflow-x-auto whitespace-pre-wrap text-xs text-stone-600">
          {JSON.stringify(summary.raw, null, 2)}
        </pre>
      ) : null}
    </div>
  );
}

function TitleRoundPanel({ ask }: { ask: (state: ConfirmState) => void }) {
  const [title, setTitle] = useState<TitleName | "">("");
  const [rows, setRows] = useState<RoundCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [chest, setChest] = useState("");
  const [adding, setAdding] = useState(false);
  const slow = useSlowNotice(loading);

  async function load() {
    setLoading(true);
    try {
      setRows(await getTitleCandidates(title));
      setLoadError("");
    } catch (error) {
      setRows([]);
      setLoadError(errorMessage(error));
      notifyError(error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let ignore = false;
    getTitleCandidates(title)
      .then((data) => {
        if (!ignore) {
          setRows(data);
          setLoadError("");
        }
      })
      .catch((error: unknown) => {
        if (!ignore) {
          setRows([]);
          setLoadError(errorMessage(error));
          notifyError(error);
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [title]);

  async function onAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAdding(true);
    const added = await runAction(
      () => addTitleCandidate(parseRequiredInteger(chest, "Chest number")),
      "Candidate added to the title round.",
    );
    setAdding(false);
    if (!added) return;
    setChest("");
    await load();
  }

  return (
    <SectionCard
      title="Title round list"
      hint={loadError ? "Could not load the title round" : loading ? "Loading title round…" : `${rows.length} candidates`}
      action={
        <Button variant="secondary" size="sm" onClick={() => void load()} disabled={loading}>
          Refresh
        </Button>
      }
    >
      <div className="mb-4 grid gap-3 lg:grid-cols-[16rem_1fr] lg:items-end">
        <Field label="Title">
          <SelectInput
            value={title}
            onChange={(event) => {
              setTitle(event.target.value as TitleName | "");
              setLoading(true);
            }}
          >
            <option value="">All titles</option>
            {TITLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </SelectInput>
        </Field>
        <form onSubmit={onAdd} autoComplete="off" className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <Field label="Manual add">
            <ChestNumberInput
              required
              placeholder="Chest number"
              value={chest}
              onChange={setChest}
              inputClassName="w-full sm:w-40"
            />
          </Field>
          <Button type="submit" disabled={adding}>
            {adding ? "Adding…" : "Add"}
          </Button>
        </form>
      </div>
      <SlowNotice show={slow} />
      {loadError ? <p className="mb-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{loadError}</p> : null}
      <RoundTable
        rows={rows}
        loading={loading}
        loadError={Boolean(loadError)}
        empty="No title-round candidates for this filter."
        onDeclare={(candidate) =>
          ask({
            title: "Declare title winner",
            message: `Declare chest ${candidate.chest_number} (${candidate.name}) as the winner? This sets won_title for an off-screen tie-break.`,
            confirmLabel: "Declare winner",
            run: async () => {
              const saved = await runAction(
                () => declareTitleWinner(candidate.chest_number),
                `Chest ${candidate.chest_number} declared title winner.`,
              );
              if (saved) await load();
              return saved;
            },
          })
        }
        onRemove={(candidate) =>
          ask({
            title: "Remove from title round",
            message: `Remove chest ${candidate.chest_number} (${candidate.name}) from the title round?`,
            confirmLabel: "Remove",
            danger: true,
            run: async () => {
              const removed = await runAction(
                () => removeTitleCandidate(candidate.chest_number),
                `Chest ${candidate.chest_number} removed from the title round.`,
              );
              if (removed !== null) await load();
              return removed;
            },
          })
        }
      />
    </SectionCard>
  );
}

function CocRoundPanel({ ask }: { ask: (state: ConfirmState) => void }) {
  const [rows, setRows] = useState<RoundCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [chest, setChest] = useState("");
  const [adding, setAdding] = useState(false);
  const slow = useSlowNotice(loading);

  async function load() {
    setLoading(true);
    try {
      setRows(await getCocCandidates());
      setLoadError("");
    } catch (error) {
      setRows([]);
      setLoadError(errorMessage(error));
      notifyError(error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let ignore = false;
    getCocCandidates()
      .then((data) => {
        if (!ignore) {
          setRows(data);
          setLoadError("");
        }
      })
      .catch((error: unknown) => {
        if (!ignore) {
          setRows([]);
          setLoadError(errorMessage(error));
          notifyError(error);
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  async function onAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAdding(true);
    const added = await runAction(
      () => addCocCandidate(parseRequiredInteger(chest, "Chest number")),
      "Candidate added to Champion of Champions.",
    );
    setAdding(false);
    if (!added) return;
    setChest("");
    await load();
  }

  return (
    <SectionCard
      title="Champion of Champions"
      hint={
        loadError ? "Could not load Champion of Champions" : loading ? "Loading Champion of Champions…" : `${rows.length} candidates`
      }
      action={
        <Button variant="secondary" size="sm" onClick={() => void load()} disabled={loading}>
          Refresh
        </Button>
      }
    >
      <form onSubmit={onAdd} autoComplete="off" className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end">
        <Field label="Manual add">
          <ChestNumberInput
            required
            placeholder="Chest number"
            value={chest}
            onChange={setChest}
            inputClassName="w-full sm:w-40"
          />
        </Field>
        <Button type="submit" disabled={adding}>
          {adding ? "Adding…" : "Add"}
        </Button>
      </form>
      <SlowNotice show={slow} />
      {loadError ? <p className="mb-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{loadError}</p> : null}
      <RoundTable
        rows={rows}
        loading={loading}
        loadError={Boolean(loadError)}
        empty="No Champion of Champions candidates yet."
        onDeclare={(candidate) =>
          ask({
            title: "Declare Champion of Champions",
            message: `Declare chest ${candidate.chest_number} (${candidate.name}) as the winner? This sets won_title for an off-screen tie-break.`,
            confirmLabel: "Declare winner",
            run: async () => {
              const saved = await runAction(
                () => declareCocWinner(candidate.chest_number),
                `Chest ${candidate.chest_number} declared Champion of Champions.`,
              );
              if (saved) await load();
              return saved;
            },
          })
        }
        onRemove={(candidate) =>
          ask({
            title: "Remove from Champion of Champions",
            message: `Remove chest ${candidate.chest_number} (${candidate.name}) from Champion of Champions?`,
            confirmLabel: "Remove",
            danger: true,
            run: async () => {
              const removed = await runAction(
                () => removeCocCandidate(candidate.chest_number),
                `Chest ${candidate.chest_number} removed from Champion of Champions.`,
              );
              if (removed !== null) await load();
              return removed;
            },
          })
        }
      />
    </SectionCard>
  );
}

function RoundTable({
  rows,
  loading,
  loadError = false,
  empty,
  onDeclare,
  onRemove,
}: {
  rows: RoundCandidate[];
  loading: boolean;
  loadError?: boolean;
  empty: string;
  onDeclare: (candidate: RoundCandidate) => void;
  onRemove: (candidate: RoundCandidate) => void;
}) {
  if (loadError) return null;
  if (rows.length === 0 && !loading) return <EmptyState>{empty}</EmptyState>;
  if (rows.length === 0) return null;

  return (
    <TableWrap>
      <thead>
        <tr>
          {["Chest", "Name", "Group", "Gender", "Institute", "Total", "Actual", "Winner", ""].map((heading) => (
            <th key={heading || "actions"} className={thClass}>
              {heading}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((candidate) => (
          <tr
            key={candidate.id}
            className={`border-t border-stone-100 ${candidate.won_title ? "bg-amber-50" : ""}`}
          >
            <td className={`${tdClass} font-semibold tabular-nums`}>{candidate.chest_number}</td>
            <td className={`${tdClass} whitespace-normal`}>{candidate.name}</td>
            <td className={tdClass}>{candidate.group_name}</td>
            <td className={tdClass}>{candidate.gender}</td>
            <td className={`${tdClass} max-w-48 whitespace-normal`}>{candidate.institute || "—"}</td>
            <td className={`${tdClass} tabular-nums`}>{formatScore(candidate.total_score)}</td>
            <td className={`${tdClass} tabular-nums`}>{formatScore(candidate.actual_score)}</td>
            <td className={tdClass}>{candidate.won_title ? "Winner" : "—"}</td>
            <td className={tdClass}>
              <div className="flex flex-col gap-1 sm:flex-row">
                <Button size="sm" onClick={() => onDeclare(candidate)} disabled={candidate.won_title === true}>
                  Declare winner
                </Button>
                <Button size="sm" variant="danger" onClick={() => onRemove(candidate)}>
                  Remove
                </Button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </TableWrap>
  );
}
