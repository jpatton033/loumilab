import { normalizePresentation, type DotPresentation } from "./presentation";
import { track } from "@/lib/tracking";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const DOT_TOPICS = [
  "Business & Growth",
  "Technology & AI",
  "Web & Digital",
  "Security & Privacy",
  "Orders & Commerce",
] as const;

export interface DotShortStory {
  title: string;
  body: string;
}

export interface DotResourceLink {
  label: string;
  href: string;
}

export interface DotIssue {
  id: string;
  issue_number: number;
  slug: string;
  title: string;
  subtitle: string | null;
  issue_month: string | null;
  editors_note: string | null;
  story_title: string | null;
  story_body: string | null;
  short_stories: DotShortStory[] | null;
  resource_links: DotResourceLink[] | null;
  product_update: string | null;
  closing_thought: string | null;
  cover_image_url: string | null;
  presentation?: DotPresentation;
  content_format?: "plain" | "html";
  status: "draft" | "published";
  published_at: string | null;
  updated_at: string;
  emailed_at?: string | null;
  emailed_count?: number;
}

const ISSUE_SELECT =
  "id, issue_number, slug, title, subtitle, issue_month, editors_note, story_title, story_body, short_stories, resource_links, product_update, closing_thought, cover_image_url, content_format, presentation, status, published_at, updated_at";

const asIssues = (data: unknown) => {
  const rows = (data ?? []) as DotIssue[];
  return rows.map((r) => ({
    ...r,
    presentation: normalizePresentation(r.presentation),
    short_stories: Array.isArray(r.short_stories) ? r.short_stories : [],
    resource_links: Array.isArray(r.resource_links) ? r.resource_links : [],
  }));
};

export const useLatestIssue = () =>
  useQuery({
    queryKey: ["dot", "latest"],
    queryFn: async (): Promise<DotIssue | null> => {
      const { data, error } = await supabase
        .from("dot_issues")
        .select(ISSUE_SELECT)
        .eq("status", "published")
        .order("issue_number", { ascending: false })
        .limit(1);
      if (error) throw error;
      return asIssues(data)[0] ?? null;
    },
  });

export const usePublishedIssues = (limit = 50) =>
  useQuery({
    queryKey: ["dot", "issues", limit],
    queryFn: async (): Promise<DotIssue[]> => {
      const { data, error } = await supabase
        .from("dot_issues")
        .select(ISSUE_SELECT)
        .eq("status", "published")
        .order("issue_number", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return asIssues(data);
    },
  });

/** Published issues for anyone; drafts resolve too because admins bypass via policy. */
export const useDotIssue = (slug?: string) =>
  useQuery({
    queryKey: ["dot", "issue", slug],
    enabled: Boolean(slug),
    queryFn: async (): Promise<DotIssue | null> => {
      if (!slug) return null;
      const { data, error } = await supabase
        .from("dot_issues")
        .select(ISSUE_SELECT)
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw error;
      return asIssues(data ? [data] : [])[0] ?? null;
    },
  });

export const useAdminIssues = () =>
  useQuery({
    queryKey: ["dot", "admin", "issues"],
    queryFn: async (): Promise<DotIssue[]> => {
      const { data, error } = await supabase
        .from("dot_issues")
        .select(ISSUE_SELECT)
        .order("issue_number", { ascending: false });
      if (error) throw error;
      // Delivery details are not part of the public table read; admins get them
      // through a gated function.
      const { data: delivery, error: deliveryError } = await (supabase.rpc as unknown as (
        fn: string,
      ) => Promise<{ data: { id: string; emailed_at: string | null; emailed_count: number }[] | null; error: Error | null }>)(
        "dot_issue_delivery",
      );
      if (deliveryError) throw deliveryError;
      const byId = new Map((delivery ?? []).map((d) => [d.id, d]));
      return asIssues(data).map((i) => ({
        ...i,
        emailed_at: byId.get(i.id)?.emailed_at ?? null,
        emailed_count: byId.get(i.id)?.emailed_count ?? 0,
      }));
    },
  });

/* ---------------- subscriber actions ---------------- */

export interface SubscribeResult {
  created?: boolean;
  already?: boolean;
  /** One-time code given only to a brand-new subscriber; needed to save topics. */
  prefs_token?: string | null;
}

export const subscribeToTheDot = async (email: string, source: string): Promise<SubscribeResult> => {
  const { data, error } = await supabase.rpc("newsletter_subscribe", { _email: email, _source: source });
  if (error) throw error;
  const result = (data ?? {}) as SubscribeResult;
  if (!result.already) track("Subscribe", { content_name: "The Dot." });
  return result;
};

export const saveDotInterests = async (email: string, interests: string[], token: string) => {
  const { data, error } = await supabase.rpc("newsletter_set_interests", { _email: email, _interests: interests, _token: token });
  if (error) throw error;
  return Boolean(data);
};

export const unsubscribeDot = async (token: string) => {
  const { data, error } = await supabase.rpc("newsletter_unsubscribe", { _token: token });
  if (error) throw error;
  return Boolean(data);
};

export const issueMonthLabel = (value: string | null | undefined, fallbackDate?: string | null) => {
  if (value) return value.toUpperCase();
  const from = fallbackDate ? new Date(fallbackDate) : new Date();
  return from.toLocaleDateString("en-US", { month: "long", year: "numeric" }).toUpperCase();
};
