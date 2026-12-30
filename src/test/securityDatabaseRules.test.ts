// Executes the actual production migration SQL in an isolated PostgreSQL engine.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
let db: PGlite;
const user = "11111111-1111-4111-8111-111111111111";
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE SCHEMA auth; CREATE SCHEMA storage;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
    CREATE TYPE job_status AS ENUM ('deposit','approved'); CREATE TYPE quote_status AS ENUM ('draft','sent','approved','declined','expired'); CREATE TYPE invoice_status AS ENUM ('sent','paid','void');
    CREATE TABLE merchant_quotes(id uuid DEFAULT gen_random_uuid() PRIMARY KEY,merchant_id uuid,job_id uuid,public_token uuid DEFAULT gen_random_uuid(),status quote_status DEFAULT 'sent',approved_at timestamptz,declined_at timestamptz,expires_at timestamptz,deposit_cents integer DEFAULT 0,subtotal_cents integer DEFAULT 1000,updated_at timestamptz);
    CREATE TABLE merchant_jobs(id uuid,status job_status,total_cents integer);
    CREATE TABLE merchant_invoices(id uuid DEFAULT gen_random_uuid(),merchant_id uuid,job_id uuid,quote_id uuid,public_token uuid DEFAULT gen_random_uuid(),kind text,status invoice_status,amount_cents integer,platform_fee_cents integer,due_at timestamptz,paid_at timestamptz,stripe_payment_intent_id text,stripe_checkout_session_id text,created_at timestamptz,updated_at timestamptz,platform_fee_bps integer,fee_schedule_id uuid,fee_volume_start_cents integer,fee_breakdown jsonb,fee_refunded_cents integer);
    CREATE FUNCTION check_and_increment_rate_limit(text,integer,integer) RETURNS boolean LANGUAGE sql AS $$ SELECT false $$;
    CREATE TABLE feature_requests(id uuid DEFAULT gen_random_uuid(),user_id uuid,merchant_id uuid,problem text,status text,internal_notes text,created_at timestamptz DEFAULT now());
    CREATE TABLE admin_email_messages(id uuid PRIMARY KEY,status text,body_html text);
    CREATE TABLE admin_email_attachments(id uuid DEFAULT gen_random_uuid(),message_id uuid,storage_path text);
    CREATE TABLE storage.objects(name text,bucket_id text);
    CREATE TABLE stripe_webhook_events(stripe_event_id text UNIQUE,type text,account_id text,livemode boolean,payload jsonb,processed_at timestamptz,error text);
    GRANT USAGE ON SCHEMA public,auth TO authenticated; GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
  `);
  await db.exec(readFileSync("drizzle/migrations/0096_security_terminal_quotes_immutable_mail_and_reviews.sql", "utf8"));
  await db.exec(readFileSync("drizzle/migrations/0097_security_recoverable_webhooks_and_invoice_checkout.sql", "utf8"));
  await db.exec(readFileSync("drizzle/migrations/0098_security_invoice_checkout_insert_and_delete_guards.sql", "utf8"));
  await db.exec("CREATE TRIGGER quote_response BEFORE UPDATE ON merchant_quotes FOR EACH ROW EXECUTE FUNCTION guard_merchant_quote_response();");
}, 30000);
afterAll(async () => { await db?.close(); });

describe("production security database rules", () => {
  it("keeps answered estimates terminal for merchants", async () => {
    await db.exec(`INSERT INTO merchant_quotes(id,status) VALUES ('${user}','approved'); SET ROLE authenticated;`);
    await expect(db.exec(`UPDATE merchant_quotes SET status='sent' WHERE id='${user}'`)).rejects.toThrow("Answered estimates");
    await db.exec("RESET ROLE;");
  });
  it("serializes repeat approval and permits only one invoice of a kind", async () => {
    const { rows } = await db.query<{ public_token: string }>("INSERT INTO merchant_quotes DEFAULT VALUES RETURNING public_token");
    await db.query("SELECT respond_to_quote($1,true)", [rows[0].public_token]);
    await expect(db.query("SELECT respond_to_quote($1,true)", [rows[0].public_token])).rejects.toThrow("already been answered");
    await expect(db.exec("INSERT INTO merchant_invoices(quote_id,kind) SELECT quote_id,kind FROM merchant_invoices WHERE quote_id IS NOT NULL LIMIT 1")).rejects.toThrow("duplicate key");
  });
  it("allows review notes but preserves original request identity and text", async () => {
    await db.exec(`INSERT INTO feature_requests(id,user_id,problem,status) VALUES ('${user}','${user}','original','new'); SELECT set_config('test.uid','${user}',false);`);
    await db.exec(`UPDATE feature_requests SET internal_notes='reviewed',status='reviewing' WHERE id='${user}'`);
    await expect(db.exec(`UPDATE feature_requests SET problem='rewritten' WHERE id='${user}'`)).rejects.toThrow("Original feature requests");
    await expect(db.exec(`UPDATE feature_requests SET user_id=gen_random_uuid() WHERE id='${user}'`)).rejects.toThrow("Original feature requests");
    await expect(db.exec(`UPDATE feature_requests SET created_at=now()-interval '1 year' WHERE id='${user}'`)).rejects.toThrow("Original feature requests");
    await db.exec("SELECT set_config('test.uid','',false)");
  });
  it("locks sent files and their references, while leaving draft files mutable", async () => {
    await db.exec(`INSERT INTO admin_email_messages VALUES ('${user}','sent','sent body'); INSERT INTO admin_email_attachments(message_id,storage_path) VALUES ('${user}','sent/file.pdf');`);
    const { rows } = await db.query<{ locked: boolean; draft: boolean }>("SELECT admin_mail_file_mutable('sent/file.pdf') AS locked,admin_mail_file_mutable('draft/file.pdf') AS draft");
    expect(rows[0]).toEqual({ locked: false, draft: true });
    await db.exec(`SELECT set_config('test.uid','${user}',false)`);
    await expect(db.exec(`DELETE FROM admin_email_attachments WHERE message_id='${user}'`)).rejects.toThrow("Sent attachment");
    await expect(db.exec(`DELETE FROM admin_email_messages WHERE id='${user}'`)).rejects.toThrow("Sent mail");
    await db.exec("SELECT set_config('test.uid','',false)");
  });
  it("atomically claims failed, busy and completed webhook deliveries", async () => {
    const claim = () => db.query<{ claim_stripe_event: string }>("SELECT claim_stripe_event('test-event','test',NULL,false,'{}',$1)", [user]);
    expect((await claim()).rows[0].claim_stripe_event).toBe("claimed");
    expect((await claim()).rows[0].claim_stripe_event).toBe("busy");
    await db.query("SELECT finish_stripe_event('test-event',$1,'temporary failure')", [user]);
    expect((await claim()).rows[0].claim_stripe_event).toBe("claimed");
    await db.query("SELECT finish_stripe_event('test-event',$1,NULL)", [user]);
    expect((await claim()).rows[0].claim_stripe_event).toBe("duplicate");
  });
  it("reuses one invoice checkout attempt and freezes its amount", async () => {
    await db.exec(`INSERT INTO merchant_invoices(id,merchant_id,status,kind,amount_cents) VALUES ('${user}','${user}','sent','balance',1000)`);
    const params = { line_items: [{ price_data: { unit_amount: 1000 } }], metadata: { invoice_id: user, merchant_id: user } };
    const reserve = () => db.query<{ reserve_invoice_checkout: { attempt: string } }>("SELECT reserve_invoice_checkout($1,$2)", [user, JSON.stringify(params)]);
    expect((await reserve()).rows[0].reserve_invoice_checkout.attempt).toBe((await reserve()).rows[0].reserve_invoice_checkout.attempt);
    await db.exec(`SELECT set_config('test.uid','${user}',false)`);
    await expect(db.exec(`UPDATE merchant_invoices SET amount_cents=2000 WHERE id='${user}'`)).rejects.toThrow("active checkout");
    await expect(db.exec(`DELETE FROM merchant_invoices WHERE id='${user}'`)).rejects.toThrow("active checkout");
    await db.exec("SELECT set_config('test.uid','',false)");
  });
  it("refuses merchant-supplied checkout coordination on invoice creation", async () => {
    await db.exec(`SELECT set_config('test.uid','${user}',false)`);
    await expect(db.exec(`INSERT INTO merchant_invoices(checkout_attempt,checkout_params) VALUES ('${user}','{}')`)).rejects.toThrow("server controlled");
    await db.exec("SELECT set_config('test.uid','',false)");
  });
});