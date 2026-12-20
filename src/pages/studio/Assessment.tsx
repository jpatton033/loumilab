import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { trackStudio } from "@/lib/tracking";
import {
  BUDGETS, CHALLENGES, CONTACT_METHODS, GOALS, INDUSTRIES, ORG_SIZES, STEP_COUNT, TIMELINES,
  clearDraft, describeAssessment, discoveryQuestions, loadDraft, normalizeAssessment, saveDraft, submitAssessment, validateStep,
  type AssessmentInput, type DiscoveryAnswer, type Draft, type Errors,
} from "@/lib/studio/assessment";
import { Choice, ChoiceGroup, FieldError, Progress, TextAreaField, TextField, fieldClass } from "@/components/studio/assessment/parts";

const STEP_TITLES = ["", "About you.", "How can we help?", "Your current environment.", "Challenges and objectives.", "Timeline and investment.", "Final details and review."];
const SECTION_STEP: Record<string, number> = {
  Contact: 1, Business: 1, "Selected services": 2, "Current environment": 3, "Challenges and objectives": 4, "Timeline and investment": 5,
};
const toggle = (list: string[], key: string) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]);

const Assessment = () => {
  const { search } = useLocation();
  const [draft, setDraft] = useState<Draft>(() => loadDraft(search));
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [done, setDone] = useState<{ reference: string; responseTime: string | null } | null>(null);
  const [honeypot, setHoneypot] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const live = useRef({ started: draft.startedAt !== null, submitted: false, step: draft.step, furthest: draft.step - 1 });
  const { data, step } = draft;

  const set = useCallback(<K extends keyof AssessmentInput>(key: K, value: AssessmentInput[K]) => {
    setDraft((d) => ({ ...d, data: { ...d.data, [key]: value } }));
    setErrors((e) => (e[key as string] ? { ...e, [key as string]: undefined } : e));
  }, []);
  const setDiscovery = (id: string, patch: DiscoveryAnswer) =>
    setDraft((d) => ({ ...d, data: { ...d.data, discovery: { ...d.data.discovery, [id]: { ...d.data.discovery[id], ...patch } } } }));

  useEffect(() => { if (!done) saveDraft(draft); }, [draft, done]);
  useEffect(() => { live.current.step = step; }, [step]);

  useEffect(() => {
    trackStudio("studio_assessment_viewed", { entry: draft.attribution.service_param ?? "direct" });
    const abandoned = () => {
      const s = live.current;
      if (s.started && !s.submitted) { s.submitted = true; trackStudio("studio_assessment_abandoned", { step: s.step }); }
    };
    window.addEventListener("pagehide", abandoned);
    return () => { window.removeEventListener("pagehide", abandoned); abandoned(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const go = (next: number) => {
    setErrors({}); setSubmitError("");
    setDraft((d) => ({ ...d, step: next }));
  };

  // After each step change (and on the confirmation), move focus to the new heading and bring it into view.
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) { mounted.current = true; return; }
    heading.current?.focus({ preventScroll: true });
    document.getElementById("assessment-top")?.scrollIntoView({ block: "start", behavior: "auto" });
  }, [step, done]);

  const start = () => {
    live.current.started = true;
    setDraft((d) => ({ ...d, startedAt: d.startedAt ?? Date.now() }));
    trackStudio("studio_assessment_started", { entry: draft.attribution.service_param ?? "direct" });
    go(1);
  };

  const showErrors = (found: Errors) => {
    setErrors(found);
    requestAnimationFrame(() => (document.querySelector<HTMLElement>("[aria-invalid='true'], fieldset[aria-describedby]") ?? heading.current)?.focus());
  };

  /** Each step counts once, however often the visitor goes back and forth. */
  const completed = (n: number) => {
    if (n <= live.current.furthest) return;
    live.current.furthest = n;
    trackStudio("studio_assessment_step_completed", { step: n });
  };

  const next = () => {
    const found = validateStep(step, normalizeAssessment(data));
    if (Object.keys(found).length) return showErrors(found);
    completed(step);
    go(step + 1);
  };

  const submit = async () => {
    if (submitting) return;
    const clean = normalizeAssessment(data);
    const found = validateStep(6, clean);
    if (Object.keys(found).length) return showErrors(found);
    setSubmitting(true); setSubmitError("");
    const result = await submitAssessment(draft, honeypot);
    setSubmitting(false);
    if (!result.reference) {
      setSubmitError(result.error ?? "We couldn't send your assessment. Please try again.");
      if (result.fields) setErrors(result.fields);
      return;
    }
    live.current.submitted = true;
    completed(6);
    trackStudio("studio_assessment_submitted", { services: clean.goals.join(","), service_count: clean.goals.length, timeline: clean.timeline, budget: clean.budget || "not_given" });
    clearDraft();
    setDone({ reference: result.reference, responseTime: result.responseTime ?? null });
  };

  const questions = useMemo(() => discoveryQuestions(data.goals), [data.goals]);
  const review = useMemo(() => describeAssessment(normalizeAssessment(data)), [data]);

  const seo = <SEOHead title="Project Assessment | Loumilab Studio" description="Tell Loumilab about your business, your challenges and what you want to accomplish. A short assessment, about 3–5 minutes, with no commitment." path="/studio/assessment" noindex={!!done} />;

  return (
    <Layout>{seo}
      <div className="theme-inverse">
        <section id="assessment-top" className="section-container scroll-mt-24 pb-24 pt-14 lg:pb-32 lg:pt-24" aria-label="Project assessment">
          <div className="mx-auto max-w-2xl">
            {done ? (
              <div className="animate-fade-in py-10 text-center motion-reduce:animate-none">
                <h1 ref={heading} tabIndex={-1} className="font-hero text-4xl font-semibold leading-tight tracking-tight outline-none sm:text-5xl">Thank you for sharing your project.</h1>
                <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">We've received your assessment. Our team will review your information and follow up to discuss your goals, explore potential solutions, and determine the appropriate next steps.</p>
                {done.responseTime && <p className="mx-auto mt-4 max-w-xl leading-relaxed text-muted-foreground">{done.responseTime}</p>}
                <div className="mx-auto mt-10 inline-block rounded-2xl border border-border bg-card px-8 py-6">
                  <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Your reference number</p>
                  <p className="mt-2 font-hero text-2xl font-semibold tracking-wide" data-testid="assessment-reference">{done.reference}</p>
                </div>
                <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <Button asChild size="lg" className="rounded-full"><Link to="/">Return to Loumilab</Link></Button>
                  <Button asChild size="lg" variant="ghost" className="rounded-full border border-border hover:bg-foreground/10 hover:text-foreground"><Link to="/services">Explore Studio</Link></Button>
                </div>
              </div>
            ) : step === 0 ? (
              <div className="animate-in fade-in slide-in-from-bottom-2 duration-500 motion-reduce:animate-none">
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Loumilab Studio · Project Assessment</p>
                <h1 ref={heading} tabIndex={-1} className="mt-6 font-hero text-5xl font-semibold leading-[1.04] tracking-tight outline-none sm:text-6xl">Let's understand what you're building.</h1>
                <p className="mt-8 text-lg leading-relaxed text-muted-foreground">Whether you're improving an existing system, exploring new technology, or developing something entirely new, we'd like to understand your business, your challenges, and what you're looking to accomplish.</p>
                <p className="mt-5 text-lg leading-relaxed text-muted-foreground">Complete a brief assessment to help us identify potential solutions and determine how we can support your next step.</p>
                <ul className="mt-10 grid gap-3 border-y border-border py-6 text-sm text-foreground sm:grid-cols-3">
                  {["Approximately 3–5 minutes", "No commitment required", "No technical expertise necessary"].map((t) => (
                    <li key={t} className="flex items-center gap-3"><span aria-hidden className="h-1 w-1 shrink-0 rounded-full bg-foreground" />{t}</li>
                  ))}
                </ul>
                <Button size="lg" onClick={start} className="mt-10 h-12 rounded-full px-9 text-base">Get Started <ArrowRight className="ml-1" /></Button>
              </div>
            ) : (
              <form key={step} noValidate onSubmit={(e) => { e.preventDefault(); if (step === STEP_COUNT) submit(); else next(); }} className="animate-in fade-in slide-in-from-bottom-2 duration-500 motion-reduce:animate-none">
                <Progress step={step} total={STEP_COUNT} />
                <h1 ref={heading} tabIndex={-1} className="mt-10 font-hero text-4xl font-semibold leading-tight tracking-tight outline-none sm:text-5xl">{STEP_TITLES[step]}</h1>

                <div className="mt-10 space-y-9">
                  {step === 1 && (<>
                    <div className="grid gap-6 sm:grid-cols-2">
                      <TextField id="name" label="Full name" required autoComplete="name" maxLength={120} value={data.name} onChange={(v) => set("name", v)} error={errors.name} />
                      <TextField id="business" label="Business or organization" optional autoComplete="organization" value={data.business} onChange={(v) => set("business", v)} />
                      <TextField id="email" label="Email address" type="email" inputMode="email" required autoComplete="email" maxLength={254} value={data.email} onChange={(v) => set("email", v)} error={errors.email} hint="A work or personal address is fine." />
                      <TextField id="phone" label="Phone number" type="tel" inputMode="tel" optional autoComplete="tel" maxLength={30} value={data.phone} onChange={(v) => set("phone", v)} error={errors.phone} />
                      <TextField id="website" label="Website" optional autoComplete="url" inputMode="url" maxLength={200} placeholder="yourbusiness.com" value={data.website} onChange={(v) => set("website", v)} />
                      <div>
                        <Label htmlFor="industry" className="text-sm text-foreground">Industry<span className="ml-1.5 text-muted-foreground">(optional)</span></Label>
                        <Select value={data.industry || undefined} onValueChange={(v) => set("industry", v)}>
                          <SelectTrigger id="industry" className={cn("mt-2 h-12", fieldClass)}><SelectValue placeholder="Choose one" /></SelectTrigger>
                          <SelectContent>{INDUSTRIES.map((i) => <SelectItem key={i} value={i}>{i}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      {data.industry === "Other" && <TextField id="industry_other" label="Your industry" optional maxLength={80} value={data.industry_other} onChange={(v) => set("industry_other", v)} />}
                      <div>
                        <Label htmlFor="org_size" className="text-sm text-foreground">Organization size<span className="ml-1.5 text-muted-foreground">(optional)</span></Label>
                        <Select value={data.org_size || undefined} onValueChange={(v) => set("org_size", v)}>
                          <SelectTrigger id="org_size" className={cn("mt-2 h-12", fieldClass)}><SelectValue placeholder="Choose one" /></SelectTrigger>
                          <SelectContent>{ORG_SIZES.map((o) => <SelectItem key={o.key} value={o.key}>{o.label}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                    </div>
                  </>)}

                  {step === 2 && (<>
                    <div tabIndex={-1} className="outline-none" {...(errors.goals ? { "aria-invalid": true } : {})}>
                      <ChoiceGroup legend="What are you looking to accomplish?" hint="Choose everything that applies." error={errors.goals} errorId="goals-error">
                        {GOALS.map((g) => <Choice key={g.key} type="checkbox" name="goals" label={g.label} checked={data.goals.includes(g.key)} onChange={() => set("goals", toggle(data.goals, g.key))} />)}
                      </ChoiceGroup>
                    </div>
                    {data.goals.length > 0 && (
                      <TextAreaField id="goals_detail" optional rows={3} value={data.goals_detail} onChange={(v) => set("goals_detail", v)}
                        label={data.goals.some((g) => g === "other" || g === "not_sure") ? "Tell us a little more about what you have in mind." : "Anything you'd like to add about your selection?"} />
                    )}
                  </>)}

                  {step === 3 && (<>
                    <p className="-mt-3 leading-relaxed text-muted-foreground">A few questions based on what you selected. Answer what you can. Every question here is optional.</p>
                    {questions.map((q) => {
                      const a = data.discovery[q.id] ?? {};
                      return (
                        <div key={q.id} className="space-y-3">
                          {q.kind === "text" ? (
                            <TextAreaField id={q.id} label={q.label} placeholder={q.placeholder} rows={3} disabled={!!a.unsure} value={a.unsure ? "" : a.text ?? ""} onChange={(v) => setDiscovery(q.id, { text: v })} />
                          ) : (
                            <ChoiceGroup legend={q.label} columns="wrap">
                              {q.choices!.map((c) => (
                                <Choice key={c} compact disabled={!!a.unsure} type={q.kind === "single" ? "radio" : "checkbox"} name={q.id} label={c} checked={!a.unsure && !!a.choices?.includes(c)}
                                  onChange={() => setDiscovery(q.id, { choices: q.kind === "single" ? [c] : toggle(a.choices ?? [], c) })} />
                              ))}
                            </ChoiceGroup>
                          )}
                          <label className="inline-flex min-h-11 cursor-pointer items-center gap-3 text-sm text-muted-foreground">
                            <input type="checkbox" checked={!!a.unsure} onChange={(e) => setDiscovery(q.id, { unsure: e.target.checked })} className="h-4 w-4 rounded border-border bg-card accent-[hsl(var(--foreground))]" />
                            I'm not sure
                            <span className="sr-only">: {q.label}</span>
                          </label>
                        </div>
                      );
                    })}
                  </>)}

                  {step === 4 && (<>
                    <ChoiceGroup legend="What challenges are you currently experiencing?" hint="Choose everything that applies.">
                      {CHALLENGES.map((c) => <Choice key={c.key} type="checkbox" name="challenges" label={c.label} checked={data.challenges.includes(c.key)} onChange={() => set("challenges", toggle(data.challenges, c.key))} />)}
                    </ChoiceGroup>
                    {data.challenges.includes("other") && <TextField id="challenges_other" label="What other challenge are you facing?" optional value={data.challenges_other} onChange={(v) => set("challenges_other", v)} />}
                    <TextAreaField id="success" optional rows={5} label="What would a successful solution look like for your business?" value={data.success} onChange={(v) => set("success", v)} />
                    <TextAreaField id="constraints" optional rows={4} label="Are there any existing requirements or limitations we should be aware of?" value={data.constraints} onChange={(v) => set("constraints", v)}
                      hint="For example: existing software contracts, internal IT policies, accessibility requirements, data privacy, regulatory obligations, or infrastructure limitations. Please don't share passwords, credentials, confidential records, financial account details, or sensitive customer data." />
                  </>)}

                  {step === 5 && (<>
                    <div tabIndex={-1} className="outline-none" {...(errors.timeline ? { "aria-invalid": true } : {})}>
                      <ChoiceGroup legend="When would you ideally like to get started?" error={errors.timeline} errorId="timeline-error">
                        {TIMELINES.map((t) => <Choice key={t.key} type="radio" name="timeline" label={t.label} checked={data.timeline === t.key} onChange={() => set("timeline", t.key)} />)}
                      </ChoiceGroup>
                    </div>
                    <ChoiceGroup legend={<>Do you have an estimated project budget?<span className="ml-1.5 text-sm font-normal text-muted-foreground">(optional)</span></>}
                      hint="An estimated budget helps us recommend an approach that aligns with your priorities and available resources.">
                      {BUDGETS.map((b) => <Choice key={b.key} type="checkbox" name="budget" label={b.label} checked={data.budget === b.key} onChange={() => set("budget", data.budget === b.key ? "" : b.key)} />)}
                    </ChoiceGroup>
                  </>)}

                  {step === 6 && (<>
                    <TextAreaField id="notes" optional rows={4} label="Is there anything else you'd like us to know?" value={data.notes} onChange={(v) => set("notes", v)} />
                    <ChoiceGroup legend="Preferred contact method" columns="wrap">
                      {CONTACT_METHODS.map((m) => <Choice key={m.key} compact type="radio" name="contact_method" label={m.label} checked={data.contact_method === m.key} onChange={() => set("contact_method", m.key)} />)}
                    </ChoiceGroup>
                    {data.contact_method === "phone" && <TextField id="phone" label="Phone number" type="tel" inputMode="tel" required autoComplete="tel" maxLength={30} value={data.phone} onChange={(v) => set("phone", v)} error={errors.phone} />}

                    <div>
                      <h2 className="text-base font-medium text-foreground">Review your answers</h2>
                      <div className="mt-4 divide-y divide-border rounded-2xl border border-border bg-card">
                        {review.map((s) => (
                          <div key={s.title} className="px-5 py-5">
                            <div className="flex items-center justify-between gap-4">
                              <h3 className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">{s.title}</h3>
                              {SECTION_STEP[s.title] && <button type="button" onClick={() => go(SECTION_STEP[s.title])} className="-my-2 min-h-11 rounded px-2 text-sm font-medium text-foreground underline underline-offset-4 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/70">Edit<span className="sr-only"> {s.title}</span></button>}
                            </div>
                            <dl className="mt-3 space-y-3">
                              {s.lines.map((l) => (
                                <div key={l.label} className="grid gap-1 sm:grid-cols-[11rem_1fr] sm:gap-4">
                                  <dt className="text-sm text-muted-foreground">{l.label}</dt>
                                  <dd className="whitespace-pre-wrap break-words text-sm text-foreground">{l.value}</dd>
                                </div>
                              ))}
                            </dl>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-4">
                      <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-foreground">
                        <input id="privacy_ack" type="checkbox" checked={data.privacy_ack} onChange={(e) => set("privacy_ack", e.target.checked)} aria-invalid={!!errors.privacy_ack} aria-describedby={errors.privacy_ack ? "privacy_ack-error" : undefined}
                          className="mt-0.5 h-5 w-5 shrink-0 rounded border-border accent-[hsl(var(--foreground))]" />
                        <span>I have read the <Link to="/orders/privacy" target="_blank" rel="noopener" className="underline underline-offset-4 hover:no-underline">Privacy Policy</Link> and authorize Loumilab to contact me regarding this inquiry.<span className="text-muted-foreground"> (required)</span></span>
                      </label>
                      <FieldError id="privacy_ack-error" message={errors.privacy_ack} />
                      <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-muted-foreground">
                        <input type="checkbox" checked={data.marketing_consent} onChange={(e) => set("marketing_consent", e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 rounded border-border accent-[hsl(var(--foreground))]" />
                        <span>I'd also like occasional updates from Loumilab. Optional, and you can change your mind at any time.</span>
                      </label>
                    </div>
                    {/* Hidden from people; bots that fill it are ignored. */}
                    <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                      <label>Company URL<input tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} /></label>
                    </div>
                  </>)}
                </div>

                {submitError && <p role="alert" className="mt-8 rounded-2xl border border-border bg-card px-5 py-4 text-sm leading-relaxed text-foreground">{submitError}</p>}

                <div className="mt-12 flex flex-col-reverse gap-3 border-t border-border pt-8 sm:flex-row sm:items-center sm:justify-between">
                  <Button type="button" variant="ghost" onClick={() => go(step - 1)} disabled={submitting} className="h-12 rounded-full px-6 text-base text-muted-foreground hover:bg-foreground/10 hover:text-foreground"><ArrowLeft /> Back</Button>
                  <Button type="submit" size="lg" disabled={submitting} className="h-12 rounded-full px-9 text-base">
                    {step === STEP_COUNT ? (submitting ? <><Loader2 className="animate-spin" /> Sending</> : "Submit Assessment") : <>Continue <ArrowRight /></>}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </section>
      </div>
    </Layout>
  );
};

export default Assessment;
