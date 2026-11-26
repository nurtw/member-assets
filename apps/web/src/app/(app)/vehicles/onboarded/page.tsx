"use client";

import {
  BULK_DECLARE_LIMIT,
  type DeclareManyVehiclesResult,
  type OnboardedVehiclesResponse,
} from "@nurtw/contracts";
import { Bus } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import useSWR from "swr";

import {
  Button,
  EmptyState,
  ErrorNotice,
  ListToolbar,
  Loading,
  Notice,
  PageHeader,
  Select,
  StatusChip,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TextInput,
} from "@/components/ui";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ApiError, api, fetcher } from "@/lib/api";
import { chunk, isTickable, skipWords } from "@/lib/bulk-declare";
import {
  onboardedQuery,
  stickerOriginWords,
  type OnboardedFilters,
} from "@/lib/onboarded-vehicles";

const PAGE = 50;

/**
 * Every vehicle with a sticker attached, for the super administrator (roadmap
 * item 71, PRD Requirement 9.15, `QUESTIONS.md` VEH-47): imported or added,
 * declared or not, with a driver or without. Ticked rows are declared through
 * item 63's bulk act; a driver is linked or changed on the vehicle's own page.
 *
 * The API answers only a holder of `vehicle.declare`, which only the super
 * administrator holds (VEH-43), so the status and the declared date are always
 * there to show. Each sticker's origin says "Imported register" or "New stock"
 * (GOV-21, amended for this list alone). No owner, telephone, address, or chassis
 * number: the API does not select them.
 */
