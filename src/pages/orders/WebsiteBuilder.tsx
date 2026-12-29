import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { customHref } from "@/data/customSolutions";
import { trackCustom } from "@/lib/tracking";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowLeft, Eye, EyeOff, GripVertical, History, Lock, Monitor, Palette, Plus, Redo2, Smartphone, Tablet, Trash2, Undo2, Lightbulb } from "lucide-react";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMyMerchant } from "@/lib/orders/commerce";
import { useMerchantModules } from "@/lib/sites/useModules";
import { sellsAnything } from "@/lib/sites/modules";
import { usePublicPlans } from "@/lib/orders/plans";
import { resolveEntitlements } from "@/lib/orders/entitlements";
import { toStoreProduct, type LiveProduct } from "@/lib/orders/storefront";
import { customerHref } from "@/lib/siteAddress";
import { builderCaps } from "@/lib/orders/builder/gating";
import { LOCKED_SECTIONS, SECTION_LABELS, SECTION_TYPES, validateDesign, type Design, type Section, type SectionType } from "@/lib/orders/builder/schema";
import { defaultSection, legacyToDesign } from "@/lib/orders/builder/templates";
import { applyStoreDetails, takePendingDesign } from "@/lib/orders/builder/presets";
import { clearPendingTemplate, getPendingTemplate, saveDraft, useDesignVersions, usePublishDesign, useRestoreDesign, useStorefrontDesign } from "@/lib/orders/builder/queries";
import SiteRenderer, { siteThemeVars } from "@/components/orders/builder/SiteRenderer";
import InquirySettingsCard from "@/components/orders/InquirySettingsCard";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { resolveItemAction } from "@/lib/orders/paymentsMode";
import ProductCatalog from "@/components/orders/ProductCatalog";
import PagesPanel from "@/components/orders/builder/PagesPanel";
import BrandSettings from "@/components/orders/builder/BrandSettings";
import MediaLibrary from "@/components/orders/builder/MediaLibrary";
import ElementToolbar from "@/components/orders/builder/ElementToolbar";
import { createSaveQueue, editElement, type ElementTarget } from "@/lib/orders/builder/personalization";
import { useDraftMedia } from "@/lib/orders/builder/mediaLibrary";
import { SectionSettings, ThemeSettings } from "@/components/orders/builder/SettingsPanel";

/** Key-order-independent JSON, since the database reorders object keys. */
const stableJson = (v: unknown): string =>
  Array.isArray(v) ? `[${v.map(stableJson).join(",")}]`
  : v && typeof v === "object" ? `{${Object.keys(v as object).sort().filter((k) => (v as Record<string, unknown>)[k] !== undefined).map((k) => `${JSON.stringify(k)}:${stableJson((v as Record<string, unknown>)[k])}`).join(",")}}`
  : JSON.stringify(v);

type Viewport = "desktop" | "tablet" | "mobile";
const WIDTH: Record<Viewport, string> = { desktop: "100%", tablet: "768px", mobile: "390px" };

interface BuilderStore {
  id: string; merchant_id: string; slug: string; name: string; description: string | null; logo_url: string | null;
  hero_image_url: string | null; hours: string | null; pickup_info: string | null; location: string | null; monogram: string | null;
}

const useBuilderStore = (merchantId?: string) =>
  useQuery({
    queryKey: ["orders", "builder-store", merchantId],
    enabled: !!merchantId,
    queryFn: async () => {
      const { data: store, error } = await supabase.from("merchant_storefronts")
        .select("id, merchant_id, slug, name, description, logo_url, hero_image_url, hours, pickup_info, location, monogram, default_action, inquiry_cta, inquiry_form")
        .eq("merchant_id", merchantId as string).order("created_at").limit(1).maybeSingle();
      if (error) throw error;
      if (!store) return null;
      const { data: products, error: productError } = await supabase.from("merchant_products")
        .select("id, name, description, price_cents, image_url, category, availability, is_active, display_order, action, action_label")
        .eq("storefront_id", store.id).eq("is_active", true).order("display_order").returns<LiveProduct[]>();
      if (productError) throw productError;
      return { store: store as BuilderStore & { default_action: string | null; inquiry_cta: string; inquiry_form: unknown }, products: products ?? [] };
    },
  });

