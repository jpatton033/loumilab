import { describe, it, expect } from "vitest";
import { parseDate, contextCandidates, parseTranscript, checkMedia, evaluateTemporal, SENTI003_RECORDS, type WorldEvent } from "../../../supabase/functions/_shared/sentiTime";

const ev = (o: Partial<WorldEvent>): WorldEvent => ({ id: "e", title: "Event", earliest: "1968-04-04", latest: "1968-04-04", scope: "national", categories: ["politics"], entities: [], verification: "approved", ...o });

describe("Senti dates", () => {
  it("keeps approximate and range wording without inventing exact days", () => {
    expect(parseDate("circa 1920")).toEqual({ earliest: "1918-01-01", latest: "1922-12-31", precision: "year", approximate: true });
    expect(parseDate("late 1960s")).toMatchObject({ earliest: "1967-01-01", latest: "1969-12-31", precision: "decade" });
    expect(parseDate("between 1935 and 1940")).toMatchObject({ earliest: "1935-01-01", latest: "1940-12-31", precision: "range" });
    expect(parseDate("April 1968")).toMatchObject({ earliest: "1968-04-01", latest: "1968-04-30", precision: "month" });
  });
  it("allows unknown dates", () => {
    expect(parseDate("")).toMatchObject({ precision: "unknown", earliest: null });
    expect(parseDate("unknown").precision).toBe("unknown");
    expect(parseDate("some time ago").precision).toBe("unknown");
  });
});

describe("Context Lens", () => {
  const src = { earliest: "1968-03-01", latest: "1968-03-31", text: "A poem about the city." };
  it("marks events after creation and never suggests a cause from time alone", () => {
    const c = contextCandidates(src, [ev({ id: "later", earliest: "1968-04-04" })]);
    expect(c[0].after_creation).toBe(true);
    expect(c[0].reasons).toEqual(["time_overlap"]);
    expect(c[0].suggested).toBe("temporal_overlap");
  });
  it("only uses approved events inside the window", () => {
    expect(contextCandidates(src, [ev({ verification: "draft" })])).toHaveLength(0);
    expect(contextCandidates(src, [ev({ earliest: "1990-01-01", latest: "1990-01-01" })], { windowYears: 5 })).toHaveLength(0);
  });
  it("returns nothing when the source date is unknown", () => {
    expect(contextCandidates({ earliest: null, latest: null, text: "x" }, [ev({})])).toHaveLength(0);
  });
});

describe("Media and transcripts", () => {
  it("reads SRT timestamps and speakers", () => {
    const s = parseTranscript("1\n00:00:01,500 --> 00:00:04,000\nHost: Welcome back.\n\n2\n00:01:00,000 --> 00:01:03,000\nThe march begins.");
    expect(s[0]).toEqual({ start_ms: 1500, end_ms: 4000, speaker: "Host", text: "Welcome back." });
    expect(s[1].start_ms).toBe(60000);
  });
  it("uses separate limits per media type", () => {
    expect(checkMedia("talk.mp4", 200 * 1024 * 1024)).toBeNull();
    expect(checkMedia("photo.jpg", 25 * 1024 * 1024)).not.toBeNull();
    expect(checkMedia("doc.pdf", 10)).not.toBeNull();
  });
  it("SENTI-003 records real metrics and leaves transcription not configured", () => {
    const rows = evaluateTemporal(SENTI003_RECORDS);
    expect(rows.find((r) => r.category === "temporal_dates" && r.baseline === "memory")!.value).toBe(1);
    expect(rows.find((r) => r.metric === "causal_labels")!.value).toBe(0);
    expect(rows.filter((r) => r.category === "transcription").every((r) => r.status === "not_configured")).toBe(true);
  });
});
