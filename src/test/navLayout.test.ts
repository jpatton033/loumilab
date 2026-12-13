import { describe, it, expect } from "vitest";
import { resolveLayout, searchNav, defaultLayout, type NavItemDef, type NavGroupDef } from "@/lib/admin/navLayout";

const groups: NavGroupDef[] = [{ id: "a", label: "A" }, { id: "s", label: "Support" }];
const items: NavItemDef[] = [
  { id: "kc", title: "Knowledge Center", url: "/k", group: "a", keywords: ["article"] },
  { id: "m", title: "Merchants & Contacts", url: "/m", group: "a", keywords: ["merchant"] },
  { id: "hd", title: "Help Desk", url: "/h", group: "s", requires: "support" },
];
const admin = { isFullAdmin: true, isStaff: true };
const support = { isFullAdmin: false, isStaff: true };

describe("admin nav layout", () => {
  it("support staff only see support pages, even if a layout lists others", () => {
    const saved = { v: 1, groups: [{ id: "a", label: "A", items: ["kc", "m"] }], hidden: [], favorites: ["kc"] };
    const l = resolveLayout(groups, items, support, saved);
    expect(l.groups.flatMap((g) => g.items)).toEqual(["hd"]);
    expect(l.favorites).toEqual([]);
  });
  it("new registry pages appear in saved layouts without resetting order", () => {
    const saved = { v: 1, groups: [{ id: "a", label: "Mine", items: ["m"] }], hidden: ["m"], favorites: [] };
    const l = resolveLayout(groups, items, admin, saved);
    expect(l.groups[0]).toMatchObject({ label: "Mine", items: ["m", "kc"] });
    expect(l.groups.map((g) => g.id)).toEqual(["a", "s"]);
    expect(l.hidden).toEqual(["m"]);
  });
  it("retired ids are dropped quietly", () => {
    const saved = { v: 1, groups: [{ id: "a", label: "A", items: ["gone", "kc"] }], hidden: ["gone"], favorites: ["gone"] };
    const l = resolveLayout(groups, items, admin, saved);
    expect(l.groups[0].items).toEqual(["kc", "m"]);
    expect(l.favorites).toEqual([]);
  });
  it("custom groups survive, unknown default groups do not", () => {
    const saved = { v: 1, groups: [{ id: "x", label: "Daily", custom: true, items: ["kc"] }, { id: "zzz", label: "Z", items: [] }], hidden: [], favorites: [] };
    const l = resolveLayout(groups, items, admin, saved);
    expect(l.groups.map((g) => g.id)).toEqual(["x", "a", "s"]);
  });
  it("garbage input falls back to default", () => {
    expect(resolveLayout(groups, items, admin, "nope").groups.map((g) => g.items)).toEqual(defaultLayout(groups, items).groups.map((g) => g.items));
  });
  it("search finds by keyword and respects permissions", () => {
    expect(searchNav(items, groups, admin, "article").map((i) => i.id)).toEqual(["kc"]);
    expect(searchNav(items, groups, admin, "merchant").map((i) => i.id)).toEqual(["m"]);
    expect(searchNav(items, groups, support, "article")).toEqual([]);
  });
});
