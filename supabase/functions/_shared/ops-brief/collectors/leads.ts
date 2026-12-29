import type { Collector, ListItem, Row } from "../types.ts";
import { formatInt, formatWhen, metric, threshold } from "../util.ts";

/**
 * Loumilab Opportunities — custom development requests and website inquiries.
 * Orders is meant to feed the studio's project pipeline, so this section is
 * treated as a first-class revenue signal, not an afterthought.
 */
export const leadsCollector: Collector = {
  key: "leads",
  title: "Leads & Opportunities",
  module: "consulting",
  async collect(ctx) {
    const { db, window, previous, settings, baselineStart } = ctx;

    const [{ data: leadRows }, { data: inquiryRows }, { data: assessmentRows }, { data: emailRows }] = await Promise.all([
      db
        .from("custom_project_leads")
        .select("id, business_name, contact_name, build_goal, budget_range, launch_timeframe, status, created_at")
        .gte("created_at", baselineStart.toISOString())
        .order("created_at", { ascending: false }),
      db
        .from("contact_submissions")
        .select("id, name, email, company, budget, status, created_at")
        .gte("created_at", baselineStart.toISOString())
        .order("created_at", { ascending: false }),
      db
        .from("studio_assessments")
        .select("id, reference, name, business, budget_range, timeline, status, created_at")
        .gte("created_at", baselineStart.toISOString())
        .order("created_at", { ascending: false }),
      db
        .from("email_setup_requests")
        .select("id, request_number, full_name, business_name, package, service_status, payment_status, created_at")
        .gte("created_at", baselineStart.toISOString())
        .order("created_at", { ascending: false }),
    ]);

    const leads = leadRows ?? [];
    const inquiries = inquiryRows ?? [];
    const assessments = assessmentRows ?? [];
    const emailRequests = emailRows ?? [];

    const within = <T extends { created_at: string }>(list: T[], from: Date, to: Date) =>
      list.filter((r) => new Date(r.created_at) >= from && new Date(r.created_at) < to);

    const newLeads = within(leads, window.start, window.end);
    const prevLeads = within(leads, previous.start, previous.end);
    const newInquiries = within(inquiries, window.start, window.end);
    const prevInquiries = within(inquiries, previous.start, previous.end);
    const newAssessments = within(assessments, window.start, window.end);
    const prevAssessments = within(assessments, previous.start, previous.end);
    const newEmailRequests = within(emailRequests, window.start, window.end);
    const prevEmailRequests = within(emailRequests, previous.start, previous.end);

    const totalNew = newLeads.length + newInquiries.length + newAssessments.length + newEmailRequests.length;
    const totalPrev = prevLeads.length + prevInquiries.length + prevAssessments.length + prevEmailRequests.length;

    const items: ListItem[] = [
      ...newLeads.map((l: {
        business_name: string;
        build_goal: string;
        budget_range: string | null;
        status: string;
        created_at: string;
      }) => ({
        title: l.business_name,
        meta: `Custom project · ${l.status}`,
        detail: [l.build_goal, l.budget_range ? `Budget: ${l.budget_range}` : null, formatWhen(l.created_at, settings.timezone)]
          .filter(Boolean)
          .join(" · "),
        linkPath: "/admin/custom-projects",
        linkLabel: "View lead",
      })),
      ...newInquiries.map((i: { name: string; company: string | null; budget: string | null; status: string; created_at: string }) => ({
        title: i.company ? `${i.name} — ${i.company}` : i.name,
        meta: `Website inquiry · ${i.status}`,
        detail: [i.budget ? `Budget: ${i.budget}` : null, formatWhen(i.created_at, settings.timezone)]
          .filter(Boolean)
          .join(" · "),
        linkPath: "/admin/inquiries",
        linkLabel: "View inquiry",
      })),
      ...newAssessments.map((a: {
        reference: string | null;
        name: string;
        business: string | null;
        budget_range: string | null;
        status: string;
        created_at: string;
      }) => ({
        title: a.business ? `${a.name} — ${a.business}` : a.name,
        meta: `Project assessment${a.reference ? ` · ${a.reference}` : ""} · ${a.status}`,
        detail: [a.budget_range ? `Budget: ${a.budget_range}` : null, formatWhen(a.created_at, settings.timezone)].filter(Boolean).join(" · "),
        linkPath: "/admin/studio/assessments",
        linkLabel: "View assessment",
      })),
      ...newEmailRequests.map((e: {
        request_number: string | null;
        full_name: string;
        business_name: string | null;
        package: string | null;
        payment_status: string | null;
        created_at: string;
      }) => ({
        title: e.business_name ? `${e.full_name} — ${e.business_name}` : e.full_name,
        meta: `Business Email${e.package ? ` · ${e.package}` : ""}${e.payment_status ? ` · ${e.payment_status}` : ""}`,
        detail: [e.request_number ? `#${e.request_number}` : null, formatWhen(e.created_at, settings.timezone)].filter(Boolean).join(" · "),
        linkPath: "/admin/email-setup",
        linkLabel: "View request",
      })),
    ];

    // Ageing pipeline is a real action item — an uncontacted lead is lost revenue.
    const leadHours = threshold(settings, "lead_uncontacted_hours", 48);
    const inquiryHours = threshold(settings, "inquiry_unread_hours", 48);
    const staleLeads = leads.filter(
      (l: { status: string; created_at: string }) =>
        l.status === "new" && ctx.now.getTime() - new Date(l.created_at).getTime() > leadHours * 3600_000,
    );
    const staleInquiries = inquiries.filter(
      (i: { status: string; created_at: string }) =>
        i.status === "new" && ctx.now.getTime() - new Date(i.created_at).getTime() > inquiryHours * 3600_000,
    );
    const staleAssessments = assessments.filter(
      (a: { status: string; created_at: string }) =>
        a.status === "new" && ctx.now.getTime() - new Date(a.created_at).getTime() > leadHours * 3600_000,
    );
    const staleEmailRequests = emailRequests.filter(
      (e: { service_status: string | null; created_at: string }) =>
        (e.service_status === "new" || e.service_status === "pending_review") && ctx.now.getTime() - new Date(e.created_at).getTime() > leadHours * 3600_000,
    );

    for (const l of staleLeads.slice(0, 5)) {
      ctx.actions.push({
        severity: "important",
        title: `Custom project lead uncontacted — ${l.business_name}`,
        detail: `Submitted ${formatWhen(l.created_at, settings.timezone)} and still marked new.`,
        system: "Loumilab Opportunities",
        detectedAt: l.created_at,
        recommendedAction: "Reach out and move the lead to Contacted or Discovery.",
        linkPath: "/admin/custom-projects",
      });
    }
    if (staleInquiries.length > 0) {
      ctx.actions.push({
        severity: "review",
        title: `${staleInquiries.length} website inquir${staleInquiries.length === 1 ? "y" : "ies"} unread for over ${inquiryHours}h`,
        system: "Website — Contact",
        detectedAt: staleInquiries[0].created_at,
        recommendedAction: "Reply or mark the inquiries as read so the pipeline stays accurate.",
        linkPath: "/admin/inquiries",
      });
    }
    if (staleAssessments.length > 0) {
      ctx.actions.push({
        severity: "important",
        title: `${staleAssessments.length} project assessment${staleAssessments.length === 1 ? "" : "s"} awaiting review for over ${leadHours}h`,
        system: "Loumilab Studio",
        detectedAt: staleAssessments[0].created_at,
        recommendedAction: "Review the assessment and send a response within the promised window.",
        linkPath: "/admin/studio/assessments",
      });
    }
    if (staleEmailRequests.length > 0) {
      ctx.actions.push({
        severity: "important",
        title: `${staleEmailRequests.length} Business Email request${staleEmailRequests.length === 1 ? "" : "s"} awaiting review for over ${leadHours}h`,
        system: "Business Email Setup",
        detectedAt: staleEmailRequests[0].created_at,
        recommendedAction: "Review the intake and confirm next steps with the customer.",
        linkPath: "/admin/email-setup",
      });
    }

    if (newLeads.length > 0) {
      ctx.changes.push({
        direction: "up",
        text: `${newLeads.length} new custom project request${newLeads.length === 1 ? "" : "s"}`,
      });
    }
    if (newInquiries.length > 0) {
      ctx.changes.push({
        direction: "up",
        text: `${newInquiries.length} new website inquir${newInquiries.length === 1 ? "y" : "ies"}`,
      });
    }
    if (newAssessments.length > 0) {
      ctx.changes.push({
        direction: "up",
        text: `${newAssessments.length} new Studio Project Assessment${newAssessments.length === 1 ? "" : "s"}`,
      });
    }
    if (newEmailRequests.length > 0) {
      ctx.changes.push({
        direction: "up",
        text: `${newEmailRequests.length} new Business Email request${newEmailRequests.length === 1 ? "" : "s"}`,
      });
    }

    const rows: Row[] = [
      { label: "New custom project requests", value: formatInt(newLeads.length) },
      { label: "New website inquiries", value: formatInt(newInquiries.length) },
      { label: "New project assessments", value: formatInt(newAssessments.length) },
      { label: "New Business Email requests", value: formatInt(newEmailRequests.length) },
      { label: "Open leads awaiting first contact", value: formatInt(staleLeads.length) },
      { label: "Unread inquiries", value: formatInt(staleInquiries.length) },
      { label: "Assessments awaiting review", value: formatInt(staleAssessments.length) },
      { label: "Business Email requests awaiting review", value: formatInt(staleEmailRequests.length) },
    ];

    return {
      key: "leads",
      title: "Leads & Opportunities",
      status: "live",
      metrics: [
        metric("Inbound requests", formatInt(totalNew), { current: totalNew, previous: totalPrev }),
        metric("Custom requests", formatInt(newLeads.length), {
          current: newLeads.length,
          previous: prevLeads.length,
        }),
        metric("Website inquiries", formatInt(newInquiries.length), {
          current: newInquiries.length,
          previous: prevInquiries.length,
        }),
      ],
      rows,
      items: items.slice(0, 10),
      emptyLine: items.length === 0 ? "No new leads, assessments or inquiries in this period." : undefined,
      linkPath: "/admin/custom-projects",
      linkLabel: "View pipeline",
    };
  },
};
