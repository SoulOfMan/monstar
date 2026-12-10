import { describe, expect, it, vi } from "vitest";
vi.mock("@/lib/community.functions", () => ({ listDownloads: vi.fn() }));
import { downloadsForCategory } from "@/lib/download-pages";
import { downloadCategories } from "@/lib/site-content";
import { exploreDestinations } from "@/lib/admin-schema";

const resources = [
  { id: "beat", category: "beats" },
  { id: "pack", category: "packs" },
  { id: "sample", category: "samples" },
  { id: "preset", category: "presets" },
];

describe("separate download pages", () => {
  it.each([
    ["beats", "/downloads/beats", "beat"],
    ["packs", "/downloads/packs", "pack"],
    ["samples", "/downloads/samples", "sample"],
    ["presets", "/downloads/presets", "preset"],
  ] as const)("keeps %s downloads on their own page", (category, path, id) => {
    expect(downloadCategories.find(item => item.id === category)?.to).toBe(path);
    expect(downloadsForCategory(resources, category).map(item => item.id)).toEqual([id]);
    expect(exploreDestinations.find(item => item.value === `/downloads#${category}`)?.to).toBe(path);
  });
});