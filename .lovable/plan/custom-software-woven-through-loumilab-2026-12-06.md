# Custom software, woven through Loumilab

Message everywhere: **Modular by design. Custom when needed.** (Create, Connect, Customize). Prices, plans, entitlements and payments stay exactly as they are. Nothing here creates invoices, projects or charges.

## 1. One shared request form
- Grow the existing custom project form (`/sites/custom`) into one shared request page at `/custom` (old link keeps working).
- Headline "Tell us what you're trying to accomplish." Required: name, email, business (optional), project type (the 15 types in the brief), problem/idea, desired outcome. Optional: current systems, timeline, budget, more details. Plain words, with "Submitting doesn't create any financial commitment."
- The page knows where the visitor came from (page, product, tool) and picks the right project type, e.g. CRM picks "Custom business module · CRM", Site Studio picks "Custom website functionality", Spaces picks "Deployment assistance".
- Signed-in merchants: their business is attached automatically. No customer records or private business data are attached.

## 2. One reusable "custom" block
Same wording comes from one list, with six looks: full editorial section, small callout, inline link, dashboard action, Module Center entry, pricing closing section. Each can be turned off.

## 3. Where it appears (only these)
- **Loumilab homepage:** strengthen the Studio section: "If it doesn't exist, let's build it." with the six highlights, "Explore custom solutions" and "Tell us what you're building". "We build what's next." stays the main message.
- **Sites homepage:** inside "Modular by design." add "Custom when needed." with the supporting line, six examples and "Explore custom functionality". The create-your-site buttons stay first.
- **Sites pricing:** "Beyond the plans." after the plans and tool prices, with "Discuss your requirements". No new tier.
- **Design gallery:** "Beyond the template." after the themes, with "Request a custom website".
- **Business tools page:** a short line per tool (CRM, Appointments, Commerce, Invoicing, Workflow Automation) that picks that tool on the form. Coming-soon tools keep their Coming soon label.
- **Merchant Module Center:** "Missing something?" with two separate choices: **Request a feature** (a short in-app suggestion, free, never treated as paid work) and **Request custom development** (opens the shared form with the business attached).
- **Site Studio:** a quiet "Need something custom?" item in the help menu. No pop-ups, and no custom code ever runs on Sites.
- **Studio page:** "Built around what makes you different." with the seven capability groups. Only real Loumilab products (Sites, Spaces, Senti, Local) are shown as examples. No invented clients or results.
- **Spaces:** "Have an idea, but need help building it?" explains the difference between deploying it yourself, custom development, assisted deployment and managed infrastructure. Only what works today is offered.
- **Workflow Optimization:** "Sometimes the solution isn't another subscription." with the six possible outcomes. No promised savings.
- **Managed Services:** one small callout, clearly separate from managed service fees.
- **Knowledge Center:** an optional "Related Loumilab solution" link that admins can switch on per article. It is off by default. Nothing is added to The Dot.

## 4. Admin: one inbox for requests
- Reuse the Custom Projects admin page. Add the 10 statuses (New through Closed) and a request type: feature request, custom development, integration, possible reusable module, or managed service. Show where each request came from.
- Add a "possible reusable module" flag and a count of similar requests, so repeat asks are visible. Nothing is published or turned into a product automatically.

## 5. Tracking
Five events, sending only page, product, tool and project type (never descriptions, names or emails): custom_solutions_viewed, custom_solutions_cta_clicked, custom_inquiry_started, custom_inquiry_submitted, feature_request_submitted.

## 6. Homepage corrections
Recheck on the live site that "Free. $15. $29." is gone and that the Sites and Business Website pictures aren't cut off.

## Technical details
- Data: extend `custom_project_leads` with `source_page`, `source_product`, `source_module`, `category`, `request_kind`, `desired_outcome`, `reusable_candidate`, a status check for the 10 statuses, and `merchant_id` set server-side from the session. Keep anon insert-only and staff-only reads. Add a `feature_requests` table: a merchant can insert their own, staff can read. Rows go through the existing `send-custom-project-lead` notification.
- Config: `src/data/customSolutions.ts` (categories, contexts, copy per placement) plus a `<CustomSolutions variant context>` component under `src/components/brand/`. CTAs link to `/custom?from=<context>`, and only an allowlisted context is accepted.
- Tracking: `trackCustom()` in `src/lib/tracking`, GTM-only and consent-gated. Prerender and sitemap entries for `/custom`.
- Tests: category picked per context, unknown context rejected, events carry no free text, feature requests never get a paid kind.
