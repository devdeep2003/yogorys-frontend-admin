import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { createCandidate, deleteCandidate, getCandidates, updateCandidate } from "../api/candidates";
import { Button } from "../components/Button";
import { ChestNumberInput } from "../components/ChestNumberInput";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { Field, SelectInput, TextInput } from "../components/Field";
import { Modal } from "../components/Modal";
import {
  EmptyState,
  PageIntro,
  SectionCard,
  SlowNotice,
  TableWrap,
  tdClass,
  thClass,
} from "../components/SectionCard";
import { GENDERS, GROUPS, type Candidate, type Gender, type GroupName } from "../types";
import { formatScore, parseRequiredInteger } from "../utils/format";
import { errorMessage, notifyError, runAction } from "../utils/notify";
import { useSlowNotice } from "../utils/useSlowNotice";

const emptyForm = {
  name: "",
  chest_number: "",
  group_name: "" as GroupName | "",
  gender: "" as Gender | "",
  institute: "",
};

export function CandidatesPage() {
  const [groupFilter, setGroupFilter] = useState<GroupName | "">("");
  const [genderFilter, setGenderFilter] = useState<Gender | "">("");
  const [rows, setRows] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Candidate | null>(null);
  const [editForm, setEditForm] = useState(emptyForm);
  const [editSaving, setEditSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Candidate | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const slow = useSlowNotice(loading);

  useEffect(() => {
    let ignore = false;
    getCandidates({ group_name: groupFilter, gender: genderFilter })
      .then((data) => {
        if (!ignore) {
          setRows(sortCandidates(data));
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
  }, [groupFilter, genderFilter]);

  async function refresh() {
    setLoading(true);
    try {
      const data = await getCandidates({ group_name: groupFilter, gender: genderFilter });
      setRows(sortCandidates(data));
      setLoadError("");
    } catch (error) {
      setRows([]);
      setLoadError(errorMessage(error));
      notifyError(error);
    } finally {
      setLoading(false);
    }
  }

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const groupName = form.group_name;
    const gender = form.gender;
    const name = form.name.trim();
    const institute = form.institute.trim();
    const chestNumber = form.chest_number;
    if (!groupName || !gender) return;
    if (!name || !institute) {
      notifyError(new Error("Name and institute are required."));
      return;
    }
    setSaving(true);
    const created = await runAction(
      () =>
        createCandidate({
          name,
          chest_number: parseRequiredInteger(chestNumber, "Chest number"),
          group_name: groupName,
          gender,
          institute,
        }),
      "Candidate added.",
    );
    setSaving(false);
    if (!created) return;
    setForm(emptyForm);
    await refresh();
  }

  function openEdit(candidate: Candidate) {
    setEditing(candidate);
    setEditForm({
      name: candidate.name,
      chest_number: String(candidate.chest_number),
      group_name: isGroup(candidate.group_name) ? candidate.group_name : "",
      gender: isGender(candidate.gender) ? candidate.gender : "",
      institute: candidate.institute ?? "",
    });
  }

  async function onEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const groupName = editForm.group_name;
    const gender = editForm.gender;
    const name = editForm.name.trim();
    const institute = editForm.institute.trim();
    if (!editing || !groupName || !gender) return;
    if (!name || !institute) {
      notifyError(new Error("Name and institute are required."));
      return;
    }
    const chestNumber = editing.chest_number;
    setEditSaving(true);
    const saved = await runAction(
      () =>
        updateCandidate(chestNumber, {
          name,
          group_name: groupName,
          gender,
          institute,
        }),
      "Candidate updated.",
    );
    setEditSaving(false);
    if (!saved) return;
    setEditing(null);
    await refresh();
  }

  async function onDelete() {
    if (!pendingDelete) return;
    setDeleteBusy(true);
    const removed = await runAction(
      () => deleteCandidate(pendingDelete.chest_number),
      `Chest ${pendingDelete.chest_number} deleted.`,
    );
    setDeleteBusy(false);
    if (removed === null) return;
    setPendingDelete(null);
    await refresh();
  }

  return (
    <div>
      <PageIntro
        title="Candidates"
        subtitle="Register competitors, filter the list, and correct typos before a round. Delete no-shows or duplicate entries."
      />
      <div className="grid gap-4">
        <SectionCard title="Add candidate" hint="Chest number is permanent. Delete and add again if it is wrong.">
          <form onSubmit={onCreate} autoComplete="off" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Chest number">
              <ChestNumberInput
                required
                value={form.chest_number}
                onChange={(chestNumber) => setForm({ ...form, chest_number: chestNumber })}
                inputClassName="w-full"
              />
            </Field>
            <Field label="Name">
              <TextInput
                required
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
              />
            </Field>
            <Field label="Group">
              <SelectInput
                required
                value={form.group_name}
                onChange={(event) => setForm({ ...form, group_name: event.target.value as GroupName | "" })}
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
              <SelectInput
                required
                value={form.gender}
                onChange={(event) => setForm({ ...form, gender: event.target.value as Gender | "" })}
              >
                <option value="" disabled>
                  Select gender
                </option>
                {GENDERS.map((gender) => (
                  <option key={gender} value={gender}>
                    {gender === "M" ? "Male (M)" : "Female (F)"}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Institute">
              <TextInput
                required
                value={form.institute}
                onChange={(event) => setForm({ ...form, institute: event.target.value })}
              />
            </Field>
            <div className="flex items-end">
              <Button type="submit" disabled={saving} className="w-full sm:w-auto">
                {saving ? "Adding…" : "Add candidate"}
              </Button>
            </div>
          </form>
        </SectionCard>

        <SectionCard
          title="Candidate list"
          hint={loadError ? "Could not load candidates" : loading ? "Loading candidates…" : `${rows.length} shown`}
          action={
            <Button variant="secondary" size="sm" onClick={() => void refresh()} disabled={loading}>
              Refresh
            </Button>
          }
        >
          <div className="mb-4 grid gap-3 sm:grid-cols-2">
            <Field label="Filter by group">
              <SelectInput
                value={groupFilter}
                onChange={(event) => {
                  setGroupFilter(event.target.value as GroupName | "");
                  setLoading(true);
                }}
              >
                <option value="">All groups</option>
                {GROUPS.map((group) => (
                  <option key={group} value={group}>
                    {group}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Filter by gender">
              <SelectInput
                value={genderFilter}
                onChange={(event) => {
                  setGenderFilter(event.target.value as Gender | "");
                  setLoading(true);
                }}
              >
                <option value="">All genders</option>
                {GENDERS.map((gender) => (
                  <option key={gender} value={gender}>
                    {gender === "M" ? "Male (M)" : "Female (F)"}
                  </option>
                ))}
              </SelectInput>
            </Field>
          </div>
          <SlowNotice show={slow} />
          {loadError ? <p className="mb-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{loadError}</p> : null}
          {!loadError && rows.length === 0 && !loading ? (
            <EmptyState>No candidates match this filter.</EmptyState>
          ) : null}
          {rows.length > 0 ? (
            <TableWrap>
              <thead>
                <tr>
                  {["Chest", "Name", "Group", "Gender", "Institute", "Actual", "Total", "Tie-breaker", ""].map(
                    (heading) => (
                      <th key={heading || "actions"} className={`${thClass} ${heading === "Chest" ? "sticky left-0" : ""}`}>
                        {heading}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {rows.map((candidate) => (
                  <tr key={candidate.id} className="border-t border-stone-100">
                    <td className={`${tdClass} sticky left-0 bg-white font-semibold tabular-nums`}>
                      {candidate.chest_number}
                    </td>
                    <td className={`${tdClass} whitespace-normal`}>{candidate.name}</td>
                    <td className={tdClass}>{candidate.group_name}</td>
                    <td className={tdClass}>{candidate.gender}</td>
                    <td className={`${tdClass} max-w-48 whitespace-normal`}>{candidate.institute || "—"}</td>
                    <td className={`${tdClass} tabular-nums`}>{formatScore(candidate.actual_score)}</td>
                    <td className={`${tdClass} tabular-nums`}>{formatScore(candidate.total_score)}</td>
                    <td className={`${tdClass} tabular-nums`}>{formatScore(candidate.tie_breaker_score)}</td>
                    <td className={tdClass}>
                      <div className="flex gap-2">
                        <Button size="sm" variant="secondary" onClick={() => openEdit(candidate)}>
                          Edit
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => setPendingDelete(candidate)}>
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          ) : null}
        </SectionCard>
      </div>

      {editing ? (
        <Modal title={`Edit chest ${editing.chest_number}`} onClose={() => setEditing(null)}>
          <form onSubmit={onEdit} autoComplete="off" className="grid gap-4">
            <p className="text-sm text-stone-600">
              Chest number cannot be changed. Delete this entry and add it again if the number is wrong.
            </p>
            <Field label="Name">
              <TextInput
                required
                value={editForm.name}
                onChange={(event) => setEditForm({ ...editForm, name: event.target.value })}
              />
            </Field>
            <Field label="Group">
              <SelectInput
                required
                value={editForm.group_name}
                onChange={(event) =>
                  setEditForm({ ...editForm, group_name: event.target.value as GroupName | "" })
                }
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
              <SelectInput
                required
                value={editForm.gender}
                onChange={(event) => setEditForm({ ...editForm, gender: event.target.value as Gender | "" })}
              >
                <option value="" disabled>
                  Select gender
                </option>
                {GENDERS.map((gender) => (
                  <option key={gender} value={gender}>
                    {gender === "M" ? "Male (M)" : "Female (F)"}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Institute">
              <TextInput
                required
                value={editForm.institute}
                onChange={(event) => setEditForm({ ...editForm, institute: event.target.value })}
              />
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setEditing(null)} disabled={editSaving}>
                Cancel
              </Button>
              <Button type="submit" disabled={editSaving}>
                {editSaving ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </form>
        </Modal>
      ) : null}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete candidate"
        message={
          pendingDelete
            ? `Delete chest ${pendingDelete.chest_number} (${pendingDelete.name})? Use this for no-shows or duplicate entries. This cannot be undone.`
            : ""
        }
        confirmLabel="Delete"
        danger
        busy={deleteBusy}
        onConfirm={() => void onDelete()}
        onClose={() => {
          if (!deleteBusy) setPendingDelete(null);
        }}
      />
    </div>
  );
}

function sortCandidates(data: Candidate[]) {
  return [...data].sort((a, b) => a.chest_number - b.chest_number);
}

function isGroup(value: string): value is GroupName {
  return GROUPS.some((group) => group === value);
}

function isGender(value: string): value is Gender {
  return GENDERS.some((gender) => gender === value);
}
