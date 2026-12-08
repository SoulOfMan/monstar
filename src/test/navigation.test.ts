import { describe, expect, it } from "vitest";
import { navLinks } from "@/lib/site-content";

describe("menu structure", () => {
  it("keeps Bio, Fan map and Mix & Master out of the Resources menu", () => {
    const resources = navLinks.filter((l) => l.group === "resources").map((l) => l.to);
    expect(resources).toEqual(["/downloads", "/tutorials", "/tips", "/motivation"]);
    for (const to of ["/bio", "/fan-map", "/mixing-mastering"]) expect(resources).not.toContain(to);
  });
});
