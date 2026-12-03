import type { ReactNode } from "react";

export function SectionCard({
  title,
  hint,
  children,
  action,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-stone-900">{title}</h3>
          {hint ? <p className="mt-1 text-sm text-stone-600">{hint}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function PageIntro({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-5">
      <h2 className="text-2xl font-semibold tracking-tight text-stone-900">{title}</h2>
      <p className="mt-1 max-w-3xl text-sm leading-6 text-stone-600">{subtitle}</p>
    </div>
  );
}

export function SlowNotice({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <p className="text-sm text-amber-800">
      Still working. The server may be waking up — this can take a minute.
    </p>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-stone-300 px-4 py-8 text-center text-sm text-stone-500">
      {children}
    </p>
  );
}

export function TableWrap({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-stone-200">
      <table className="min-w-full border-collapse text-left">{children}</table>
    </div>
  );
}

export const thClass =
  "whitespace-nowrap bg-stone-50 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-stone-500";
export const tdClass = "whitespace-nowrap px-3 py-2.5 align-middle text-sm text-stone-800";
