/** Payment processing must surface failed writes rather than acknowledge them. */
export function checkedPaymentQueries<T extends { from: (...args: any[]) => any }>(client: T): T {
  const wrap = (query: any): any => new Proxy(query, {
    get(target, key) {
      if (key === "then") return (resolve: any, reject: any) => Promise.resolve(target).then((result: any) => {
        // Explicit unique-conflict handling in ledger handlers remains available.
        if (result.error && result.error.code !== "23505") throw new Error(`Payment database operation failed: ${result.error.code ?? "unknown"}`);
        return result;
      }).then(resolve, reject);
      const value = Reflect.get(target, key, target);
      return typeof value === "function" ? (...args: any[]) => wrap(value.apply(target, args)) : value;
    },
  });
  return new Proxy(client, { get(target, key) {
    if (key === "from") return (...args: any[]) => wrap(target.from(...args));
    const value = Reflect.get(target, key, target);
    return typeof value === "function" ? value.bind(target) : value;
  } });
}