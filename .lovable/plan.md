# Make joining work end to end, and show exactly what is stopping it

## What I found

- **No code was created or emailed.** There is no waiting code, no new member and no new pin in the database since the change, and the email service received no request. The attempt stopped at the very first check.
- **Your screenshot ("Joining is not available right now")** appears only when the copy of the site you are on is missing one of two keys: `SUPABASE_SERVICE_ROLE_KEY` or `RESEND_API_KEY`. The message does not say which, and I cannot see your Vercel settings, so which one is missing is not confirmed. The preview has both keys, so this screenshot was not taken there.
- **A second, different failure in the preview.** At 21:46 UTC a sign-up from the preview (Amina, Australia) was refused with "The spam check did not pass". So the spam check is also turning away a real person, at least inside the preview window. The reason Google gave was not kept, so the cause is not confirmed.
- Nothing is wrong with the code rules themselves: the last server-side run (request, wrong code, right code, member, pin, emails) passed.

So there are two separate blockers, and today the site gives too little detail to tell them apart or fix them quickly.

## Steps

1. **A "Site check" screen in the admin.** One button runs every link in the chain on the copy of the site you are signed in to, and shows a tick or a plain-language fault for each:
   - private database key: present, and actually accepted by the database (a wrong or mistyped key is caught, not only a missing one)
   - email key: present, accepted by the email service, and the sender address belongs to a verified domain
   - spam check: both keys present, and a live test from your browser showing the score, and Google's reason if it refuses (for example "this web address is not on the allowed list")
   - "Send me a test code": emails a real code to your own admin address, so the whole path is proven without a robot
   No key values are ever shown, only whether each one works.
2. **Name the missing key.** The Overview warning and the server log say which key is missing instead of one shared message. Visitors still see only the friendly wording.
3. **Keep the reason when the spam check refuses someone.** The reason (too low a score, address not allowed, expired, Google unreachable) is logged with no personal details and listed on the Site check screen, so a refused real visitor can be explained.
4. **Fix the spam check for real visitors**, once step 3 shows the cause:
   - if the address is not on Google's allowed list, I give you the exact addresses to add (the Vercel address and, if you want joining to work there, the preview address)
   - if the score is simply too low for genuine people, the email code already proves the person is real, so the Join form would accept a lower score than downloads do. I will ask before changing this.
5. **Fan map pins.** The Site check also confirms a pin can be chosen and saved. Pins are written at the moment the code is confirmed, so they start appearing as soon as the two blockers above are cleared.
6. **Checks.** Tests for the new fault wording and the spam-check reasons. Then the full path in the preview, and on Vercel through the Site check screen after you redeploy.

## What you need to do

After this is built and redeployed, open the admin on your Vercel site and press **Run site check**. It will name the exact key or setting to fix. If it is a key: Vercel → Settings → Environment Variables, exact name, ticked for **Production**, then Redeploy. Please don't paste keys in chat.

## Not changing

- The code rules (6 digits, 10 minutes, 5 tries, 60 seconds between codes).
- Downloads: still name and email, no code.

## Technical details

- `join.server.ts`: `joinAvailable()` becomes `joinBlockers()` returning the list of missing env names; `requestCode` logs them.
- New `health.server.ts` + `runSiteCheck` / `sendTestCode` admin server functions (each re-checks the admin role): service-role probe = `select` on `signup_codes` (service-only table); email probe = `GET /domains` through `emailRoute`'s host, compared with `email_from_address`; pin probe = `pickFanPin` without insert.
- `captcha.ts`: `captchaVerdict` returns a `why` (`low-score`, `wrong-action`, `hostname`, Google `error-codes`); `checkSignInCaptcha`-style admin function returns score, hostname and why for the live test.
- Recent refusals: in-memory only would not survive serverless, so they go to server logs; the Site check shows the live test result rather than history.
- New admin section "Site check" under Audience; pure wording helpers tested in `src/test/`.
