import { createContext, useContext, useState } from "react";
import { Node, mergeAttributes } from "@tiptap/core";
import { NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from "@tiptap/react";
import { Table } from "@tiptap/extension-table";
import { GripVertical, Pencil, Trash2 } from "lucide-react";
import { CalloutBlock, ChartBlock, EmbedBlock, FigureBlock, ReferenceBlock, StatBlock } from "./Blocks";
import { ChartDialog, EmbedDialog, FigureDialog, ReferenceDialog, StatDialog } from "./BlockDialogs";

/** Editor context for node views (upload target for image replacement). */
export const RichEditorCtx = createContext<{ upload: (f: File) => Promise<string> }>({
  upload: async () => { throw new Error("No upload target"); },
});

const json = (name: string) => ({
  default: null,
  parseHTML: (el: HTMLElement) => { try { return JSON.parse(el.getAttribute(`data-${name}`) || "null"); } catch { return null; } },
  renderHTML: (a: Record<string, unknown>) => (a[name] ? { [`data-${name}`]: JSON.stringify(a[name]) } : {}),
});
const str = (name: string, def: string | null = null) => ({
  default: def,
  parseHTML: (el: HTMLElement) => el.getAttribute(`data-${name}`) ?? def,
  renderHTML: (a: Record<string, unknown>) => (a[name] ? { [`data-${name}`]: String(a[name]) } : {}),
});

/** Frame around an atom block in the editor: drag handle + Edit / Remove. */
const Frame = ({ props, label, children, dialog }: { props: NodeViewProps; label: string; children: React.ReactNode; dialog: (open: boolean, setOpen: (o: boolean) => void) => React.ReactNode }) => {
  const [open, setOpen] = useState(false);
  return (
    <NodeViewWrapper className={`group relative rounded-2xl ${props.selected ? "ring-2 ring-foreground/30" : ""}`} data-drag-handle="">
      <div contentEditable={false} className="absolute -top-3 right-2 z-10 flex gap-1 rounded-full border border-border bg-card px-1.5 py-0.5 text-xs opacity-0 shadow-sm transition-opacity group-hover:opacity-100 focus-within:opacity-100">
        <span className="flex cursor-grab items-center gap-1 px-1 text-muted-foreground" data-drag-handle="" title="Drag to move"><GripVertical className="h-3.5 w-3.5" />{label}</span>
        <button type="button" aria-label={`Edit ${label}`} className="rounded p-1 hover:bg-muted" onClick={() => setOpen(true)}><Pencil className="h-3.5 w-3.5" /></button>
        <button type="button" aria-label={`Remove ${label}`} className="rounded p-1 hover:bg-muted" onClick={() => props.deleteNode()}><Trash2 className="h-3.5 w-3.5" /></button>
      </div>
      <div contentEditable={false} onDoubleClick={() => setOpen(true)}>{children}</div>
      {dialog(open, setOpen)}
    </NodeViewWrapper>
  );
};

const atom = (name: string, attrs: Record<string, any>, View: (p: NodeViewProps) => JSX.Element, parseTags: string[] = []) =>
  Node.create({
    name,
    group: "block",
    atom: true,
    draggable: true,
    selectable: true,
    addAttributes: () => attrs,
    parseHTML: () => [{ tag: `div[data-kc="${name}"]` }, ...parseTags.map((tag) => ({ tag }))],
    renderHTML: ({ HTMLAttributes }) => ["div", mergeAttributes(HTMLAttributes, { "data-kc": name })],
    addNodeView: () => ReactNodeViewRenderer(View),
  });

const FigureView = (p: NodeViewProps) => {
  const { upload } = useContext(RichEditorCtx);
  return (
    <Frame props={p} label="Image" dialog={(o, s) => (
      <FigureDialog open={o} onOpenChange={s} initial={p.node.attrs as any} onReplace={upload} onSave={(v) => { p.updateAttributes(v); s(false); }} />
    )}>
      <FigureBlock {...(p.node.attrs as any)} />
    </Frame>
  );
};

export const Figure = Node.create({
  name: "figure",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes: () => ({
    src: { default: null, parseHTML: (el: HTMLElement) => (el.tagName === "IMG" ? el.getAttribute("src") : el.querySelector("img")?.getAttribute("src") ?? el.getAttribute("data-src")) },
    alt: { default: "", parseHTML: (el: HTMLElement) => (el.tagName === "IMG" ? el.getAttribute("alt") : el.querySelector("img")?.getAttribute("alt")) ?? "" },
    caption: { default: "", parseHTML: (el: HTMLElement) => el.querySelector?.("figcaption")?.textContent ?? el.getAttribute("data-caption") ?? "" },
    width: str("width", "standard"),
    align: str("align", "center"),
    source: json("source"),
  }),
  parseHTML: () => [{ tag: 'div[data-kc="figure"]' }, { tag: "figure", getAttrs: (el) => ((el as HTMLElement).querySelector("img") ? {} : false) }, { tag: "img[src]" }],
  renderHTML: ({ node }) => ["figure", { "data-kc": "figure" }, ["img", { src: node.attrs.src, alt: node.attrs.alt }], ["figcaption", {}, node.attrs.caption || ""]],
  addNodeView: () => ReactNodeViewRenderer(FigureView),
});

export const Chart = atom("chart", { spec: json("spec") }, (p) => (
  <Frame props={p} label="Chart" dialog={(o, s) => <ChartDialog open={o} onOpenChange={s} initial={p.node.attrs.spec} onSave={(spec) => { p.updateAttributes({ spec }); s(false); }} />}>
    {p.node.attrs.spec ? <ChartBlock spec={p.node.attrs.spec} /> : <p>Empty chart</p>}
  </Frame>
));

export const Stat = atom("stat", { value: str("value", ""), label: str("label"), context: str("context"), source: json("source") }, (p) => (
  <Frame props={p} label="Statistic" dialog={(o, s) => <StatDialog open={o} onOpenChange={s} initial={p.node.attrs as any} onSave={(v) => { p.updateAttributes(v); s(false); }} />}>
    <StatBlock {...(p.node.attrs as any)} />
  </Frame>
));

export const Reference = atom("reference", { source: json("source") }, (p) => (
  <Frame props={p} label="Reference" dialog={(o, s) => <ReferenceDialog open={o} onOpenChange={s} initial={p.node.attrs as any} onSave={(v) => { p.updateAttributes(v); s(false); }} />}>
    <ReferenceBlock source={p.node.attrs.source} />
  </Frame>
));

export const Embed = atom("embed", { url: str("url", ""), title: str("title"), caption: str("caption") }, (p) => (
  <Frame props={p} label="Video" dialog={(o, s) => <EmbedDialog open={o} onOpenChange={s} initial={p.node.attrs as any} onSave={(v) => { p.updateAttributes(v); s(false); }} />}>
    <EmbedBlock {...(p.node.attrs as any)} />
  </Frame>
));

const CalloutView = (p: NodeViewProps) => (
  <NodeViewWrapper>
    <div className="relative">
      <select contentEditable={false} aria-label="Callout style" value={p.node.attrs.tone} onChange={(e) => p.updateAttributes({ tone: e.target.value })}
        className="absolute right-2 top-2 z-10 rounded border border-border bg-card px-1 text-xs">
        <option value="note">Note</option><option value="tip">Tip</option><option value="warning">Warning</option>
      </select>
      <CalloutBlock tone={p.node.attrs.tone}><NodeViewContent /></CalloutBlock>
    </div>
  </NodeViewWrapper>
);

export const Callout = Node.create({
  name: "callout",
  group: "block",
  content: "paragraph+",
  defining: true,
  addAttributes: () => ({ tone: str("tone", "note"), title: str("title") }),
  parseHTML: () => [{ tag: 'div[data-kc="callout"]' }],
  renderHTML: ({ HTMLAttributes }) => ["div", mergeAttributes(HTMLAttributes, { "data-kc": "callout" }), 0],
  addNodeView: () => ReactNodeViewRenderer(CalloutView),
});

/** Tables carry an optional caption and source. */
export const KcTable = Table.extend({
  addAttributes() {
    return { ...this.parent?.(), caption: str("caption"), source: json("source") };
  },
});
