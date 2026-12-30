import { useEffect, useMemo, useRef, useState } from "react";
import { useEditor, EditorContent, type Editor, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import { TableRow } from "@tiptap/extension-table-row";
import { TableHeader } from "@tiptap/extension-table-header";
import { TableCell } from "@tiptap/extension-table-cell";
import {
  AlignCenter, AlignLeft, AlignRight, BarChart3, Bold, ClipboardType, Code2, Download, FileUp, Hash, Image as ImageIcon,
  Italic, Link2, List, ListOrdered, Maximize2, Minimize2, Minus, MessageSquareQuote, Plus, Quote, Redo2, RemoveFormatting,
  Strikethrough, Table as TableIcon, TextQuote, Underline as UIcon, Undo2, Video, BookMarked,
} from "lucide-react";
import { toast } from "sonner";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { htmlToMd, mdToHtml, plainTextToHtml } from "@/components/kc/RichArticleEditor";
import { sanitizePastedHtml } from "@/lib/kc/pasteSanitize";
import { looksTabular, parseDelimited, rowsToChart, docText, wordCount, type ChartSpec, type DocNode } from "@/lib/kc/richDoc";
import { rehostImage, uploadArticleImage } from "@/lib/kc/media";
import { Callout, Chart, Embed, Figure, KcTable, Reference, RichEditorCtx, Stat } from "@/components/kc/rich/extensions";
import { ChartDialog, EmbedDialog, FigureDialog, ReferenceDialog, StatDialog } from "@/components/kc/rich/BlockDialogs";
import SourceFields from "@/components/kc/rich/SourceFields";
import { slugify } from "@/lib/kc/types";

export interface RichChange { doc: JSONContent; markdown: string; text: string }

interface Props {
  articleId: string;
  /** Saved rich document, or null for a legacy Markdown article. */
  doc: JSONContent | null;
  legacyMarkdown: string;
  onChange: (c: RichChange) => void;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const tableHtml = (rows: string[][]) =>
  `<table><tbody>${rows.map((r, i) => `<tr>${r.map((c) => (i === 0 ? `<th><p>${esc(c)}</p></th>` : `<td><p>${esc(c)}</p></td>`)).join("")}</tr>`).join("")}</tbody></table><p></p>`;
const isManaged = (src: string) => /\/functions\/v1\/kc-media\?path=|\/storage\/v1\/object\/(sign|public)\/kc-media\//.test(src);

const Btn = ({ label, active, onClick, disabled, children }: { label: string; active?: boolean; onClick: () => void; disabled?: boolean; children: React.ReactNode }) => (
  <Tooltip>
    <TooltipTrigger asChild>
      <button type="button" aria-label={label} aria-pressed={active} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={onClick}
        className={cn("inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-40", active && "bg-secondary text-foreground")}>
        {children}
      </button>
    </TooltipTrigger>
    <TooltipContent>{label}</TooltipContent>
  </Tooltip>
);
const Sep = () => <span className="mx-1 h-5 w-px bg-border" />;

/** Read a table node's cells as rows of text. */
const tableRows = (editor: Editor): string[][] | null => {
  const { $from } = editor.state.selection;
  for (let d = $from.depth; d > 0; d--) {
    const n = $from.node(d);
    if (n.type.name === "table") return (n.toJSON().content ?? []).map((r: DocNode) => (r.content ?? []).map((c) => docText(c).trim()));
  }
  return null;
};

const StructuredArticleEditor = ({ articleId, doc, legacyMarkdown, onChange }: Props) => {
  const [, force] = useState(0);
  const [plain, setPlain] = useState(false);
  const plainRef = useRef(false);
  plainRef.current = plain;
  const [full, setFull] = useState(false);
  const [dialog, setDialog] = useState<null | { kind: "chart" | "stat" | "ref" | "embed" | "image"; initial?: any }>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const mdRef = useRef<HTMLInputElement>(null);
  const upload = useMemo(() => (f: File) => uploadArticleImage(f, articleId), [articleId]);
  const editorRef = useRef<Editor | null>(null);

  const insertImages = async (files: File[], pos?: number) => {
    for (const f of files) {
      const t = toast.loading(`Uploading ${f.name || "image"}…`);
      try {
        const src = await upload(f);
        const node = { type: "figure", attrs: { src, alt: "", width: "standard", align: "center" } };
        const ed = editorRef.current!;
        if (pos !== undefined) ed.chain().focus().insertContentAt(pos, node).run();
        else ed.chain().focus().insertContent(node).run();
        toast.success("Image added — add alt text with the edit button", { id: t });
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Upload failed", { id: t });
      }
    }
  };

  /** Copy pasted external/data/blob images into managed storage; remove any that can't be copied. */
  const rehostPasted = async () => {
    const ed = editorRef.current;
    if (!ed) return;
    const jobs: { pos: number; src: string }[] = [];
    ed.state.doc.descendants((n, pos) => { if (n.type.name === "figure" && n.attrs.src && !isManaged(n.attrs.src)) jobs.push({ pos, src: n.attrs.src }); });
    let failed = 0;
    for (const j of jobs) {
      try {
        const src = await rehostImage(j.src, articleId);
        ed.state.doc.descendants((n, pos) => { if (n.type.name === "figure" && n.attrs.src === j.src) ed.view.dispatch(ed.state.tr.setNodeMarkup(pos, undefined, { ...n.attrs, src })); });
      } catch {
        failed++;
        ed.state.doc.descendants((n, pos) => { if (n.type.name === "figure" && n.attrs.src === j.src) ed.view.dispatch(ed.state.tr.delete(pos, pos + n.nodeSize)); });
      }
    }
    if (failed) toast.warning(`${failed} pasted image${failed > 1 ? "s" : ""} couldn't be copied from the original site. Save the image and upload it instead.`);
  };

  const emit = (e: Editor) => {
    const json = e.getJSON();
    onChange({ doc: json, markdown: htmlToMd(e.getHTML()), text: e.getText() });
  };

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3, 4] }, link: false, underline: false } as never),
      Underline,
      Link.configure({ openOnClick: false, autolink: true, protocols: ["http", "https", "mailto"] }),
      Placeholder.configure({ placeholder: "Start writing, paste from a document, or use Insert…" }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      KcTable.configure({ resizable: true }),
      TableRow, TableHeader, TableCell,
      Figure, Chart, Stat, Reference, Embed, Callout,
    ],
    content: doc ?? mdToHtml(legacyMarkdown),
    editorProps: {
      attributes: { class: "kc-prose min-h-[520px] px-6 py-5 focus:outline-none" },
      transformPastedHTML: (html) => {
        const { html: clean, dropped } = sanitizePastedHtml(html);
        if (dropped) toast.message("Some interactive content couldn't be pasted", { description: "Charts or widgets from other apps arrive only as text. Upload an image of the chart, or use Insert → Chart to import its data." });
        setTimeout(rehostPasted, 0);
        return clean;
      },
      handlePaste: (_view, event) => {
        const cd = event.clipboardData;
        if (!cd) return false;
        const html = cd.getData("text/html");
        const text = cd.getData("text/plain");
        const images = Array.from(cd.files).filter((f) => f.type.startsWith("image/"));
        if (plainRef.current) {
          event.preventDefault();
          editorRef.current?.commands.insertContent(text.split(/\n+/).filter(Boolean).map((l) => `<p>${esc(l)}</p>`).join(""));
          return true;
        }
        // An image on the clipboard (screenshot, copied chart) wins unless rich HTML text came with it.
        if (images.length && (!html || !/<(p|table|h\d|li)\b/i.test(html))) {
          event.preventDefault();
          insertImages(images);
          return true;
        }
        if (html) return false;
        if (!text) return false;
        event.preventDefault();
        if (looksTabular(text)) editorRef.current?.commands.insertContent(tableHtml(parseDelimited(text)));
        else editorRef.current?.commands.insertContent(plainTextToHtml(text));
        return true;
      },
      handleDrop: (view, event, _slice, moved) => {
        if (moved) return false;
        const files = Array.from(event.dataTransfer?.files ?? []).filter((f) => f.type.startsWith("image/"));
        if (!files.length) return false;
        event.preventDefault();
        const pos = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos;
        insertImages(files, pos);
        return true;
      },
    },
    onUpdate: ({ editor }) => emit(editor),
    onSelectionUpdate: () => force((n) => n + 1),
    onTransaction: () => force((n) => n + 1),
  });
  editorRef.current = editor;

  useEffect(() => {
    if (!full) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [full]);

  if (!editor) return null;
  const c = () => editor.chain().focus();
  const inTable = editor.isActive("table");
  const text = editor.getText();
  const words = wordCount(text);
  const outline = (editor.getJSON().content ?? []).filter((n) => n.type === "heading").map((n) => ({ level: n.attrs?.level as number, text: docText(n as DocNode) }));
  const tableAttrs = inTable ? editor.getAttributes("table") : {};

  /** Insert a block without replacing a selected block. */
  const insertNode = (type: string, attrs: Record<string, unknown>) => {
    const sel = editor.state.selection as { node?: unknown; to: number };
    if (sel.node) c().insertContentAt(sel.to, { type, attrs }).run();
    else c().insertContent({ type, attrs }).run();
    setDialog(null);
  };

  const exportMd = () => {
    const blob = new Blob([htmlToMd(editor.getHTML())], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "article.md";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const scrollTo = (t: string) => {
    const id = slugify(t);
    const el = Array.from(editor.view.dom.querySelectorAll("h2,h3,h4")).find((h) => slugify(h.textContent || "") === id);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <RichEditorCtx.Provider value={{ upload }}>
      <TooltipProvider delayDuration={300}>
        <div className={cn("mt-2 rounded-2xl border border-input bg-card", full && "fixed inset-0 z-50 m-0 flex flex-col overflow-hidden rounded-none")}>
          <div className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 rounded-t-2xl border-b border-border bg-card px-2 py-1.5">
            <Btn label="Undo" onClick={() => c().undo().run()} disabled={!editor.can().undo()}><Undo2 size={16} /></Btn>
            <Btn label="Redo" onClick={() => c().redo().run()} disabled={!editor.can().redo()}><Redo2 size={16} /></Btn>
            <Sep />
            <select aria-label="Text style" value={editor.isActive("heading", { level: 2 }) ? "h2" : editor.isActive("heading", { level: 3 }) ? "h3" : editor.isActive("heading", { level: 4 }) ? "h4" : "p"}
              onChange={(e) => { const v = e.target.value; if (v === "p") c().setParagraph().run(); else c().setHeading({ level: Number(v[1]) as 2 | 3 | 4 }).run(); }}
              className="h-8 rounded-lg border border-border bg-card px-2 text-sm text-foreground">
              <option value="p">Paragraph</option><option value="h2">Heading 2</option><option value="h3">Heading 3</option><option value="h4">Heading 4</option>
            </select>
            <Sep />
            <Btn label="Bold" active={editor.isActive("bold")} onClick={() => c().toggleBold().run()}><Bold size={16} /></Btn>
            <Btn label="Italic" active={editor.isActive("italic")} onClick={() => c().toggleItalic().run()}><Italic size={16} /></Btn>
            <Btn label="Underline" active={editor.isActive("underline")} onClick={() => c().toggleUnderline().run()}><UIcon size={16} /></Btn>
            <Btn label="Strikethrough" active={editor.isActive("strike")} onClick={() => c().toggleStrike().run()}><Strikethrough size={16} /></Btn>
            <Sep />
            <Btn label="Align left" active={editor.isActive({ textAlign: "left" })} onClick={() => c().setTextAlign("left").run()}><AlignLeft size={16} /></Btn>
            <Btn label="Align center" active={editor.isActive({ textAlign: "center" })} onClick={() => c().setTextAlign("center").run()}><AlignCenter size={16} /></Btn>
            <Btn label="Align right" active={editor.isActive({ textAlign: "right" })} onClick={() => c().setTextAlign("right").run()}><AlignRight size={16} /></Btn>
            <Sep />
            <Btn label="Bulleted list" active={editor.isActive("bulletList")} onClick={() => c().toggleBulletList().run()}><List size={16} /></Btn>
            <Btn label="Numbered list" active={editor.isActive("orderedList")} onClick={() => c().toggleOrderedList().run()}><ListOrdered size={16} /></Btn>
            <LinkButton editor={editor} />
            <Btn label="Clear formatting" onClick={() => c().unsetAllMarks().clearNodes().run()}><RemoveFormatting size={16} /></Btn>
            <Sep />
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button type="button" size="sm" variant="outline" className="h-8"><Plus className="h-4 w-4" /> Insert</Button></DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-52">
                <DropdownMenuItem onSelect={() => fileRef.current?.click()}><ImageIcon className="mr-2 h-4 w-4" /> Image</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}><TableIcon className="mr-2 h-4 w-4" /> Table</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setDialog({ kind: "chart" })}><BarChart3 className="mr-2 h-4 w-4" /> Chart</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => c().toggleBlockquote().run()}><Quote className="mr-2 h-4 w-4" /> Quote</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setDialog({ kind: "stat" })}><Hash className="mr-2 h-4 w-4" /> Key statistic</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => c().insertContent({ type: "callout", attrs: { tone: "note" }, content: [{ type: "paragraph" }] }).run()}><MessageSquareQuote className="mr-2 h-4 w-4" /> Callout</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => c().setHorizontalRule().run()}><Minus className="mr-2 h-4 w-4" /> Divider</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => c().toggleCodeBlock().run()}><Code2 className="mr-2 h-4 w-4" /> Code block</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setDialog({ kind: "ref" })}><BookMarked className="mr-2 h-4 w-4" /> Research reference</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setDialog({ kind: "embed" })}><Video className="mr-2 h-4 w-4" /> Video embed</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <input ref={fileRef} type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" className="hidden"
              onChange={(e) => { const fs = Array.from(e.target.files ?? []); e.target.value = ""; insertImages(fs); }} />
            <Sep />
            <Btn label={plain ? "Paste as plain text: on" : "Paste as plain text: off"} active={plain} onClick={() => setPlain((p) => !p)}><ClipboardType size={16} /></Btn>
            <Btn label="Import Markdown file" onClick={() => mdRef.current?.click()}><FileUp size={16} /></Btn>
            <input ref={mdRef} type="file" accept=".md,.markdown,text/markdown,text/plain" className="hidden"
              onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) c().insertContent(mdToHtml(await f.text())).run(); }} />
            <Btn label="Export as Markdown" onClick={exportMd}><Download size={16} /></Btn>
            <Btn label={full ? "Exit full screen" : "Full screen"} onClick={() => setFull((f) => !f)}>{full ? <Minimize2 size={16} /> : <Maximize2 size={16} />}</Btn>
          </div>

          {inTable && (
            <div className="flex flex-wrap items-center gap-1 border-b border-border bg-muted/40 px-2 py-1.5 text-xs">
              <span className="mr-1 font-semibold text-muted-foreground">Table</span>
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => c().addRowAfter().run()}>+ Row</Button>
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => c().deleteRow().run()}>− Row</Button>
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => c().addColumnAfter().run()}>+ Column</Button>
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => c().deleteColumn().run()}>− Column</Button>
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => c().toggleHeaderRow().run()}>Header row</Button>
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => c().toggleHeaderColumn().run()}>Header column</Button>
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => c().mergeOrSplit().run()}>Merge / split</Button>
              <Popover>
                <PopoverTrigger asChild><Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs">Caption & source</Button></PopoverTrigger>
                <PopoverContent className="w-96 space-y-2">
                  <Input aria-label="Table caption" placeholder="Caption" defaultValue={tableAttrs.caption ?? ""} onBlur={(e) => c().updateAttributes("table", { caption: e.target.value || null }).run()} />
                  <SourceFields value={tableAttrs.source ?? undefined} onChange={(source) => editor.chain().updateAttributes("table", { source }).run()} prefix="tbl" />
                </PopoverContent>
              </Popover>
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => { const rows = tableRows(editor); if (rows) setDialog({ kind: "chart", initial: rowsToChart(rows) }); }}>Make chart</Button>
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs text-destructive" onClick={() => c().deleteTable().run()}>Delete table</Button>
            </div>
          )}

          <div className={cn("flex min-h-0", full && "flex-1")}>
            <div className={cn("min-w-0 flex-1", full && "overflow-y-auto")}>
              <div className={cn(full && "mx-auto max-w-3xl")}><EditorContent editor={editor} /></div>
            </div>
            {outline.length > 0 && (
              <nav aria-label="Article outline" className={cn("hidden w-52 shrink-0 border-l border-border p-3 text-xs xl:block", full && "overflow-y-auto")}>
                <p className="mb-2 font-semibold text-muted-foreground">Outline</p>
                <ul className="space-y-1">
                  {outline.map((h, i) => (
                    <li key={i} style={{ paddingLeft: (h.level - 2) * 10 }}>
                      <button type="button" className="text-left text-foreground/80 hover:text-foreground" onClick={() => scrollTo(h.text)}>{h.text || "Untitled heading"}</button>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </div>
          <div className="flex items-center justify-between border-t border-border px-3 py-1.5 text-xs text-muted-foreground">
            <span>{words.toLocaleString()} words · {Math.max(1, Math.round(words / 220))} min read</span>
            <span><TextQuote className="mr-1 inline h-3 w-3" />Paste from Word, Google Docs, Sheets or AI chats keeps formatting</span>
          </div>
        </div>

        <ChartDialog open={dialog?.kind === "chart"} onOpenChange={(o) => !o && setDialog(null)} initial={dialog?.initial as ChartSpec} onSave={(spec) => insertNode("chart", { spec })} />
        <StatDialog open={dialog?.kind === "stat"} onOpenChange={(o) => !o && setDialog(null)} onSave={(v) => insertNode("stat", v as any)} />
        <ReferenceDialog open={dialog?.kind === "ref"} onOpenChange={(o) => !o && setDialog(null)} onSave={(v) => insertNode("reference", v)} />
        <EmbedDialog open={dialog?.kind === "embed"} onOpenChange={(o) => !o && setDialog(null)} onSave={(v) => insertNode("embed", v as any)} />
        <FigureDialog open={dialog?.kind === "image"} onOpenChange={(o) => !o && setDialog(null)} onReplace={upload} onSave={(v) => insertNode("figure", v as any)} />
      </TooltipProvider>
    </RichEditorCtx.Provider>
  );
};

const LinkButton = ({ editor }: { editor: Editor }) => {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const apply = () => {
    const href = url.trim();
    if (!href) editor.chain().focus().unsetLink().run();
    else editor.chain().focus().extendMarkRange("link").setLink({ href: /^(https?:|mailto:|\/|#)/.test(href) ? href : `https://${href}` }).run();
    setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={(o) => { setOpen(o); if (o) setUrl(editor.getAttributes("link").href ?? ""); }}>
      <PopoverTrigger asChild>
        <button type="button" aria-label="Add or edit link" className={cn("inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground", editor.isActive("link") && "bg-secondary text-foreground")}><Link2 size={16} /></button>
      </PopoverTrigger>
      <PopoverContent className="w-80 space-y-3">
        <Input autoFocus placeholder="https://example.com or /orders" value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); apply(); } }} />
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="ghost" type="button" onClick={() => setOpen(false)}>Cancel</Button>
          <Button size="sm" type="button" onClick={apply}>Apply</Button>
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default StructuredArticleEditor;
