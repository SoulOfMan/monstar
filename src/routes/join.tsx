import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import type { z } from "zod";
import { PageShell } from "@/components/site/page-shell";
import { pageHead } from "@/lib/seo";
import { useSite } from "@/lib/site-query";
import { Button } from "@/components/ui/button";
import { useServerFn } from "@tanstack/react-start";
import { confirmJoin, requestJoinCode } from "@/lib/community.functions";
import { confirmSchema, signupSchema } from "@/lib/community-schema";
import { fill } from "@/lib/email";
import { RESEND_SECONDS } from "@/lib/join-code";
import { countryNames } from "@/lib/countries";
import { captchaToken, useCaptcha } from "@/lib/captcha-client";
import { navLinks } from "@/lib/site-content";

export const Route = createFileRoute("/join")({
  head: ({ matches }) => pageHead(matches, "join"),
  component: Join,
});

const field =
  "mt-2 w-full min-h-12 rounded-md border border-input bg-card px-4 py-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring aria-invalid:border-destructive";

type Details = z.infer<typeof signupSchema>;
type Step = "form" | "code" | "done";
const failed = "Something went wrong. Please try again.";
const roles = ["Artist", "Producer", "Fan"] as const;
const stepNames: Record<Step, string> = { form: "Your details", code: "Confirm email", done: "Welcome" };
const nextLinks = ["/downloads", "/tutorials", "/fan-map"].flatMap((to) => navLinks.filter((l) => l.to === to));

/** The three stages of joining, in order, so a visitor always knows where they are and what is left. */
function Steps({ step }: { step: Step }) {
  const order = Object.keys(stepNames) as Step[];
  const current = order.indexOf(step);
  return (
    <ol aria-label="Progress" className="mb-10 flex items-center gap-3 text-sm sm:gap-4">
      {order.map((key, index) => {
        const complete = index < current || step === "done";
        const active = index === current && step !== "done";
        return (
          <li key={key} aria-current={active ? "step" : undefined} className={`flex items-center gap-2 sm:gap-3 ${active || complete ? "text-foreground" : "text-muted-foreground"}`}>
            <span aria-hidden="true" className={`grid size-7 shrink-0 place-items-center rounded-full border text-xs tabular-nums ${complete ? "border-primary bg-primary text-primary-foreground" : active ? "border-foreground" : "border-border"}`}>
              {complete ? <Check className="size-4" /> : index + 1}
            </span>
            <span className={active ? "" : "max-sm:sr-only"}>{stepNames[key]}</span>
            {index < order.length - 1 && <span aria-hidden="true" className={`h-px w-4 sm:w-10 ${complete ? "bg-primary" : "bg-border"}`} />}
          </li>
        );
      })}
    </ol>
  );
}

function Field({ label, error, hint, className = "", children }: { label: string; error?: string | undefined; hint?: string; className?: string; children: ReactNode }) {
  return (
    <label className={`block text-sm text-muted-foreground ${className}`}>
      <span className="text-foreground">{label}</span>
      {hint && <span className="ml-2">{hint}</span>}
      {children}
      {error && <span role="alert" className="mt-2 block text-destructive">{error}</span>}
    </label>
  );
}