const SortRow = ({ s, selected, caps, onSelect, onToggle, onDelete, sells = true }: { sells?: boolean; s: Section; selected: boolean; caps: { arrange: boolean }; onSelect: () => void; onToggle: () => void; onDelete: () => void }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: s.id, disabled: !caps.arrange });
  const locked = sells && LOCKED_SECTIONS.includes(s.type);
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center gap-1 rounded-xl border px-2 ${selected ? "border-foreground bg-secondary" : "border-border"} ${isDragging ? "z-10 shadow-lg" : ""}`}>
      {caps.arrange && <button type="button" aria-label={`Move ${SECTION_LABELS[s.type]}`} className="cursor-grab touch-none p-2 text-muted-foreground" {...attributes} {...listeners}><GripVertical size={16} /></button>}
      <button type="button" onClick={onSelect} className={`min-h-11 flex-1 text-left text-sm ${s.hidden ? "text-muted-foreground line-through" : ""}`}>{SECTION_LABELS[s.type]}</button>
      {locked ? <span className="p-2 text-muted-foreground" title="Customers order here, so this section always stays"><Lock size={14} /></span> : (
        <>
          <button type="button" aria-label={s.hidden ? "Show section" : "Hide section"} onClick={onToggle} className="p-2 text-muted-foreground hover:text-foreground">{s.hidden ? <EyeOff size={15} /> : <Eye size={15} />}</button>
          {caps.arrange && <button type="button" aria-label="Remove section" onClick={onDelete} className="p-2 text-muted-foreground hover:text-destructive"><Trash2 size={15} /></button>}
        </>
      )}
    </li>
  );
};

const WebsiteBuilder = () => {
  const { data: merchant, isLoading: merchantLoading } = useMyMerchant();
  const { data: mods } = useMerchantModules(merchant?.id);
  // Until modules load, keep the stricter rule (products required).
  const sells = mods ? sellsAnything(mods.state) : true;
  const { data: plans } = usePublicPlans();
  const plan = plans?.find((p) => p.slug === (merchant?.plan_slug ?? "launch")) ?? null;
  const caps = builderCaps(resolveEntitlements(plan)["customization.level"]);
  const { data: storeData, isLoading: storeLoading } = useBuilderStore(merchant?.id);
  const store = storeData?.store;
  const { data: row, isLoading: rowLoading, refetch } = useStorefrontDesign(store?.id);
  const { data: versions, refetch: refetchVersions } = useDesignVersions(store?.id);
  const publish = usePublishDesign(store?.id);
  const restore = useRestoreDesign(store?.id);

  const [design, setDesign] = useState<Design | null>(null);
  const [past, setPast] = useState<Design[]>([]);
  const [future, setFuture] = useState<Design[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  /** Page being edited; null = Home. */
  const [pageId, setPageId] = useState<string | null>(null);
  const [viewport, setViewport] = useState<Viewport>("desktop");
  const [mobileTab, setMobileTab] = useState<"sections" | "edit" | "preview">("preview");
  const [saveState, setSaveState] = useState<"saved" | "saving" | "unsaved" | "error">("saved");
  const exists = useRef(false);
  const [element, setElement] = useState<ElementTarget | null>(null);
  const [inlineTarget, setInlineTarget] = useState<ElementTarget | null>(null);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [wideWorkspace, setWideWorkspace] = useState(() => window.innerWidth >= 1024);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const update = () => setWideWorkspace(media.matches);
    update(); media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const locked = useRef(false);
  const latest = useRef<Design | null>(design); latest.current = design;
  const saved = useRef("");
  const queue = useRef(createSaveQueue(async (job: { design: Design; store: BuilderStore }) => {
    await saveDraft(job.store.id, job.store.merchant_id, job.design, exists.current);
    exists.current = true;
    saved.current = stableJson(job.design);
  }));
  const previewDesign = useDraftMedia(design, merchant?.id);
  const persist = useCallback(async (snapshot: Design, currentStore: BuilderStore) => {
    const parsed = validateDesign(snapshot, { sells });
    if (!parsed.success) { setSaveState("error"); throw new Error(parsed.error.issues[0]?.message ?? "Check your design."); }
    setSaveState("saving");
    try {
      await queue.current({ design: snapshot, store: currentStore });
      setSaveState(stableJson(latest.current) === saved.current ? "saved" : "unsaved");
    } catch (error) { setSaveState(stableJson(latest.current) === stableJson(snapshot) ? "error" : "unsaved"); throw error; }
  }, [sells]);

  // Load the saved draft, or build a starting design from the store's current details.
  useEffect(() => {
    if (design || !store || rowLoading) return;
    exists.current = !!row;
    const parsed = row ? validateDesign(row.draft, { sells: false }) : null;
    if (parsed?.success) { setDesign(parsed.data); saved.current = stableJson(parsed.data); return; }
    const pending = getPendingTemplate();
    const base = legacyToDesign({ ...store, industry_slug: merchant?.industry_slug }, pending);
    // A look built on the public preview carries over; the store's own name, text and photo fill in.
    const fromPreview = takePendingDesign();
    setDesign(fromPreview ? applyStoreDetails(fromPreview, base) : base);
    clearPendingTemplate();
    setSaveState("unsaved");
  }, [store, row, rowLoading, design, merchant?.industry_slug]);

  const commit = useCallback((next: Design) => {
    if (locked.current) return;
    const current = latest.current;
    if (current) setPast((p) => [...p.slice(-49), current]);
    latest.current = next;
    setDesign(next);
    setFuture([]);
    setSaveState("unsaved");
  }, []);

  // Serialize automatic and manual saves; late responses never mark a newer edit saved.
  useEffect(() => {
    if (!design || !store || saveState !== "unsaved" || publishing) return;
    const t = window.setTimeout(() => { void persist(design, store).catch(() => undefined); }, 1200);
    return () => window.clearTimeout(t);
  }, [stableJson(design), store?.id, saveState, sells, publishing]);
  const onSave = async () => { if (!design || !store || locked.current) return; try { await persist(design, store); toast.success("Draft saved", { description: "Your live website has not changed." }); } catch (e) { toast.error((e as Error).message); } };

  const undo = () => { if (!past.length || !design || locked.current) return; setFuture((f) => [design, ...f]); setDesign(past[past.length - 1]); setPast((p) => p.slice(0, -1)); setSaveState("unsaved"); };
  const redo = () => { if (!future.length || !design || locked.current) return; setPast((p) => [...p, design]); setDesign(future[0]); setFuture((f) => f.slice(1)); setSaveState("unsaved"); };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z") return;
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, [contenteditable=true]")) return;
      e.preventDefault();
      if (e.shiftKey) redo(); else undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const curPage = design?.pages?.find((p) => p.id === pageId) ?? null;
  const curSections: Section[] = curPage ? curPage.sections : design?.sections ?? [];
  const withSections = (d: Design, sections: Section[]): Design =>
    curPage ? { ...d, pages: (d.pages ?? []).map((p) => (p.id === curPage.id ? { ...p, sections } : p)) } : { ...d, sections };
  const selectPage = (id: string | null) => { setPageId(id); setSelected(null); setElement(null); setInlineTarget(null); };

  const onDragEnd = (e: DragEndEvent) => {
    if (!design || !e.over || e.active.id === e.over.id) return;
    const from = curSections.findIndex((s) => s.id === e.active.id);
    const to = curSections.findIndex((s) => s.id === e.over!.id);
    commit(withSections(design, arrayMove(curSections, from, to)));
  };

  const updateSection = (s: Section) => {
    if (!design) return;
    // Header, announcement and footer live on Home and are shared by every page.
    if (curPage && !curPage.sections.some((x) => x.id === s.id)) { commit({ ...design, sections: design.sections.map((x) => (x.id === s.id ? s : x)) }); return; }
    commit(withSections(design, curSections.map((x) => (x.id === s.id ? s : x))));
  };
  const addSection = (type: SectionType) => {
    if (!design) return;
    const s = defaultSection(type);
    const footerAt = curSections.findIndex((x) => x.type === "footer");
    const sections = [...curSections];
    sections.splice(footerAt === -1 ? sections.length : footerAt, 0, s);
    commit(withSections(design, sections));
    setSelected(s.id);
    setMobileTab("edit");
  };

  const onPublish = async () => {
    if (!design || !store || locked.current) return;
    const v = validateDesign(design, { sells });
    if (!v.success) { toast.error(v.error.issues[0]?.message ?? "Something in your design needs attention."); return; }
    locked.current = true; setPublishing(true); setInlineTarget(null);
    try {
      await persist(design, store);
      const n = await publish.mutateAsync();
      await Promise.all([refetch(), refetchVersions()]);
      toast.success(`Website published · version ${n}`, { description: "Customers now see your new design. Orders in progress weren't affected." });
    } catch (err) { toast.error(err instanceof Error ? err.message : "Couldn't publish"); }
    finally { locked.current = false; setPublishing(false); }
  };

  const onRestore = async (version: number) => {
    if (!design || !store || locked.current || !window.confirm(`Restore version ${version} and make it live now? This replaces your current draft. Images and orders are kept.`)) return;
    locked.current = true; setPublishing(true); setElement(null); setInlineTarget(null);
    try {
      await persist(design, store);
      await restore.mutateAsync(version);
      const { data } = await refetch(); await refetchVersions();
      const parsed = validateDesign(data?.draft, { sells: false });
      if (parsed.success) { setDesign(parsed.data); saved.current = stableJson(parsed.data); setPast([]); setFuture([]); setSaveState("saved"); }
      toast.success(`Restored version ${version}`, { description: "It's live again." });
    } catch (err) { toast.error(err instanceof Error ? err.message : "Couldn't restore"); }
    finally { locked.current = false; setPublishing(false); }
  };

  const products = storeData?.products ?? [];
  const renderProducts = useCallback(({ featured }: { featured?: number }) => {
    return (
      <ProductCatalog products={products.map(toStoreProduct)} featured={featured} themed preview onAdd={() => undefined}
        actionFor={(p) => resolveItemAction({ itemAction: p.action, itemLabel: p.actionLabel, siteDefault: store?.default_action,
          paymentsActive: !!merchant?.accepting_orders, fallback: store?.inquiry_cta })} />
    );
  }, [products, store?.default_action, store?.inquiry_cta, merchant?.accepting_orders]);
  const [formOpen, setFormOpen] = useState(false);

  const selectedSection = curSections.find((s) => s.id === selected) ?? design?.sections.find((s) => s.id === selected) ?? null;
  const addable = useMemo(() => SECTION_TYPES.filter((t) => curPage
    ? !["header", "footer", "announcement", "products"].includes(t)
    : (!LOCKED_SECTIONS.includes(t) || (!sells && !curSections.some((s) => s.type === t))) && (!["header", "footer"].includes(t) || !curSections.some((s) => s.type === t))), [curSections, curPage, sells]);

  if (merchantLoading || storeLoading || (store && !design)) {
    return <div className="flex min-h-screen items-center justify-center bg-background text-muted-foreground">Opening your website…</div>;
  }
  if (!merchant || !store || !design) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-background px-6 text-center">
        <SEOHead title="Site Studio — Loumilab Sites" description="Design your Loumilab Sites website." path="/sites/dashboard/website" noindex />
        <h1 className="font-hero text-3xl font-semibold">{merchant ? "Create your store first." : "Sign in to design your website."}</h1>
        <p className="max-w-md text-muted-foreground">Site Studio opens once you have a Loumilab Sites store.</p>
        <Button asChild className="rounded-full"><Link to={merchant ? "/sites/get-started" : "/orders/sign-in?next=/orders/dashboard/website"}>{merchant ? "Set up your store" : "Sign in"}</Link></Button>
      </div>
    );
  }

  const siteInfo = { name: store.name, logoUrl: store.logo_url, monogram: store.monogram ?? undefined, hours: store.hours ?? "", pickupInfo: store.pickup_info ?? "", location: store.location ?? "" };
  const statusText = { saved: stableJson(row?.published) === stableJson(design) ? "Published" : row?.published_version ? "Draft saved · unpublished changes" : "Draft saved · not live yet", saving: "Saving…", unsaved: "Unsaved changes", error: "Couldn't save — check highlighted fields" }[saveState];
  const draftDiffers = stableJson(row?.published ?? null) !== stableJson(design);

  const library = (
    <div className="space-y-6">
      <Button variant="outline" className="w-full rounded-full" onClick={() => setMediaOpen(true)}>Your media library</Button>
      <PagesPanel design={design} pageId={pageId} onSelect={selectPage} onChange={commit}
        business={{ name: store.name, location: store.location ?? undefined }} />
      <div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{curPage ? `Sections · ${curPage.title}` : "Sections · Home"}</p>
        {curPage && <p className="mb-3 text-xs text-muted-foreground">The header and footer come from Home and appear on every page.</p>}
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={curSections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
            <ul className="space-y-2">
              {curSections.map((s) => (
                <SortRow sells={sells && !curPage} key={s.id} s={s} caps={caps} selected={selected === s.id}
                  onSelect={() => { setSelected(s.id); setMobileTab("edit"); }}
                  onToggle={() => updateSection({ ...s, hidden: !s.hidden })}
                  onDelete={() => { commit(withSections(design, curSections.filter((x) => x.id !== s.id))); if (selected === s.id) setSelected(null); }} />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      </div>
      <div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Add a section</p>
        {caps.arrange ? (
          <div className="grid grid-cols-2 gap-2">
            {addable.map((t) => (
              <button key={t} type="button" onClick={() => addSection(t)} className="flex min-h-11 items-center gap-2 rounded-xl border border-border px-3 text-left text-sm hover:border-foreground/50">
                <Plus size={14} className="shrink-0 text-muted-foreground" /> {SECTION_LABELS[t]}
              </button>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-secondary p-4 text-sm">
            <p className="font-medium">Add, remove and reorder sections on Business.</p>
            <p className="mt-1 text-muted-foreground">On Starter you can edit every section, change colors and fonts, and show or hide sections.</p>
            <Button asChild size="sm" variant="outline" className="mt-3 rounded-full"><Link to="/sites/pricing">Compare plans</Link></Button>
          </div>
        )}
      </div>
    </div>
  );

  const formSettings = (
    <div className="mt-6 border-t border-border pt-5">
      <p className="text-sm font-medium">Buttons &amp; inquiry form</p>
      <p className="mt-1 text-xs text-muted-foreground">Choose what each item's button does and edit the form visitors fill in.</p>
      <Button type="button" size="sm" variant="outline" className="mt-3 rounded-full" onClick={() => setFormOpen(true)}>Edit buttons &amp; form</Button>
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[92dvh] w-[calc(100%-1.5rem)] overflow-y-auto bg-background p-0 sm:max-w-5xl">
          <DialogHeader className="sr-only"><DialogTitle>Buttons &amp; inquiry form</DialogTitle><DialogDescription>Choose item buttons and edit the inquiry form.</DialogDescription></DialogHeader>
          <InquirySettingsCard merchantId={store.merchant_id} siteType={merchant.site_type} store={store} themeVars={siteThemeVars(design.theme)} />
        </DialogContent>
      </Dialog>
    </div>
  );

  const settings = selectedSection
    ? <div className="space-y-4"><button type="button" onClick={() => { setSelected(null); setElement(null); setInlineTarget(null); }} className="text-xs font-medium text-muted-foreground hover:text-foreground">← Brand & Appearance</button>
        <SectionSettings section={selectedSection} previewSection={[...(previewDesign?.sections ?? []), ...(previewDesign?.pages?.flatMap(p => p.sections) ?? [])].find(s => s.id === selectedSection.id)} merchantId={store.merchant_id} caps={caps} onChange={updateSection} /></div>
    : <><BrandSettings design={design} previewDesign={previewDesign ?? design} merchantId={store.merchant_id} store={{ name: store.name, logoUrl: store.logo_url }} onChange={commit}
        onReset={() => commit({ ...design, brand: undefined, theme: legacyToDesign({ ...store, industry_slug: merchant.industry_slug }, design.template).theme })} /><ThemeSettings design={design} caps={caps} onTheme={(theme) => commit({ ...design, theme })} onDesign={commit}
        onTemplate={(key) => { if (key === design.template) return; if (window.confirm("Switch starting design? Your section text resets to the new design. You can undo this.")) { commit({ ...legacyToDesign({ ...store, industry_slug: merchant.industry_slug }, key), pages: design.pages, brand: design.brand }); setSelected(null); } }} />{formSettings}</>;

  const canvas = (
    <div>
    {element && selectedSection && <ElementToolbar key={`${element.sectionId}-${element.field}-${element.index ?? ""}`} target={element} section={selectedSection} merchantId={store.merchant_id}
      previewImage={(() => { const s = [...(previewDesign?.sections ?? []), ...(previewDesign?.pages?.flatMap(p => p.sections) ?? [])].find(s => s.id === selectedSection.id); return element.field === "images" ? s?.props.images?.[element.index ?? 0] : s?.props.image; })()}
      onText={() => setInlineTarget(element)}
      onImage={(url, alt) => { const next = editElement(design, element, url); const patch = (s: Section) => s.id !== element.sectionId ? s : { ...s, props: { ...s.props, ...(element.field === "images" ? { imageAlts: (s.props.images ?? []).map((_, i) => i === element.index ? alt : s.props.imageAlts?.[i] ?? "") } : { imageAlt: alt }) } };
        commit({ ...next, sections: next.sections.map(patch), pages: next.pages?.map(p => ({ ...p, sections: p.sections.map(patch) })) }); }}
      onFrame={(frame, alt) => updateSection({ ...selectedSection, props: { ...selectedSection.props, imageFrame: frame,
        ...(alt === undefined ? {} : element.field === "images" ? { imageAlts: (selectedSection.props.images ?? []).map((_, i) => i === element.index ? alt : selectedSection.props.imageAlts?.[i] ?? "") } : { imageAlt: alt }) } })}
      onSection={() => { setInlineTarget(null); setMobileTab("edit"); }} onBrand={() => { setSelected(null); setElement(null); setInlineTarget(null); setMobileTab("edit"); }}
      onClear={() => { setElement(null); setInlineTarget(null); setSelected(null); }} />}
    <div className="mx-auto overflow-hidden rounded-2xl border border-border bg-background shadow-sm transition-[max-width] duration-300" style={{ maxWidth: WIDTH[viewport] }}>
      <SiteRenderer design={previewDesign ?? design} store={siteInfo} renderProducts={renderProducts} selectedId={selected} viewport={viewport}
        pageSlug={curPage?.slug ?? null} pageHref={(p) => (p ? `#${p}` : "#")}
        onNavigate={(slug) => selectPage(slug ? design.pages?.find((p) => p.slug === slug)?.id ?? null : null)}
        inlineTarget={inlineTarget} onTextCancel={() => setInlineTarget(null)} onTextCommit={value => { if (!inlineTarget) return; const next = editElement(design, inlineTarget, value); const parsed = validateDesign(next, { sells }); if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "Check your text."); return; } commit(next); setInlineTarget(null); }}
        onElementSelect={target => { if (locked.current) return; setSelected(target.sectionId); setElement({ ...target, pageId }); setInlineTarget(null); }}
        onSelect={(id) => { setSelected(id); setElement({ sectionId: id, field: "background", pageId }); setInlineTarget(null); }} />
    </div></div>
  );

  return (
    <div className="flex h-[100dvh] flex-col bg-background text-foreground">
      <SEOHead title="Site Studio — Loumilab Sites" description="Design your Loumilab Sites website." path="/sites/dashboard/website" noindex />
      <header className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2 sm:px-4">
        <Button asChild variant="ghost" size="sm" className="rounded-full"><Link to="/sites/dashboard"><ArrowLeft size={15} /> <span className="hidden sm:inline">Dashboard</span></Link></Button>
        <div className="min-w-0 flex-1 max-sm:basis-[calc(100%-4rem)]">
          <p className="truncate text-sm font-semibold">{store.name} · Website</p>
          <p className={`text-xs ${saveState === "error" ? "text-destructive" : "text-muted-foreground"}`} aria-live="polite">{statusText}</p>
        </div>
        <div className="flex items-center rounded-full border border-border p-1 max-sm:mr-auto" role="group" aria-label="Preview size">
          {([["desktop", Monitor], ["tablet", Tablet], ["mobile", Smartphone]] as const).map(([v, Icon]) => (
            <button key={v} type="button" aria-label={`${v} preview`} aria-pressed={viewport === v} onClick={() => setViewport(v)}
              className={`rounded-full p-2 ${viewport === v ? "bg-foreground text-background" : "text-muted-foreground"}`}><Icon size={15} /></button>
          ))}
        </div>
        <Button variant="ghost" size="icon" aria-label="Undo" disabled={!past.length || publishing} onClick={undo}><Undo2 size={16} /></Button>
        <Button variant="ghost" size="icon" aria-label="Redo" disabled={!future.length || publishing} onClick={redo}><Redo2 size={16} /></Button>
        <Button asChild variant="ghost" size="icon" title="Need something custom? Request specialized functionality, design help or an integration."><a href={customHref("site_studio")} target="_blank" rel="noopener" aria-label="Need something custom?" onClick={() => trackCustom("custom_solutions_cta_clicked", { source: "site_studio", product: "sites" })}><Lightbulb size={16} /></a></Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" disabled={publishing} aria-label="Version history"><History size={16} /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel>Published versions</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {!versions?.length && <p className="px-2 py-2 text-sm text-muted-foreground">Nothing published yet.</p>}
            {versions?.map((v) => (
              <DropdownMenuItem key={v.version} disabled={v.version === row?.published_version} onSelect={() => onRestore(v.version)}>
                Version {v.version} · {new Date(v.created_at).toLocaleDateString()} {v.version === row?.published_version ? "(live)" : "— restore live"}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        {row?.published_version ? <Button asChild variant="outline" size="sm" className="hidden rounded-full sm:inline-flex"><a href={customerHref("store", store.slug)} target="_blank" rel="noreferrer">View live</a></Button> : null}
        <Button size="sm" variant="outline" className="rounded-full" disabled={publishing || saveState === "saving" || saveState === "saved"} onClick={onSave}>Save draft</Button>
        <Button size="sm" className="rounded-full" disabled={publishing || publish.isPending || (!draftDiffers && saveState === "saved")} onClick={onPublish}>
          {publishing ? "Publishing…" : row?.published_version ? "Publish changes" : "Publish website"}
        </Button>
      </header>

      <MediaLibrary merchantId={store.merchant_id} open={mediaOpen} onOpenChange={setMediaOpen} />
      {/* Desktop workspace */}
      {wideWorkspace && <div className={`hidden min-h-0 flex-1 ${publishing ? "pointer-events-none opacity-70" : ""} lg:grid lg:grid-cols-[280px_1fr_320px]`}>
        <aside className="overflow-y-auto border-r border-border p-4">{library}</aside>
        <main className="overflow-y-auto bg-secondary/60 p-6">{canvas}</main>
        <aside className="overflow-y-auto border-l border-border p-5">{settings}</aside>
      </div>}

      {/* Phones and small tablets: one panel at a time */}
      {!wideWorkspace && <div className={`flex min-h-0 flex-1 flex-col lg:hidden ${publishing ? "pointer-events-none opacity-70" : ""}`}>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {mobileTab === "sections" && library}
          {mobileTab === "edit" && settings}
          {mobileTab === "preview" && <div className="-mx-4 -my-4">{canvas}</div>}
        </div>
        <nav className="grid grid-cols-3 border-t border-border" aria-label="Editor panels">
          {([["sections", "Sections", Plus], ["edit", selectedSection ? "Edit section" : "Appearance", Palette], ["preview", "Preview", Eye]] as const).map(([k, label, Icon]) => (
            <button key={k} type="button" onClick={() => setMobileTab(k)} aria-pressed={mobileTab === k}
              className={`flex min-h-14 flex-col items-center justify-center gap-1 text-xs ${mobileTab === k ? "text-foreground" : "text-muted-foreground"}`}><Icon size={17} />{label}</button>
          ))}
        </nav>
      </div>}
    </div>
  );
};

export default WebsiteBuilder;
