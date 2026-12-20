import { describe, expect, it } from "vitest";
import { checkoutAllowed, requestTypeFor, resolveItemAction } from "./paymentsMode";
import { completionRate, defaultInquiryForm, filterInquiries, isUnread, normalizeInquiryForm, validateInquiry, type Inquiry } from "./inquiries";

describe("each item's button", () => {
  it("a site can mix checkout and quote requests", () => {
    const site = { siteDefault: null, paymentsActive: true, fallback: "contact" };
    expect(resolveItemAction({ ...site, itemAction: null }).action).toBe("cart");
    expect(resolveItemAction({ ...site, itemAction: "quote" })).toMatchObject({ action: "quote", label: "Request a quote" });
  });
  it("an item's own choice beats the site default", () => {
    expect(resolveItemAction({ itemAction: "display", siteDefault: "quote", paymentsActive: true }).action).toBe("display");
    expect(resolveItemAction({ itemAction: null, siteDefault: "inquire", paymentsActive: true }).action).toBe("inquire");
  });
  it("connecting Stripe does not turn an inquiry item into checkout", () => {
    const before = resolveItemAction({ itemAction: "quote", paymentsActive: false, fallback: "contact" });
    const after = resolveItemAction({ itemAction: "quote", paymentsActive: true, fallback: "contact" });
    expect(before.action).toBe("quote");
    expect(after.action).toBe("quote");
  });
  it("add to cart falls back to the owner's button when payments are unavailable", () => {
    const r = resolveItemAction({ itemAction: "cart", itemLabel: "Buy now", paymentsActive: false, fallback: "quote" });
    expect(r).toEqual({ action: "quote", label: "Request a quote", fellBack: true });
    expect(resolveItemAction({ itemAction: null, paymentsActive: false }).action).toBe("contact");
  });
  it("keeps a custom label and the function behind it", () => {
    expect(resolveItemAction({ itemAction: "quote", itemLabel: "Get a cake quote", paymentsActive: true })).toMatchObject({ action: "quote", label: "Get a cake quote" });
  });
  it("items with no setting behave as before", () => {
    expect(resolveItemAction({ paymentsActive: true }).action).toBe("cart");
    expect(resolveItemAction({ requestLed: true, paymentsActive: true }).action).toBe("service");
  });
  it("only cart items can be checked out, and only requests open a form", () => {
    expect(checkoutAllowed(null, null)).toBe(true);
    expect(checkoutAllowed("quote", null)).toBe(false);
    expect(checkoutAllowed(null, "inquire")).toBe(false);
    expect(checkoutAllowed("cart", "inquire")).toBe(true);
    expect(requestTypeFor("cart")).toBeNull();
    expect(requestTypeFor("display")).toBeNull();
    expect(requestTypeFor("service")).toBe("service");
  });
});

