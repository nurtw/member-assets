import { describe, expect, it } from "vitest";

import { barShare, countWords, quarterWords } from "./executive";

describe("countWords", () => {
  it("writes a figure in full", () => {
    expect(countWords(1230)).toBe("1,230");
  });

  it("says a figure held back is too few to show", () => {
    expect(countWords("SUPPRESSED")).toBe("Too few to show");
  });
});

describe("barShare", () => {
  const counts = [200, 50, "SUPPRESSED"] as const;

  it("measures against the largest figure", () => {
    expect(barShare(200, counts)).toBe(100);
    expect(barShare(50, counts)).toBe(25);
  });

  it("draws no bar for a figure held back", () => {
    expect(barShare("SUPPRESSED", counts)).toBe(0);
  });

  it("draws nothing when every figure is nought", () => {
    expect(barShare(0, [0, 0])).toBe(0);
  });
});

describe("quarterWords", () => {
  it("names the months of a quarter", () => {
    expect(quarterWords("2026-Q4")).toBe("Oct to Dec 2026");
    expect(quarterWords("2027-Q1")).toBe("Jan to Mar 2027");
  });
});
