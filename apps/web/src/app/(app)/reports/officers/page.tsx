"use client";

import type { OfficerHistory, OnboardedVehicles } from "@nurtw/contracts";
import { Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";

import {
  Button,
  EmptyState,
  ErrorNotice,
  ListToolbar,
  Loading,
  PageHeader,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TextInput,
} from "@/components/ui";
import { ApiError, fetcher } from "@/lib/api";
import { lagosDay } from "@/lib/lagos-day";
import { percent, rangeQuery } from "@/lib/officer-history";

/** The total first, and its split beneath. */
function Split({
  counts,
  imported,
  added,
}: {
  counts: OnboardedVehicles;
  imported: string;
  added: string;
}) {
  return (
    <span className="grid">
      <span>{counts.total.toLocaleString("en-GB")}</span>
      <span className="text-xs font-normal text-muted-foreground">
        {counts.imported.toLocaleString("en-GB")} {imported} ·{" "}
        {counts.added.toLocaleString("en-GB")} {added}
      </span>
    </span>
  );
}

/**
 * Each officer's work from the start to date (item 75, `QUESTIONS.md` GOV-29).
 *
 * One line per officer for any range, "since the start" by default: vehicles
 * onboarded (legacy and new) and their share of all onboarded, vehicles added,
 * members registered, and stickers assigned (imported register and new stock,
 * replacements included). Over the records in the reader's own area. A name
 * opens the vehicles and members behind the counts. Nothing about declaring.
 */
export default function OfficerHistoryPage() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState(lagosDay(new Date()));

  const { data, error, isLoading } = useSWR<{ history: OfficerHistory }>(
    `/reports/officers${rangeQuery({ from, to })}`,
    fetcher,
    { keepPreviousData: true },
  );
  const apiError = error instanceof ApiError ? error : null;
  const history = data?.history;
  const detailQuery = rangeQuery({ from, to });

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Each officer's work"
        description="Every officer's work for the days chosen, from the start by default: vehicles onboarded and their share of all, vehicles added, members registered, and stickers assigned. A replacement sticker counts as assigned but not as a second onboarding. Open an officer to see the vehicles and members behind the numbers."
      />

      <ListToolbar
        count={
          history
            ? `${history.rows.length} ${history.rows.length === 1 ? "officer" : "officers"}`
            : undefined
        }
      >
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <label htmlFor="from">From</label>
          <TextInput
            id="from"
            type="date"
            value={from}
            max={to}
            onChange={(event) => setFrom(event.target.value)}
          />
          <label htmlFor="to">to</label>
          <TextInput
            id="to"
            type="date"
            value={to}
            min={from || undefined}
            onChange={(event) => setTo(event.target.value)}
          />
          {from ? (
            <Button type="button" variant="ghost" size="sm" onClick={() => setFrom("")}>
              Since the start
            </Button>
          ) : (
            <span>since the start</span>
          )}
        </div>
      </ListToolbar>

      {apiError ? (
        <ErrorNotice
          message={
            apiError.status === 400
              ? "Choose real days, the first before the last."
              : apiError.message
          }
          requestId={apiError.requestId}
        />
      ) : null}

      {isLoading && !history ? (
        <Loading />
      ) : history && history.rows.length === 0 ? (
        <EmptyState
          icon={<Users aria-hidden />}
          title="No officer's work in those days"
          description="Nothing was onboarded, added, registered, or assigned in those days, in your area of responsibility."
        />
      ) : history ? (
        <Table stacked className="sm:min-w-[52rem]">
          <TableHead>
            <tr>
              <TableHeader>Officer</TableHeader>
              <TableHeader>Vehicles onboarded</TableHeader>
              <TableHeader>Share</TableHeader>
              <TableHeader>Vehicles added</TableHeader>
              <TableHeader>Members registered</TableHeader>
              <TableHeader>Stickers assigned</TableHeader>
            </tr>
          </TableHead>
          <TableBody>
            {history.rows.map((row) => (
              <TableRow key={row.officer.id}>
                <TableCell>
                  <Link
                    href={`/reports/officers/${row.officer.id}${detailQuery}`}
                    className="font-medium text-link underline-offset-2 hover:underline"
                  >
                    {row.officer.name}
                  </Link>
                </TableCell>
                <TableCell label="Vehicles onboarded" className="tabular-nums">
                  <Split counts={row.vehiclesOnboarded} imported="legacy" added="new" />
                </TableCell>
                <TableCell label="Share" className="tabular-nums">
                  {percent(row.share)}
                </TableCell>
                <TableCell label="Vehicles added" className="tabular-nums">
                  {row.vehiclesRecorded.toLocaleString("en-GB")}
                </TableCell>
                <TableCell label="Members registered" className="tabular-nums">
                  {row.membersRegistered.toLocaleString("en-GB")}
                </TableCell>
                <TableCell label="Stickers assigned" className="tabular-nums">
                  <Split
                    counts={row.stickersAssigned}
                    imported="imported register"
                    added="new stock"
                  />
                </TableCell>
              </TableRow>
            ))}
            <TableRow>
              <TableCell className="font-semibold">Total</TableCell>
              <TableCell label="Vehicles onboarded" className="font-semibold tabular-nums">
                <Split
                  counts={history.totals.vehiclesOnboarded}
                  imported="legacy"
                  added="new"
                />
              </TableCell>
              <TableCell label="Share" className="font-semibold tabular-nums">
                {history.totals.vehiclesOnboarded.total > 0 ? "100%" : "—"}
              </TableCell>
              <TableCell label="Vehicles added" className="font-semibold tabular-nums">
                {history.totals.vehiclesRecorded.toLocaleString("en-GB")}
              </TableCell>
              <TableCell label="Members registered" className="font-semibold tabular-nums">
                {history.totals.membersRegistered.toLocaleString("en-GB")}
              </TableCell>
              <TableCell label="Stickers assigned" className="font-semibold tabular-nums">
                <Split
                  counts={history.totals.stickersAssigned}
                  imported="imported register"
                  added="new stock"
                />
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      ) : null}
    </div>
  );
}
