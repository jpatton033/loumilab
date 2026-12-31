# Loumilab Mail: stop the false "may land in junk" notice

## What happened

The notice in your screenshot is not a sending failure. It is the pre-send check added earlier, and the email was not blocked: "Send anyway" would have sent it.

The check fired because your draft "A New Year Together | From The Lab" contains one link written as `http://loumilab.com`. I confirmed this in the saved draft.

The notice is wrong in this case. Loumilab Mail already rewrites Loumilab links to the secure `https://` address at the moment of sending, so the recipient would never have received the insecure link. The check simply does not know about that rewrite, and it does not say which link it means.

## What will change

1. The pre-send check will ignore links to loumilab.com, since those are corrected automatically when the email is sent. Your current draft will then send without the notice.
2. For a link to any other site that uses `http://`, the notice stays, and it will name the exact address so you can find it.
3. When that happens, the notice gains a "Fix links and send" button that switches those links to `https://` for you, beside "Let me edit it" and "Send anyway".
4. Links to loumilab.com that you type or paste into the editor will be saved as `https://` straight away, so the draft and the preview show what will actually be sent.

## What stays the same

- The other pre-send warnings (very short messages, repeated exclamation marks, leftover pasted formatting, sender name).
- The email layout, branding, The Dot. Newsletter invitation and recipients.
- Your saved drafts and sent mail; nothing is rewritten in bulk.

## Checking the work

- Automated checks for the rule: a loumilab.com `http://` link raises no notice; another site's `http://` link raises one naming that address; "Fix links" turns it into `https://`.
- Open the composer in the preview and confirm the notice no longer appears for a loumilab.com link.
- I cannot sign in as you, so the final confirmation is you pressing Send on the current draft.

## Technical details

- `src/lib/admin/spamRisk.ts`: exclude `(www.)loumilab.com` hosts from the http rule, matching the upgrade pattern in `prepareEmailBody`; include the offending URLs in the message; export a helper that upgrades http hrefs.
- `supabase/functions/_shared/admin-mail-frame.ts`: expose the loumilab link upgrade as a small shared function used by `prepareEmailBody`, the paste clean-up and the check, so the rule lives in one place.
- `src/pages/admin/Mail.tsx`: add the "Fix links and send" action to the existing dialog.
- `src/components/admin/mail/MailEditor.tsx`: apply the upgrade when a link is set.
- Extend `src/test/mailFrame.test.ts`. No database or server-function behaviour changes; redeploy `admin-email-send` only if the shared file changes.
