import { useState } from "react";
import { downloadResultsCsv, fetchResultsJson } from "../api/export";
import { Button } from "../components/Button";
import { Field, SelectInput } from "../components/Field";
import { PageIntro, SectionCard } from "../components/SectionCard";
import { ROUND_TYPES, type RoundType } from "../types";
import { EVENT_TITLE } from "../utils/constants";
import { downloadJson } from "../utils/download";
import { columnOrder, formatCell, labelize, roundLabel, rowsFromExport } from "../utils/format";
import { runAction } from "../utils/notify";

export function ExportPage() {
  const [round, setRound] = useState<RoundType>("group");
  const [csvBusy, setCsvBusy] = useState(false);
  const [jsonBusy, setJsonBusy] = useState(false);
  const [preview, setPreview] = useState<unknown>(null);
  const [previewRound, setPreviewRound] = useState<RoundType | null>(null);
  const [generatedAt, setGeneratedAt] = useState("");

  async function onCsv() {
    setCsvBusy(true);
    await runAction(() => downloadResultsCsv(round), "CSV downloaded.");
    setCsvBusy(false);
  }

  async function onSummary() {
    setJsonBusy(true);
    const data = await runAction(() => fetchResultsJson(round), "Results summary loaded.");
    setJsonBusy(false);
    if (data === null) return;
    setPreview(data);
    setPreviewRound(round);
    setGeneratedAt(new Date().toLocaleString());
  }

  const summaryVisible = preview !== null && previewRound === round;
  const rows = summaryVisible ? rowsFromExport(preview) : null;
  const columns = rows ? columnOrder(rows) : [];

  return (
    <div>
      <PageIntro
        title="Export"
        subtitle="Download a CSV, or open a printable summary you can save as PDF from the browser print dialog."
      />
      <SectionCard title="Export results" hint="Choose the round, then download or preview. Printing uses the event title on the summary.">
        <div className="no-print grid gap-4 sm:max-w-xl">
          <Field label="Round">
            <SelectInput value={round} onChange={(event) => setRound(event.target.value as RoundType)}>
              {ROUND_TYPES.map((option) => (
                <option key={option} value={option}>
                  {roundLabel(option)}
                </option>
              ))}
            </SelectInput>
          </Field>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={() => void onCsv()} disabled={csvBusy}>
              {csvBusy ? "Downloading…" : "Download CSV"}
            </Button>
            <Button variant="secondary" onClick={() => void onSummary()} disabled={jsonBusy}>
              {jsonBusy ? "Loading…" : "Show printable summary"}
            </Button>
          </div>
        </div>

        {summaryVisible ? (
          <article id="print-summary" className="mt-6">
            <header className="border-b border-stone-200 pb-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-orange-800">Results</p>
              <h3 className="mt-1 font-serif text-2xl text-stone-950">{EVENT_TITLE}</h3>
              <p className="mt-1 text-sm text-stone-600">
                {roundLabel(round)} · generated {generatedAt}
              </p>
            </header>
            <div className="no-print mt-4 flex flex-wrap gap-2">
              <Button onClick={() => window.print()}>Print / Save PDF</Button>
              <Button
                variant="secondary"
                onClick={() => downloadJson(preview, `${EVENT_TITLE} - ${roundLabel(round)}.json`)}
              >
                Download JSON
              </Button>
            </div>
            {rows ? (
              rows.length === 0 ? (
                <p className="mt-4 text-sm text-stone-600">No rows in this export.</p>
              ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="min-w-full border-collapse text-left text-sm">
                  <thead>
                    <tr>
                      {columns.map((column) => (
                        <th
                          key={column}
                          className="border-b border-stone-300 px-2 py-2 text-xs font-semibold uppercase tracking-wide text-stone-500"
                        >
                          {labelize(column)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, index) => (
                      <tr key={index} className="border-b border-stone-100">
                        {columns.map((column) => (
                          <td key={column} className="px-2 py-2 align-top text-stone-800">
                            {formatCell(row[column])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-3 text-xs text-stone-500">{rows.length} rows</p>
              </div>
              )
            ) : (
              <pre className="mt-4 overflow-x-auto whitespace-pre-wrap rounded-xl bg-stone-50 p-4 text-xs text-stone-700">
                {JSON.stringify(preview, null, 2)}
              </pre>
            )}
          </article>
        ) : null}
      </SectionCard>
    </div>
  );
}
