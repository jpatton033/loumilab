import { brandShell } from "./brand-email.ts";
import { sendManagedEmail } from "./managed-email.ts";

const escapeHtml = (str: string) =>
  str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const money = (cents: number, currency = "usd") =>
  (cents / 100).toLocaleString("en-US", { style: "currency", currency: currency.toUpperCase() });

/** Branded Loumilab email shell for Sites notifications. */
export function shell(title: string, bodyHtml: string) {
  return brandShell({ heading: title, body: bodyHtml, label: "Sites", footer: "Payments securely powered by Stripe." });
}

/** Best-effort send: a failed notification must never fail a payment webhook. */
export async function sendEmail(to: string, subject: string, html: string, idempotencyKey?: string) {
  if (!to) return;
  const result = await sendManagedEmail({ to, subject, html, label: "orders-notification", idempotencyKey });
  if (!result.ok && !result.suppressed) console.error("Order notification not sent:", result.error);
}

export const row = (label: string, value: string, bold = false) =>
  `<tr><td style="padding:6px 0;color:#71717a;font-size:14px">${escapeHtml(label)}</td>
   <td style="padding:6px 0;text-align:right;font-size:14px;${bold ? "font-weight:600" : ""}">${escapeHtml(value)}</td></tr>`;

export { escapeHtml };
