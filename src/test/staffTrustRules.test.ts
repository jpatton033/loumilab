import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";

// Runs the real migration: sensitive settings need the right role and system-recorded details can't be edited by hand.
const SUPER = "11111111-1111-4111-8111-111111111111";
const STAFF = "22222222-2222-4222-8222-222222222222";
const OWNER = "33333333-3333-4333-8333-333333333333";
const M_STAFF = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1";
const M_OWNER = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2";
const M_SUPER = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3";
let db: PGlite;

/** Run SQL as a signed-in person. */
const as = async (uid: string, sql: string) => {
  try { return await db.exec(`SET test.uid = '${uid}'; SET ROLE authenticated; ${sql}`); }
  finally { await db.exec("RESET ROLE"); }
};
const one = async <T,>(sql: string) => (await db.query<T>(sql)).rows[0];

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated;
    CREATE SCHEMA auth; GRANT USAGE ON SCHEMA auth TO authenticated;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.uid', true), '')::uuid $$;
    CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql AS $$ SELECT current_user::text $$;
    CREATE FUNCTION is_super_admin(_uid uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT _uid = '${SUPER}' $$;
    CREATE FUNCTION is_finance_admin(_user_id uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT _user_id = '${SUPER}' $$;
    CREATE FUNCTION is_staff(_user_id uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT _user_id IN ('${SUPER}', '${STAFF}') $$;
    CREATE TABLE domain_settings (id int PRIMARY KEY, searches_per_hour int, checks_per_hour int);
    CREATE TABLE dot_issues (id int PRIMARY KEY, title text, emailed_at timestamptz, emailed_count int NOT NULL DEFAULT 0);
    CREATE TABLE admin_roles (id serial PRIMARY KEY, user_id uuid NOT NULL, role text NOT NULL);
    CREATE TABLE dot_issue_templates (id int PRIMARY KEY, name text, created_at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE admin_email_templates (id int PRIMARY KEY, name text, created_by uuid);
    CREATE TABLE orders_promotions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), status text, fee_bps int, duration_days int DEFAULT 30, start_trigger text DEFAULT 'signup',
      starts_at timestamptz DEFAULT now() - interval '1 day', signup_deadline timestamptz DEFAULT now() + interval '1 day', eligibility text DEFAULT 'existing',
      selected_merchant_ids uuid[], created_by uuid, created_at timestamptz DEFAULT now());
    CREATE TABLE merchants (id uuid PRIMARY KEY, owner_id uuid, plan_slug text, created_at timestamptz DEFAULT now() - interval '30 days');
    CREATE TABLE merchant_subscriptions (merchant_id uuid, plan_slug text, status text);
    CREATE TABLE orders_plans (slug text PRIMARY KEY, platform_fee_bps int);
    CREATE TABLE merchant_promotions (id serial PRIMARY KEY, merchant_id uuid UNIQUE, promotion_id uuid, status text, duration_days int, start_trigger text,
      promo_fee_bps int, normal_fee_bps int, activated_at timestamptz, expires_at timestamptz);
    CREATE TABLE marketing_subscribers (id int PRIMARY KEY, merchant_id uuid, email text, consent_at timestamptz, unsubscribed_at timestamptz);
    CREATE TABLE email_provider_prices (key text PRIMARY KEY, monthly_cents int, checked_on date);
    ALTER TABLE domain_settings ENABLE ROW LEVEL SECURITY; ALTER TABLE admin_roles ENABLE ROW LEVEL SECURITY; ALTER TABLE orders_promotions ENABLE ROW LEVEL SECURITY;
    CREATE FUNCTION guard_merchant_plan_slug() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NEW; END $$;
    CREATE TRIGGER merchants_plan_slug_guard BEFORE INSERT OR UPDATE ON merchants FOR EACH ROW EXECUTE FUNCTION guard_merchant_plan_slug();
    CREATE FUNCTION guard_marketing_subscriber_identity() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NEW; END $$;
    CREATE TRIGGER guard_marketing_subscriber_identity BEFORE UPDATE ON marketing_subscribers FOR EACH ROW EXECUTE FUNCTION guard_marketing_subscriber_identity();
  `);
  await db.exec(readFileSync("drizzle/migrations/0100_staff_trust_and_record_integrity.sql", "utf8"));
  await db.exec(`
    GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated; GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
    INSERT INTO domain_settings VALUES (1, 20, 40);
    INSERT INTO dot_issues (id, title) VALUES (1, 'Issue');
    INSERT INTO dot_issue_templates (id, name, created_at) VALUES (1, 'T', '2026-01-01');
    INSERT INTO orders_plans VALUES ('launch', 500);
    INSERT INTO merchants (id, owner_id, plan_slug) VALUES ('${M_OWNER}', '${OWNER}', 'launch'), ('${M_SUPER}', '${SUPER}', 'launch');
    INSERT INTO marketing_subscribers VALUES (1, '${M_OWNER}', 'a@example.com', now(), now()), (2, '${M_OWNER}', 'b@example.com', now(), NULL);
    INSERT INTO email_provider_prices VALUES ('k', 600, '2026-06-01');
  `);
});

describe("staff permissions and system-recorded details", () => {
  it("lets only full administrators change domain search limits", async () => {
    await as(STAFF, "UPDATE domain_settings SET searches_per_hour = 500");
    expect((await one<{ n: number }>("SELECT searches_per_hour n FROM domain_settings")).n).toBe(20);
    await as(SUPER, "UPDATE domain_settings SET searches_per_hour = 30");
    expect((await one<{ n: number }>("SELECT searches_per_hour n FROM domain_settings")).n).toBe(30);
  });

  it("keeps an issue's emailed date and count out of hand edits", async () => {
    await as(SUPER, "UPDATE dot_issues SET title = 'New', emailed_at = now(), emailed_count = 99");
    expect(await one("SELECT title, emailed_at, emailed_count FROM dot_issues")).toEqual({ title: "New", emailed_at: null, emailed_count: 0 });
    await as(SUPER, "INSERT INTO dot_issues (id, title, emailed_at, emailed_count) VALUES (2, 'x', now(), 5)");
    expect(await one("SELECT emailed_at, emailed_count FROM dot_issues WHERE id = 2")).toEqual({ emailed_at: null, emailed_count: 0 });
    await db.exec("UPDATE dot_issues SET emailed_count = 7 WHERE id = 1"); // the sending service
    expect((await one<{ n: number }>("SELECT emailed_count n FROM dot_issues WHERE id = 1")).n).toBe(7);
  });

  it("stops anyone assigning a staff role to themselves", async () => {
    await expect(as(SUPER, `INSERT INTO admin_roles (user_id, role) VALUES ('${SUPER}', 'super_admin')`)).rejects.toThrow(/row-level security/);
    await expect(as(STAFF, `INSERT INTO admin_roles (user_id, role) VALUES ('${OWNER}', 'analyst')`)).rejects.toThrow(/row-level security/);
    await as(SUPER, `INSERT INTO admin_roles (user_id, role) VALUES ('${STAFF}', 'analyst')`);
    await expect(as(STAFF, `UPDATE admin_roles SET role = 'super_admin' WHERE user_id = '${STAFF}'`)).resolves.toBeDefined();
    expect((await one<{ role: string }>(`SELECT role FROM admin_roles WHERE user_id = '${STAFF}'`)).role).toBe("analyst");
  });

  it("records creation date and author itself", async () => {
    await as(SUPER, "UPDATE dot_issue_templates SET name = 'Renamed', created_at = '2020-01-01'");
    expect(await one("SELECT name, created_at::date::text d FROM dot_issue_templates")).toEqual({ name: "Renamed", d: "2026-01-01" });
    await as(STAFF, `INSERT INTO admin_email_templates VALUES (1, 'T', '${OWNER}')`);
    await as(STAFF, `UPDATE admin_email_templates SET name = 'T2', created_by = '${SUPER}'`);
    expect(await one("SELECT name, created_by FROM admin_email_templates")).toEqual({ name: "T2", created_by: STAFF });
  });

  it("does not let staff put their own business on a paid plan", async () => {
    await as(STAFF, `INSERT INTO merchants (id, owner_id, plan_slug) VALUES ('${M_STAFF}', '${STAFF}', 'business')`);
    await as(SUPER, `UPDATE merchants SET plan_slug = 'pro' WHERE id IN ('${M_SUPER}', '${M_OWNER}')`);
    const plans = (await db.query<{ id: string; plan_slug: string }>("SELECT id, plan_slug FROM merchants")).rows;
    expect(Object.fromEntries(plans.map((p) => [p.id, p.plan_slug]))).toEqual({ [M_STAFF]: "launch", [M_SUPER]: "launch", [M_OWNER]: "pro" });
  });

  it("limits fee campaigns to finance administrators and never applies one to its author's business", async () => {
    await expect(as(STAFF, "INSERT INTO orders_promotions (status, fee_bps) VALUES ('active', 0)")).rejects.toThrow(/row-level security/);
    await as(SUPER, `INSERT INTO orders_promotions (status, fee_bps, created_by) VALUES ('active', 0, '${OWNER}')`);
    expect((await one<{ created_by: string }>("SELECT created_by FROM orders_promotions")).created_by).toBe(SUPER);
    await db.exec(`SELECT promo_qualify('${M_SUPER}', 'signup'); SELECT promo_qualify('${M_OWNER}', 'signup');`);
    const got = (await db.query<{ merchant_id: string }>("SELECT merchant_id FROM merchant_promotions")).rows.map((r) => r.merchant_id);
    expect(got).toEqual([M_OWNER]);
  });

  it("keeps an opt-out in place until the subscriber signs up again", async () => {
    await expect(as(OWNER, "UPDATE marketing_subscribers SET unsubscribed_at = NULL WHERE id = 1")).rejects.toThrow(/opt-out/);
    await as(OWNER, "UPDATE marketing_subscribers SET unsubscribed_at = now() WHERE id = 2");
    await db.exec("UPDATE marketing_subscribers SET unsubscribed_at = NULL WHERE id = 1"); // the sign-up form
    expect((await one<{ n: number }>("SELECT count(*)::int n FROM marketing_subscribers WHERE unsubscribed_at IS NULL")).n).toBe(1);
  });

  it("always dates a provider price check as today", async () => {
    await as(SUPER, "UPDATE email_provider_prices SET monthly_cents = 700, checked_on = '2030-01-01'");
    expect((await one<{ ok: boolean }>("SELECT checked_on = current_date ok FROM email_provider_prices")).ok).toBe(true);
  });
});
