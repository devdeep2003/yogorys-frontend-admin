import { useEffect, useState } from "react";
import { getReleases, releaseBracket, unreleaseBracket } from "../api/releases";
import { ApiError } from "../api/client";
import { Button } from "../components/Button";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { PageIntro, SectionCard, SlowNotice } from "../components/SectionCard";
import type { ReleaseStatus } from "../types";
import { errorMessage, notifyError, notifySuccess } from "../utils/notify";
import { useSlowNotice } from "../utils/useSlowNotice";

interface ConfirmState {
  title: string;
  message: string;
  confirmLabel: string;
  releaseKey: string;
}

function releaseLabel(releaseKey: string): string {
  if (releaseKey === "title") return "Title round";
  if (releaseKey === "coc") return "Champion of Champions";
  const parts = releaseKey.split(":");
  if (parts[0] === "group" && parts.length === 3) {
    const group = parts[1] === "SeniorM" ? "Senior M" : parts[1];
    const gender = parts[2] === "M" ? "Male" : parts[2] === "F" ? "Female" : parts[2];
    return `Group ${group} · ${gender}`;
  }
  return releaseKey;
}

function formatReleasedAt(value: string | null): string {
  if (!value) return "";
  const normalized = /(?:Z|[+-]\d{2}:\d{2})$/.test(value) ? value : `${value}Z`;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function scoredCount(row: ReleaseStatus): number {
  return Math.max(0, row.total_candidates - row.unscored_count);
}

export function ReleasesPage() {
  const [rows, setRows] = useState<ReleaseStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const slow = useSlowNotice(loading || busyKey !== null);

  async function load() {
    setLoading(true);
    try {
      setRows(await getReleases());
      setError(null);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function publish(releaseKey: string, force: boolean) {
    const label = releaseLabel(releaseKey);
    setBusyKey(releaseKey);
    try {
      await releaseBracket(releaseKey, force);
      notifySuccess(`${label} results released.`);
      setConfirm(null);
      setRows(await getReleases());
      setError(null);
    } catch (caught) {
      if (!force && caught instanceof ApiError && caught.status === 400) {
        const row = rows.find((item) => item.release_key === releaseKey);
        const waiting = row?.unscored_count ?? 0;
        setConfirm({
          title: "Release results early?",
          message:
            waiting > 0
              ? `${waiting} ${waiting === 1 ? "candidate is" : "candidates are"} still unscored. Release the current scores anyway?`
              : "Some candidates are still unscored. Release the current scores anyway?",
          confirmLabel: "Release anyway",
          releaseKey,
        });
      } else {
        notifyError(caught);
      }
    } finally {
      setBusyKey(null);
    }
  }

  function askRelease(row: ReleaseStatus) {
    if (row.unscored_count > 0) {
      setConfirm({
        title: "Release results early?",
        message: `${row.unscored_count} ${
          row.unscored_count === 1 ? "candidate is" : "candidates are"
        } still unscored. Release the current scores anyway?`,
        confirmLabel: "Release anyway",
        releaseKey: row.release_key,
      });
      return;
    }
    void publish(row.release_key, false);
  }

  async function hide(row: ReleaseStatus) {
    setBusyKey(row.release_key);
    try {
      await unreleaseBracket(row.release_key);
      notifySuccess(`${releaseLabel(row.release_key)} results hidden.`);
      setRows(await getReleases());
      setError(null);
    } catch (caught) {
      notifyError(caught);
    } finally {
      setBusyKey(null);
    }
  }

  async function confirmRelease() {
    if (!confirm) return;
    setConfirmBusy(true);
    await publish(confirm.releaseKey, true);
    setConfirmBusy(false);
  }

  const groupRows = rows.filter((row) => row.release_key.startsWith("group:"));
  const titleRow = rows.find((row) => row.release_key === "title") ?? null;
  const cocRow = rows.find((row) => row.release_key === "coc") ?? null;

  return (
    <div>
      <PageIntro
        title="Result Releases"
        subtitle="Public boards stay hidden until you release a bracket. Hide a bracket again if a score needs correcting."
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={() => void load()} disabled={loading}>
          {loading ? "Refreshing…" : "Refresh"}
        </Button>
        <SlowNotice show={slow} />
      </div>
      {error ? <p className="mb-4 text-sm text-red-800">{error}</p> : null}

      <div className="grid gap-4">
        <SectionCard
          title="Group brackets"
          hint="Groups A–G, male and female, and Senior M. Scores stay off the public board until you release that bracket."
        >
          {loading && rows.length === 0 ? (
            <p className="text-sm text-stone-600">Loading release status…</p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {groupRows.map((row) => (
                <ReleaseCard
                  key={row.release_key}
                  row={row}
                  busy={busyKey === row.release_key}
                  onRelease={() => askRelease(row)}
                  onHide={() => void hide(row)}
                />
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Title round results & scores"
          hint="Releases the public title winners and the title-round score breakdown together."
        >
          {titleRow ? (
            <ReleaseCard
              row={titleRow}
              busy={busyKey === titleRow.release_key}
              onRelease={() => askRelease(titleRow)}
              onHide={() => void hide(titleRow)}
            />
          ) : loading ? (
            <p className="text-sm text-stone-600">Loading release status…</p>
          ) : (
            <p className="text-sm text-stone-600">Title release status was not returned.</p>
          )}
        </SectionCard>

        <SectionCard
          title="Champion of Champions results & scores"
          hint="Releases the Champion of Champions winner and the CoC score breakdown together."
        >
          {cocRow ? (
            <ReleaseCard
              row={cocRow}
              busy={busyKey === cocRow.release_key}
              onRelease={() => askRelease(cocRow)}
              onHide={() => void hide(cocRow)}
            />
          ) : loading ? (
            <p className="text-sm text-stone-600">Loading release status…</p>
          ) : (
            <p className="text-sm text-stone-600">Champion of Champions release status was not returned.</p>
          )}
        </SectionCard>
      </div>

      <ConfirmDialog
        open={confirm !== null}
        title={confirm?.title ?? ""}
        message={confirm?.message ?? ""}
        confirmLabel={confirm?.confirmLabel ?? "Release anyway"}
        danger
        busy={confirmBusy}
        onConfirm={() => void confirmRelease()}
        onClose={() => {
          if (!confirmBusy) setConfirm(null);
        }}
      />
    </div>
  );
}

function ReleaseCard({
  row,
  busy,
  onRelease,
  onHide,
}: {
  row: ReleaseStatus;
  busy: boolean;
  onRelease: () => void;
  onHide: () => void;
}) {
  const scored = scoredCount(row);
  const when = formatReleasedAt(row.released_at);
  return (
    <article className="rounded-xl border border-stone-200 bg-stone-50 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="text-base font-semibold text-stone-900">{releaseLabel(row.release_key)}</h4>
          <p className="mt-1 text-sm tabular-nums text-stone-600">
            {scored} / {row.total_candidates} scored
          </p>
          {when ? <p className="mt-1 text-xs text-stone-500">Released {when}</p> : null}
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
            row.is_released ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-950"
          }`}
        >
          {row.is_released ? "Released" : "Hidden / Pending"}
        </span>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" onClick={onRelease} disabled={busy || row.is_released}>
          Release Results
        </Button>
        <Button size="sm" variant="danger" onClick={onHide} disabled={busy || !row.is_released}>
          Hide / Unrelease
        </Button>
      </div>
    </article>
  );
}
