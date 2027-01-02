import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";

// Runs the real migration: system-recorded dates, authorship and history can't be edited by hand.
const STAFF = "11111111-1111-4111-8111-111111111111";
const ANA = "22222222-2222-4222-8222-222222222222";
const BEN = "33333333-3333-4333-8333-333333333333";
let db: PGlite;

const as = async (uid: string, sql: string, role = "authenticated") => {
  try { return await db.exec(`SET test.uid = '${uid}'; SET ROLE ${role}; ${sql}`); }
  finally { await db.exec("RESET ROLE"); }
};
const rowsAs = async <T,>(uid: string, sql: string, role = "authenticated") => {
  try { await db.exec(`SET test.uid = '${uid}'; SET ROLE ${role};`); return (await db.query<T>(sql)).rows; }
  finally { await db.exec("RESET ROLE"); }
};
const one = async <T,>(sql: string) => (await db.query<T>(sql)).rows[0];

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated;
    CREATE SCHEMA auth; GRANT USAGE ON SCHEMA auth TO anon, authenticated;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.uid', true), '')::uuid $$;
    CREATE FUNCTION is_staff(_user_id uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT _user_id = '${STAFF}' $$;
    CREATE FUNCTION senti_is_researcher(_uid uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT _uid IN ('${ANA}', '${BEN}') $$;
    CREATE FUNCTION pin_created_at() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
      IF current_user IN ('authenticated', 'anon') THEN
        IF TG_OP = 'INSERT' THEN NEW.created_at := now(); ELSE NEW.created_at := OLD.created_at; END IF;
      END IF; RETURN NEW; END $$;
    CREATE TABLE legal_document_versions (id int PRIMARY KEY, status text, effective_date date, content text);
    ALTER TABLE legal_document_versions ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Published versions are public, others staff-only" ON legal_document_versions FOR SELECT USING (status = 'published' OR is_staff(auth.uid()));
    CREATE TABLE senti_journal (id int PRIMARY KEY, title text, body text DEFAULT '', author_id uuid, updated_at timestamptz DEFAULT now());
    CREATE TABLE senti_journal_revisions (id serial PRIMARY KEY, entry_id int, title text, body text, edited_by uuid);
    ALTER TABLE senti_journal ENABLE ROW LEVEL SECURITY; ALTER TABLE senti_journal_revisions ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "researchers all" ON senti_journal FOR ALL TO authenticated USING (senti_is_researcher(auth.uid())) WITH CHECK (senti_is_researcher(auth.uid()));
    CREATE POLICY "researchers all" ON senti_journal_revisions FOR ALL TO authenticated USING (senti_is_researcher(auth.uid())) WITH CHECK (senti_is_researcher(auth.uid()));
    CREATE FUNCTION senti_journal_history() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER AS $$ BEGIN
      IF OLD.title IS DISTINCT FROM NEW.title OR OLD.body IS DISTINCT FROM NEW.body THEN
        INSERT INTO senti_journal_revisions (entry_id, title, body, edited_by) VALUES (OLD.id, OLD.title, OLD.body, auth.uid());
      END IF; RETURN NEW; END $$;
    CREATE TRIGGER senti_journal_history BEFORE UPDATE ON senti_journal FOR EACH ROW EXECUTE FUNCTION senti_journal_history();
    CREATE TABLE email_setup_notes (id int PRIMARY KEY, body text, created_at timestamptz NOT NULL DEFAULT now());
    CREATE TABLE dot_issues (id int PRIMARY KEY, status text, published_at timestamptz);
    GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated; GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
    GRANT SELECT ON legal_document_versions TO anon;
  `);
  await db.exec(readFileSync("drizzle/migrations/0102_record_dates_and_research_history.sql", "utf8"));
  await db.exec(`
    INSERT INTO legal_document_versions VALUES (1, 'published', current_date - 30, 'now'), (2, 'published', current_date + 30, 'later'), (3, 'draft', NULL, 'draft');
  `);
});

describe("record dates, authorship and history", () => {
  it("shows visitors only legal versions already in effect; staff see all", async () => {
    expect((await rowsAs<{ id: number }>("", "SELECT id FROM legal_document_versions", "anon")).map(r => r.id)).toEqual([1]);
    expect((await rowsAs<{ id: number }>(ANA, "SELECT id FROM legal_document_versions")).map(r => r.id)).toEqual([1]);
    expect(await rowsAs(STAFF, "SELECT id FROM legal_document_versions")).toHaveLength(3);
  });

  it("records the real author of a journal entry and never reassigns it", async () => {
    await as(ANA, `INSERT INTO senti_journal (id, title, author_id) VALUES (1, 'Note', '${BEN}')`);
    expect((await one<{ author_id: string }>("SELECT author_id FROM senti_journal WHERE id = 1"))!.author_id).toBe(ANA);
    await as(BEN, `UPDATE senti_journal SET author_id = '${BEN}', title = 'Edited' WHERE id = 1`);
    const row = await one<{ author_id: string; title: string }>("SELECT author_id, title FROM senti_journal WHERE id = 1");
    expect(row).toEqual({ author_id: ANA, title: "Edited" });
  });

  it("keeps journal history automatic, readable and untouchable by hand", async () => {
    expect(await rowsAs<{ title: string }>(ANA, "SELECT title FROM senti_journal_revisions")).toEqual([{ title: "Note" }]);
    await expect(as(BEN, "UPDATE senti_journal_revisions SET title = 'Forged'")).rejects.toThrow(/permission denied/);
    await expect(as(BEN, "DELETE FROM senti_journal_revisions")).rejects.toThrow(/permission denied/);
    await expect(as(BEN, "INSERT INTO senti_journal_revisions (entry_id, title, body) VALUES (1, 'Fake', '')")).rejects.toThrow(/permission denied/);
  });

  it("stamps setup notes with the time they were written", async () => {
    await as(STAFF, "INSERT INTO email_setup_notes (id, body, created_at) VALUES (1, 'n', '2020-01-01')");
    expect((await one<{ y: number }>("SELECT extract(year FROM created_at)::int y FROM email_setup_notes"))!.y).toBeGreaterThan(2020);
  });

  it("sets an issue's publication date on first publish and keeps it", async () => {
    await as(STAFF, "INSERT INTO dot_issues VALUES (1, 'draft', '2020-01-01'), (2, 'published', '2020-01-01')");
    expect((await one<{ p: string | null }>("SELECT published_at p FROM dot_issues WHERE id = 1"))!.p).toBeNull();
    const first = (await one<{ p: Date }>("SELECT published_at p FROM dot_issues WHERE id = 2"))!.p;
    expect(first.getFullYear()).toBeGreaterThan(2020);
    await as(STAFF, "UPDATE dot_issues SET published_at = '2019-01-01' WHERE id = 2");
    await as(STAFF, "UPDATE dot_issues SET status = 'draft', published_at = NULL WHERE id = 2");
    await as(STAFF, "UPDATE dot_issues SET status = 'published', published_at = '2019-01-01' WHERE id = 2");
    expect((await one<{ p: Date }>("SELECT published_at p FROM dot_issues WHERE id = 2"))!.p.getTime()).toBe(first.getTime());
    await as(STAFF, "UPDATE dot_issues SET status = 'published', published_at = '2019-01-01' WHERE id = 1");
    expect((await one<{ p: Date }>("SELECT published_at p FROM dot_issues WHERE id = 1"))!.p.getFullYear()).toBeGreaterThan(2020);
  });
});
