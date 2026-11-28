"use client";

import type { OfficerRecords } from "@nurtw/contracts";
import { ClipboardList } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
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
} from "@/components/ui";
import { ApiError, fetcher } from "@/lib/api";
import { lagosDay, readableDay } from "@/lib/lagos-day";
import { rangeQuery } from "@/lib/officer-history";

type Kind = OfficerRecords["kind"];

/**
 * The records behind one officer's counts (item 75, `QUESTIONS.md` GOV-29): the
 * vehicles they onboarded, with the origin of the sticker they attached, and the
 * members they registered. Over the reader's own area, 50 to a page. No owner,
 * telephone, address, or chassis number is sent, so none is shown.
 */
export default function OfficerRecordsPage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";
  const [kind, setKind] = useState<Kind>("vehicles");
  const [page, setPage] = useState(1);

  const range = rangeQuery({ from, to });
  const { data, error, isLoading } = useSWR<{ records: OfficerRecords }>(
    `/reports/officers/${params.id}/records${range}${range ? "&" : "?"}kind=${kind}&page=${page}`,
    fetcher,
    { keepPreviousData: true },
  );
  const apiError = error instanceof ApiError ? error : null;
  const records = data?.records;
  const pages = records ? Math.max(1, Math.ceil(records.total / records.pageSize)) : 1;
  const when = from
    ? `${readableDay(from)} to ${readableDay(to || lagosDay(new Date()))}`
    : `Since the start, to ${readableDay(to || lagosDay(new Date()))}`;

  function show(next: Kind) {
    setKind(next);
    setPage(1);
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        title={records?.officer.name ?? "Officer's records"}
        back={{ href: `/reports/officers${range}`, label: "Each officer's work" }}
        description={`${when}. The vehicles this officer onboarded and the members they registered, in your area of responsibility.`}
      />

      <ListToolbar
        count={
          records
            ? `${records.total.toLocaleString("en-GB")} ${kind === "vehicles" ? (records.total === 1 ? "vehicle" : "vehicles") : records.total === 1 ? "member" : "members"}`
            : undefined
        }
      >
        <div className="flex flex-wrap gap-2" role="group" aria-label="Records">
          <Button
            type="button"
            size="sm"
            variant={kind === "vehicles" ? "primary" : "secondary"}
            aria-pressed={kind === "vehicles"}
            onClick={() => show("vehicles")}
          >
            Vehicles onboarded
          </Button>
          <Button
            type="button"
            size="sm"
            variant={kind === "members" ? "primary" : "secondary"}
            aria-pressed={kind === "members"}
            onClick={() => show("members")}
          >
            Members registered
          </Button>
        </div>
      </ListToolbar>

      {apiError ? (
        <ErrorNotice
          message={
            apiError.status === 404
              ? "This officer has no records in your area of responsibility."
              : apiError.message
          }
          requestId={apiError.requestId}
        />
      ) : null}

      {isLoading && !records ? (
        <Loading />
      ) : records && records.total === 0 ? (
        <EmptyState
          icon={<ClipboardList aria-hidden />}
          title={kind === "vehicles" ? "No vehicle onboarded" : "No member registered"}
          description="Nothing of this kind in those days, in your area of responsibility."
        />
      ) : records && kind === "vehicles" ? (
        <Table stacked className="sm:min-w-[40rem]">
          <TableHead>
            <tr>
              <TableHeader>Plate</TableHeader>
              <TableHeader>Vehicle type</TableHeader>
              <TableHeader>Vehicle</TableHeader>
              <TableHeader>Sticker</TableHeader>
              <TableHeader>Onboarded</TableHeader>
            </tr>
          </TableHead>
          <TableBody>
            {(records.vehicles ?? []).map((vehicle) => (
              <TableRow key={vehicle.id}>
                <TableCell>
                  <Link
                    href={`/vehicles/${vehicle.id}`}
                    className="font-medium text-link underline-offset-2 hover:underline"
                  >
                    {vehicle.plate}
                  </Link>
                </TableCell>
                <TableCell label="Vehicle type">{vehicle.category ?? "—"}</TableCell>
                <TableCell label="Vehicle">{vehicle.imported ? "Legacy" : "New"}</TableCell>
                <TableCell label="Sticker">
                  {vehicle.stickerOrigin === "IMPORTED" ? "Imported register" : "New stock"}
                </TableCell>
                <TableCell label="Onboarded">
                  {readableDay(lagosDay(new Date(vehicle.onboardedAt)))}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : records ? (
        <Table stacked className="sm:min-w-[32rem]">
          <TableHead>
            <tr>
              <TableHeader>Member</TableHeader>
              <TableHeader>Membership number</TableHeader>
              <TableHeader>Registered</TableHeader>
            </tr>
          </TableHead>
          <TableBody>
            {(records.members ?? []).map((member) => (
              <TableRow key={member.id}>
                <TableCell>
                  <Link
                    href={`/members/${member.id}`}
                    className="font-medium text-link underline-offset-2 hover:underline"
                  >
                    {member.name}
                  </Link>
                </TableCell>
                <TableCell label="Membership number">
                  {member.membershipNumber ?? "—"}
                </TableCell>
                <TableCell label="Registered">
                  {readableDay(lagosDay(new Date(member.registeredAt)))}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : null}

      {records && pages > 1 ? (
        <div className="flex items-center gap-3 text-sm">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </Button>
          <span className="text-muted-foreground">
            Page {page} of {pages}
          </span>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={page >= pages}
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </div>
      ) : null}
    </div>
  );
}