export default function OnboardedVehiclesPage() {
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [vehicle, setVehicle] = useState<OnboardedFilters["vehicle"]>("");
  const [declared, setDeclared] = useState<OnboardedFilters["declared"]>("");
  const [noDriver, setNoDriver] = useState(false);
  const [offset, setOffset] = useState(0);
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
  const [confirming, setConfirming] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [result, setResult] = useState<{
    declared: number;
    skipped: DeclareManyVehiclesResult["skipped"];
  } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(q.trim());
      setOffset(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [q]);

  const { data, error, isLoading, mutate } = useSWR<OnboardedVehiclesResponse>(
    `/reports/onboarded-vehicles?${onboardedQuery({
      q: debouncedQ,
      vehicle,
      declared,
      noDriver,
      offset,
      limit: PAGE,
    })}`,
    fetcher,
    { keepPreviousData: true },
  );
  const apiError = error instanceof ApiError ? error : null;
  const vehicles = data?.vehicles ?? [];
  const total = data?.total ?? 0;
  const narrowed = Boolean(debouncedQ || vehicle || declared || noDriver);

  // What is acted on is always the ticked rows still shown and still declarable.
  const tickable = vehicles.filter(isTickable);
  const chosen = tickable.filter((row) => ticked.has(row.id));

  function toggle(id: string) {
    const next = new Set(ticked);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setTicked(next);
  }

  function filtered<T>(set: (value: T) => void) {
    return (value: T) => {
      set(value);
      setOffset(0);
      setTicked(new Set());
    };
  }

  /** Declares the ticked vehicles, in requests the API accepts. */
  async function declareChosen() {
    const ids = chosen.map((row) => row.id);
    let count = 0;
    const skipped: DeclareManyVehiclesResult["skipped"] = [];
    try {
      for (const part of chunk(ids, BULK_DECLARE_LIMIT)) {
        setProgress(`Declared ${count + skipped.length} of ${ids.length}…`);
        const answer = await api.post<DeclareManyVehiclesResult>(
          "/vehicles/declare-many",
          { vehicleIds: part },
        );
        count += answer.declared;
        skipped.push(...answer.skipped);
      }
    } finally {
      // Whatever was done is shown, even when a later request failed.
      setProgress(null);
      setResult({ declared: count, skipped });
      setTicked(new Set());
      await mutate();
    }
    toast.success(`${count} ${count === 1 ? "vehicle" : "vehicles"} declared`);
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Onboarded vehicles"
        description="Every vehicle with a sticker attached, legacy or new. Declare them here, and open one to link or change its driver."
        back={{ href: "/vehicles", label: "Vehicles" }}
      />

      <ListToolbar
        count={
          data
            ? `${total.toLocaleString("en-GB")} ${narrowed ? "matching" : "in all"}`
            : undefined
        }
      >
        <div className="min-w-48 flex-1 sm:max-w-xs">
          <label htmlFor="q" className="sr-only">
            Search by plate number
          </label>
          <TextInput
            id="q"
            type="search"
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="Search by plate number"
          />
        </div>
        <div>
          <label htmlFor="vehicle" className="sr-only">
            Legacy or new
          </label>
          <Select
            id="vehicle"
            value={vehicle}
            onChange={(event) =>
              filtered(setVehicle)(
                event.target.value as OnboardedFilters["vehicle"],
              )
            }
          >
            <option value="">Legacy and new</option>
            <option value="IMPORTED">Legacy vehicles</option>
            <option value="ADDED">New vehicles</option>
          </Select>
        </div>
        <div>
          <label htmlFor="declared" className="sr-only">
            Declared or not
          </label>
          <Select
            id="declared"
            value={declared}
            onChange={(event) =>
              filtered(setDeclared)(
                event.target.value as OnboardedFilters["declared"],
              )
            }
          >
            <option value="">Declared or not</option>
            <option value="no">Not yet declared</option>
            <option value="yes">Declared</option>
          </Select>
        </div>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-line accent-primary"
            checked={noDriver}
            onChange={(event) => filtered(setNoDriver)(event.target.checked)}
          />
          No driver linked
        </label>
      </ListToolbar>

      {apiError ? (
        <ErrorNotice message={apiError.message} requestId={apiError.requestId} />
      ) : null}

      {chosen.length > 0 ? (
        <div
          role="region"
          aria-label="Declare the ticked vehicles"
          className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface-muted px-4 py-3 text-sm"
        >
          <span>
            {chosen.length} {chosen.length === 1 ? "vehicle" : "vehicles"} ticked
          </span>
          <Button type="button" onClick={() => setConfirming(true)}>
            Declare {chosen.length === 1 ? "this vehicle" : `these ${chosen.length}`}
          </Button>
          <Button type="button" variant="ghost" onClick={() => setTicked(new Set())}>
            Clear the ticks
          </Button>
        </div>
      ) : null}

      {result ? (
        <Notice
          tone={result.skipped.length > 0 ? "caution" : "affirm"}
          title={`${result.declared} ${result.declared === 1 ? "vehicle" : "vehicles"} declared${result.skipped.length > 0 ? `, ${result.skipped.length} skipped` : ""}`}
          role="status"
          action={
            <Button type="button" variant="ghost" onClick={() => setResult(null)}>
              Close
            </Button>
          }
        >
          {result.skipped.length > 0 ? (
            <ul className="mt-1 list-disc pl-5">
              {result.skipped.map((entry) => (
                <li key={entry.id}>
                  <span className="font-mono">{entry.plate ?? "A vehicle"}</span>:{" "}
                  {skipWords(entry.reason)}
                </li>
              ))}
            </ul>
          ) : null}
        </Notice>
      ) : null}

      {isLoading ? (
        <Loading />
      ) : vehicles.length === 0 ? (
        <EmptyState
          icon={<Bus aria-hidden />}
          title="No onboarded vehicles to show"
          description={
            narrowed
              ? "No onboarded vehicle matches that."
              : "A vehicle appears here once a sticker is attached to it."
          }
        />
      ) : (
        <>
          <Table stacked className="sm:min-w-[60rem]">
            <TableHead>
              <tr>
                <TableHeader>Tick</TableHeader>
                <TableHeader>Plate</TableHeader>
                <TableHeader>Vehicle</TableHeader>
                <TableHeader>Sticker</TableHeader>
                <TableHeader>Branch or unit</TableHeader>
                <TableHeader>Driver</TableHeader>
                <TableHeader>Onboarded</TableHeader>
                <TableHeader>Declared</TableHeader>
                <TableHeader>Status</TableHeader>
              </tr>
            </TableHead>
            <TableBody>
              {vehicles.map((row) => (
                <TableRow key={row.id}>
                  <TableCell label="Tick">
                    {isTickable(row) ? (
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-line accent-primary"
                        aria-label={`Tick ${row.plate}`}
                        checked={ticked.has(row.id)}
                        onChange={() => toggle(row.id)}
                      />
                    ) : null}
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/vehicles/${row.id}`}
                      className="font-mono text-sm font-medium text-link underline-offset-2 hover:underline"
                    >
                      {row.plate}
                    </Link>
                  </TableCell>
                  <TableCell label="Vehicle" className="text-muted-foreground">
                    {row.imported ? "Legacy" : "New"}
                  </TableCell>
                  <TableCell label="Sticker" className="text-muted-foreground">
                    {stickerOriginWords(row.sticker.origin)}
                  </TableCell>
                  <TableCell label="Branch or unit" className="text-muted-foreground">
                    {row.organisation.name}
                  </TableCell>
                  <TableCell label="Driver">
                    {row.driver ? (
                      <span className="text-muted-foreground">{row.driver.name}</span>
                    ) : (
                      <Link
                        href={`/vehicles/${row.id}?tab=manage`}
                        className="text-sm font-medium text-link underline-offset-2 hover:underline"
                      >
                        Link a driver
                      </Link>
                    )}
                  </TableCell>
                  <TableCell label="Onboarded" className="text-muted-foreground">
                    {new Date(row.onboardedAt).toLocaleDateString("en-GB")}
                  </TableCell>
                  <TableCell label="Declared" className="text-muted-foreground">
                    {row.declaredAt
                      ? new Date(row.declaredAt).toLocaleDateString("en-GB")
                      : "Not yet declared"}
                  </TableCell>
                  <TableCell label="Status">
                    <StatusChip status={row.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <Button
              type="button"
              variant="secondary"
              disabled={offset === 0}
              onClick={() => {
                setOffset(Math.max(0, offset - PAGE));
                setTicked(new Set());
              }}
            >
              Previous
            </Button>
            <span>
              {(offset + 1).toLocaleString("en-GB")} to{" "}
              {Math.min(offset + PAGE, total).toLocaleString("en-GB")} of{" "}
              {total.toLocaleString("en-GB")}
            </span>
            <Button
              type="button"
              variant="secondary"
              disabled={offset + PAGE >= total}
              onClick={() => {
                setOffset(offset + PAGE);
                setTicked(new Set());
              }}
            >
              Next
            </Button>
          </div>
        </>
      )}

      {confirming ? (
        <ConfirmDialog
          open
          onOpenChange={(open) => {
            if (!open) {
              setConfirming(false);
            }
          }}
          title={`Declare ${chosen.length} ${chosen.length === 1 ? "vehicle" : "vehicles"}?`}
          tone="primary"
          confirmLabel="Declare"
          description={
            <p>
              Each ticked vehicle is declared as it is: nothing more is asked
              of it. It then counts in the vehicle total given to outside
              organisations from today. A vehicle that cannot be declared is
              skipped, and you are told which and why. Each declaration is
              recorded in the audit trail.
            </p>
          }
          onConfirm={declareChosen}
        >
          {progress ? <p className="text-sm text-muted-foreground">{progress}</p> : null}
        </ConfirmDialog>
      ) : null}
    </div>
  );
}
