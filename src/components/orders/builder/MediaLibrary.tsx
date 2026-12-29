import { useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { mediaRequest, uploadLibraryImage, type MediaAsset, type MediaPage } from "@/lib/orders/builder/mediaLibrary";

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;
export default function MediaLibrary({ merchantId, open, onOpenChange, onPick }: { merchantId: string; open: boolean; onOpenChange: (v: boolean) => void; onPick?: (asset: MediaAsset) => void }) {
  const [params, setParams] = useSearchParams();
  const search = params.get("mediaSearch") ?? "", filter = params.get("mediaFolder") ?? "", sort = params.get("mediaSort") === "name" ? "name" : "newest";
  const page = Math.max(0, Number(params.get("mediaPage")) || 0);
  const change = (key: string, value: string) => setParams((p) => { const next = new URLSearchParams(p); value ? next.set(key, value) : next.delete(key); if (key !== "mediaPage") next.delete("mediaPage"); return next; }, { replace: true });
  const qc = useQueryClient(), input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false), [editing, setEditing] = useState<MediaAsset | null>(null);
  const [name, setName] = useState(""), [folder, setFolder] = useState(""), [alt, setAlt] = useState("");
  const synced = useRef(false);
  const query = useQuery({ queryKey: ["orders", "media", merchantId, search, filter, sort, page], enabled: open,
    queryFn: async () => { const result = await mediaRequest<MediaPage>({ action: "list", search, filter, sort, page, sync: !synced.current }); synced.current = true; return result; } });
  const invalidate = () => qc.invalidateQueries({ queryKey: ["orders", "media", merchantId] });
  const upload = async (files: File[]) => {
    if (busy) return; setBusy(true); let count = 0;
    try { for (const file of files) { await uploadLibraryImage(file, filter); count++; } toast.success(`${count} image${count === 1 ? "" : "s"} uploaded`); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Upload failed"); }
    finally { await invalidate(); setBusy(false); }
  };
  const select = (asset: MediaAsset) => { if (onPick) { onPick(asset); onOpenChange(false); } else { setEditing(asset); setName(asset.name); setFolder(asset.folder); setAlt(asset.alt_text); } };
  return <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader><DialogTitle>Your media library</DialogTitle><DialogDescription>Upload and reuse your images. Removing an image from a draft does not delete its file.</DialogDescription></DialogHeader>
        <div className="flex flex-wrap items-center gap-2">
          <Input aria-label="Search images" placeholder="Search images" value={search} onChange={e => change("mediaSearch", e.target.value)} className="min-w-32 flex-1" />
          <Input aria-label="Filter by folder" placeholder="Folder" value={filter} onChange={e => change("mediaFolder", e.target.value)} className="w-28" />
          <Select value={sort} onValueChange={v => change("mediaSort", v)}><SelectTrigger aria-label="Sort images" className="w-32"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="newest">Newest</SelectItem><SelectItem value="name">Name</SelectItem></SelectContent></Select>
          <Button onClick={() => input.current?.click()} disabled={busy}>{busy ? "Uploading…" : "Upload images"}</Button>
          <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" multiple className="hidden" aria-label="Upload library images" onChange={e => { const files = Array.from(e.target.files ?? []); e.target.value = ""; void upload(files); }} />
        </div>
        <div className="rounded-2xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); void upload(Array.from(e.dataTransfer.files)); }}>Drop images here · PNG, JPG or WebP · Up to 5 MB each</div>
        {query.isPending && <p role="status">Opening your images…</p>}
        {query.isError && <div role="alert"><p>{query.error.message}</p><Button variant="outline" onClick={() => query.refetch()}>Try again</Button></div>}
        {query.data && <>
          <p className="text-xs text-muted-foreground">{mb(query.data.usage)} used of {mb(query.data.allowance)} · {query.data.count} images</p>
          {!query.data.assets.length && <p className="py-8 text-center text-muted-foreground">{search || filter ? "No images match. Try a different search or folder." : "Your images will appear here. Upload your first photo or logo."}</p>}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {query.data.assets.map(a => <div key={a.id} className="min-w-0 rounded-2xl border border-border p-2">
              <button type="button" aria-label={`${onPick ? "Use" : "Manage"} ${a.name}`} className="w-full text-left" onClick={() => select(a)}><img src={a.preview_url} alt={a.alt_text} className="aspect-[4/3] w-full rounded-xl bg-secondary object-contain" loading="lazy" /><span className="mt-2 block truncate text-sm font-medium">{a.name}</span><span className="text-xs text-muted-foreground">{a.width ? `${a.width} × ${a.height} · ` : ""}{mb(a.bytes)}</span></button>
              {onPick && <Button variant="ghost" size="sm" className="mt-1" onClick={() => { setEditing(a); setName(a.name); setFolder(a.folder); setAlt(a.alt_text); }}>Image details</Button>}
            </div>)}
          </div>
          <div className="flex items-center justify-between"><Button variant="outline" disabled={!page} onClick={() => change("mediaPage", String(page - 1))}>Previous images</Button><span className="text-xs">Page {page + 1}</span><Button variant="outline" disabled={(page + 1) * 24 >= query.data.count} onClick={() => change("mediaPage", String(page + 1))}>Next images</Button></div>
        </>}
      </DialogContent>
    </Dialog>
    <Dialog open={!!editing} onOpenChange={v => !v && setEditing(null)}><DialogContent><DialogHeader><DialogTitle>Image details</DialogTitle><DialogDescription>Changes to library descriptions do not rewrite published website text.</DialogDescription></DialogHeader>
      {editing && <img src={editing.preview_url} alt={editing.alt_text} className="max-h-48 w-full object-contain" />}
      <label className="space-y-1 text-sm">Image name<Input aria-label="Image name" value={name} maxLength={160} onChange={e => setName(e.target.value)} /></label>
      <label className="space-y-1 text-sm">Folder<Input aria-label="Image folder" value={folder} maxLength={80} onChange={e => setFolder(e.target.value)} /></label>
      <label className="space-y-1 text-sm">Alternative text<Input aria-label="Image alternative text" value={alt} maxLength={500} onChange={e => setAlt(e.target.value)} /></label>
      <div className="flex justify-between gap-2"><Button variant="destructive" disabled={busy} onClick={async () => { if (!editing || !window.confirm("Permanently delete this unused image? Images used by sites, products or saved versions will be kept.")) return; setBusy(true); try { await mediaRequest({ action: "delete", id: editing.id }); setEditing(null); await invalidate(); toast.success("Unused image deleted"); } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); } }}>Delete image</Button>
      <Button disabled={busy || !name.trim()} onClick={async () => { if (!editing) return; setBusy(true); try { await mediaRequest({ action: "rename", id: editing.id, name, folder, alt_text: alt }); setEditing(null); await invalidate(); toast.success("Image details saved"); } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); } }}>Save image details</Button></div>
    </DialogContent></Dialog>
  </>;
}