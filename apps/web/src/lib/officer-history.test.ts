import { describe, expect, it } from "vitest";

import { percent, rangeQuery } from "./officer-history";

describe("percent", () => {
  it("shows a whole percentage", () => {
    expect(percent(0.25)).toBe("25%");
    expect(percent(1)).toBe("100%");
  });

  it("never rounds a real share down to nothing", () => {
    expect(percent(0.001)).toBe("under 1%");
    expect(percent(0)).toBe("0%");
  });
});

describe("rangeQuery", () => {
  it("leaves out the start for since the start", () => {
    expect(rangeQuery({ from: "", to: "2026-11-28" })).toBe("?to=2026-11-28");
    expect(rangeQuery({ from: "", to: "" })).toBe("");
  });

  it("names both days when both are chosen", () => {
    expect(rangeQuery({ from: "2026-01-01", to: "2026-11-28" })).toBe(
      "?from=2026-01-01&to=2026-11-28",
    );
  });
});
