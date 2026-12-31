import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { defaultPresentation, normalizePresentation, presentationSchema, hasReflection } from '@/lib/thedot/presentation';
import Reflection from '@/components/thedot/Reflection';
import type { TemplateContent } from '@/lib/thedot/editorial';

describe('editorial presentation contract', () => {
  it('keeps older issues safely classic and ivory', () => { expect(normalizePresentation(null)).toEqual(defaultPresentation()); expect(normalizePresentation({ theme:'bad' })).toEqual(defaultPresentation()); });
  it('accepts the selected layouts and themes', () => { for(const layout of ['classic','cover','photo']) for(const theme of ['ivory','monochrome','burgundy','forest']) expect(presentationSchema.safeParse({layout,theme}).success).toBe(true); });
  it('rejects markup, unknown styling and text over the limits', () => { for(const value of [{theme:'blue'},{className:'fixed'},{pull_quote:'<script>'},{question:'x'.repeat(301)},{perspective:'x'.repeat(2001)}]) expect(presentationSchema.safeParse(value).success).toBe(false); });
  it('retains presentation through template serialization', () => { const template:TemplateContent={title:'Issue',presentation:{...defaultPresentation(),layout:'photo',theme:'forest',pull_quote:'A thought.'}}; expect(normalizePresentation(JSON.parse(JSON.stringify(template)).presentation)).toEqual(template.presentation); });
  it('requires both a question and a perspective', () => { expect(hasReflection({...defaultPresentation(), question:'Why?'})).toBe(false); expect(hasReflection({...defaultPresentation(), question:'Why?',perspective:'Because.'})).toBe(true); });
  it('reveals a perspective without a response form', () => { render(<Reflection question="Why?" perspective="A human perspective." />); const summary=screen.getByText('Explore a perspective'); expect(summary.closest('details')).not.toHaveAttribute('open'); fireEvent.click(summary); expect(summary.closest('details')).toHaveAttribute('open'); expect(screen.getByText('A human perspective.')).toBeVisible(); expect(document.querySelector('form,input,textarea')).toBeNull(); cleanup(); });
});

describe('real database presentation guard', () => {
  let db:PGlite;
  beforeAll(async()=>{ db=new PGlite(); await db.exec('CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE TABLE dot_issues(id integer PRIMARY KEY,title text,status text,emailed_at timestamptz,emailed_count integer); ALTER TABLE dot_issues ENABLE ROW LEVEL SECURITY; CREATE POLICY published_read ON dot_issues FOR SELECT TO anon USING(status=\'published\'); GRANT SELECT(id,status) ON dot_issues TO anon; INSERT INTO dot_issues VALUES(1,\'Saved writing\',\'published\',\'2026-12-31\',12);'); await db.exec(readFileSync('drizzle/migrations/0101_dot_editorial_presentation.sql','utf8')); });
  afterAll(async()=>db.close());
  it('defaults existing records without changing writing or delivery', async()=>{ const {rows}=await db.query('SELECT * FROM dot_issues'); expect(rows[0]).toMatchObject({title:'Saved writing',emailed_count:12,presentation:{layout:'classic',theme:'ivory'}}); });
  it('rejects invalid and unbounded fields in the actual database', async()=>{ for(const value of [{theme:'blue'},{style:'fixed'},{question:'<b>Q</b>'},{question:'q'.repeat(301)},[]]) await expect(db.query('UPDATE dot_issues SET presentation=$1::jsonb WHERE id=1',[JSON.stringify(value)])).rejects.toThrow(); });
  it('allows safe edits without changing delivery state', async()=>{ await db.query('UPDATE dot_issues SET presentation=$1::jsonb WHERE id=1',[JSON.stringify({layout:'photo',theme:'burgundy',question:'Why?',perspective:'Reflect.'})]); const {rows}=await db.query('SELECT title,emailed_count,presentation FROM dot_issues'); expect(rows[0]).toMatchObject({title:'Saved writing',emailed_count:12,presentation:{theme:'burgundy'}}); });
  it('keeps drafts and edits unavailable to anonymous readers',async()=>{ await db.exec("INSERT INTO dot_issues(id,title,status) VALUES(2,'Private draft','draft'); SET ROLE anon;"); try { const {rows}=await db.query('SELECT id,status,presentation FROM dot_issues'); expect(rows).toHaveLength(1); expect(rows[0]).toMatchObject({status:'published'}); await expect(db.exec("UPDATE dot_issues SET presentation='{}' WHERE id=1")).rejects.toThrow(); } finally {await db.exec('RESET ROLE');} });
  it('grants public presentation read but not delivery details',async()=>{ const {rows}=await db.query("SELECT has_column_privilege('anon','dot_issues','presentation','SELECT') AS public_settings,has_column_privilege('anon','dot_issues','emailed_at','SELECT') AS delivery"); expect(rows[0]).toEqual({public_settings:true,delivery:false}); });
});
