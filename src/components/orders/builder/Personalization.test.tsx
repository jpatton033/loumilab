import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SiteRenderer from "./SiteRenderer";
import StorefrontFavicon from "./StorefrontFavicon";
import { TEMPLATES } from "@/lib/orders/builder/templates";

describe("public versus editor personalization", () => {
  it("never exposes editing controls on public sites", () => {
    const { container } = render(<SiteRenderer design={TEMPLATES[0].build()} store={{ name: "Business" }} renderProducts={() => null} />);
    expect(container.querySelectorAll("[data-edit-field]")).toHaveLength(0);
    expect(screen.queryByRole("textbox", { name: "Edit heading text" })).not.toBeInTheDocument();
  });
  it("selects the exact element without following its button link", () => {
    const select = vi.fn(), d = TEMPLATES[0].build(), hero = d.sections.find(s => s.type === "hero")!;
    render(<SiteRenderer design={d} store={{ name: "Business" }} renderProducts={() => null} onSelect={() => undefined} onElementSelect={select} />);
    fireEvent.click(screen.getByRole("button", { name: "Edit cta" }));
    expect(select).toHaveBeenCalledWith({ sectionId: hero.id, field: "cta" });
  });
  it("restores the app favicon when leaving a customer site", () => {
    const original = document.createElement("link"); original.rel = "icon"; original.href = "/favicon.ico"; document.head.appendChild(original);
    const { unmount } = render(<StorefrontFavicon url="/customer-icon.png" />);
    expect(document.querySelector('link[rel="icon"]')?.getAttribute("href")).toBe("/customer-icon.png");
    unmount(); expect(document.querySelector('link[rel="icon"]')).toBe(original); original.remove();
  });
});