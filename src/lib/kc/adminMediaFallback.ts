import { supabase } from "@/integrations/supabase/client";
import { kcMediaPath } from "@/lib/kc/queries";

// Hosted media is public only while published content uses it. Signed-in admins
// still need to see files in drafts, templates and fresh uploads, so when such
// a file fails to load we swap in a short link from storage, which only admins
// can create. The stored address is never changed.
const FN = /\/functions\/v1\/kc-media\?path=/;
const cache = new Map<string, Promise<string | null>>();

const signed = (path: string) => {
  let hit = cache.get(path);
  if (!hit) {
    hit = (async () => {
      const { data: s } = await supabase.auth.getSession();
      if (!s.session) return null;
      const { data, error } = await supabase.storage.from("kc-media").createSignedUrl(path, 3600);
      return error || !data ? null : data.signedUrl;
    })();
    cache.set(path, hit);
    setTimeout(() => cache.delete(path), 50 * 60_000);
  }
  return hit;
};

export const installAdminMediaFallback = () => {
  const onError = async (event: Event) => {
    const el = event.target;
    if (!(el instanceof HTMLImageElement || el instanceof HTMLVideoElement || el instanceof HTMLSourceElement)) return;
    const src = el.getAttribute("src") ?? "";
    if (!FN.test(src)) return;
    const path = kcMediaPath(src);
    const url = path && (await signed(path));
    if (!url || el.getAttribute("src") !== src) return;
    el.src = url;
    if (el instanceof HTMLSourceElement) (el.parentElement as HTMLMediaElement | null)?.load?.();
  };
  const onClick = async (event: MouseEvent) => {
    const a = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
    if (!a || !FN.test(a.href) || a.dataset.kcSigned) return;
    const path = kcMediaPath(a.href);
    if (!path) return;
    event.preventDefault();
    // Published files open as usual; only private ones need the admin link.
    const open = (href: string) => window.open(href, "_blank", "noopener");
    const check = await fetch(a.href, { method: "HEAD", redirect: "manual" }).catch(() => null);
    if (check && check.status !== 404) return void open(a.href);
    open((await signed(path)) ?? a.href);
  };
  document.addEventListener("error", onError, true);
  document.addEventListener("click", onClick, true);
  return () => { document.removeEventListener("error", onError, true); document.removeEventListener("click", onClick, true); };
};
