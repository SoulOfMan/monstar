import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CircleAlert, CircleCheck, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { captchaToken, useCaptcha } from "@/lib/captcha-client";
import type { CheckItem } from "@/lib/health";
import { runSiteCheck, sendTestCode } from "@/lib/health.functions";
import { useSite } from "@/lib/site-query";

const icons = { ok: CircleCheck, fault: CircleAlert, note: Info } as const;
const tones = { ok: "text-emerald-700", fault: "text-destructive", note: "text-muted-foreground" } as const;

/** Tests, on the copy of the site being used, everything a visitor's sign-up depends on. */
export function HealthPanel() {
  const { captchaSiteKey } = useSite();
  useCaptcha(captchaSiteKey);
  const check = useServerFn(runSiteCheck);
  const test = useServerFn(sendTestCode);
  const [host, setHost] = useState("");
  const [items, setItems] = useState<CheckItem[] | null>(null);
  const [busy, setBusy] = useState<"check" | "code" | null>(null);
  const [error, setError] = useState("");
  const [sent, setSent] = useState<{ ok: boolean; message: string } | null>(null);
  useEffect(() => setHost(window.location.host), []);

  const run = async () => {
    setBusy("check"); setError("");
    try {
      const result = await check({ data: { captchaToken: await captchaToken(captchaSiteKey, "join") } });
      if (result.ok) setItems(result.items); else setError(result.message);
    } catch (problem) {
      setError(`The check could not run: ${problem instanceof Error ? problem.message : "unknown error"}`);
    }
    setBusy(null);
  };
  const sendCode = async () => {
    setBusy("code"); setSent(null);
    try { setSent(await test()); }
    catch (problem) { setSent({ ok: false, message: `The test could not run: ${problem instanceof Error ? problem.message : "unknown error"}` }); }
    setBusy(null);
  };
  const faults = items?.filter((item) => item.level === "fault").length ?? 0;

  return (
    <div className="max-w-3xl">
      <p className="text-muted-foreground">
        Joining needs the database key, the email key and the spam check to all work on the copy of the site a visitor is using. This tests each one here and says what to fix. Key values are never shown.
      </p>
      {host && <p className="mt-3 text-sm text-muted-foreground">You are checking: <span className="font-medium text-foreground">{host}</span></p>}
      <div className="mt-6 flex flex-wrap gap-3">
        <Button onClick={() => void run()} disabled={busy !== null}>{busy === "check" ? "Checking…" : "Run site check"}</Button>
        <Button variant="outline" onClick={() => void sendCode()} disabled={busy !== null}>{busy === "code" ? "Sending…" : "Send me a test code"}</Button>
      </div>
      {error && <p role="alert" className="mt-5 text-destructive">{error}</p>}
      {sent && <p role="status" className={`mt-5 rounded-lg border border-border bg-card px-4 py-3 text-sm ${sent.ok ? "text-foreground" : "text-destructive"}`}>{sent.message}</p>}
      {items && (
        <div className="mt-8">
          <p role="status" className="font-medium text-foreground">
            {faults === 0 ? "Nothing here is stopping people from joining." : `${faults} ${faults === 1 ? "thing needs" : "things need"} fixing before people can join here.`}
          </p>
          <ul className="mt-4 grid gap-3">
            {items.map((item) => {
              const Icon = icons[item.level];
              return (
                <li key={item.id} data-level={item.level} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-lg border border-border bg-card px-4 py-3">
                  <Icon className={`mt-0.5 size-5 shrink-0 ${tones[item.level]}`} aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">{item.label}<span className="sr-only">: {item.level === "ok" ? "working" : item.level === "fault" ? "needs fixing" : "note"}</span></p>
                    <p className="mt-1 break-words text-sm text-muted-foreground">{item.text}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
