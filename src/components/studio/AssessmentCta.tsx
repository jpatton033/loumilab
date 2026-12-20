import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { assessmentLink } from "@/lib/studio/assessment";

/** Quiet invitation to the Studio Project Assessment. `service` preselects that service in the questionnaire. */
const AssessmentCta = ({ service, title = "Not sure where to begin?", body = "Answer a few questions about your business and what you want to accomplish. It takes about 3–5 minutes, with no commitment." }: { service?: string; title?: string; body?: string }) => {
  const to = assessmentLink("", service);
  return (
    <section className="section-container py-12 lg:py-16" aria-label="Project assessment">
      <div className="flex flex-col gap-6 rounded-3xl border border-border bg-card p-8 lg:flex-row lg:items-center lg:justify-between lg:p-12">
        <div className="max-w-2xl">
          <h2 className="font-hero text-2xl font-semibold tracking-tight lg:text-3xl">{title}</h2>
          <p className="mt-3 leading-relaxed text-muted-foreground">{body}</p>
        </div>
        <div className="flex shrink-0 flex-col items-start gap-4 sm:flex-row sm:items-center">
          <Button asChild size="lg" className="rounded-full"><Link to={to}>Start a Project Assessment <ArrowRight /></Link></Button>
          <Link to={to} className="text-sm font-semibold text-foreground underline underline-offset-4 hover:no-underline">Tell us about your project</Link>
        </div>
      </div>
    </section>
  );
};

export default AssessmentCta;
