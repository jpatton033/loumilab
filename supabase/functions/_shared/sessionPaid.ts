/**
 * True only once Stripe confirms the money is collected (or nothing was owed).
 * A completed checkout with a delayed payment method is still "unpaid".
 * Import-free so the site tests can share it.
 */
export function isSessionPaid(session: { payment_status?: unknown }): boolean {
  return session.payment_status === "paid" || session.payment_status === "no_payment_required";
}
