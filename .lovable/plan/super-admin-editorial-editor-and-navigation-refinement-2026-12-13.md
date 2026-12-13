# Super Admin — Editorial Editor and Navigation Refinement

An upgrade of the existing Super Admin, not a rebuild. Every current admin address, permission, article and integration stays as it is.

## What I found
- Articles are saved as Markdown. The editor converts to Markdown on every change, and the public page shows that Markdown. This is why tables, images and charts can't survive editing today.
- The editor has basic formatting, links and Word/Google Docs paste cleanup. It has no images, tables, charts or autosave.
- Charting, drag-and-drop, command palette and HTML-cleaning tools are already in the app, so nothing new has to be paid for.
- A private media storage area for the Knowledge Center already exists.
- The sidebar is one fixed list in a single file. "Orders" still groups Sites, Spaces, Domains and Senti together.

## Phase 1 — Navigation (done first: smaller and lower risk)
New default grouping:
```text
Favorites (pinned pages)
Workspace        Overview, Inquiries
Products
  Loumilab Sites   Overview, Merchants & Contacts, Plans & Pricing, Modules,
                   Promotions, Industries, Local Importer, Orders activity (legacy)
  Spaces           Operations, Official Projects, Legal Agreements
  Senti            Senti
Managed Services Email Setup, Domains, Custom Projects
Customer Support Help Desk, Support Team
Content          Knowledge Center, The Dot., Hero Showcase, Newsletter
Communications   Loumilab Mail
Operations       Daily Brief, Brief Settings
Governance       Audit Log
```
- Groups and product sections can be collapsed. The group holding the current page opens automatically, and the open/closed state is remembered.
- Icon-only mode shows tooltips. The sidebar scrolls on its own, account controls stay at the bottom, and contrast is improved.
- Search with Ctrl/Cmd+K, plus a visible search box. It finds pages by name, product and keywords ("article" → Knowledge Center, "merchant" → Merchants & Contacts) and only lists pages the person can open.
- Customize Navigation mode, with Save, Cancel and Restore defaults. In it you can reorder groups and pages by dragging or with Move up/down/Move to group buttons, create and rename your own groups, hide pages, pin favorites and choose which groups start open. Hidden pages still show up in search and in an "All pages" list.
- Preferences are saved to each admin's account, so they follow you across devices. New pages slot in automatically, and pages that are removed or no longer allowed are skipped quietly.
- Super Admins can set an organization-wide default layout. Each change to it is recorded in the Audit Log.
- Customizing only changes the layout. It never grants or removes access, and each page keeps its current access checks.

## Phase 2 — Editor foundation
- Articles get an optional rich format next to the current Markdown. Existing articles stay Markdown and show exactly as they do now until someone saves them in the new editor. Nothing is converted in bulk.
- Paste: content from AI chats, Word, Google Docs, Sheets/Excel, Pages/Numbers, websites and Markdown keeps its headings, lists, quotes, links, tables and images. There is also "Paste as plain text". If something can't be kept, a short notice says what was simplified.
- Images: paste, drag in or upload PNG, JPEG or WebP. SVGs are converted to plain images for safety. Images are resized for the web and stored in Knowledge Center storage, never left as temporary links. Each image has captions, alt text, width (standard/full), alignment, replace and remove.
- Tables: add or remove rows and columns, set header rows, change alignment and widths, and add a caption and source. Spreadsheet cells paste as an editable table. Wide tables scroll sideways on phones.
- Writing: autosave with a visible "Saved" status, a warning before leaving with unsaved changes, undo/redo, full-screen mode, word count and reading time, a heading outline, and desktop/mobile preview. Settings move into a collapsible side panel. Markdown import and export.

## Phase 3 — Charts and editorial blocks
- Insert menu: Image, Table, Chart, Quote, Key statistic, Callout, Divider, Code block, Research reference, and Video (YouTube/Vimeo only).
- Chart builder: bar, horizontal bar, grouped/stacked bar, line, area, pie/doughnut and scatter. It has titles, series, axis labels, units, legend, a restrained color palette, caption and source. Data can come from a table, a CSV file or typing it in, and charts can be edited again later. A copied chart that arrives only as a picture stays a picture; no numbers are guessed from it.
- Sources: title, author or institution, date, link and notes, labelled Published research, Internal analysis, Illustrative or Projection. Sources display the same way everywhere.

## Phase 4 — Public article page
- New blocks look the same as in the editor preview. Charts load only on articles that use them, each with a readable description and a "View data" table. Images load lazily.
- Search engine tags, the table of contents and the page header setup stay as they are.

## Phase 5 — Testing and summary
- Tests for navigation merging and permissions, the paste-cleaning rules (scripts and unsafe embeds removed), chart data checks and CSV import.
- Browser checks of the sidebar, search, customizing, an older article's public page, and creating and reopening a chart.
- A final summary that separates finished features from partial ones and lists known paste limits. For example, interactive ChatGPT charts copy only as text or a picture, and PDF copies often lose tables.

## Technical details
- `src/components/admin/adminNav.ts` becomes a registry: each item gets a stable `id`, label, route, icon, `defaultGroup`, `requires` (admin | support | super) and `keywords`. AdminShell builds the sidebar from the registry merged with saved layout preferences.
- Migration `admin_nav_preferences`: `admin_nav_preferences(user_id pk, layout jsonb, updated_at)`, which each user can read and write only for their own row. Also `admin_nav_defaults(id=1, layout jsonb, updated_by)`, which staff can read and only super admins can write, plus a trigger that writes to `audit_logs`. The layout refers only to item ids.
- Migration `kc_rich_body`: adds `kc_articles.body_format text default 'markdown'` and `body_doc jsonb null` (Tiptap JSON with a version number). `body` stays as a Markdown copy for search and fallback. Rendering uses `body_doc` when the format is `rich_v1`; otherwise it uses the current ArticleBody.
- Tiptap extensions are added: image, table set, text-align, character-count, plus custom nodes chart, stat, callout, reference and embed (allowlist). Pasted HTML goes through DOMPurify and the existing clean-up; files are checked for type and size (max 10 MB) and SVGs are rasterized to PNG on a canvas.
- Images upload to `kc-media/articles/<article_id>/…`. The existing staff-write policy is checked and the public read path is reused or added for published media.
- Charts use recharts through `React.lazy`. Navigation drag-and-drop uses @dnd-kit, and the command palette uses cmdk.
- AGENTS.md gets rules for the nav registry and for the rich article format.

## Optional ideas
- Version history for articles.
- Turning PDF tables into tables on the server.
