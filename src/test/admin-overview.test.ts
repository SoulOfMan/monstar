import { describe, expect, it } from "vitest";
import { attentionItems } from "@/components/admin/overview-panel";

type Input = Parameters<typeof attentionItems>[0];
const download = (fileName: string | null, published: boolean) => ({ id: "d", category: "beats", title: "Beat", detail: "", description: "", thumbnailUrl: null, previewName: null, published, fileName, downloadCount: 0 });
const mix = (beforeName: string | null, afterName: string | null, published: boolean) => ({ id: "m", title: "Track", detail: "", published, beforeName, afterName });
const tip = (published: boolean) => ({ id: "e", kind: "tip", section: "music", label: null, title: "Tip", body: "", steps: [], link: null, image_url: null, published });
const items = (data: Partial<Input>) => attentionItems({ downloads: [], mixes: [], entries: [], ...data } as Input);

describe("admin overview: what needs attention", () => {
  it("is empty when everything added is on the site", () => {
    expect(items({ downloads: [download("a.zip", true)], mixes: [mix("b.mp3", "a.mp3", true)], entries: [tip(true)] })).toEqual([]);
  });
  it("flags a download with no file and one that is ready but hidden, pointing at Downloads", () => {
    const found = items({ downloads: [download(null, false), download("a.zip", false)] });
    expect(found.map((item) => item.tab)).toEqual(["downloads", "downloads"]);
    expect(found[0]?.text).toContain("no file yet");
    expect(found[1]?.text).toContain("ready but hidden");
  });
  it("flags a before & after track missing a file and hidden tips", () => {
    expect(items({ mixes: [mix("b.mp3", null, false)], entries: [tip(false), tip(false)] }).map((item) => [item.tab, item.text])).toEqual([
      ["mixes", "1 before & after track is missing a file."],
      ["tips", "2 tips are hidden from the site."],
    ]);
  });

  it("warns when the host has no private key, since uploads and download links need it", () => {
    const empty = { downloads: [], mixes: [], entries: [] };
    expect(attentionItems(empty)).toHaveLength(0);
    expect(attentionItems({ ...empty, privateKeyMissing: true })[0]?.text).toContain("SUPABASE_SERVICE_ROLE_KEY");
  });
});
