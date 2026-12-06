import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, Loader2, Paperclip, X } from "lucide-react";
import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { CUSTOM_CATEGORIES, CUSTOM_CONTEXTS, customAnalyticsContext, resolveCustomContext, type CustomContext } from "@/data/customSolutions";
import { trackCustom } from "@/lib/tracking";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_FILES = 5;
const EMPTY = { contact_name: "", email: "", business_name: "", category: "", project_description: "", desired_outcome: "", existing_software: "", launch_timeframe: "", budget_range: "", additional_notes: "" };
type Form = typeof EMPTY;

const CustomRequest = () => {
  const [params] = useSearchParams();
  const key = resolveCustomContext(params.get("from"));
  const ctx: CustomContext | null = key ? CUSTOM_CONTEXTS[key] : null;
  const analytics = useMemo(() => (key ? customAnalyticsContext(key) : { source: "direct", product: "loumilab", module: "none", category: "none" }), [key]);
  const [form, setForm] = useState<Form>({ ...EMPTY, category: ctx?.category ?? "" });
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const email = data.session?.user.email;
      if (email) setForm((f) => (f.email ? f : { ...f, email }));
    });
  }, []);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    if (!started.current) { started.current = true; trackCustom("custom_inquiry_started", analytics); }
    setForm((f) => ({ ...f, [k]: e.target.value }));
  };

  const addFiles = (incoming: FileList | null) => {
    if (!incoming) return;
    const next = [...files];
    Array.from(incoming).forEach((file) => {
      if (next.length >= MAX_FILES) return;
      if (file.size > MAX_FILE_BYTES) { toast.error(`${file.name} is larger than 10 MB.`); return; }
      next.push(file);
    });
    setFiles(next);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!form.contact_name.trim() || !form.email.trim() || !form.category) { toast.error("Please add your name, email and the kind of project."); return; }
    if (!form.project_description.trim() || !form.desired_outcome.trim()) { toast.error("Tell us the problem or idea, and what you'd like to happen."); return; }
    setSubmitting(true);
    try {
      const attachment_paths: string[] = [];
      if (files.length > 0) {
        const { data: folder, error: slotError } = await (supabase.rpc as unknown as (fn: string) => Promise<{ data: string | null; error: Error | null }>)("create_custom_project_upload_slot");
        if (slotError || !folder) throw slotError ?? new Error("Could not prepare file upload.");
        for (const file of files) {
          const path = `${folder}/${file.name.replace(/[^\w.-]+/g, "_").slice(-80)}`;
          const { error } = await supabase.storage.from("custom-project-files").upload(path, file, { upsert: false });
          if (error) throw error;
          attachment_paths.push(path);
        }
      }
      const email = form.email.trim().toLowerCase();
      const leadId = crypto.randomUUID();
      const { error } = await supabase.from("custom_project_leads").insert({
        id: leadId,
        contact_name: form.contact_name.trim(),
        email,
        business_name: form.business_name.trim(),
        build_goal: form.category,
        category: form.category,
        project_description: form.project_description.trim(),
        desired_outcome: form.desired_outcome.trim(),
        existing_software: form.existing_software.trim() || null,
        launch_timeframe: form.launch_timeframe.trim() || null,
        budget_range: form.budget_range.trim() || null,
        additional_notes: form.additional_notes.trim() || null,
        source_page: ctx?.page ?? "/custom",
        source_product: ctx?.product ?? "loumilab",
        source_module: ctx?.module ?? null,
        request_kind: ctx?.kind ?? "custom_development",
        attachment_paths,
      });
      if (error) throw error;
      supabase.functions.invoke("send-custom-project-lead", { body: { leadId, email } }).catch(() => {});
      trackCustom("custom_inquiry_submitted", { ...analytics, category: form.category });
      setDone(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      toast.error(message.includes("Rate limit") ? message : "We couldn't send your request. Please try again.");
    } finally { setSubmitting(false); }
  };

  const seo = <SEOHead title="Custom Software & Solutions — Tell Us What You Need | Loumilab" description="Custom software, SaaS, websites, integrations, automation and practical AI from Loumilab. Describe the idea or problem — no specification needed, and no commitment." path="/custom" noindex={done} />;

  if (done) return (
    <Layout>{seo}
      <section className="section-padding pt-16"><div className="section-container max-w-xl text-center">
        <CheckCircle2 size={44} className="mx-auto text-foreground" aria-hidden />
        <h1 className="mt-6 font-hero text-4xl font-semibold tracking-tight">Request received.</h1>
        <p className="mt-4 leading-relaxed text-muted-foreground">Thanks. The Loumilab team reads every request and will reach out to talk it through. Nothing is charged and nothing starts without your approval.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Button asChild className="rounded-full"><Link to={ctx?.page && !ctx.page.includes("dashboard") && !ctx.page.includes("builder") ? ctx.page : "/"}>Back</Link></Button>
          <Button asChild variant="outline" className="rounded-full"><Link to="/services">Explore Studio</Link></Button>
        </div>
      </div></section>
    </Layout>
  );

  return (
    <Layout>{seo}
      <section className="section-padding pt-14 lg:pt-20"><div className="section-container max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Modular by design. Custom when needed.</p>
        <h1 className="mt-5 font-hero text-4xl font-semibold leading-tight tracking-tight lg:text-5xl">Tell us what you're trying to accomplish.</h1>
        <p className="mt-5 text-lg leading-relaxed text-muted-foreground">You don't need to have everything figured out. Start with the idea, the problem or the outcome you're looking for.</p>
        {ctx?.module && <p className="mt-4 text-sm text-muted-foreground">About: <span className="font-semibold text-foreground">{ctx.title}</span></p>}

        <form onSubmit={submit} className="mt-12 space-y-8">
          <div className="grid gap-5 sm:grid-cols-2">
            <F label="Your name" required value={form.contact_name} onChange={set("contact_name")} />
            <F label="Email" type="email" required value={form.email} onChange={set("email")} />
            <F label="Business or organization" hint="If you have one." value={form.business_name} onChange={set("business_name")} />
            <div>
              <Label htmlFor="category" className="text-sm">What kind of project? <span aria-hidden>*</span></Label>
              <select id="category" required value={form.category} onChange={set("category")} className="mt-2 flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                <option value="">Choose one</option>
                {CUSTOM_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <A label="The problem or idea" required placeholder="What's getting in the way, or what do you want to exist?" value={form.project_description} onChange={set("project_description")} />
          <A label="What would a good result look like?" required value={form.desired_outcome} onChange={set("desired_outcome")} />
          <details className="rounded-3xl border border-border p-5">
            <summary className="cursor-pointer text-sm font-semibold">Add more detail (optional)</summary>
            <div className="mt-5 space-y-5">
              <A label="Systems or software you use today" value={form.existing_software} onChange={set("existing_software")} />
              <div className="grid gap-5 sm:grid-cols-2">
                <F label="Timeline" placeholder="e.g. this spring" value={form.launch_timeframe} onChange={set("launch_timeframe")} />
                <F label="Rough budget" placeholder="e.g. not sure yet" value={form.budget_range} onChange={set("budget_range")} />
              </div>
              <A label="Anything else" value={form.additional_notes} onChange={set("additional_notes")} />
              <div>
                <Label className="text-sm">Files (up to 5, 10 MB each)</Label>
                <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-dashed border-border px-3 text-sm text-muted-foreground">
                  <Paperclip size={14} aria-hidden /> Attach files
                  <input type="file" multiple className="sr-only" onChange={(e) => addFiles(e.target.files)} />
                </label>
                {files.map((f, i) => (
                  <p key={f.name + i} className="mt-2 flex items-center justify-between text-sm">{f.name}
                    <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))}><X size={14} /></button></p>
                ))}
              </div>
            </div>
          </details>
          <p className="text-xs text-muted-foreground">Submitting doesn't create any financial commitment. Custom work is scoped and quoted separately, and only starts once you approve a proposal.</p>
          <Button type="submit" className="rounded-full" disabled={submitting}>{submitting && <Loader2 className="animate-spin" size={16} />} Send request</Button>
        </form>
      </div></section>
    </Layout>
  );
};

const F = ({ label, value, onChange, required, type = "text", placeholder, hint }: { label: string; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; required?: boolean; type?: string; placeholder?: string; hint?: string }) => (
  <div><Label className="text-sm">{label}{required && <span aria-hidden> *</span>}
    <Input className="mt-2" type={type} value={value} onChange={onChange} required={required} placeholder={placeholder} maxLength={300} /></Label>
    {hint && <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>}</div>
);
const A = ({ label, value, onChange, required, placeholder }: { label: string; value: string; onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void; required?: boolean; placeholder?: string }) => (
  <div><Label className="text-sm">{label}{required && <span aria-hidden> *</span>}
    <Textarea className="mt-2 min-h-28" value={value} onChange={onChange} required={required} placeholder={placeholder} maxLength={4000} /></Label></div>
);

export default CustomRequest;
