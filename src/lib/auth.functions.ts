import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/**
 * Spam check for the admin sign-in form. It gates this app's form only: the sign-in service itself is
 * reachable without it, so real access control stays with the password and the admin role.
 */
export const checkSignInCaptcha = createServerFn({ method: "POST" })
  .inputValidator(z.object({ captchaToken: z.string().max(4000).default("") }))
  .handler(async ({ data }) => {
    const { checkCaptcha } = await import("./captcha.server");
    return { ok: (await checkCaptcha(data.captchaToken, "signin")).ok };
  });
