// Saves one visitor's star rating. Runs with the private key, after the spam check, because visitors cannot write ratings themselves.
export async function saveRating(resourceId: string, stars: number, device: string, score: number | null) {
  const failed = { ok: false as const, reason: "failed" as const };
  if (!process.env["SUPABASE_SERVICE_ROLE_KEY"]) return failed;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const resource = await supabaseAdmin.from("download_resources").select("id").eq("id", resourceId).eq("published", true).maybeSingle();
  if (resource.error || !resource.data) return failed;
  // Only a hash of the device id is kept, so a stored rating cannot be traced back to a browser.
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${resourceId}:${device}`));
  const voter_hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const saved = await supabaseAdmin.from("download_ratings")
    .upsert({ resource_id: resourceId, voter_hash, stars, ...(score === null ? {} : { captcha_score: score }) }, { onConflict: "resource_id,voter_hash" });
  if (saved.error) return failed;
  const totals = await supabaseAdmin.from("download_resources").select("rating_count, rating_sum").eq("id", resourceId).maybeSingle();
  if (totals.error || !totals.data) return failed;
  return { ok: true as const, ratingCount: totals.data.rating_count, ratingSum: totals.data.rating_sum };
}
