import type { OnboardedVehicle } from "@nurtw/contracts";

/**
 * The super administrator's list of onboarded vehicles (roadmap item 71, PRD
 * Requirement 9.15, `QUESTIONS.md` VEH-47). Pure rules for the page.
 */

export interface OnboardedFilters {
  q: string;
  /** Where the vehicle came from; empty for both. */
  vehicle: "" | "IMPORTED" | "ADDED";
  /** Empty for both. */
  declared: "" | "yes" | "no";
  noDriver: boolean;
  offset: number;
  limit: number;
}

/** The query string `GET /reports/onboarded-vehicles` takes. Unset filters are left out. */
export function onboardedQuery(filters: OnboardedFilters): string {
  const params = new URLSearchParams({
    limit: String(filters.limit),
    offset: String(filters.offset),
  });
  const q = filters.q.trim();
  if (q) params.set("q", q);
  if (filters.vehicle) params.set("vehicle", filters.vehicle);
  if (filters.declared) params.set("declared", filters.declared);
  if (filters.noDriver) params.set("noDriver", "true");
  return params.toString();
}

/**
 * What the list says of a sticker's origin. GOV-21 is amended for this list
 * alone (VEH-47): it may say which kind, but never a name or a scheme's code.
 * An origin the API could not tell is just "Sticker".
 */
export function stickerOriginWords(
  origin: OnboardedVehicle["sticker"]["origin"],
): string {
  if (origin === "IMPORTED") return "Imported register";
  if (origin === "ADDED") return "New stock";
  return "Sticker";
}