describe("the inquiry form", () => {
  const form = defaultInquiryForm("store");
  const ok = { name: "Ada Park", email: "Ada@Example.com", message: "Do you ship?" };
  it("requires name, email and message by default; phone, quantity and date are optional", () => {
    const empty = validateInquiry(form, {});
    expect(empty.ok).toBe(false);
    if (empty.ok === false) expect(Object.keys(empty.errors).sort()).toEqual(["email", "message", "name"]);
    const r = validateInquiry(form, ok);
    expect(r.ok && r.data).toMatchObject({ name: "Ada Park", email: "ada@example.com", phone: null, quantity: null, message: "Do you ship?" });
  });
  it("rejects a bad email, a bad quantity and a bad date", () => {
    const dated = defaultInquiryForm("business");
    expect(validateInquiry(form, { ...ok, email: "nope" }).ok).toBe(false);
    expect(validateInquiry(form, { ...ok, quantity: "0" }).ok).toBe(false);
    expect(validateInquiry(dated, { ...ok, preferred_date: "tomorrow" }).ok).toBe(false);
    const good = validateInquiry(dated, { ...ok, preferred_date: "2027-03-01" });
    expect(good.ok && good.data.preferred_date).toBe("2027-03-01");
  });
  it("name and email can never be hidden or made optional", () => {
    const f = normalizeInquiryForm({ fields: [{ key: "name", label: "Who", visible: false, required: false }, { key: "email", label: "Mail", visible: false }] }, "store");
    expect(f.fields.find((x) => x.key === "name")).toMatchObject({ label: "Who", visible: true, required: true });
    expect(f.fields.find((x) => x.key === "email")).toMatchObject({ visible: true, required: true });
  });
  it("supports custom fields of each type and stores their answers", () => {
    const f = normalizeInquiryForm({ fields: [
      { key: "name", label: "Name" }, { key: "email", label: "Email" },
      { key: "c_flavor", label: "Flavor", type: "select", options: ["Vanilla", "Lemon"], required: true },
      { key: "c_guests", label: "Guests", type: "number" },
      { key: "c_terms", label: "I agree", type: "checkbox", required: true },
      { key: "c_bad", label: "Nope", type: "file" }, { key: "weird key", label: "x", type: "text" },
    ], submitLabel: "Ask for a quote" }, "food");
    expect(f.fields.map((x) => x.key).slice(0, 5)).toEqual(["name", "email", "c_flavor", "c_guests", "c_terms"]);
    expect(f.fields.some((x) => x.key === "c_bad" || x.key === "weird key")).toBe(false);
    expect(f.submitLabel).toBe("Ask for a quote");
    expect(validateInquiry(f, { name: "A B", email: "a@b.co", c_flavor: "Chocolate", c_terms: true }).ok).toBe(false);
    expect(validateInquiry(f, { name: "A B", email: "a@b.co", c_flavor: "Lemon", c_terms: false }).ok).toBe(false);
    const r = validateInquiry(f, { name: "A B", email: "a@b.co", c_flavor: "Lemon", c_guests: "40", c_terms: true });
    expect(r.ok && r.data.responses).toEqual([
      { key: "c_flavor", label: "Flavor", type: "select", value: "Lemon" },
      { key: "c_guests", label: "Guests", type: "number", value: "40" },
      { key: "c_terms", label: "I agree", type: "checkbox", value: true },
    ]);
  });
  it("ignores answers to hidden fields and falls back to defaults for unusable settings", () => {
    const r = validateInquiry(form, { ...ok, preferred_date: "2027-01-01", address: "1 Main St" });
    expect(r.ok && [r.data.preferred_date, r.data.address]).toEqual([null, null]);
    expect(normalizeInquiryForm("garbage", "store")).toEqual(form);
  });
});

describe("the inbox", () => {
  const row = (o: Partial<Inquiry>): Inquiry => ({
    id: "1", merchant_id: "m", title: "Wedding cake", customer_name: "Ada", customer_email: "ada@example.com", customer_phone: null,
    service_address: null, problem_description: null, internal_notes: null, created_at: "2026-12-01T10:00:00Z", request_type: "quote",
    quantity: null, preferred_date: null, form_responses: [], request_status: "new", read_at: null, merchant_unread_count: 0, ...o,
  });
  const list = [
    row({ id: "a" }),
    row({ id: "b", title: "Catering", customer_name: "Ben", created_at: "2026-12-03T10:00:00Z", read_at: "2026-12-03T11:00:00Z", request_type: "service", request_status: "in_progress" }),
    row({ id: "c", created_at: "2026-12-02T10:00:00Z", request_status: "archived" }),
  ];
  it("hides archived requests unless asked, and searches, filters and sorts", () => {
    expect(filterInquiries(list, {}).map((i) => i.id)).toEqual(["b", "a"]);
    expect(filterInquiries(list, { status: "archived" }).map((i) => i.id)).toEqual(["c"]);
    expect(filterInquiries(list, { q: "ben" }).map((i) => i.id)).toEqual(["b"]);
    expect(filterInquiries(list, { type: "quote" }).map((i) => i.id)).toEqual(["a"]);
    expect(filterInquiries(list, { sort: "oldest" }).map((i) => i.id)).toEqual(["a", "b"]);
    expect(filterInquiries(list, { sort: "unread" }).map((i) => i.id)).toEqual(["a", "b"]);
  });
  it("counts a request as unread until opened, and again when the customer writes", () => {
    expect(isUnread(list[0])).toBe(true);
    expect(isUnread(list[1])).toBe(false);
    expect(isUnread({ ...list[1], merchant_unread_count: 1 })).toBe(true);
    expect(isUnread(list[2])).toBe(false);
  });
  it("reports form completion only once someone started the form", () => {
    expect(completionRate({ total: 0, opens: 0 })).toBeNull();
    expect(completionRate({ total: 3, opens: 12 })).toBe(25);
  });
});
