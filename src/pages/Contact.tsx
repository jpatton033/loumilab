import heroContact from "@/assets/heroes/contact.jpg";
import { PageHero } from "@/components/brand/flow/Flow";
import { track } from "@/lib/tracking";
import { useState } from "react";
import { DotCheck } from "@/components/brand/dot";
import { z } from "zod";
import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import Reveal from "@/components/Reveal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Send, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const contactSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name must be less than 100 characters"),
  email: z.string().trim().email("Please enter a valid email").regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Please enter a valid email address").max(255, "Email must be less than 255 characters"),
  company: z.string().trim().max(200, "Company must be less than 200 characters").optional().or(z.literal("")),
  service: z.string().max(80).optional().or(z.literal("")),
  budget: z.string().max(80).optional().or(z.literal("")),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(2000, "Message must be less than 2000 characters"),
});

const SERVICES = ["Website development", "Custom software", "Workflow optimization", "AI & automation", "Cybersecurity", "Business email or domain", "Loumilab Sites", "Not sure yet"];
const BUDGETS = ["Under $2,500", "$2,500 – $10,000", "$10,000 – $25,000", "$25,000+", "Not sure yet"];
const selectCls = "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const Contact = () => {
  const { toast } = useToast();
  const [form, setForm] = useState({ name: "", email: "", company: "", service: "", budget: "", message: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const [honeypot, setHoneypot] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Honeypot check
    if (honeypot) return;

    // Rate limiting
    const lastSub = localStorage.getItem("last_contact_submission");
    if (lastSub && Date.now() - parseInt(lastSub) < 60000) {
      toast({ title: "Please wait", description: "You can submit again in a moment.", variant: "destructive" });
      return;
    }

    const result = contactSchema.safeParse(form);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.issues.forEach((err) => {
        if (err.path[0]) fieldErrors[err.path[0] as string] = err.message;
      });
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    setSubmitting(true);

    const submissionId = crypto.randomUUID();
    const { error } = await supabase
      .from("contact_submissions")
      .insert({
        id: submissionId,
        name: result.data.name,
        email: result.data.email,
        company: result.data.company || null,
        service: result.data.service || null,
        budget: result.data.budget || null,
        message: result.data.message,
      });

    if (error) {
      toast({ title: "Something went wrong", description: "Please try again or email us directly.", variant: "destructive" });
    } else {
      toast({ title: "Message sent!", description: "We'll get back to you within 24 hours." });
      setForm({ name: "", email: "", company: "", service: "", budget: "", message: "" });
      setSent(true);
      track("Lead", { content_name: "Contact inquiry" });
      localStorage.setItem("last_contact_submission", Date.now().toString());

      // Send email notifications (best-effort, don't block on failure)
      try {
        await supabase.functions.invoke("send-contact-email", {
          body: { id: submissionId, email: result.data.email },
        });
      } catch (emailError) {
        console.error("Email notification failed:", emailError);
      }
    }
    setSubmitting(false);
  };

  return (
    <Layout>
      <SEOHead
        title="Contact Loumilab | Start a Technology Project"
        description="Tell Loumilab about your website, software product, automation or cybersecurity project. Share your goals and timeline — we reply to every inquiry within 24 hours."
        breadcrumbs={[{ name: "Home", path: "/" }, { name: "Contact", path: "/contact" }]}
        path="/contact"
      />
      <PageHero image={heroContact} imageAlt="A person stepping through a sunlit doorway into a courtyard" eyebrow="Contact" title="Let's turn the idea into something real." lede="Tell us what you're building. We respond to every inquiry within 24 hours." links={[{ label: "Start a project", to: "#contact-form" }]} />
      <section id="contact-form" className="relative scroll-mt-24 overflow-hidden section-padding pt-16 lg:pt-20">
        <div className="section-container relative">
          <div className="grid lg:grid-cols-2 gap-16 lg:gap-24">
            <Reveal>
              <h2 className="font-hero text-4xl lg:text-5xl font-semibold leading-tight mb-6">
                Tell us about it.
              </h2>
              <p className="text-lg text-muted-foreground leading-relaxed mb-10">
                Tell us what you&apos;re building — a website, a product, an automation, or a security question.
                We respond to every inquiry within 24 hours.
              </p>
              <div className="space-y-4">
                <div className="flex items-center gap-3 text-muted-foreground">
                  <Mail size={18} className="text-accent" />
                  <a href="mailto:hello@loumilab.com" className="hover:text-accent transition-colors">hello@loumilab.com</a>
                </div>
              </div>
            </Reveal>


            <Reveal delay={90}>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Honeypot field - hidden from users, catches bots */}
              <input
                type="text"
                name="website"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                style={{ position: "absolute", left: "-9999px", opacity: 0 }}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
              />
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2 text-foreground/80">Name</label>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Your name"
                    required
                    className="bg-background"
                    maxLength={100}
                  />
                  {errors.name && <p className="text-sm text-destructive mt-1">{errors.name}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 text-foreground/80">Email</label>
                  <Input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@company.com"
                    required
                    className="bg-background"
                    maxLength={255}
                  />
                  {errors.email && <p className="text-sm text-destructive mt-1">{errors.email}</p>}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2 text-foreground/80">Company</label>
                <Input
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                  placeholder="Your company (optional)"
                  className="bg-background"
                  maxLength={200}
                />
                {errors.company && <p className="text-sm text-destructive mt-1">{errors.company}</p>}
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="c-service" className="block text-sm font-medium mb-2 text-foreground/80">What do you need?</label>
                  <select id="c-service" value={form.service} onChange={(e) => setForm({ ...form, service: e.target.value })} className={selectCls}>
                    <option value="">Choose a service (optional)</option>
                    {SERVICES.map((o) => <option key={o}>{o}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="c-budget" className="block text-sm font-medium mb-2 text-foreground/80">Budget</label>
                  <select id="c-budget" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} className={selectCls}>
                    <option value="">Choose a range (optional)</option>
                    {BUDGETS.map((o) => <option key={o}>{o}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2 text-foreground/80">Tell us about your project</label>
                <Textarea
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="What are you looking to build? Timeline and any other details..."
                  rows={6}
                  required
                  className="bg-background resize-none"
                  maxLength={2000}
                />
                {errors.message && <p className="text-sm text-destructive mt-1">{errors.message}</p>}
              </div>
              <Button size="lg" type="submit" className="w-full sm:w-auto" disabled={submitting}>
                {submitting ? "Sending..." : "Send Message"} <Send size={16} />
              </Button>
              {sent ? <DotCheck className="mt-5" label="Message sent — we'll reply within 24 hours." /> : null}
            </form>
            </Reveal>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default Contact;
