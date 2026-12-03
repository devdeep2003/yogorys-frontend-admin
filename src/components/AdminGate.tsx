import { useState } from "react";
import type { FormEvent } from "react";
import { EVENT_TITLE } from "../utils/constants";
import { notifySuccess } from "../utils/notify";
import { setToken } from "../utils/token";
import { Button } from "./Button";
import { Field, TextInput } from "./Field";

export function AdminGate() {
  const [draft, setDraft] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim()) {
      setError("Enter the admin token.");
      return;
    }
    setToken(draft);
    notifySuccess("Admin panel unlocked for this tab.");
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
        autoComplete="off"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-orange-800">Admin panel</p>
        <h1 className="mt-2 font-serif text-2xl leading-snug text-stone-900">{EVENT_TITLE}</h1>
        <p className="mt-3 text-sm leading-6 text-stone-600">
          Enter the admin token to score, seed rounds, and export results. It stays in this browser tab
          only and is cleared when the tab closes.
        </p>
        <div className="mt-5">
          <Field label="Admin token">
            <TextInput
              type={visible ? "text" : "password"}
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                setError("");
              }}
              spellCheck={false}
              autoFocus
              placeholder="Paste the admin token"
            />
          </Field>
        </div>
        <label className="mt-3 flex items-center gap-2 text-sm text-stone-600">
          <input
            type="checkbox"
            checked={visible}
            onChange={(event) => setVisible(event.target.checked)}
            className="size-4 accent-orange-800"
          />
          Show token
        </label>
        {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
        <Button type="submit" className="mt-5 w-full">
          Unlock admin panel
        </Button>
      </form>
    </div>
  );
}
