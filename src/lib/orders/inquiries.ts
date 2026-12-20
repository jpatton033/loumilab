import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { InquiryResponse, RequestStatus } from "../../../supabase/functions/_shared/inquiryForm";
import type { RequestType } from "../../../supabase/functions/_shared/itemActions";

/**
 * Inquiries & Requests: the visitor's form, the owner's inbox and its settings.
 * Submissions and messages are written only by the `sites-inquiry` function;
 * the owner reads and manages their own requests under row-level security.
 * Inquiries are never orders and never count as revenue.
 */
export * from "../../../supabase/functions/_shared/inquiryForm";

const call = async <T,>(body: Record<string, unknown>): Promise<T> => {
  const { data, error } = await supabase.functions.invoke("sites-inquiry", { body });
  if (error) {
    const ctx = (error as { context?: Response }).context;
    const payload = ctx && typeof ctx.json === "function" ? await ctx.json().catch(() => null) : null;
    throw new Error(typeof payload?.error === "string" ? payload.error : "We couldn't send that. Please try again.");
  }
  return data as T;
};

export const submitInquiry = (input: {
  slug: string; product_id?: string | null; request_type: RequestType; values: Record<string, string | boolean>; website?: string;
}) => call<{ ok: true; token?: string; confirmation?: string }>({ action: "submit", ...input });

/** Anonymous count of visitors who started the form (no identity stored). */
export const recordFormStart = (storefrontId: string, productId?: string | null) => {
  void supabase.rpc("record_inquiry_form_open", { _storefront_id: storefrontId, _product_id: productId ?? null });
};

export interface Inquiry {
  id: string;
  merchant_id: string;
  title: string;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;
  service_address: string | null;
  problem_description: string | null;
  internal_notes: string | null;
  created_at: string;
  request_type: RequestType | null;
  quantity: number | null;
  preferred_date: string | null;
  form_responses: InquiryResponse[];
  request_status: RequestStatus;
  read_at: string | null;
  merchant_unread_count: number;
}

export const isUnread = (i: Pick<Inquiry, "read_at" | "merchant_unread_count" | "request_status">) =>
  i.request_status !== "archived" && (!i.read_at || i.merchant_unread_count > 0);

export type InquirySort = "newest" | "oldest" | "unread";

/** Search, filter and sort for the inbox. Archived requests show only when asked for. */
export const filterInquiries = <T extends Inquiry>(list: T[], f: { q?: string; status?: string; type?: string; sort?: InquirySort }): T[] => {
  const q = (f.q ?? "").trim().toLowerCase();
  const out = list.filter((i) => {
    if (f.status ? i.request_status !== f.status : i.request_status === "archived") return false;
    if (f.type && (i.request_type ?? "service") !== f.type) return false;
    if (!q) return true;
    return [i.title, i.customer_name, i.customer_email, i.customer_phone, i.problem_description]
      .some((v) => (v ?? "").toLowerCase().includes(q));
  });
  const time = (i: Inquiry) => new Date(i.created_at).getTime();
  return out.sort((a, b) => f.sort === "oldest" ? time(a) - time(b)
    : f.sort === "unread" ? (Number(isUnread(b)) - Number(isUnread(a))) || time(b) - time(a)
    : time(b) - time(a));
};

const invalidate = (qc: ReturnType<typeof useQueryClient>, merchantId?: string | null) => {
  void qc.invalidateQueries({ queryKey: ["orders", "jobs", merchantId] });
  void qc.invalidateQueries({ queryKey: ["orders", "inquiry-analytics", merchantId] });
};

export const useUpdateInquiry = (merchantId?: string | null) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...patch }: { id: string; request_status?: RequestStatus; internal_notes?: string | null; read_at?: string; merchant_unread_count?: number }) => {
      const { error } = await supabase.from("merchant_jobs").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => invalidate(qc, merchantId),
  });
};

/** Deletes one request, or every request from one email address. */
export const useDeleteInquiries = (merchantId?: string | null) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (target: { id: string } | { email: string }) => {
      if (!merchantId) throw new Error("Sign in first.");
      const q = supabase.from("merchant_jobs").delete().eq("merchant_id", merchantId);
      const { error } = await ("id" in target ? q.eq("id", target.id) : q.eq("customer_email", target.email));
      if (error) throw error;
    },
    onSuccess: () => invalidate(qc, merchantId),
  });
};

