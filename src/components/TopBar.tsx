import { useState } from "react";
import { checkHealth } from "../api/health";
import { apiHostLabel } from "../api/client";
import { EVENT_TITLE } from "../utils/constants";
import { notifyError, notifySuccess } from "../utils/notify";
import { clearToken } from "../utils/token";

type HealthStatus = "idle" | "checking" | "online" | "error";

const statusLabel: Record<HealthStatus, string> = {
  idle: "Not checked",
  checking: "Waking up...",
  online: "Online",
  error: "Error",
};

const statusTone: Record<HealthStatus, string> = {
  idle: "bg-stone-700 text-stone-100",
  checking: "bg-amber-300 text-amber-950",
  online: "bg-emerald-300 text-emerald-950",
  error: "bg-red-300 text-red-950",
};

export function TopBar() {
  const [status, setStatus] = useState<HealthStatus>("idle");

  async function onCheck() {
    setStatus("checking");
    try {
      const report = await checkHealth();
      setStatus("online");
      const seconds = Math.max(1, Math.round(report.elapsedMs / 1000));
      notifySuccess(
        report.elapsedMs > 5000 ? `API is online. Server woke up in ${seconds}s.` : "API is online.",
      );
    } catch (error) {
      setStatus("error");
      notifyError(error);
    }
  }

  return (
    <header className="no-print bg-stone-950 text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-serif text-xl leading-snug sm:text-2xl">
            {EVENT_TITLE} — Admin Panel
          </h1>
          <p className="mt-1 text-xs text-stone-400">{apiHostLabel()}</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={onCheck}
            disabled={status === "checking"}
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-semibold text-stone-950 hover:bg-amber-300 disabled:cursor-wait disabled:opacity-80"
          >
            Check API Health / Wake Server
          </button>
          <span
            aria-live="polite"
            className={`inline-flex min-h-11 items-center justify-center rounded-xl px-3 text-sm font-semibold ${statusTone[status]}`}
          >
            {statusLabel[status]}
          </span>
          <button
            type="button"
            onClick={clearToken}
            className="inline-flex min-h-11 items-center justify-center rounded-xl px-3 text-sm font-medium text-stone-200 hover:bg-white/10"
          >
            Change token
          </button>
        </div>
      </div>
    </header>
  );
}
