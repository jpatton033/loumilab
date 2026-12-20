/** The only web addresses that belong to this app. Other *.lovable.app sites are not ours, so links and sign-in returns never go there. */
export const APP_ORIGINS = [
  "https://loumilab.com",
  "https://www.loumilab.com",
  "https://loumilab.lovable.app",
  "http://localhost:8080",
  // This project's own preview addresses.
  "https://id-preview--9d4cc235-9092-4a42-a337-93a3ec2329a4.lovable.app",
  "https://9d4cc235-9092-4a42-a337-93a3ec2329a4.lovableproject.com",
];

/** Returns the exact origin when it is one of ours, otherwise null. */
export function appOrigin(value: unknown): string | null {
  try {
    const origin = new URL(String(value)).origin;
    return APP_ORIGINS.includes(origin) ? origin : null;
  } catch {
    return null;
  }
}
