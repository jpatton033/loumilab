import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import StickyCreateCta from "@/components/orders/home/StickyCreateCta";
import { COOKIE_BANNER_EVENT } from "@/components/tracking/ConsentAndTracking";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); document.documentElement.removeAttribute("data-cookie-banner"); });

describe("phone create action", () => {
  it("handles a jump past the opening while keeping cookie and keyboard suppression", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} });
    const { container } = render(<MemoryRouter><StickyCreateCta /></MemoryRouter>);
    const sentinel = container.querySelector('[aria-hidden="true"]')!;
    vi.spyOn(sentinel, "getBoundingClientRect").mockReturnValue({ bottom: -1 } as DOMRect);
    fireEvent.scroll(window);
    expect(screen.getByTestId("sticky-create")).toHaveAttribute("aria-hidden", "false");
    document.documentElement.setAttribute("data-cookie-banner", "");
    fireEvent(window, new Event(COOKIE_BANNER_EVENT));
    expect(screen.getByTestId("sticky-create")).toHaveAttribute("aria-hidden", "true");
    document.documentElement.removeAttribute("data-cookie-banner");
    fireEvent(window, new Event(COOKIE_BANNER_EVENT));
    expect(screen.getByTestId("sticky-create")).toHaveAttribute("aria-hidden", "false");
    const field = document.createElement("input"); container.append(field);
    fireEvent.focusIn(field);
    expect(screen.getByTestId("sticky-create")).toHaveAttribute("aria-hidden", "true");
    fireEvent.focusOut(field);
    expect(screen.getByTestId("sticky-create")).toHaveAttribute("aria-hidden", "false");
  });
});