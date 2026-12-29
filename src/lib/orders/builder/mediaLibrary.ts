import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Design } from "./schema";

export interface MediaAsset { id: string; name: string; path: string; folder: string; alt_text: string; width: number; height: number; bytes: number; url: string; preview_url: string }
export interface MediaPage { assets: MediaAsset[]; count: number; usage: number; allowance: number }

export async function mediaRequest<T>(body: Record<string, unknown> | FormData): Promise<T> {
  const { data, error } = await supabase.functions.invoke("sites-media", { body });
  if (error) {
    let message = error.message;
    try { const response = await error.context?.json(); if (typeof response?.error === "string") message = response.error; } catch { /* transport error */ }
    throw new Error(message);
  }
  if (data?.error) throw new Error(typeof data.error === "string" ? data.error : "Check the image details.");
  return data as T;
}

export async function uploadLibraryImage(file: File, folder = "") {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) throw new Error("Use a PNG, JPG or WebP image no larger than 5 MB.");
  let upload: Blob = file;
  // Browsers decode WebP reliably; the server re-validates the normalized PNG bytes.
  if (file.type === "image/webp") {
    const image = await createImageBitmap(file);
    try {
      if (image.width * image.height > 25_000_000) throw new Error("Use an image under 25 megapixels.");
      const scale = Math.min(1, 2400 / image.width, 2400 / image.height);
      const canvas = document.createElement("canvas"); canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale);
      canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
      upload = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => b ? resolve(b) : reject(new Error("Could not prepare image.")), "image/png"));
    } finally { image.close(); }
  }
  const form = new FormData(); form.append("file", upload, file.name); form.append("name", file.name); form.append("folder", folder);
  return (await mediaRequest<{ asset: MediaAsset }>(form)).asset;
}

export function mediaPaths(design: Design): string[] {
  const paths = new Set<string>();
  const walk = (value: unknown) => {
    if (typeof value === "string") { try { const u = new URL(value); if (u.pathname.endsWith("/functions/v1/sites-media") && u.searchParams.get("path")) paths.add(u.searchParams.get("path")!); } catch { /* legacy or plain text */ } }
    else if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === "object") Object.values(value).forEach(walk);
  };
  walk(design); return [...paths].sort();
}
export function replaceMediaUrls<T>(value: T, urls: Record<string, string>): T {
  if (typeof value === "string") return (urls[value] ?? value) as T;
  if (Array.isArray(value)) return value.map((v) => replaceMediaUrls(v, urls)) as T;
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, replaceMediaUrls(v, urls)])) as T;
  return value;
}
export function useDraftMedia(design: Design | null, merchantId?: string) {
  const paths = design ? mediaPaths(design) : [];
  const query = useQuery({ queryKey: ["orders", "draft-media", merchantId, paths], enabled: !!merchantId && !!paths.length,
    staleTime: 30 * 60 * 1000, queryFn: async () => {
      const urls: Record<string, string> = {};
      for (let i = 0; i < paths.length; i += 100) Object.assign(urls, (await mediaRequest<{ urls: Record<string, string> }>({ action: "resolve", paths: paths.slice(i, i + 100) })).urls);
      for (const [url, signed] of Object.entries(urls)) {
        const alias = new URL(url); alias.host = new URL(import.meta.env.VITE_SUPABASE_URL).host;
        urls[alias.href] = signed;
      }
      return urls;
    } });
  return design ? replaceMediaUrls(design, query.data ?? {}) : null;
}