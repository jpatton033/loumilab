import type { Collector } from "../types.ts";
import { formatInt, metric } from "../util.ts";

type View = { created_at: string; path: string; referrer_source: string; session_id: string; device: string };
type Row = { label: string; value: string };
type SourceStat = { source: string; visits: number; bouncePct: number };

const DAY = 24 * 3600_000;
const pathname = (p: string) => p.split(/[?#]/)[0].replace(/\/$/, "") || "/";

function summarize(views: View[]) {
  const sessions = new Map<string, View[]>();
  for (const v of views) {
    const list = sessions.get(v.session_id) ?? [];
    list.push(v);
    sessions.set(v.session_id, list);
  }
  const count = (key: (v: View) => string, rows: View[]) => {
    const m = new Map<string, number>();
    for (const v of rows) m.set(key(v), (m.get(key(v)) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };
  const sessionLists = [...sessions.values()];
  const firsts = sessionLists.map((l) => l.sort((a, b) => a.created_at.localeCompare(b.created_at))[0]);
  const bounced = sessionLists.filter((l) => l.length === 1).length;
  const mobile = firsts.filter((v) => v.device === "mobile").length;
  const sawAny = (targets: string[]) => {
    const set = new Set(targets);
    return sessionLists.filter((l) => l.some((v) => set.has(pathname(v.path)))).length;
  };

  const sourceBuckets = new Map<string, { visits: number; bounced: number }>();
  for (const list of sessionLists) {
    const src = list[0]?.referrer_source ?? "direct";
    const cur = sourceBuckets.get(src) ?? { visits: 0, bounced: 0 };
    cur.visits += 1;
    if (list.length === 1) cur.bounced += 1;
    sourceBuckets.set(src, cur);
  }
  const sources: SourceStat[] = [...sourceBuckets.entries()]
    .map(([source, b]) => ({
      source,
      visits: b.visits,
      bouncePct: b.visits ? Math.round((b.bounced / b.visits) * 100) : 0,
    }))
    .sort((a, b) => b.visits - a.visits);

  const isDot = (p: string) => pathname(p) === "/the-dot" || /^\/the-dot\/issue\/[^/]+$/.test(pathname(p));
  const dotViews = views.filter((v) => isDot(v.path));
  const issueViews = dotViews.filter((v) => pathname(v.path).startsWith("/the-dot/issue/"));
  return {
    views: views.length,
    visits: sessions.size,
    mobilePct: sessions.size ? Math.round((mobile / sessions.size) * 100) : 0,
    bouncePct: sessions.size ? Math.round((bounced / sessions.size) * 100) : 0,
    pages: count((v) => pathname(v.path), views),
    sources,
    sites: sawAny(["/sites", "/orders"]),
    getStarted: sawAny(["/sites/get-started", "/orders/get-started"]),
    businessEmail: sawAny(["/services/business-email"]),
    businessEmailStart: sawAny(["/services/business-email/start"]),
    assessment: sawAny(["/studio/assessment"]),
    spaces: sawAny(["/spaces"]),
    dot: {
      views: dotViews.length,
      visits: new Set(dotViews.map((v) => v.session_id)).size,
      hub: dotViews.length - issueViews.length,
      issues: issueViews.length,
      topIssues: count((v) => pathname(v.path).slice("/the-dot/issue/".length), issueViews),
    },
  };
}

const top = (list: [string, number][], n = 3) => list.slice(0, n).map(([k, c]) => `${k} (${c})`).join(", ") || "—";
const topSources = (list: SourceStat[], n = 3) =>
  list.slice(0, n).map((s) => `${s.source} (${s.visits}, ${s.bouncePct}% single-page)`).join(", ") || "—";
const countInRange = (rows: { created_at: string }[], s: Date, e: Date) =>
  rows.filter((r) => { const t = new Date(r.created_at); return t >= s && t < e; }).length;

/** Website & Growth — first-party page views; deep 7-day trends on Mondays. */
export const websiteTrafficCollector: Collector = {
  key: "website",
  title: "Website & Growth",
  module: "website",
  async collect(ctx) {
    const { db, window, previous, settings, now } = ctx;
    const weekday = new Intl.DateTimeFormat("en-US", { timeZone: settings.timezone, weekday: "short" }).format(now);
    const deep = weekday === "Mon";
    const from = new Date(Math.min(previous.start.getTime(), deep ? window.end.getTime() - 14 * DAY : Infinity));

    const fromIso = from.toISOString();
    const endIso = window.end.toISOString();
    const [viewsRes, merchantsRes, emailRes, assessRes, spacesRes] = await Promise.all([
      db.from("site_page_views").select("created_at, path, referrer_source, session_id, device").gte("created_at", fromIso).lt("created_at", endIso).limit(50000),
      db.from("merchants").select("created_at").gte("created_at", fromIso).lt("created_at", endIso),
      db.from("email_setup_requests").select("created_at").gte("created_at", fromIso).lt("created_at", endIso),
      db.from("studio_assessments").select("created_at").gte("created_at", fromIso).lt("created_at", endIso),
      db.from("spaces_apps").select("created_at").gte("created_at", fromIso).lt("created_at", endIso),
    ]);
    if (viewsRes.error) throw viewsRes.error;
    const all = (viewsRes.data ?? []) as View[];
    const merchants = (merchantsRes?.data ?? []) as { created_at: string }[];
    const emailReqs = (emailRes?.data ?? []) as { created_at: string }[];
    const assessments = (assessRes?.data ?? []) as { created_at: string }[];
    const spacesApps = (spacesRes?.data ?? []) as { created_at: string }[];
    const inRange = (s: Date, e: Date) => all.filter((v) => { const t = new Date(v.created_at); return t >= s && t < e; });

    const cur = summarize(inRange(window.start, window.end));
    const prev = summarize(inRange(previous.start, previous.end));
    const curSignups = countInRange(merchants, window.start, window.end);
    const curEmailReqs = countInRange(emailReqs, window.start, window.end);
    const curAssessments = countInRange(assessments, window.start, window.end);
    const curSpacesApps = countInRange(spacesApps, window.start, window.end);

    const rows: Row[] = [
      { label: "Visits", value: formatInt(cur.visits) },
      { label: "Page views", value: formatInt(cur.views) },
      { label: "Mobile share", value: `${cur.mobilePct}%` },
      { label: "Single-page visits", value: `${cur.bouncePct}%` },
      { label: "Top pages", value: top(cur.pages) },
      { label: "Top sources", value: topSources(cur.sources) },
      { label: "Sites funnel", value: `${cur.sites} saw Sites → ${cur.getStarted} opened Get Started → ${curSignups} signed up` },
      { label: "Business Email funnel", value: `${cur.businessEmail} saw page → ${cur.businessEmailStart} opened Start → ${curEmailReqs} requested` },
      { label: "Studio Assessment funnel", value: `${cur.assessment} visited → ${curAssessments} submitted` },
      { label: "Spaces activity", value: `${cur.spaces} visited → ${curSpacesApps} new apps` },
    ];
    const dDelta = (a: number, b: number) => (b ? `${a >= b ? "+" : ""}${Math.round(((a - b) / b) * 100)}%` : a ? "new" : "0%");
    if (cur.dot.views === 0) {
      rows.push({ label: "The Dot. Newsletter", value: "No The Dot. Newsletter views in this period." });
    } else {
      rows.push(
        { label: "The Dot. Newsletter views", value: `${formatInt(cur.dot.views)} (${dDelta(cur.dot.views, prev.dot.views)} vs previous)` },
        { label: "The Dot. Newsletter visits", value: formatInt(cur.dot.visits) },
        { label: "The Dot. Newsletter hub vs issues", value: `${formatInt(cur.dot.hub)} hub · ${formatInt(cur.dot.issues)} issues` },
        { label: "The Dot. Newsletter top issues", value: top(cur.dot.topIssues) },
      );
    }

    if (deep) {
      const wEnd = window.end;
      const wStart = new Date(wEnd.getTime() - 7 * DAY);
      const w = summarize(inRange(wStart, wEnd));
      const pw = summarize(inRange(new Date(wEnd.getTime() - 14 * DAY), new Date(wEnd.getTime() - 7 * DAY)));
      const wSignups = countInRange(merchants, wStart, wEnd);
      const wEmailReqs = countInRange(emailReqs, wStart, wEnd);
      const wAssessments = countInRange(assessments, wStart, wEnd);
      const wSpacesApps = countInRange(spacesApps, wStart, wEnd);
      const delta = (a: number, b: number) => (b ? `${a >= b ? "+" : ""}${Math.round(((a - b) / b) * 100)}%` : "new");
      rows.push(
        { label: "Weekly deep dive — 7-day visits", value: `${formatInt(w.visits)} (${delta(w.visits, pw.visits)} vs prior week)` },
        { label: "7-day page views", value: `${formatInt(w.views)} (${delta(w.views, pw.views)})` },
        { label: "7-day single-page visits", value: `${w.bouncePct}% (prior ${pw.bouncePct}%)` },
        { label: "7-day top sources", value: topSources(w.sources, 5) },
        { label: "7-day top pages", value: top(w.pages, 5) },
        { label: "Sites funnel (7 days)", value: `${w.sites} visits saw Sites → ${w.getStarted} opened Get Started → ${wSignups} signed up` },
        { label: "Business Email funnel (7 days)", value: `${w.businessEmail} saw page → ${w.businessEmailStart} opened Start → ${wEmailReqs} requested` },
        { label: "Studio Assessment funnel (7 days)", value: `${w.assessment} visited → ${wAssessments} submitted` },
        { label: "Spaces activity (7 days)", value: `${w.spaces} visited → ${wSpacesApps} new apps` },
        { label: "7-day The Dot. Newsletter views", value: `${formatInt(w.dot.views)} (${delta(w.dot.views, pw.dot.views)} vs prior week)` },
        { label: "7-day The Dot. Newsletter visits", value: `${formatInt(w.dot.visits)} (${delta(w.dot.visits, pw.dot.visits)})` },
        { label: "7-day The Dot. Newsletter top issues", value: top(w.dot.topIssues, 5) },
      );
      if (w.sites >= 20 && w.getStarted / w.sites < 0.05) {
        ctx.actions.push({
          severity: "review",
          title: "Few Sites visitors start setup",
          detail: `${w.getStarted} of ${w.sites} visits that saw Sites opened Get Started this week.`,
          system: "Website — Traffic",
          detectedAt: wEnd.toISOString(),
          recommendedAction: "Review the Sites page call to action, especially on mobile.",
          linkPath: "/sites",
        });
      }
    }

    if (cur.visits > 0) ctx.changes.push({ direction: cur.visits >= prev.visits ? "up" : "down", text: `${cur.visits} website visits` });
    if (curSpacesApps > 0) ctx.changes.push({ direction: "up", text: `${curSpacesApps} new Spaces app${curSpacesApps === 1 ? "" : "s"} created` });

    return {
      key: "website",
      title: "Website & Growth",
      status: "live",
      metrics: [
        metric("Visits", formatInt(cur.visits), { current: cur.visits, previous: prev.visits }),
        metric("Page views", formatInt(cur.views), { current: cur.views, previous: prev.views }),
        metric("The Dot. Newsletter views", formatInt(cur.dot.views), { current: cur.dot.views, previous: prev.dot.views }),
      ],
      rows,
      emptyLine: cur.views === 0 ? "No website visits recorded in this period." : undefined,
      note: deep
        ? "Includes the weekly deep dive (sent Mondays). Anonymous first-party counts; admin pages and previews excluded."
        : "Anonymous first-party counts; the weekly deep dive arrives Mondays.",
    };
  },
};
