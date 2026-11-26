import type { ExecutiveCount } from "@nurtw/contracts";

/**
 * The executive dashboard (roadmap item 72, `QUESTIONS.md` GOV-27). Pure rules
 * for the page. Its figures are the Ministry of Transport's, as the API sends
 * them: nothing here recounts, rounds, or fills in a figure held back.
 */

/** A figure as words. One held back below the floor says so, never a guess. */
export function countWords(count: ExecutiveCount): string {
  return count === "SUPPRESSED"
    ? "Too few to show"
    : count.toLocaleString("en-GB");
}

/**
 * A bar's length as a percentage of the largest figure shown beside it. A figure
 * held back draws no bar, so no length can hint at it.
 */
export function barShare(count: ExecutiveCount, counts: readonly ExecutiveCount[]): number {
  if (count === "SUPPRESSED") return 0;
  const largest = Math.max(
    0,
    ...counts.filter((value): value is number => value !== "SUPPRESSED"),
  );
  return largest === 0 ? 0 : Math.round((count / largest) * 100);
}

/** `2026-Q4` as "Oct to Dec 2026". */
export function quarterWords(period: string): string {
  const match = /^(\d{4})-Q([1-4])$/.exec(period);
  if (!match) return period;
  const spans = ["Jan to Mar", "Apr to Jun", "Jul to Sep", "Oct to Dec"];
  return `${spans[Number(match[2]) - 1]} ${match[1]}`;
}
