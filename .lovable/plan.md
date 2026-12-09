# Members-only downloads confirmed by email code

## Current behaviour
The Downloads page currently asks for a name and email, then unlocks the file immediately. It can add that address to the community without the Join page's email-code confirmation. There is no download OTP.

## New visitor flow
1. The visitor chooses a beat, pack, sample or preset.
2. They enter only their email address and request a code.
3. If that address belongs to an existing community member, the site emails a 6-digit download code.
4. They enter the code on the same page. A correct code reveals the **Save file** button and emails the 24-hour download link, as happens now.
5. An unregistered address gets a clear message and a link to **Join**; it is not silently added to the community and receives no download code.

The selected download stays visible throughout. The code step includes resend, change-email and cancel controls, plus clear messages for an incorrect, expired or unavailable code. Existing reCAPTCHA protection remains on both steps.

## Code and access rules
- Codes last 10 minutes, allow 5 attempts, can be resent after 60 seconds, and work once only.
- A code is tied to both the email address and the selected download; it cannot unlock a different file.
- Only existing community members can complete a download. Downloading no longer creates a community profile, fan-map pin, welcome email or new-member notice.
- Files remain in private storage. The browser receives a short-lived signed link only after successful confirmation; the emailed link remains valid for 24 hours.
- Each completed download still records the resource, member name, email and spam-check score in the existing download history.

## Admin wording
Add editable wording for the members-only explanation, email and code steps, buttons and errors where appropriate. Add separate download-code email subject, heading and message fields under **Site text → Emails**, supporting the member name, download title and code placeholders. Existing download-link email settings remain unchanged.

## Technical work
- Add a private `download_codes` table for pending codes, with resource reference, hashed code, attempts, expiry, resend timestamp and spam score. Only the server-side private connection can access it.
- Replace the current one-step `unlockDownload` function with validated request-code and confirm-code server functions, sharing the existing Join code rules where practical.
- Add the download-code email builder and seed its editable wording.
- Update the Downloads page and validation schemas; remove the name field and automatic community insertion.
- Update project guidance and the roadmap to reflect members-only OTP downloads.

## Verification
- Test the concrete rules: non-members cannot request a code; codes expire after 10 minutes; the sixth attempt is refused; resend waits 60 seconds; codes are single-use and resource-specific.
- Test that confirmation creates one download event but no extra member or fan-map pin, and that no signed URL is returned before confirmation.
- Run the full test suite and typecheck.
- Exercise the complete flow with a temporary member, published resource and private test file, using the email service's test inbox; verify the code email, browser download, 24-hour email link and mobile layout, then remove all test data.
- Live Vercel verification will still require a real member email and its received code if automated reCAPTCHA prevents the browser test there.
