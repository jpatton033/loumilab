import { expect, it } from "vitest";
import { checkedPaymentQueries } from "../../supabase/functions/_shared/paymentQueries";
it("payment handlers fail on storage errors but preserve explicit ledger replay handling", async () => {
  const fake = (code: string | null) => ({ from: () => ({ update() { return this; }, then(resolve: any, reject: any) { return Promise.resolve({ data: null, error: code ? { code } : null }).then(resolve, reject); } }) });
  await expect(checkedPaymentQueries(fake("50000")).from().update()).rejects.toThrow("Payment database operation failed");
  expect((await checkedPaymentQueries(fake("23505")).from().update()).error.code).toBe("23505");
  expect((await checkedPaymentQueries(fake(null)).from().update()).error).toBeNull();
});