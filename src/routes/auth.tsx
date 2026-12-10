import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { SiteBrand } from "@/components/site/site-nav";
import { useAdminLight } from "@/hooks/use-admin-light";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { checkSignInCaptcha } from "@/lib/auth.functions";
import { captchaToken, useCaptcha } from "@/lib/captcha-client";
import { useSite } from "@/lib/site-query";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Admin sign in | MonStar" },
      { name: "description", content: "Sign in to manage the MonStar site." },
      { property: "og:title", content: "Admin sign in | MonStar" },
      { property: "og:description", content: "Sign in to manage the MonStar site." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: Auth,
});

const fieldClass = "mt-2 w-full rounded-md border border-input bg-card px-4 py-3 text-foreground";

function Auth() {
  const navigate = useNavigate();
  useAdminLight();
  const { captchaSiteKey } = useSite();
  useCaptcha(captchaSiteKey);
  const checkCaptcha = useServerFn(checkSignInCaptcha);
  const [mode, setMode] = useState<"in" | "up">("in");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/admin", replace: true });
    });
  }, [navigate]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const password = String(form.get("password") ?? "");
    setError(""); setNotice(""); setPending(true);
    try {
      const human = await checkCaptcha({ data: { captchaToken: await captchaToken(captchaSiteKey, "signin") } });
      if (!human.ok) { setError("The spam check did not pass. Turn off any ad blocker, reload the page and try again."); return; }
      if (mode === "in") {
        const { error: failure } = await supabase.auth.signInWithPassword({ email, password });
        if (failure) { setError(failure.message === "Email not confirmed" ? "Confirm your email first using the link we sent you." : "That email and password do not match."); return; }
        await navigate({ to: "/admin", replace: true });
      } else {
        const { data, error: failure } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/auth` } });
        if (failure) { setError(failure.message); return; }
        if (data.session) await navigate({ to: "/admin", replace: true });
        else { setNotice("Check your inbox and confirm your email, then sign in here."); setMode("in"); }
      }
    } catch { setError("Something went wrong. Please try again."); }
    finally { setPending(false); }
  };

  return (
    <div className="admin-light min-h-screen bg-background text-foreground">
      <header className="border-b border-border px-6 py-5 md:px-12"><SiteBrand /></header>
      <main className="mx-auto max-w-md px-6 py-20">
        <p className="mb-4 text-sm uppercase tracking-[0.35em] text-primary">Admin</p>
        <h1 className="font-display text-6xl leading-[0.9]">{mode === "in" ? "Sign in" : "Create account"}</h1>
        <p className="mt-4 text-muted-foreground">
          {mode === "in" ? "Sign in to manage downloads, tutorials and tips." : "Use the admin email. Only that address can manage the site."}
        </p>
        <form onSubmit={onSubmit} className="mt-8 grid gap-5">
          <label className="text-sm text-muted-foreground">Email<input name="email" type="email" required maxLength={254} autoComplete="email" className={fieldClass} /></label>
          <label className="text-sm text-muted-foreground">Password<input name="password" type="password" required minLength={8} maxLength={72} autoComplete={mode === "in" ? "current-password" : "new-password"} className={fieldClass} /></label>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {notice && <p role="status" className="text-sm text-primary">{notice}</p>}
          <Button type="submit" disabled={pending} className="rounded-full">{pending ? "Please wait…" : mode === "in" ? "Sign in" : "Create account"}</Button>
        </form>
        <button type="button" onClick={() => { setMode(mode === "in" ? "up" : "in"); setError(""); setNotice(""); }} className="mt-6 text-sm text-muted-foreground underline-offset-4 hover:text-primary hover:underline">
          {mode === "in" ? "First time here? Create the admin account" : "Already have an account? Sign in"}
        </button>
      </main>
    </div>
  );
}
