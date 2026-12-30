export function invoiceSessionMatches(invoice: { id: string; merchant_id: string; amount_cents: number; stripe_checkout_session_id: string | null }, session: Record<string, unknown>, account: string | undefined, expectedAccount: string): boolean {
  const meta = (session.metadata ?? {}) as Record<string, string>;
  const details = (session.total_details ?? {}) as Record<string, number>;
  return meta.invoice_id === invoice.id && meta.merchant_id === invoice.merchant_id &&
    session.currency === "usd" && account === expectedAccount &&
    invoice.stripe_checkout_session_id === session.id &&
    typeof session.amount_total === "number" && session.amount_total - (details.amount_tax ?? 0) === invoice.amount_cents;
}