import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import AdminShell from "@/components/admin/AdminShell";
import SEOHead from "@/components/SEOHead";
import { notifySearchEngines } from "@/lib/seo/indexNow";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import StructuredArticleEditor, { type RichChange } from "@/components/kc/StructuredArticleEditor";
import RichDocRenderer from "@/components/kc/rich/RichDocRenderer";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RICH_FORMAT, wordCount, type DocNode } from "@/lib/kc/richDoc";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { uploadKcMedia, useAdminSections, useTags, removeKcFiles } from "@/lib/kc/queries";
import { estimateReadMinutes, slugify, type KcArticleWithRelations, type KcStatus } from "@/lib/kc/types";
import { ArrowLeft, ExternalLink, Monitor, PanelRightClose, PanelRightOpen, Smartphone, Trash2, Upload } from "lucide-react";

const ArticleEditor = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data: sections = [] } = useAdminSections();
  const { data: allTags = [] } = useTags();

  const { data: article, isLoading } = useQuery({
    queryKey: ["kc", "admin", "article", id],
    enabled: Boolean(id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("kc_articles")
        .select("*, kc_sections(slug, title), kc_article_tags(kc_tags(id, slug, name)), kc_attachments(*)")
        .eq("id", id!)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as KcArticleWithRelations | null;
    },
  });

  const [form, setForm] = useState({
    title: "",
    slug: "",
    section_id: "",
    summary: "",
    body: "",
    author: "",
    hero_image_url: "",
    seo_title: "",
    seo_description: "",
    focus_keyword: "",
    canonical_url: "",
    og_title: "",
    og_description: "",
    og_image_url: "",
    noindex: false,
    document_url: "",
    related_link_label: "",
    related_link_href: "",
    is_featured: false,
    status: "draft" as KcStatus,
  });
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [rich, setRich] = useState<RichChange | null>(null);
  const [dirty, setDirty] = useState(false);
  const editVersion = useRef(0);
  const [localCopy, setLocalCopy] = useState<(RichChange & { at: number }) | null>(null);
  const [restoredDoc, setRestoredDoc] = useState<RichChange["doc"] | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [showSettings, setShowSettings] = useState(true);
  const [preview, setPreview] = useState<null | "desktop" | "mobile">(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!article) return;
    setForm({
      title: article.title,
      slug: article.slug,
      section_id: article.section_id,
      summary: article.summary ?? "",
      body: article.body,
      author: article.author ?? "",
      hero_image_url: article.hero_image_url ?? "",
      seo_title: article.seo_title ?? "",
      seo_description: article.seo_description ?? "",
      focus_keyword: (article as any).focus_keyword ?? "",
      canonical_url: (article as any).canonical_url ?? "",
      og_title: (article as any).og_title ?? "",
      og_description: (article as any).og_description ?? "",
      og_image_url: (article as any).og_image_url ?? "",
      noindex: !!(article as any).noindex,
      document_url: article.document_url ?? "",
      related_link_label: article.related_link_label ?? "",
      related_link_href: article.related_link_href ?? "",
      is_featured: article.is_featured,
      status: article.status,
    });
    try {
      const raw = localStorage.getItem(`kc.draft.${article.id}`);
      const c = raw ? JSON.parse(raw) : null;
      const savedAt = new Date((article as any).updated_at ?? 0).getTime();
      setLocalCopy(c?.doc && typeof c.markdown === "string" && c.at > savedAt ? c : null);
    } catch { setLocalCopy(null); }
    setSelectedTags((article.kc_article_tags ?? []).map((t) => t.kc_tags?.id).filter(Boolean) as string[]);
  }, [article]);

  const save = async (statusOverride?: KcStatus, silent = false) => {
    if (!id) return;
    const status = statusOverride ?? form.status;
    if (!form.title.trim() || !form.section_id) {
      toast({ title: "Title and section are required", variant: "destructive" });
      return;
    }
    if (!silent) setSaving(true);
    setSaveState("saving");
    const startVersion = editVersion.current;
    const bodyMd = rich ? rich.markdown : form.body;
    const slug = slugify(form.slug || form.title);
    const { error } = await supabase
      .from("kc_articles")
      .update({
        title: form.title.trim(),
        slug,
        section_id: form.section_id,
        summary: form.summary.trim() || null,
        body: bodyMd,
        ...(rich ? { body_format: RICH_FORMAT, body_doc: rich.doc as never } : {}),
        author: form.author.trim() || null,
        hero_image_url: form.hero_image_url.trim() || null,
        seo_title: form.seo_title.trim() || null,
        seo_description: form.seo_description.trim() || null,
        focus_keyword: form.focus_keyword.trim() || null,
        canonical_url: form.canonical_url.trim() || null,
        og_title: form.og_title.trim() || null,
        og_description: form.og_description.trim() || null,
        og_image_url: form.og_image_url.trim() || null,
        noindex: form.noindex,
        document_url: form.document_url.trim() || null,
        related_link_label: form.related_link_label.trim() || null,
        related_link_href: form.related_link_href.trim() || null,
        is_featured: form.is_featured,
        read_minutes: rich ? Math.max(1, Math.round(wordCount(rich.text) / 220)) : estimateReadMinutes(form.body),
        status,
        published_at:
          status === "published" ? article?.published_at ?? new Date().toISOString() : article?.published_at ?? null,
      })
      .eq("id", id);

    if (error) {
      setSaving(false);
      setSaveState("error");
      toast({ title: "Save failed", description: error.message, variant: "destructive" });
      return;
    }

    await supabase.from("kc_article_tags").delete().eq("article_id", id);
    if (selectedTags.length > 0) {
      await supabase.from("kc_article_tags").insert(selectedTags.map((tag_id) => ({ article_id: id, tag_id })));
    }

    setForm((f) => ({ ...f, status, slug }));
    setSaving(false);
    if (editVersion.current === startVersion) {
      setDirty(false);
      setSaveState("saved");
      if (id) localStorage.removeItem(`kc.draft.${id}`);
    } else {
      // Edits arrived while saving: stay dirty so autosave/guards pick them up.
      setSaveState("idle");
    }
    if (!silent && status === "published" && !form.noindex && !form.canonical_url.trim()) {
      const sectionSlug = sections.find((x) => x.id === form.section_id)?.slug;
      // Best effort: tell Bing about the new or changed article and its topic page.
      if (sectionSlug) void notifySearchEngines([`/resources/${sectionSlug}/${slug}`, `/resources/${sectionSlug}`, "/resources"]);
    }
    if (!silent) {
      qc.invalidateQueries({ queryKey: ["kc"] });
      toast({ title: status === "published" ? "Published" : "Saved" });
    }
  };

  const onBodyChange = useCallback((c: RichChange) => {
    editVersion.current += 1;
    setRich(c);
    setDirty(true);
    if (id) {
      try { localStorage.setItem(`kc.draft.${id}`, JSON.stringify({ at: Date.now(), ...c })); } catch { /* storage full */ }
    }
  }, [id]);

  // Autosave drafts 2.5s after the last edit. Published articles never auto-publish.
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => {
    if (!dirty || form.status !== "draft") return;
    const t = setTimeout(() => saveRef.current("draft", true), 2500);
    return () => clearTimeout(t);
  }, [dirty, rich, form, form.status]);

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const handleUpload = async (file: File, target: "hero" | "attachment") => {
    setUploading(true);
    try {
      const url = await uploadKcMedia(file, target === "hero" ? "hero" : "files");
      if (target === "hero") {
        setForm((f) => ({ ...f, hero_image_url: url }));
      } else if (id) {
        const { error } = await supabase.from("kc_attachments").insert({
          article_id: id,
          label: file.name,
          file_url: url,
          file_type: file.type || null,
          sort_order: (article?.kc_attachments?.length ?? 0) + 1,
        });
        if (error) throw error;
        qc.invalidateQueries({ queryKey: ["kc", "admin", "article", id] });
      }
      toast({ title: "Upload complete" });
    } catch (error) {
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : undefined,
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const removeAttachment = async (attachmentId: string) => {
    const fileUrl = article?.kc_attachments?.find((f) => f.id === attachmentId)?.file_url;
    const { error } = await supabase.from("kc_attachments").delete().eq("id", attachmentId);
    if (error) {
      toast({ title: "Delete failed", description: error.message, variant: "destructive" });
      return;
    }
    try {
      await removeKcFiles([fileUrl]);
    } catch (e) {
      toast({ title: "The file itself was not removed", description: e instanceof Error ? e.message : undefined, variant: "destructive" });
    }
    qc.invalidateQueries({ queryKey: ["kc", "admin", "article", id] });
  };

  if (isLoading) {
    return (
      <AdminShell title="Article Editor" description="Write and publish Knowledge Center articles.">
        <div className="py-10 text-muted-foreground">Loading article…</div>
      </AdminShell>
    );
  }

  if (!article) {
    return (
      <AdminShell title="Article Editor" description="Write and publish Knowledge Center articles.">
        <div className="py-10">
          <p className="text-muted-foreground">Article not found.</p>
          <Button className="mt-6" onClick={() => navigate("/admin/knowledge")}>
            Back to Knowledge Center
          </Button>
        </div>
      </AdminShell>
    );
  }

  const sectionSlug = sections.find((s) => s.id === form.section_id)?.slug ?? "";

  return (
    <AdminShell title="Article Editor" description="Write and publish Knowledge Center articles.">
      <SEOHead title="Edit article | Loumilab" description="Knowledge Center article editor." path="/admin/knowledge" noindex />
      <section>
        <div>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link to="/admin/knowledge" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-accent">
              <ArrowLeft size={15} /> Knowledge Center
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              {sectionSlug && (
                <Button variant="ghost" asChild>
                  <Link to={`/resources/${sectionSlug}/${form.slug}`} target="_blank">
                    Preview <ExternalLink size={15} />
                  </Link>
                </Button>
              )}
              <span className="text-xs text-muted-foreground" aria-live="polite">
                {saveState === "saving" ? "Saving…" : saveState === "error" ? "Save failed" : dirty ? "Unsaved changes" : saveState === "saved" ? "All changes saved" : ""}
              </span>
              <Button variant="ghost" size="icon" aria-label="Desktop preview" onClick={() => setPreview("desktop")}><Monitor size={16} /></Button>
              <Button variant="ghost" size="icon" aria-label="Mobile preview" onClick={() => setPreview("mobile")}><Smartphone size={16} /></Button>
              <Button variant="ghost" size="icon" aria-label={showSettings ? "Hide article settings" : "Show article settings"} onClick={() => setShowSettings((x) => !x)}>
                {showSettings ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
              </Button>
              <Button variant="outline" disabled={saving} onClick={() => save("draft")}>
                Save draft
              </Button>
              <Button disabled={saving} onClick={() => save("published")}>
                {saving ? "Saving…" : "Publish"}
              </Button>
            </div>
          </div>

          <div className={showSettings ? "mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]" : "mt-10 grid gap-10"}>
            <div className="space-y-6">
              <div>
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="slug">Slug</Label>
                <Input
                  id="slug"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder={slugify(form.title)}
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="summary">Summary</Label>
                <Textarea
                  id="summary"
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                  rows={3}
                  className="mt-2"
                />
              </div>
              <div>
                <Label>Body</Label>
                {localCopy && (
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/40 p-3 text-sm">
                    <span>Unsaved edits from {new Date(localCopy.at).toLocaleString()} were found on this device.</span>
                    <span className="flex gap-2">
                      <Button type="button" size="sm" onClick={() => {
                        const { at: _at, ...c } = localCopy;
                        setRestoredDoc(c.doc);
                        editVersion.current += 1;
                        setRich(c);
                        setDirty(true);
                        setLocalCopy(null);
                      }}>Restore edits</Button>
                      <Button type="button" size="sm" variant="ghost" onClick={() => {
                        if (id) localStorage.removeItem(`kc.draft.${id}`);
                        setLocalCopy(null);
                      }}>Discard</Button>
                    </span>
                  </div>
                )}
                {article && (
                  <StructuredArticleEditor
                    key={`${article.id}-${restoredDoc ? "restored" : "saved"}`}
                    articleId={article.id}
                    doc={restoredDoc ? (restoredDoc as never) : (article as any).body_format === RICH_FORMAT ? ((article as any).body_doc as never) : null}
                    legacyMarkdown={article.body}
                    onChange={onBodyChange}
                  />
                )}
                <p className="mt-2 text-xs text-muted-foreground">
                  Heading 2 sections build the on-page table of contents.{" "}
                  {form.status === "draft" ? "Drafts save automatically." : "Published articles only change when you press Publish; unsaved edits are kept on this device and offered back when you return."}
                </p>
              </div>
            </div>

            <aside className={showSettings ? "space-y-6" : "hidden"}>
              <div className="rounded-2xl border border-border bg-card p-5">
                <Label>Section</Label>
                <Select value={form.section_id} onValueChange={(v) => setForm({ ...form, section_id: v })}>
                  <SelectTrigger className="mt-2">
                    <SelectValue placeholder="Choose a section" />
                  </SelectTrigger>
                  <SelectContent>
                    {sections.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <div className="mt-5">
                  <Label htmlFor="author">Author</Label>
                  <Input
                    id="author"
                    value={form.author}
                    onChange={(e) => setForm({ ...form, author: e.target.value })}
                    className="mt-2"
                  />
                </div>

                <div className="mt-5 flex items-center justify-between">
                  <Label htmlFor="featured">Featured</Label>
                  <Switch
                    id="featured"
                    checked={form.is_featured}
                    onCheckedChange={(v) => setForm({ ...form, is_featured: v })}
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-card p-5">
                <Label>Tags</Label>
                <div className="mt-3 flex flex-wrap gap-2">
                  {allTags.map((t) => {
                    const active = selectedTags.includes(t.id);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() =>
                          setSelectedTags(active ? selectedTags.filter((x) => x !== t.id) : [...selectedTags, t.id])
                        }
                        className={`rounded-full px-3 py-1.5 text-xs transition-colors ${
                          active ? "bg-accent text-accent-foreground" : "bg-secondary text-muted-foreground"
                        }`}
                      >
                        {t.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-card p-5">
                <Label>Hero image</Label>
                {form.hero_image_url && (
                  <img
                    src={form.hero_image_url}
                    alt="Hero preview"
                    className="mt-3 aspect-video w-full rounded-xl border border-border object-cover"
                  />
                )}
                <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-border py-3 text-sm text-muted-foreground hover:border-accent/50">
                  <Upload size={15} /> {uploading ? "Uploading…" : "Upload image"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0], "hero")}
                  />
                </label>
              </div>

              <div className="rounded-2xl border border-border bg-card p-5">
                <Label>Attachments</Label>
                <div className="mt-3 space-y-2">
                  {(article.kc_attachments ?? []).map((f) => (
                    <div key={f.id} className="flex items-center justify-between gap-2 rounded-xl bg-secondary px-3 py-2 text-xs">
                      <span className="truncate">{f.label}</span>
                      <button type="button" onClick={() => removeAttachment(f.id)} aria-label="Remove attachment">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
                <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-border py-3 text-sm text-muted-foreground hover:border-accent/50">
                  <Upload size={15} /> Upload file
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0], "attachment")}
                  />
                </label>
                <div className="mt-5">
                  <Label htmlFor="document_url">Document app link</Label>
                  <Input
                    id="document_url"
                    value={form.document_url}
                    onChange={(e) => setForm({ ...form, document_url: e.target.value })}
                    placeholder="https://…"
                    className="mt-2"
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-card p-5">
                <Label>Related Loumilab link</Label>
                <Input
                  value={form.related_link_label}
                  onChange={(e) => setForm({ ...form, related_link_label: e.target.value })}
                  placeholder="Label"
                  className="mt-2"
                />
                <Input
                  value={form.related_link_href}
                  onChange={(e) => setForm({ ...form, related_link_href: e.target.value })}
                  placeholder="/sites"
                  className="mt-2"
                />
              </div>

              <div className="rounded-2xl border border-border bg-card p-5">
                <Label htmlFor="seo_title">SEO title</Label>
                <Input
                  id="seo_title"
                  value={form.seo_title}
                  onChange={(e) => setForm({ ...form, seo_title: e.target.value })}
                  className="mt-2"
                />
                <div className="mt-4">
                  <Label htmlFor="seo_description">SEO description</Label>
                  <Textarea
                    id="seo_description"
                    value={form.seo_description}
                    onChange={(e) => setForm({ ...form, seo_description: e.target.value })}
                    rows={3}
                    className="mt-2"
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    {form.seo_description.length} characters · aim for 140–160. Blank uses the summary.
                  </p>
                </div>
                {([
                  ["focus_keyword", "Focus keyword or topic", "e.g. food pricing"],
                  ["canonical_url", "Canonical URL", "Blank uses this article's own address"],
                  ["og_title", "Sharing title", "Blank uses the article title"],
                  ["og_image_url", "Sharing image URL", "Blank uses the cover photo"],
                ] as const).map(([key, label, ph]) => (
                  <div className="mt-4" key={key}>
                    <Label htmlFor={key}>{label}</Label>
                    <Input id={key} value={form[key]} placeholder={ph}
                      onChange={(e) => setForm({ ...form, [key]: e.target.value })} className="mt-2" />
                  </div>
                ))}
                <div className="mt-4">
                  <Label htmlFor="og_description">Sharing description</Label>
                  <Textarea id="og_description" value={form.og_description} rows={2} placeholder="Blank uses the SEO description"
                    onChange={(e) => setForm({ ...form, og_description: e.target.value })} className="mt-2" />
                </div>
                <label className="mt-4 flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.noindex}
                    onChange={(e) => setForm({ ...form, noindex: e.target.checked })} />
                  Hide from search engines
                </label>
              </div>
            </aside>
          </div>
        </div>
      </section>
      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className={preview === "mobile" ? "max-h-[92vh] max-w-[420px] overflow-y-auto" : "max-h-[92vh] max-w-4xl overflow-y-auto"}>
          <DialogHeader><DialogTitle>{preview === "mobile" ? "Mobile preview" : "Desktop preview"}</DialogTitle></DialogHeader>
          <article className="rounded-2xl bg-[#f7f5f0] px-5 py-6 text-[#1a1a1a] [--foreground:0_0%_10%] [--border:40_15%_85%] [--muted:40_15%_92%]">
            <h1 className="font-hero text-3xl font-semibold tracking-tight">{form.title || "Untitled"}</h1>
            {form.summary && <p className="mt-3 text-[#555]">{form.summary}</p>}
            {rich ? <RichDocRenderer doc={rich.doc as DocNode} /> : null}
          </article>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
};

export default ArticleEditor;
