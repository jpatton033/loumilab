import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

const BASE = "https://loumilab.com";

/** Tells Bing and other IndexNow search engines about new or changed pages. Admin-only on the server. */
export async function notifySearchEngines(target: "all" | string[]): Promise<{ ok: boolean; submitted?: number; error?: string }> {
  const body = target === "all" ? { all: true } : { urls: target.map((p) => (p.startsWith("http") ? p : `${BASE}${p}`)) };
  const { data, error } = await supabase.functions.invoke("indexnow-submit", { body });
  if (error) {
    const details = error instanceof FunctionsHttpError ? await error.context.text() : error.message;
    console.error("indexnow-submit failed:", details);
    return { ok: false, error: details };
  }
  return { ok: true, submitted: (data as { submitted?: number })?.submitted };
}
