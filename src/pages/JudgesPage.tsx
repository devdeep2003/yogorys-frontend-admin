import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { createJudge, listJudges, updateLiveGroup } from "../api/judges";
import { Button } from "../components/Button";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { Field, SelectInput, TextInput } from "../components/Field";
import {
  EmptyState,
  PageIntro,
  SectionCard,
  SlowNotice,
} from "../components/SectionCard";
import {
  GENDERS,
  GROUPS,
  JUDGE_STATUSES,
  type Gender,
  type GroupName,
  type Judge,
  type JudgeStatus,
} from "../types";
import { flattenRecord, labelize, parseRequiredInteger } from "../utils/format";
import { errorMessage, notifyError, runAction } from "../utils/notify";
import { useSlowNotice } from "../utils/useSlowNotice";

export function JudgesPage() {
  const [judges, setJudges] = useState<Judge[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [name, setName] = useState("");
  const [adding, setAdding] = useState(false);
  const [judgeId, setJudgeId] = useState("");
  const [groupName, setGroupName] = useState<GroupName | "">("");
  const [gender, setGender] = useState<Gender | "">("");
  const [slot, setSlot] = useState("");
  const [status, setStatus] = useState<JudgeStatus>("active");
  const [assigning, setAssigning] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const slow = useSlowNotice(loading);

  async function load() {
    setLoading(true);
    try {
      const data = await listJudges();
      setJudges([...data].sort((a, b) => a.id - b.id));
      setLoadError("");
    } catch (error) {
      setJudges([]);
      setLoadError(errorMessage(error));
      notifyError(error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let ignore = false;
    listJudges()
      .then((data) => {
        if (!ignore) {
          setJudges([...data].sort((a, b) => a.id - b.id));
          setLoadError("");
        }
      })
      .catch((error: unknown) => {
        if (!ignore) {
          setJudges([]);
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
    const created = await runAction(() => createJudge(name.trim()), "Judge added.");
    setAdding(false);
    if (!created) return;
    setName("");
    await load();
  }

  function onAssign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!judgeId || !groupName) return;
    setConfirmOpen(true);
  }

  async function confirmAssign() {
    if (!groupName) return;
    setAssigning(true);
    const selected = judges.find((judge) => judge.id === Number(judgeId));
    const saved = await runAction(
      () =>
        updateLiveGroup({
          judge_id: parseRequiredInteger(judgeId, "Judge"),
          group_name: groupName,
          gender: gender || null,
          judge_slot: slot ? parseRequiredInteger(slot, "Judge slot") : null,
          status,
        }),
      `Live assignment updated${selected ? ` for ${selected.judge_name}` : ""}.`,
    );
    setAssigning(false);
    if (!saved) return;
    setConfirmOpen(false);
    await load();
  }

  const selected = judges.find((judge) => String(judge.id) === judgeId);

  return (
    <div>
      <PageIntro
        title="Judges"
        subtitle="Add judges, then point each one at the group they are scoring right now. Mark a judge cleared when they leave the floor."
      />
      <div className="grid gap-4">
        <SectionCard title="Add judge">
          <form onSubmit={onAdd} autoComplete="off" className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="sm:w-80">
              <Field label="Judge name">
                <TextInput required value={name} onChange={(event) => setName(event.target.value)} />
              </Field>
            </div>
            <Button type="submit" disabled={adding}>
              {adding ? "Adding…" : "Add judge"}
            </Button>
          </form>
        </SectionCard>

        <SectionCard
          title="Live group assignment"
          hint="Gender and judge slot are optional. Status active puts the judge on the floor; cleared takes them off."
        >
          <form onSubmit={onAssign} autoComplete="off" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Judge">
              <SelectInput required value={judgeId} onChange={(event) => setJudgeId(event.target.value)}>
                <option value="" disabled>
                  {judges.length === 0 ? "Add a judge first" : "Select judge"}
                </option>
                {judges.map((judge) => (
                  <option key={judge.id} value={judge.id}>
                    {judge.id} — {judge.judge_name}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Group">
              <SelectInput
                required
                value={groupName}
                onChange={(event) => setGroupName(event.target.value as GroupName | "")}
              >
                <option value="" disabled>
                  Select group
                </option>
                {GROUPS.map((group) => (
                  <option key={group} value={group}>
                    {group}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Gender">
              <SelectInput value={gender} onChange={(event) => setGender(event.target.value as Gender | "")}>
                <option value="">Not set</option>
                {GENDERS.map((option) => (
                  <option key={option} value={option}>
                    {option === "M" ? "Male (M)" : "Female (F)"}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Judge slot">
              <SelectInput value={slot} onChange={(event) => setSlot(event.target.value)}>
                <option value="">Not set</option>
                {[1, 2, 3, 4, 5].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Status">
              <SelectInput
                value={status}
                onChange={(event) => setStatus(event.target.value as JudgeStatus)}
              >
                {JUDGE_STATUSES.map((option) => (
                  <option key={option} value={option}>
                    {option === "active" ? "Active" : "Cleared"}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <div className="flex items-end">
              <Button type="submit" disabled={judges.length === 0}>
                Update assignment
              </Button>
            </div>
          </form>
        </SectionCard>

        <SectionCard
          title="Current judges"
          hint={loadError ? "Could not load judges" : loading ? "Loading judges…" : `${judges.length} judges`}
          action={
            <Button variant="secondary" size="sm" onClick={() => void load()} disabled={loading}>
              Refresh
            </Button>
          }
        >
          <SlowNotice show={slow} />
          {loadError ? <p className="mb-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{loadError}</p> : null}
          {!loadError && judges.length === 0 && !loading ? <EmptyState>No judges yet.</EmptyState> : null}
          <div className="grid gap-3">
            {judges.map((judge) => (
              <article key={judge.id} className="rounded-xl border border-stone-200 p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-semibold text-stone-900">
                    #{judge.id} · {judge.judge_name}
                  </h3>
                </div>
                <AssignmentDetails value={judge.group_judge_id_match} />
              </article>
            ))}
          </div>
        </SectionCard>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Update live assignment"
        message={`Set ${selected?.judge_name ?? "this judge"} on group ${groupName}${
          gender ? `, ${gender}` : ""
        }${slot ? `, slot ${slot}` : ""} as ${status}?`}
        confirmLabel={status === "cleared" ? "Clear judge" : "Update assignment"}
        danger={status === "cleared"}
        busy={assigning}
        onConfirm={() => void confirmAssign()}
        onClose={() => {
          if (!assigning) setConfirmOpen(false);
        }}
      />
    </div>
  );
}

function AssignmentDetails({ value }: { value: unknown }) {
  const rows = flattenRecord(value);
  if (rows.length === 0) {
    return <p className="mt-2 text-sm text-stone-500">No live assignment</p>;
  }
  return (
    <dl className="mt-3 grid gap-2 sm:grid-cols-2">
      {rows.map((row) => (
        <div key={`${row.label}-${row.value}`} className="rounded-lg bg-stone-50 px-3 py-2">
          <dt className="text-xs uppercase tracking-wide text-stone-500">{labelize(row.label)}</dt>
          <dd className="mt-0.5 text-sm font-medium text-stone-900">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
