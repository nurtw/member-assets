import { describe, expect, it } from "vitest";

import { onboardedQuery, stickerOriginWords } from "./onboarded-vehicles";

const none = {
  q: "",
  vehicle: "",
  declared: "",
  noDriver: false,
  offset: 0,
  limit: 50,
} as const;

describe("onboardedQuery", () => {
  it("sends only the page when nothing is chosen", () => {
    expect(onboardedQuery(none)).toBe("limit=50&offset=0");
  });

  it("sends each chosen filter", () => {
    expect(
      onboardedQuery({
        ...none,
        q: " abc ",
        vehicle: "IMPORTED",
        declared: "no",
        noDriver: true,
        offset: 50,
      }),
    ).toBe("limit=50&offset=50&q=abc&vehicle=IMPORTED&declared=no&noDriver=true");
  });
});

describe("stickerOriginWords", () => {
  it("names the two kinds, and never a scheme", () => {
    expect(stickerOriginWords("IMPORTED")).toBe("Imported register");
    expect(stickerOriginWords("ADDED")).toBe("New stock");
    expect(stickerOriginWords(null)).toBe("Sticker");
  });
});
