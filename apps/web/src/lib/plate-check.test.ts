import { describe, expect, it } from "vitest";

import { completeHref, plateStep } from "./plate-check";

const named = { id: "v1", plateNumberDisplay: "ABC-123XY" };

describe("plateStep", () => {
  it("goes on to the details for a plate not on record", () => {
    expect(plateStep({ onRecord: false })).toEqual({ kind: "NEW" });
  });

  it("offers to link a vehicle the officer may link", () => {
    expect(
      plateStep({ onRecord: true, linkable: named, imported: null }),
    ).toEqual({ kind: "LINK", vehicleId: "v1", plateNumberDisplay: "ABC-123XY" });
  });

  it("opens an imported vehicle to be completed, before offering a link", () => {
    expect(
      plateStep({ onRecord: true, linkable: named, imported: named }),
    ).toEqual({
      kind: "COMPLETE",
      vehicleId: "v1",
      plateNumberDisplay: "ABC-123XY",
      canLink: true,
    });
    expect(
      plateStep({ onRecord: true, linkable: null, imported: named }),
    ).toMatchObject({ kind: "COMPLETE", canLink: false });
  });

  it("says only that it is on record otherwise", () => {
    expect(
      plateStep({ onRecord: true, linkable: null, imported: null }),
    ).toEqual({ kind: "ON_RECORD" });
  });
});

describe("completeHref", () => {
  it("opens the vehicle's page with the form open", () => {
    expect(completeHref("v1")).toBe("/vehicles/v1?complete=1");
  });
});
