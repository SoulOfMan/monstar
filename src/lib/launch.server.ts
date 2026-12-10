import { publicDatabase } from "./database.server";
import { launchKeys, launchState } from "./launch";

/** The current lock state, judged with the server's clock. */
export async function readLaunch() {
  const { data, error } = await publicDatabase().from("site_settings").select("key, value").in("key", [...launchKeys]);
  if (error) throw new Error("The site is temporarily unavailable. Please try again.");
  return launchState(Object.fromEntries(data.map((row) => [row.key, row.value])), Date.now());
}
