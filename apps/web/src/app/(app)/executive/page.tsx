"use client";

import type { ExecutiveCount, ExecutiveFigures } from "@nurtw/contracts";
import { useRef } from "react";
import useSWR from "swr";

import { Button, ErrorNotice, Loading, PageHeader } from "@/components/ui";
import { ApiError, fetcher } from "@/lib/api";
import { barShare, countWords, quarterWords } from "@/lib/executive";

/**
 * The executive dashboard (roadmap item 72, PRD Requirement 13.9,
 * `QUESTIONS.md` GOV-27): the vehicle figures the Ministry of Transport is given,
 * for the Union's Chairman to present. Every figure comes from the API as the
 * Ministry would receive it, rounded and held back the same way; the page
 * recounts nothing. Counts only: no vehicle and no member is named, and nothing
 * is said of declaring. Whether a member count joins it waits on the Ministry's
 * letter (EXT-22).
 *
 * "Present" shows the figures full-screen; "Print" prints them alone, without the
 * sidebar (`data-print-root`, `globals.css`).
 */
export default function ExecutivePage() {
  const panel = useRef<HTMLElement>(null);
  const { data, error, isLoading } = useSWR<{ figures: ExecutiveFigures }>(
    "/reports/executive",
    fetcher,
  );
  const figures = data?.figures ?? null;
  const apiError = error instanceof ApiError ? error : null;

  function present() {
    void panel.current?.requestFullscreen?.().catch(() => {
      // A browser that refuses full screen leaves the page as it is.
    });
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Executive dashboard"
        description="The vehicle figures given to the Ministry of Transport, exactly as it receives them."
        actions={
          figures ? (
            <div className="flex gap-2" data-print-hide>
              <Button type="button" onClick={present}>
                Present
              </Button>
              <Button type="button" variant="secondary" onClick={() => window.print()}>
                Print
              </Button>
            </div>
          ) : null
        }
      />

      {apiError ? (
        <ErrorNotice message={apiError.message} requestId={apiError.requestId} />
      ) : null}

      {isLoading ? (
        <Loading label="Counting" />
      ) : figures ? (
        <section
          ref={panel}
          data-print-root
          aria-labelledby="executive-total"
          className="grid content-start gap-8 overflow-auto rounded-lg border border-line bg-surface p-6 sm:p-10"
        >
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              NURTW Anambra State Council · vehicles declared and onboarded
            </p>
            <p
              id="executive-total"
              className="mt-2 text-5xl font-semibold tabular-nums sm:text-7xl"
            >
              {figures.total.toLocaleString("en-GB")}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              As at{" "}
              {new Date(figures.countedAt).toLocaleString("en-GB", {
                dateStyle: "long",
                timeStyle: "short",
                timeZone: "Africa/Lagos",
              })}
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-3">
            <Breakdown
              title="By quarter"
              rows={figures.byQuarter.map((row) => ({
                key: row.period,
                label: quarterWords(row.period),
                count: row.count,
              }))}
            />
            <Breakdown
              title="By vehicle type"
              rows={figures.byCategory.map((row) => ({
                key: row.code,
                label: row.label,
                count: row.count,
              }))}
            />
            <Breakdown
              title="By zone"
              rows={figures.byZone.map((row) => ({
                key: row.id,
                label: row.name,
                count: row.count,
              }))}
            />
          </div>

          <div className="grid gap-2 border-t border-line pt-4 text-xs text-muted-foreground">
            <p>
              The total is exact. Figures by quarter, type, and zone are rounded
              to the nearest {figures.roundedToNearest}, and a figure too small
              to show is held back, as it is for the Ministry.
            </p>
            <p>{figures.statement}</p>
            <p>{figures.limitation}</p>
          </div>
        </section>
      ) : null}
    </div>
  );
}

function Breakdown({
  title,
  rows,
}: {
  title: string;
  rows: { key: string; label: string; count: ExecutiveCount }[];
}) {
  const counts = rows.map((row) => row.count);
  return (
    <div>
      <h2 className="text-sm font-semibold">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">Nothing to show.</p>
      ) : (
        <dl className="mt-3 grid gap-2.5">
          {rows.map((row) => (
            <div key={row.key} className="grid gap-1">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <dt className="text-muted-foreground">{row.label}</dt>
                <dd className="font-medium tabular-nums">{countWords(row.count)}</dd>
              </div>
              <div aria-hidden className="h-1.5 rounded-full bg-surface-muted">
                <div
                  className="h-1.5 rounded-full bg-primary"
                  style={{ width: `${barShare(row.count, counts)}%` }}
                />
              </div>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