export interface InquiryMessage { id: string; sender: "customer" | "merchant"; body: string; created_at: string }

export const useInquiryMessages = (jobId?: string | null, enabled = true) =>
  useQuery({
    queryKey: ["orders", "inquiry-messages", jobId],
    enabled: !!jobId && enabled,
    refetchInterval: 15000,
    queryFn: async (): Promise<InquiryMessage[]> => {
      const { data, error } = await supabase.from("inquiry_messages")
        .select("id, sender, body, created_at").eq("job_id", jobId as string).order("created_at");
      if (error) throw error;
      return (data ?? []) as InquiryMessage[];
    },
  });

export const useReplyToInquiry = (jobId?: string | null, merchantId?: string | null) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => call<{ ok: true; emailed: boolean }>({ action: "reply", job_id: jobId, body }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["orders", "inquiry-messages", jobId] }); invalidate(qc, merchantId); },
  });
};

/* ------------------------------ visitor's link ----------------------------- */

export interface PublicInquiry {
  business_name: string; title: string; request_type: RequestType | null; request_status: RequestStatus;
  created_at: string; customer_name: string; messaging_enabled: boolean; messages: InquiryMessage[];
}

export const usePublicInquiry = (token?: string) =>
  useQuery({
    queryKey: ["orders", "public-inquiry", token],
    enabled: !!token,
    refetchInterval: (q) => ((q.state.data as PublicInquiry | null)?.messaging_enabled ? 10000 : false),
    queryFn: async (): Promise<PublicInquiry | null> => {
      const { data, error } = await supabase.rpc("get_inquiry_by_token", { _token: token as string });
      if (error) throw error;
      return (data as unknown as PublicInquiry) ?? null;
    },
  });

export const useCustomerReply = (token?: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => call<{ ok: true }>({ action: "customer_reply", token, body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orders", "public-inquiry", token] }),
  });
};

/** How a request's status reads to the person who sent it. */
export const CUSTOMER_STATUS_LABELS: Record<RequestStatus, string> = {
  new: "Received", in_progress: "In progress", awaiting_customer: "Waiting for your reply", quote_sent: "Quote sent",
  accepted: "Accepted", declined: "Declined", completed: "Completed", archived: "Closed",
};

/* --------------------------------- settings -------------------------------- */

export interface InquirySettings { inquiry_notify: boolean; inquiry_notify_email: string | null; inquiry_retention_months: number | null; contact_email: string }

export const useInquirySettings = (merchantId?: string | null) =>
  useQuery({
    queryKey: ["orders", "inquiry-settings", merchantId],
    enabled: !!merchantId,
    queryFn: async (): Promise<InquirySettings | null> => {
      const { data, error } = await supabase.from("merchants")
        .select("inquiry_notify, inquiry_notify_email, inquiry_retention_months, contact_email").eq("id", merchantId as string).maybeSingle();
      if (error) throw error;
      return data as InquirySettings | null;
    },
  });

export const useSaveInquirySettings = (merchantId?: string | null) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: Partial<Omit<InquirySettings, "contact_email">>) => {
      const { error } = await supabase.from("merchants").update(patch).eq("id", merchantId as string);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orders", "inquiry-settings", merchantId] }),
  });
};

/* -------------------------------- analytics -------------------------------- */

export interface InquiryStats {
  total: number; unread: number; opens: number; converted: number;
  by_status: Record<string, number>; by_type: Record<string, number>; by_item: { title: string; count: number }[];
}

/** Share of visitors who started the form and sent it; null until there is something to measure. */
export const completionRate = (s: Pick<InquiryStats, "total" | "opens">) =>
  s.opens > 0 ? Math.min(100, Math.round((s.total / s.opens) * 100)) : null;

export const useInquiryAnalytics = (merchantId?: string | null, days = 30) =>
  useQuery({
    queryKey: ["orders", "inquiry-analytics", merchantId, days],
    enabled: !!merchantId,
    queryFn: async (): Promise<InquiryStats> => {
      const { data, error } = await supabase.rpc("inquiry_analytics", { _merchant: merchantId as string, _days: days });
      if (error) throw error;
      return data as unknown as InquiryStats;
    },
  });
