import { describe, expect, it } from "vitest";

import { plateStep } from "./plate-check";

describe("plateStep", () => {
  it("goes on to the details for a plate not on record", () => {
    expect(plateStep({ onRecord: false })).toEqual({ kind: "NEW" });
  });

  it("offers to link a vehicle the officer may link", () => {
    expect(
      plateStep({
        onRecord: true,
        linkable: { id: "v1", plateNumberDisplay: "ABC-123XY" },
      }),
    ).toEqual({ kind: "LINK", vehicleId: "v1", plateNumberDisplay: "ABC-123XY" });
  });

  it("says only that it is on record otherwise", () => {
    expect(plateStep({ onRecord: true, linkable: null })).toEqual({
      kind: "ON_RECORD",
    });
  });
});
