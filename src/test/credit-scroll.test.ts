import { describe, expect, it } from "vitest";
import { creditFocus, creditTrackHeight } from "@/lib/credit-scroll";

describe("scrolling artist credits", () => {
  it("fully highlights the first and last artists at the two ends of the scroll", () => {
    expect(creditFocus(0, 0, 9)).toBe(1);
    expect(creditFocus(8, 1, 9)).toBe(1);
    expect(creditFocus(8, 0, 9)).toBe(0);
    expect(creditFocus(0, 1, 9)).toBe(0);
  });

  it("keeps a single artist visible and gives the strip room to finish before the next section", () => {
    expect(creditFocus(0, 0.5, 1)).toBe(1);
    expect(creditTrackHeight(800, 2400, 800)).toBe(3400);
    expect(creditTrackHeight(800, 0, 800)).toBe(1000);
  });
});