function Join() {
  const { text, captchaSiteKey } = useSite();
  useCaptcha(captchaSiteKey);
  const [step, setStep] = useState<Step>("form");
  const [details, setDetails] = useState<Details | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [wait, setWait] = useState(0);
  const [resent, setResent] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const request = useServerFn(requestJoinCode);
  const confirm = useServerFn(confirmJoin);

  // Counts down the pause before another code can be asked for.
  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  // Each stage change moves the reader to the top of the new stage, and screen readers hear it.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    stage.current?.focus({ preventScroll: true });
    stage.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [step]);

  const sendCode = async (data: Details, again = false) => {
    setError("");
    setPending(true);
    try {
      const result = await request({ data: { ...data, captchaToken: await captchaToken(captchaSiteKey, "join") } });
      if (!result.ok) {
        setError(result.reason === "unavailable" ? "Joining is not available right now. Please try again later."
          : result.reason === "check" ? "The spam check did not pass. Turn off any ad blocker, reload the page and try again."
          : "We could not send your code. Please try again.");
        return;
      }
      setDetails(data);
      setStep("code");
      setWait(RESEND_SECONDS);
      setResent(again);
    } catch { setError(failed); }
    finally { setPending(false); }
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const parsed = signupSchema.safeParse({ ...Object.fromEntries(form), audience: form.get("role") || undefined, onMap: form.get("onMap") === "on" });
    const found: Record<string, string> = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] === "audience" ? "role" : String(issue.path[0]);
        found[key] ??= issue.message;
      }
    }
    if (!form.get("role")) found["role"] = "Choose who you are.";
    setErrors(found);
    const firstBad = ["name", "email", "role", "country", "phone", "social"].find((key) => found[key]);
    if (firstBad || !parsed.success) {
      setError(firstBad ? "" : "Check your details and try again.");
      if (firstBad) e.currentTarget.querySelector<HTMLElement>(`[name="${firstBad}"]`)?.focus();
      return;
    }
    void sendCode(parsed.data);
  };

  const onConfirm = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!details || pending) return;
    const parsed = confirmSchema.safeParse({ email: details.email, code: new FormData(e.currentTarget).get("code") });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Enter the 6-digit code."); return; }
    setError("");
    setPending(true);
    try {
      const result = await confirm({ data: { ...parsed.data, captchaToken: await captchaToken(captchaSiteKey, "join") } });
      if (result.ok) setStep("done");
      else if (result.reason === "expired") setError("That code has expired or was tried too many times. Send a new code.");
      else if (result.reason === "invalid") setError("That code is not right. Check the email and try again.");
      else if (result.reason === "check") setError("The spam check did not pass. Turn off any ad blocker, reload the page and try again.");
      else setError(failed);
    } catch { setError(failed); }
    finally { setPending(false); }
  };

  const errorBox = error && (
    <p role="alert" className="mt-6 rounded-md border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>
  );
  const bad = (key: string) => (errors[key] ? ({ "aria-invalid": true } as const) : {});

  return (
    <PageShell eyebrow="Community" title="Join" intro={text("join_intro")}>
      <div className="mx-auto max-w-6xl px-6 pb-24 md:px-12">
        <div ref={stage} tabIndex={-1} className="max-w-3xl scroll-mt-24 border-t border-border pt-10 outline-hidden">
          <Steps step={step} />

          {step === "done" && details ? (
            <div role="status">
              <span className="grid size-14 place-items-center rounded-full bg-primary text-primary-foreground"><Check aria-hidden="true" className="size-7" /></span>
              <p className="mt-6 max-w-xl text-pretty text-xl leading-relaxed text-foreground">{text("join_done")}</p>
              {nextLinks.length > 0 && (
                <ul className="mt-10 grid gap-3 sm:grid-cols-3">
                  {nextLinks.filter((l) => l.to !== "/fan-map" || details.onMap).map((l) => (
                    <li key={l.to}>
                      <Link to={l.to} className="group flex min-h-14 items-center justify-between rounded-md border border-border px-4 text-foreground transition-colors hover:border-foreground">
                        {l.label}
                        <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-1" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : step === "code" && details ? (
            <form onSubmit={onConfirm} className="max-w-xl">
              <label className="block text-foreground">
                {fill(text("join_code_text"), { email: details.email })}
                <input
                  name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} autoFocus
                  aria-describedby="join-code-note"
                  onChange={(e) => {
                    const digits = e.currentTarget.value.replace(/\D/g, "").slice(0, 6);
                    e.currentTarget.value = digits;
                    if (digits.length === 6) e.currentTarget.form?.requestSubmit();
                  }}
                  className={`${field} text-center font-mono text-3xl tracking-[0.5em]`}
                />
              </label>
              <p id="join-code-note" aria-live="polite" className="mt-3 text-sm text-muted-foreground">
                {resent ? "A new code is on its way. Only the latest one works." : "It can take a minute to arrive. Check your spam folder too."}
              </p>
              <Button type="submit" disabled={pending} className="mt-6 h-12 w-full rounded-full bg-primary px-10 text-lg font-medium text-primary-foreground sm:w-auto">
                {pending ? <><Loader2 aria-hidden="true" className="animate-spin" /> Checking…</> : text("join_code_button")}
              </Button>
              {errorBox}
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                <button type="button" disabled={pending || wait > 0} onClick={() => void sendCode(details, true)}
                  className="min-h-11 text-primary underline-offset-4 hover:underline disabled:text-muted-foreground disabled:no-underline">
                  {text("join_code_resend")}{wait > 0 ? ` (${wait}s)` : ""}
                </button>
                <button type="button" disabled={pending} onClick={() => { setStep("form"); setError(""); }}
                  className="min-h-11 text-muted-foreground underline-offset-4 hover:underline">
                  {text("join_code_change")}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={onSubmit} noValidate className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
              <Field label="Full name" error={errors["name"]}>
                <input name="name" defaultValue={details?.name ?? ""} required maxLength={100} autoComplete="name" {...bad("name")} className={field} />
              </Field>
              <Field label="Email" error={errors["email"]} hint="We send a 6-digit code here.">
                <input name="email" defaultValue={details?.email ?? ""} type="email" inputMode="email" required maxLength={254} autoComplete="email" {...bad("email")} className={field} />
              </Field>

              <fieldset className="sm:col-span-2" aria-describedby={errors["role"] ? "join-role-error" : undefined}>
                <legend className="text-sm text-foreground">I am a</legend>
                <div className="mt-2 grid grid-cols-3 gap-3">
                  {roles.map((role, index) => (
                    <label key={role} className="cursor-pointer">
                      <input type="radio" name="role" value={role} defaultChecked={details?.audience === role} required={index === 0} className="peer sr-only" />
                      <span className="font-display grid min-h-14 place-items-center rounded-md border border-input bg-card text-2xl text-muted-foreground transition-colors hover:border-foreground hover:text-foreground peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-3 peer-focus-visible:ring-ring sm:text-3xl">
                        {role}
                      </span>
                    </label>
                  ))}
                </div>
                {errors["role"] && <p id="join-role-error" role="alert" className="mt-2 text-sm text-destructive">{errors["role"]}</p>}
              </fieldset>

              <fieldset className="grid gap-x-6 gap-y-6 border-t border-border pt-6 sm:col-span-2 sm:grid-cols-2">
                <legend className="mb-4 text-sm text-muted-foreground">Optional, and you can skip all three</legend>
                <Field label="Country" error={errors["country"]}>
                  <select name="country" defaultValue={details?.country ?? ""} autoComplete="country-name" {...bad("country")} className={field}>
                    <option value="">Choose your country</option>
                    {countryNames.map((name) => <option key={name}>{name}</option>)}
                  </select>
                </Field>
                <Field label="Phone" error={errors["phone"]}>
                  <input name="phone" defaultValue={details?.phone ?? ""} type="tel" inputMode="tel" autoComplete="tel" {...bad("phone")} className={field} />
                </Field>
                <Field label="Instagram or other social link" className="sm:col-span-2" error={errors["social"]}>
                  <input name="social" defaultValue={details?.social ?? ""} placeholder="@yourname" autoCapitalize="none" {...bad("social")} className={field} />
                </Field>
              </fieldset>

              <div className="sm:col-span-2">
                <label className="hidden" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
                <label className="mb-5 flex cursor-pointer items-start gap-3 text-sm text-foreground">
                  <input name="onMap" type="checkbox" defaultChecked={details?.onMap ?? true} className="mt-0.5 size-5 accent-primary" />
                  <span>Put my city on the fan map <span className="text-muted-foreground">— only your city and country are shown, never your name.</span></span>
                </label>
                <p className="mb-6 text-sm text-muted-foreground">By joining, you agree to receive MonStar updates.</p>
                <Button type="submit" disabled={pending} className="h-12 w-full rounded-full bg-primary px-10 text-lg font-medium text-primary-foreground sm:w-auto">
                  {pending ? <><Loader2 aria-hidden="true" className="animate-spin" /> Sending your code…</> : "Join the list"}
                </Button>
                {errorBox}
              </div>
            </form>
          )}
        </div>
      </div>
    </PageShell>
  );
}
