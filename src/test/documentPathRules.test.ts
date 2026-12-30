import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";

// Runs the real migration: a business document must stay inside its own business folder.
const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated;
    CREATE SCHEMA auth; CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT NULL::uuid $$;
    CREATE TABLE merchants (id uuid PRIMARY KEY, owner_id uuid);
    CREATE TABLE merchant_documents (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), merchant_id uuid NOT NULL, name text NOT NULL, folder text, storage_path text NOT NULL);
    ALTER TABLE merchant_documents ENABLE ROW LEVEL SECURITY;
  `);
  await db.exec(readFileSync("drizzle/migrations/0099_bind_document_paths_to_business.sql", "utf8"));
  await db.exec(`INSERT INTO merchant_documents (id, merchant_id, name, storage_path) VALUES ('33333333-3333-4333-8333-333333333333', '${A}', 'a.pdf', '${A}/a.pdf')`);
});

describe("business document file paths", () => {
  it("refuses a new document that points into another business's folder", async () => {
    await expect(db.exec(`INSERT INTO merchant_documents (merchant_id, name, storage_path) VALUES ('${A}', 'x', '${B}/secret.pdf')`)).rejects.toThrow(/own business folder/);
    await expect(db.exec(`INSERT INTO merchant_documents (merchant_id, name, storage_path) VALUES ('${A}', 'x', '${A}/../${B}/secret.pdf')`)).rejects.toThrow(/own business folder/);
  });

  it("refuses repointing a saved document at another file or business", async () => {
    await expect(db.exec(`UPDATE merchant_documents SET storage_path = '${B}/secret.pdf' WHERE merchant_id = '${A}'`)).rejects.toThrow();
    await expect(db.exec(`UPDATE merchant_documents SET storage_path = '${A}/other.pdf' WHERE merchant_id = '${A}'`)).rejects.toThrow(/cannot be changed/);
    await expect(db.exec(`UPDATE merchant_documents SET merchant_id = '${B}' WHERE merchant_id = '${A}'`)).rejects.toThrow();
  });

  it("still allows renaming and moving between folders", async () => {
    await db.exec(`UPDATE merchant_documents SET name = 'renamed.pdf', folder = 'Contracts' WHERE merchant_id = '${A}'`);
    const r = await db.query<{ name: string; storage_path: string }>(`SELECT name, storage_path FROM merchant_documents WHERE merchant_id = '${A}'`);
    expect(r.rows[0]).toEqual({ name: "renamed.pdf", storage_path: `${A}/a.pdf` });
  });
});
