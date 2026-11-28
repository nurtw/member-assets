/**
 * Each officer's work from the start to date (roadmap item 75, `QUESTIONS.md`
 * GOV-29). The screen's own rules, kept apart from the page so they are tested.
 */

/** A share from 0 to 1 as a whole percentage, with "under 1%" for a sliver. */
export function percent(share: number): string {
  if (share <= 0) return "0%";
  const whole = Math.round(share * 100);
  return whole === 0 ? "under 1%" : `${whole}%`;
}

/** The query for a range: an empty `from` means since the start. */
export function rangeQuery(range: { from: string; to: string }): string {
  const parts = [
    ...(range.from ? [`from=${range.from}`] : []),
    ...(range.to ? [`to=${range.to}`] : []),
  ];
  return parts.length > 0 ? `?${parts.join("&")}` : "";
}
