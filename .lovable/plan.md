# Email code to confirm joining, and fan map pins

## What I found

- **Emails are reaching Resend.** The sign-up at 21:07 UTC ("Solomon J. Magaji LTD") produced both emails, and Resend marks both as delivered: the welcome to the member's Gmail address and the new-member notice to monstar@giantbeats.com.ng. If they are not in the inbox, they are most likely in Spam or Promotions, which is common for a sender domain that is one day old.
- The earlier sign-up at 21:00 UTC ("Chike Daniel") produced no email; that was before the email key reached the live site.
- **The fan map has no pins at all.** Three members exist, zero pins. All three were also saved without their human score. Pins and scores are both written with the private database key, so the likely cause is that the live site still has no `SUPABASE_SERVICE_ROLE_KEY`. I cannot see the Vercel settings, so this is not confirmed.

## Steps

1. **Confirm the pin cause first.** Run the pin step in the preview (which has the private key) and check a pin is saved, then remove it. If it saves there, the missing key on the live site is confirmed; if not, fix the pin logic before anything else.
2. **Join becomes two steps.**
   - Step 1: the visitor fills in the same form. Nothing is added to the member list yet. A 6-digit code is emailed to them.
   - Step 2: the form is replaced by a "Enter the code we sent to you@example.com" box, with "Send a new code" (available after 60 seconds) and "Use a different email".
   - A correct code adds the member, drops their fan map pin, and sends the welcome email and your new-member notice.
3. **Code rules.** Valid for 10 minutes, 5 wrong tries then a new code is needed, one active code per email, spam check on both steps. An email that is already a member gets the same "check your email" screen and no second membership, so nobody can find out who is on the list.
4. **Wording in the admin.** New boxes under Site text → Emails for the code email (subject, heading, message) and under the Join page for the code step text.
5. **Back-fill pins.** Add one pin for each of the three existing members, in the centre of the country they chose (all three chose Nigeria). Say if you would rather skip this.
6. **Admin warning.** The Overview warning is extended: without the private key or the email key, joining cannot work on that copy of the site, and it says so.
7. **Checks.** Tests for the code rules (expiry, wrong tries, reuse, already a member). A full run in the preview: request a code, read it from the Resend log, confirm, and check the member, the pin and both emails; then remove the test data.

## What you need to do

On Vercel, `SUPABASE_SERVICE_ROLE_KEY` must be set for Production (then redeploy). Codes, pins and human scores cannot work on the live site without it, and after this change joining there depends on it. `RESEND_API_KEY` appears to be in place already.

## Not changing

- Downloads stay as they are: name and email unlock the file, with no code. Say if downloads should require the code too.
- The three existing members stay on the list without confirming.

## Technical details

- New table `signup_codes` (email unique, code_hash, profile jsonb, pin jsonb, attempts, expires_at); RLS on, no anon or authenticated policies, service role only. Code stored as SHA-256 of code + row id; row deleted on success or expiry.
- `community.functions.ts`: `joinCommunity` is split into `requestJoinCode` and `confirmJoin`; both return the same shape whether or not the email exists. The detected location is taken at step 1 and kept on the pending row, so the pin is still chosen by the server only.
- `community_signups` insert moves to the service client inside `confirmJoin`; the public insert policy on that table is then only used by downloads.
- `email.ts` gains `codeEmail`; pure code rules go in a new `src/lib/join-code.ts`.
- Memory and AGENTS.md: record that joining requires an emailed code.
