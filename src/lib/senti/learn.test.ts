import { describe, expect, it } from "vitest";
import { LABELS, MIN_PER_CLASS, guardSplits, metrics, predict, readiness, splitFor, train, features, propose, type Example } from "../../../supabase/functions/_shared/sentiLearn";

describe("senti-learn-0.1 rules", () => {
  it("refuses to train on validation or test examples", () => {
    expect(() => guardSplits([{ id: "x", a: "", b: "", label: "none", split: "test" }])).toThrow(/Held-out/);
    expect(() => guardSplits([{ id: "x", a: "", b: "", label: "none", split: "train" }])).not.toThrow();
  });
  it("is not ready to train until every label has 40 reviewed training pairs", () => {
    const mk = (n: number): Example[] => LABELS.flatMap((l) => Array.from({ length: n }, (_, i) => ({ id: `${l}${i}`, a: "", b: "", label: l, split: "train" as const })));
    const test = LABELS.map((l) => ({ id: `t${l}`, a: "", b: "", label: l, split: "test" as const }));
    expect(MIN_PER_CLASS).toBe(40);
    expect(readiness([...mk(39), ...test]).ready).toBe(false);
    expect(readiness([...mk(40), ...test]).ready).toBe(true);
  });
  it("computes metrics including the unsupported-link rate on negative pairs", () => {
    const m = metrics(["none", "none", "documented", "thematic"], ["none", "thematic", "documented", "thematic"]);
    expect(m.accuracy).toBe(0.75);
    expect(m.false_positive_rate).toBe(0.5);
    expect(m.per_label.documented.f1).toBe(1);
  });
  it("assigns stable splits", () => { expect(splitFor("abc")).toBe(splitFor("abc")); });
  it("actually learns a separable pattern", () => {
    const data = [
      ...Array.from({ length: 10 }, () => ({ x: features("Martin Luther King spoke in Memphis", "Martin Luther King in Memphis, according to the report"), y: "documented" as const })),
      ...Array.from({ length: 10 }, () => ({ x: features("rain fell on fields", "the stock market rose sharply"), y: "none" as const })),
    ];
    const w = train(data);
    expect(predict(w, data[0].x).label).toBe("documented");
    expect(predict(w, data[15].x).label).toBe("none");
  });
  it("proposes hypotheses only with shared names or events, and lists alternatives", () => {
    const p = propose([{ id: "1", title: "A", text: "Robert Kennedy spoke in Indianapolis" }, { id: "2", title: "B", text: "Robert Kennedy visited Indianapolis" }, { id: "3", title: "C", text: "weather report" }]);
    expect(p).toHaveLength(1);
    expect(p[0].alternatives.length).toBeGreaterThan(0);
  });
});
