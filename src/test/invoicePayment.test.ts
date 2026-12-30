import { describe, expect, it } from "vitest";
import { invoiceSessionMatches } from "../../supabase/functions/_shared/invoicePayment";

const invoice = { id: "invoice-a", merchant_id: "merchant-a", amount_cents: 1000, stripe_checkout_session_id: "session-a" };
const session = { id: "session-a", metadata: { invoice_id: "invoice-a", merchant_id: "merchant-a" }, currency: "usd", amount_total: 1100, total_details: { amount_tax: 100 } };
describe("invoice payment integrity", () => {
  it("accepts only the recorded invoice session and correct net amount/account", () => {
    expect(invoiceSessionMatches(invoice, session, "account-a", "account-a")).toBe(true);
    expect(invoiceSessionMatches(invoice, { ...session, amount_total: 999 }, "account-a", "account-a")).toBe(false);
  });
  it("rejects another business, currency or superseded session", () => {
    expect(invoiceSessionMatches(invoice, session, "account-b", "account-a")).toBe(false);
    expect(invoiceSessionMatches(invoice, { ...session, currency: "eur" }, "account-a", "account-a")).toBe(false);
    expect(invoiceSessionMatches(invoice, { ...session, id: "old-session" }, "account-a", "account-a")).toBe(false);
    expect(invoiceSessionMatches(invoice, { ...session, metadata: { invoice_id: "invoice-a", merchant_id: "other" } }, "account-a", "account-a")).toBe(false);
  });
});