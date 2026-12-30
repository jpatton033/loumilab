// Share links for business documents. The link carries a random code; only its
// hash is saved, so removing the saved link ends access straight away.
export const SHARE_DAYS = [1, 7, 30] as const;

const base64Url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export const newShareToken = () => base64Url(crypto.getRandomValues(new Uint8Array(32)));

export const hashShareToken = async (token: string) => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
};

export const shareExpiry = (days: number, from = new Date()) => {
  if (!(SHARE_DAYS as readonly number[]).includes(days)) throw new Error("Links can last 1, 7 or 30 days.");
  return new Date(from.getTime() + days * 86400_000).toISOString();
};

export const shareLink = (token: string) => `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/document-share?t=${token}`;
