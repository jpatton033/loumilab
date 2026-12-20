# Inquiry-based commerce for Loumilab Sites

Goal: checkout and inquiries become two equal ways to do business on one website. Each product or service gets its own button, visitors fill in a form the owner controls, and every submission lands in one "Inquiries & Requests" inbox that every plan can use.

## What exists today (checked)

- Visitor requests are already stored as "jobs" (the Requested work list). There are no requests on record yet, so nothing needs converting.
- The request form has fixed fields, and the button a visitor sees is decided for the whole site: checkout when Stripe is active, otherwise one site-wide button (Contact us / Request a quote / Inquire).
- The Requested work list only appears inside the paid Invoicing & Estimates tool, so a Free merchant cannot see incoming requests.
- No email goes to the owner or the visitor when a request arrives.
- Requests already create or match a customer record automatically and are rate-limited per email and per business.
- In-platform messaging is tied to orders only.
- 7 products and 0 services exist; 1 site is published. Existing items have no action set and will behave exactly as they do now.

## What changes

### 1. A button per product and service
- Six actions: Add to cart, Request a quote, Inquire, Request service, Contact us, Display only.
- A site-wide default, which any item can override, plus an optional custom button label per item.
- One site can mix them (cart for standard desserts, quote for wedding cakes).
- Add to cart needs active Stripe. When payments are unavailable, a cart item shows the owner's chosen fallback button instead (the existing setting, kept).
- Connecting Stripe never changes an action the owner picked. Items with no choice keep today's behavior.
- Checkout refuses, on the server, any item not set to Add to cart.

### 2. The inquiry form
- Opens on the page (dialog on desktop, full-height sheet on phones), with the product or service filled in.
- Default fields: full name (required), email (required), phone, product or service, quantity, preferred date, message (required).
- Owners can show or hide fields, make them required or optional, rename labels and placeholders, add custom fields (text, long text, number, date, dropdown, checkbox), and change the submit button text and confirmation message.
- Starting set of fields depends on the website type; owners can change everything.
- Styled by the site's own theme (colors, type, spacing, buttons) so it looks native.
- Short privacy line under the form; no marketing signup is ever created from an inquiry.

### 3. Inquiries & Requests inbox
- Replaces "Requested work" and is available on every plan, including Free. Same records, no second list.
- Each entry shows: customer and contact details, item, request type, date and time, message, custom answers, status, internal notes.
- Statuses: New, In progress, Awaiting customer response, Quote sent, Accepted, Declined, Completed, Archived.
- Search, filter by status and type, sort, and a badge counting new and unread requests.
- "Reply by email" opens the owner's mail app addressed to the customer.
- Delete a request, or all requests from one customer.
- Inquiries never count as orders or revenue.

### 4. What stays in paid tools (prices unchanged)
- Invoicing & Estimates: turning a request into a quote, scheduling and invoicing. A sent quote sets the request to "Quote sent"; an approved one sets "Accepted".
- CRM: pipeline, follow-up dates and segments on the customer the request is linked to.
- Messaging (Plus/Pro): replying inside the platform, see stage 6.

### 5. Emails
- Owner: an email for each new request, on by default, with a switch and a choice of address in settings.
- Visitor: "We received your request" with a copy of what they sent. It states that nothing is confirmed until the business replies.

### 6. Analytics
- Total inquiries, inquiries per item, status breakdown, form completion rate (opened vs. sent, counted anonymously), and how many inquiries later became an order or accepted quote.
- Shown in their own block, separate from sales.

### 7. Data retention
- Owner setting: keep requests until deleted (default), or remove closed requests after 6, 12 or 24 months. One clean-up run per day.

## Build order

1. Data and rules: item actions, site default, form settings, request details and statuses, server-side submission.
2. Visitor side: per-item buttons, the form dialog, mixed checkout and inquiry on one site.
3. Owner side: inbox, settings for default action and form builder with live preview in the site editor, action picker on each product and service.
4. Emails to owner and visitor.
5. Analytics block and retention setting.
6. Messaging for inquiries: for Plus/Pro, the owner can reply in Messages and the visitor reads and answers through a private link in their email. Built last because today's messaging is tied to orders.
7. Tests and browser checks, then the written summary you asked for.

## Decisions made (say if you want something else)

- The basic inbox is free on every plan; quote creation stays in Invoicing & Estimates rather than moving to CRM, because that is where it already lives and is priced.
- Owner emails go to the business contact email on file unless changed.
- Requests are kept until deleted by default.
- No new prices, plans or charges.

## Technical details

- Reuse `merchant_jobs` as the single record. Add nullable columns: `request_type` (quote|inquire|service|contact), `product_id`, `quantity`, `preferred_date`, `form_responses` jsonb, `request_status` (the eight statuses, default `new`), `read_at`, `public_token`. The existing `job_status` pipeline stays for scheduling and calendar sync; triggers keep `request_status` in step with quote sent/approved.
- `merchant_products` and `merchant_services`: add nullable `action` (cart|quote|inquire|service|contact|display) and `action_label`. Null means "use site default".
- `merchant_storefronts`: add `default_action`, `inquiry_form` jsonb (fields, submit label, confirmation), `inquiry_notify`, `inquiry_notify_email`, `inquiry_retention_months`. `inquiry_cta` stays as the payments-off fallback. `get_public_store_context` returns the form and defaults.
- One pure resolver in `src/lib/orders/paymentsMode.ts`: item action → site default → legacy behavior; `cart` without active payments → fallback. Shared form schema (zod) in `_shared/inquiryForm.ts`, used by the editor, the public form and the server.
- New public function `sites-inquiry`: validates against the merchant's saved form, requires a published site and an item that belongs to it, honeypot field, length limits, keeps the existing per-email and per-business rate limits, inserts through a security-definer RPC, then sends both emails through the existing managed sender with the request id as idempotency key. The current direct-insert path stays until the new screens are published, then is retired.
- `orders-checkout`: reject line items whose effective action is not `cart`.
- Anonymous daily counter table for form opens and submits per item (no identity), written by an RPC.
- Access: owners only see their own requests (existing policy, re-verified with a second-merchant test); staff read-only; no anonymous read.
- Messaging stage: `order_conversations` gains an optional link to a request; entitlement still checked by `merchant_messaging_enabled`; visitor access only through the hashed private link.
- Daily `pg_cron` job for retention (1 run per day).
- Tests: action resolver (Stripe on/off, override, fallback, connecting Stripe keeps choices), form schema validation, status mapping, checkout refusal. Browser checks at 1280 and 390: mixed site, form with custom fields, submission creates a record and both emails are logged, inbox status and notes, existing checkout untouched.

## Not included

- SMS or WhatsApp notifications.
- File uploads on the inquiry form.
- Changing any plan, price or add-on.
