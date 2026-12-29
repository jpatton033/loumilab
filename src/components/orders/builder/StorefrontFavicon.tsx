import { useEffect } from "react";

/** Customer icons are scoped to their public storefront; leaving restores the app icon. */
export default function StorefrontFavicon({ url }: { url?: string | null }) {
  useEffect(() => {
    if (!url) return;
    const old = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]'));
    old.forEach(link => link.remove());
    const icon = document.createElement("link"); icon.rel = "icon"; icon.href = url;
    document.head.appendChild(icon);
    return () => { icon.remove(); old.forEach(link => document.head.appendChild(link)); };
  }, [url]);
  return null;
}