import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DesignGallery from "@/components/orders/home/DesignGallery";
import EditorialDesignCollection from "@/components/orders/home/EditorialDesignCollection";
import { readPendingDesign } from "@/lib/orders/builder/presets";
import { EDITORIAL_DESIGN_KEYS } from "@/data/orders/designs";
import { SHOWCASE } from "@/lib/orders/builder/presets";
import { SITE_THEMES, applySiteTheme } from "@/lib/orders/builder/themes";
vi.mock("@/lib/tracking", () => ({ trackCtaClick: vi.fn(), trackSites: vi.fn() }));
let inView: (entries: { isIntersecting: boolean }[]) => void;
beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("IntersectionObserver", class { constructor(callback: typeof inView) { inView = callback; } observe() {} disconnect() {} });
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const setup = (node: React.ReactNode) => render(<MemoryRouter><Routes><Route path="/" element={node} /><Route path="/sites/get-started" element={<p>Selected setup</p>} /></Routes></MemoryRouter>);
describe("design discovery", () => {
 it("preview and start always use the active slide", () => {
  setup(<DesignGallery />);
  const gallery = screen.getByRole("region", { name: "Explore website designs" });
  fireEvent.click(within(gallery).getByRole("button", { name: "FORM" }));
  expect(within(gallery).getByRole("link", { name: "Preview website" })).toHaveAttribute("href", "/sites/preview/form");
  fireEvent.click(within(gallery).getByRole("button", { name: "Use this design" }));
  expect(screen.getByText("Selected setup")).toBeInTheDocument();
  expect(readPendingDesign()?.brand?.name).toBe("FORM");
  expect(readPendingDesign()?.sections.some(s => s.type === "products")).toBe(false);
 });
 it("previous wraps and manual navigation pauses rotation", () => {
  setup(<DesignGallery />);
  fireEvent.click(screen.getByRole("button", { name: "Previous design" }));
  expect(screen.getByRole("link", { name: "Preview website" })).toHaveAttribute("href", "/sites/preview/gather");
  expect(screen.getByRole("button", { name: "Play design slideshow" })).toBeInTheDocument();
 });
 it.each(EDITORIAL_DESIGN_KEYS)("Themes collection starts the full %s design", key => {
  setup(<EditorialDesignCollection from="themes-editorial" />);
  const name = SHOWCASE.find(s => s.key === key)!.storeName;
  const article = screen.getByRole("heading", { name }).closest("article")!;
  fireEvent.click(within(article).getByRole("button", { name: "Use this design" }));
  expect(readPendingDesign()?.brand?.name).toBe(name);
 });
 it("auto-advances only when visible and stops for focus, pause and hidden tabs", () => {
  vi.useFakeTimers(); setup(<DesignGallery />);
  const preview = () => screen.getByRole("link", { name: "Preview website" });
  act(() => vi.advanceTimersByTime(6500));
  expect(preview()).toHaveAttribute("href", "/sites/preview/fashion");
  act(() => { inView([{ isIntersecting: true }]); });
  act(() => vi.advanceTimersByTime(6500));
  expect(preview()).toHaveAttribute("href", "/sites/preview/home");
  fireEvent.focus(screen.getByRole("button", { name: "Next design" }));
  act(() => vi.advanceTimersByTime(13000));
  expect(preview()).toHaveAttribute("href", "/sites/preview/home");
  fireEvent.blur(screen.getByRole("button", { name: "Next design" }));
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  fireEvent(document, new Event("visibilitychange"));
  act(() => vi.advanceTimersByTime(13000));
  expect(preview()).toHaveAttribute("href", "/sites/preview/home");
  hidden.mockReturnValue(false); fireEvent(document, new Event("visibilitychange"));
  fireEvent.click(screen.getByRole("button", { name: "Pause design slideshow" }));
  act(() => vi.advanceTimersByTime(13000));
  expect(preview()).toHaveAttribute("href", "/sites/preview/home");
 });
 it("applying each structural theme preserves the editorial content", () => {
  for (const key of EDITORIAL_DESIGN_KEYS) {
   const d = SHOWCASE.find(s => s.key === key)!.design();
   for (const th of SITE_THEMES) {
    const next = applySiteTheme(d, th.key);
    expect(next.sections.map(s => ({ ...s.props, layout: undefined }))).toEqual(d.sections.map(s => ({ ...s.props, layout: undefined })));
    expect(next.pages).toEqual(d.pages);
    expect(next.brand).toEqual(d.brand);
   }
  }
 });
});
