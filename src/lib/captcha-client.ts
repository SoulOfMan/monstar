import { useEffect } from "react";
import type { CaptchaAction } from "./captcha";

type Recaptcha = { ready: (run: () => void) => void; execute: (key: string, options: { action: string }) => Promise<string> };
let loading: Promise<Recaptcha> | undefined;

function load(siteKey: string) {
  loading ??= new Promise<Recaptcha>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`;
    script.async = true;
    script.onload = () => {
      const api = (window as unknown as { grecaptcha?: Recaptcha }).grecaptcha;
      if (api) api.ready(() => resolve(api));
      else reject(new Error("reCAPTCHA unavailable"));
    };
    script.onerror = () => { loading = undefined; reject(new Error("reCAPTCHA unavailable")); };
    document.head.appendChild(script);
  });
  return loading;
}

/** Call from a submit handler. Returns "" when the check is off or Google cannot be reached; the server decides what that means. */
export async function captchaToken(siteKey: string, action: CaptchaAction) {
  if (!siteKey) return "";
  try {
    return await (await load(siteKey)).execute(siteKey, { action });
  } catch {
    return "";
  }
}

/** Loads the check as soon as a page with a protected form opens, so Google's badge is visible before anyone submits. */
export function useCaptcha(siteKey: string) {
  useEffect(() => {
    if (siteKey) load(siteKey).catch(() => undefined);
  }, [siteKey]);
}
