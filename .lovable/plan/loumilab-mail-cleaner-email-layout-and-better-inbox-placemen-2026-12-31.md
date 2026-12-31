# Loumilab Mail: cleaner email layout and better inbox placement

## What I found

The email in question: "A New Year, Together | Loumilab", sent 31 Dec 17:07 UTC to an iCloud address, sender name "James", from mail@notify.loumilab.com with replies going to hello@loumilab.com.

Delivery
- The email was accepted and sent. The sending domain is active and nothing was blocked, bounced or suppressed.
- The junk decision was made by iCloud. I cannot see iCloud's reason from here, so no single cause is confirmed. I also could not read the domain's public sender records from the sandbox (lookups failed), so those remain unchecked.
- Things in this email that mail filters commonly weigh, all confirmed in the sent copy:
  - a link written as http://loumilab.com instead of https
  - a personal sender name ("James") on an automated-looking address, with replies going to a different address
  - a group greeting ("Dear Loumilab Community") with a newsletter invitation and an unsubscribe footer, sent from the address used for account emails
  - a hidden invisible character and leftover formatting pasted from a word processor
  - a plain-text version whose paragraphs run together

Layout ("the HTML")
- The editor shows tidy paragraph spacing, but that spacing is not carried into the sent email. Each mail app applies its own, so the result differs from the preview.
- Pasted text kept its original formatting: Times New Roman at 20px, an Apple-only bold font name, "normal" line spacing, a browser-blue underlined link and a stray 12px line break. This clashes with the Loumilab frame around it (15px, brand font, brand blue).
- The frame relies on techniques several mail apps ignore (page padding, rounded box built from blocks, a web font that mail apps do not load), so it can look different in Outlook, Gmail and Apple Mail.

## Plan

1. Clean what is pasted into the editor
   - Strip foreign fonts, sizes, line spacing, link colours and hidden characters on paste, keeping bold, italic, underline, links, lists and headings.
   - Formatting chosen with the editor's own toolbar is kept.
   - Add a "Clear formatting" button for text already in a draft.

2. Make the sent email match the preview
   - Before sending, write spacing and brand styling directly onto every paragraph, heading, list, quote, link, image and table, so mail apps do not fall back to their own defaults.
   - Upgrade http links to loumilab.com to https; drop empty styling leftovers.
   - Apply the same step to the preview so both stay identical (one shared rule, used by preview and send).

3. Rebuild the Loumilab frame for mail apps
   - Table-based layout with fixed 560px width, safe fonts as fallback, the same wordmark, footer and files block.
   - Add a short hidden preview line taken from the first sentence.
   - Same look as today; no change to wording.

4. Proper plain-text version
   - Blank line between paragraphs, no indentation, links written out, footer included.

5. Pre-send check
   - Extend the existing warning step in the composer to flag: http links, pasted formatting still present, very large type, and a sender name that differs from "Loumilab".
   - Warnings only; you can still send.

6. Verify
   - Tests for the paste cleaner, the styling step and the plain-text version, using the body of this exact email as a sample.
   - Render the preview at desktop and phone widths.
   - Send one test to hello@loumilab.com only, then ask you to resend the greeting to your iCloud address and report where it lands.

## What this will and will not do

- It removes every signal on our side that I could confirm. It cannot guarantee the inbox: placement is decided by the recipient's provider and also depends on sender history, which builds with consistent, wanted mail.
- If it still lands in junk after these changes, marking it "Not Junk" once on the iCloud account and adding mail@notify.loumilab.com to contacts teaches that mailbox directly.

## Decisions for you (not built unless you say so)

- Sender name: keep "James" as typed, or default every send to "Loumilab" / "James at Loumilab".
- The Dot. invitation in the footer: keep on every email, or add a switch so one-to-one messages can go without it.
- Community-wide greetings: Loumilab Mail is meant for individual and small-group messages (one-off, non-promotional, up to about 300 people). A greeting to the whole community is better sent as an issue of The Dot., which uses its own sender and protects the account-email address's reputation.

## Technical details

- New shared module for email-body preparation (inline styles, link upgrade, character cleanup), mirrored in `src/lib/admin/` and `supabase/functions/_shared/` like the existing frame pair; a test asserts the two copies produce identical output.
- `MailEditor.tsx`: `transformPastedHTML` paste cleaner plus a clear-formatting command; The Dot. editor reuses MailEditor, so its existing typography allowlist stays the gate there and is left unchanged.
- `mailFrame.ts` and `admin-mail-frame.ts`: table layout, preheader; `admin-email-send` calls the body-preparation step before `buildBrandedEmail` and uses a dedicated plain-text builder instead of the generic `htmlToText`.
- No database changes, no change to the sending domain, DNS, recipient caps or the unsubscribe footer. Redeploy `admin-email-send` only.
