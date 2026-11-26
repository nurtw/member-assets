"use client";

import type { PlateCheckResult, VehicleSummary } from "@nurtw/contracts";
import { useState, type FormEvent } from "react";

import { Button, ErrorNotice, Field, Notice, Section, TextInput } from "@/components/ui";
import { ApiError, api } from "@/lib/api";
import { plateStep, type PlateStep } from "@/lib/plate-check";

/**
 * Registration's vehicle step begins with the plate (roadmap item 69, PRD
 * Requirement 9.10 as revised by 1.22, `QUESTIONS.md` VEH-45).
 *
 * Before an officer types a vehicle's details, the System says whether the
 * plate is already on record. One in their area with no driver is linked to
 * the member being registered (`POST /vehicles/:id/driver`, item 70). Any other
 * plate on record is reported, and the officer is told to ask an
 * administrator: the API has not said where the vehicle is, or who drives it.
 */
export function PlateCheckStep({
  member,
  onNew,
  onLinked,
}: {
  member: { id: string; label: string };
  /** A plate not on record: go on to the vehicle's details with it. */
  onNew: (plateNumberDisplay: string) => void;
  /** The member was linked as driver to a vehicle already on record. */
  onLinked: (vehicle: VehicleSummary) => void;
}) {
  const [plate, setPlate] = useState("");
  const [step, setStep] = useState<PlateStep | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await api.post<{ check: PlateCheckResult }>(
        "/vehicles/plate-check",
        { plateNumberDisplay: plate },
      );
      const next = plateStep(response.check);
      if (next.kind === "NEW") {
        onNew(plate.trim());
        return;
      }
      setStep(next);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught
          : new ApiError(0, "The service could not be reached."),
      );
    } finally {
      setBusy(false);
    }
  }

  async function link(vehicleId: string) {
    setBusy(true);
    setError(null);
    try {
      const response = await api.post<{ vehicle: VehicleSummary }>(
        `/vehicles/${vehicleId}/driver`,
        { memberId: member.id },
      );
      // Ready for the next plate: the vehicle is linked, and offering the link
      // again would only meet the API's refusal.
      again();
      onLinked(response.vehicle);
    } catch (caught) {
      // The API's 409 is generic (Requirement 14.3).
      setError(
        caught instanceof ApiError && caught.status === 409
          ? new ApiError(
              409,
              "The member was not linked. Someone may have linked a driver to this vehicle a moment ago. Check the plate again.",
              caught.requestId,
            )
          : caught instanceof ApiError
            ? caught
            : new ApiError(0, "The service could not be reached."),
      );
      setStep(null);
    } finally {
      setBusy(false);
    }
  }

  function again() {
    setStep(null);
    setError(null);
    setPlate("");
  }

  return (
    <div className="grid gap-4">
      {error ? (
        <ErrorNotice message={error.message} requestId={error.requestId} />
      ) : null}

      {step === null ? (
        <form onSubmit={check}>
          <Section
            title="Plate number"
            description="Enter the plate first. If the vehicle is already on record, you will not need to type its details again."
          >
            <Field
              label="Plate number"
              htmlFor="plateCheck"
              required
              error={error?.fieldError("plateNumberDisplay")}
            >
              <TextInput
                id="plateCheck"
                required
                autoCapitalize="characters"
                spellCheck={false}
                value={plate}
                onChange={(event) => setPlate(event.target.value)}
              />
            </Field>
            <div>
              <Button type="submit" disabled={busy || plate.trim() === ""}>
                {busy ? "Checking…" : "Check plate"}
              </Button>
            </div>
          </Section>
        </form>
      ) : step.kind === "LINK" ? (
        <Notice
          tone="info"
          title="This vehicle is already on record"
          action={
            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                disabled={busy}
                onClick={() => void link(step.vehicleId)}
              >
                {busy ? "Linking…" : `Link ${member.label} as its driver`}
              </Button>
              <Button type="button" variant="secondary" onClick={again}>
                Check another plate
              </Button>
            </div>
          }
        >
          {step.plateNumberDisplay} is on record with no driver linked. Link{" "}
          {member.label} to it instead of adding it again. Its details stay as
          they are.
        </Notice>
      ) : (
        <Notice
          tone="caution"
          title="This plate is already on record"
          action={
            <Button type="button" variant="secondary" onClick={again}>
              Check another plate
            </Button>
          }
        >
          It cannot be added again, and it is not one you can link here. Ask an
          administrator to link {member.label} to it.
        </Notice>
      )}
    </div>
  );
}
