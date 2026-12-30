import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

// Execute the migration's actual, portable eligibility SELECT against isolated
// SQLite fixtures. No test account or live customer data is needed.
const migration = readFileSync("drizzle/migrations/0092_spaces_customers_existing_accounts.sql", "utf8");
const eligibility = migration.match(/WITH customers AS \(([\s\S]*?)\n  \)/)?.[1];
if (!eligibility) throw new Error("Customer eligibility query not found");

function customers(members: string[], accounts: [string, string | null][]) {
  return JSON.parse(execFileSync("python3", ["-c", `
import json, sqlite3, sys
data = json.load(sys.stdin)
db = sqlite3.connect(':memory:')
db.execute("ATTACH DATABASE ':memory:' AS public")
db.execute("ATTACH DATABASE ':memory:' AS auth")
db.execute('CREATE TABLE public.spaces_members (user_id TEXT)')
db.execute('CREATE TABLE auth.users (id TEXT, email TEXT, deleted_at TEXT)')
db.executemany('INSERT INTO public.spaces_members VALUES (?)', [(x,) for x in data['members']])
db.executemany('INSERT INTO auth.users VALUES (?, ?, ?)', [(x, x+'@example.com', deleted) for x, deleted in data['accounts']])
print(json.dumps(sorted(row[0] for row in db.execute(data['query']))))
`], { input: JSON.stringify({ query: eligibility, members, accounts }), encoding: "utf8" })) as string[];
}

describe("Spaces legal customer eligibility", () => {
  it("counts an existing member once across multiple workspaces", () => {
    expect(customers(["owner", "owner", "second"], [["owner", null], ["second", null]])).toEqual(["owner", "second"]);
  });
  it("excludes membership left behind after an account was removed", () => {
    expect(customers(["owner", "removed"], [["owner", null]])).toEqual(["owner"]);
  });
  it("excludes a soft-deleted account", () => {
    expect(customers(["owner", "deleted"], [["owner", null], ["deleted", "2026-12-30"]])).toEqual(["owner"]);
  });
  it("does not count an account with no Spaces membership", () => {
    expect(customers(["owner"], [["owner", null], ["not-a-member", null]])).toEqual(["owner"]);
  });
});