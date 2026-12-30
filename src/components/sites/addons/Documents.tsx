import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "./shared";
import { SHARE_DAYS, hashShareToken, newShareToken, shareExpiry, shareLink } from "@/lib/sites/documentShare";

const BUCKET = "merchant-documents";
const DAYS = SHARE_DAYS;

export default function Documents({ merchantId }: { merchantId: string }) {
  const qc = useQueryClient();
  const file = useRef<HTMLInputElement>(null);
  const [folder, setFolder] = useState("General");
  const [busy, setBusy] = useState(false);
  const docs = useQuery({ queryKey: ["docs", merchantId], queryFn: async () => {
    const { data, error } = await supabase.from("merchant_documents").select("id,name,folder,storage_path,size_bytes,created_at").eq("merchant_id", merchantId).order("created_at", { ascending: false });
    if (error) throw error; return data ?? [];
  } });
  const upload = async (f: File) => {
    if (f.size > 25 * 1024 * 1024) { toast.error("Files can be up to 25 MB."); return; }
    setBusy(true);
    const path = `${merchantId}/${crypto.randomUUID()}-${f.name.replace(/[^\w.\-]+/g, "_").slice(-100)}`;
    try {
      const up = await supabase.storage.from(BUCKET).upload(path, f, { contentType: f.type || undefined });
      if (up.error) throw up.error;
      const { error } = await supabase.from("merchant_documents").insert({ merchant_id: merchantId, name: f.name.slice(0, 200), folder: folder.trim() || "General", storage_path: path, size_bytes: f.size, content_type: f.type || null });
      if (error) { await supabase.storage.from(BUCKET).remove([path]); throw error; }
      toast.success("Uploaded"); qc.invalidateQueries({ queryKey: ["docs", merchantId] });
    } catch (e) { toast.error(e instanceof Error ? e.message : "Upload failed"); }
    finally { setBusy(false); if (file.current) file.current.value = ""; }
  };
  // Links that still work, per document. Removing them ends access straight away.
  const shares = useQuery({ queryKey: ["doc-shares", merchantId], queryFn: async () => {
    const { data, error } = await supabase.from("merchant_document_shares").select("document_id").eq("merchant_id", merchantId).gt("expires_at", new Date().toISOString());
    if (error) throw error;
    return (data ?? []).reduce<Record<string, number>>((a, r) => { a[r.document_id] = (a[r.document_id] ?? 0) + 1; return a; }, {});
  } });
  const share = async (documentId: string, days: number) => {
    const token = newShareToken();
    const { error } = await supabase.from("merchant_document_shares").insert({ document_id: documentId, merchant_id: merchantId, token_hash: await hashShareToken(token), expires_at: shareExpiry(days) });
    if (error) { toast.error("Couldn't create a link"); return; }
    qc.invalidateQueries({ queryKey: ["doc-shares", merchantId] });
    try { await navigator.clipboard.writeText(shareLink(token)); toast.success(`Link copied. It works for ${days} day${days > 1 ? "s" : ""}, or until you stop sharing.`); }
    catch { toast.message("Link created — copy it now", { description: shareLink(token), duration: 20000 }); }
  };
  const stopSharing = async (documentId: string) => {
    const { error } = await supabase.from("merchant_document_shares").delete().eq("document_id", documentId);
    if (error) toast.error("Couldn't stop sharing"); else toast.success("Sharing stopped. Earlier links no longer work.");
    qc.invalidateQueries({ queryKey: ["doc-shares", merchantId] });
  };
  const remove = async (id: string, path: string) => {
    if (!confirm("Delete this file? This can't be undone.")) return;
    await supabase.storage.from(BUCKET).remove([path]);
    const { error } = await supabase.from("merchant_documents").delete().eq("id", id);
    if (error) toast.error("Couldn't delete"); else { qc.invalidateQueries({ queryKey: ["docs", merchantId] }); qc.invalidateQueries({ queryKey: ["doc-shares", merchantId] }); }
  };
  const groups = (docs.data ?? []).reduce<Record<string, NonNullable<typeof docs.data>>>((a, d) => { (a[d.folder] ??= []).push(d); return a; }, {});

  return (
    <div className="space-y-4">
      <Card title="Upload">
        <div className="flex flex-wrap items-center gap-2">
          <Input value={folder} onChange={(e) => setFolder(e.target.value)} maxLength={60} className="max-w-[200px]" aria-label="Folder" />
          <input ref={file} type="file" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          <Button disabled={busy} onClick={() => file.current?.click()}>{busy ? "Uploading…" : "Choose file"}</Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Files are private. Share one with a link that expires, and stop sharing whenever you like.</p>
      </Card>
      {docs.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : docs.error ? <p className="text-sm text-destructive">Couldn't load files.</p> : !docs.data?.length ? <p className="text-sm text-muted-foreground">No files yet.</p> :
        Object.entries(groups).map(([g, list]) => (
          <Card key={g} title={g}>
            <ul className="divide-y divide-border text-sm">{list.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="min-w-0 truncate">{d.name} <span className="text-muted-foreground">· {(d.size_bytes / 1024 / 1024).toFixed(1)} MB</span></span>
                <span className="flex flex-wrap gap-1">{DAYS.map((n) => <Button key={n} size="sm" variant="outline" onClick={() => share(d.id, n)}>Share {n}d</Button>)}{shares.data?.[d.id] ? <Button size="sm" variant="outline" onClick={() => stopSharing(d.id)}>Stop sharing ({shares.data[d.id]})</Button> : null}<Button size="sm" variant="ghost" onClick={() => remove(d.id, d.storage_path)}>Delete</Button></span>
              </li>))}</ul>
          </Card>
        ))}
    </div>
  );
}
