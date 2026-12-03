import { useEffect, useState } from "react";
import { findCandidateByChest } from "../api/candidates";
import { TextInput } from "./Field";

const LOOKUP_DELAY_MS = 400;

type LookupStatus = "idle" | "loading" | "found" | "missing" | "error";

export function ChestNumberInput({
  value,
  onChange,
  required = false,
  placeholder,
  inputClassName = "w-full sm:w-48",
}: {
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  placeholder?: string;
  inputClassName?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <TextInput
        required={required}
        inputMode="numeric"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClassName}
        autoComplete="off"
      />
      <ChestName value={value} />
    </div>
  );
}

function ChestName({ value }: { value: string }) {
  const query = value.trim();
  const lookup = useDebouncedChestName(query);
  const visible = lookup.query === query ? lookup : { query, status: "idle" as const, name: "" };

  if (!/^\d+$/.test(query) || visible.status === "idle") return null;

  const text =
    visible.status === "loading"
      ? "Looking up…"
      : visible.status === "found"
        ? visible.name
        : visible.status === "missing"
          ? "No candidate found"
          : "Could not look up name";

  const tone =
    visible.status === "found"
      ? "font-semibold text-stone-900"
      : visible.status === "missing"
        ? "text-amber-800"
        : "text-stone-500";

  return (
    <span aria-live="polite" className={`text-sm ${tone}`}>
      {text}
    </span>
  );
}

function useDebouncedChestName(query: string) {
  const [lookup, setLookup] = useState<{ query: string; status: LookupStatus; name: string }>({
    query: "",
    status: "idle",
    name: "",
  });

  useEffect(() => {
    if (!/^\d+$/.test(query)) return;
    let ignore = false;
    const timer = window.setTimeout(() => {
      setLookup({ query, status: "loading", name: "" });
      findCandidateByChest(Number(query))
        .then((candidate) => {
          if (ignore) return;
          setLookup({
            query,
            status: candidate ? "found" : "missing",
            name: candidate?.name ?? "",
          });
        })
        .catch(() => {
          if (!ignore) setLookup({ query, status: "error", name: "" });
        });
    }, LOOKUP_DELAY_MS);

    return () => {
      ignore = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  return lookup;
}
