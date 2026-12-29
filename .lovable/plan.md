# Shorter Sites page on phones

## Goal
Cut the Sites page on phones from about 28 screens of scrolling to about 11, keeping only what a visitor needs to decide and start. Tablet and desktop stay exactly as they are.

## What stays on phones (in this order)
1. Opening (unchanged — it belongs to the hero test)
2. Sample websites: "Build a website that works for your business." with Use this design / Preview website
3. "Start with what you need. Add more as you grow." — the five-step growth list only, as a compact list
4. "Your sales. Your business." — the 0% platform fee message, tightened to about half a screen
5. "How Loumilab Sites works." — the steps, with less spacing
6. Pricing — Free, Plus and Pro as compact cards (price, three key points, button), with Compare plans for the detail
7. Questions, answered.
8. Closing with Create your free website

## What is removed from the phone view
These stay on tablet and desktop, and each is still one tap away on its own page:
- "Different businesses. Different websites." (the four experiences) — overlaps with the sample websites above it
- "Make it yours." live customizer — heavy on a phone; still reachable through Explore designs
- The full business-tools catalogue and the two custom-solutions blocks — still on Pricing and Business Tools
- "Different businesses. Different needs. One foundation." examples
- The traditional vs. modular comparison
- "Built around your independence."

## Small adjustments that follow
- The quick-links row under the opening drops "Create" on phones, since that part is no longer shown there.
- Repeated Create your free website buttons are reduced to: after sample websites, after pricing, after questions, and the closing. The sticky phone button covers the rest.
- Section spacing on phones is reduced so each part fits closer to one screen.

## Rules kept
- Main button wording, the reassurance line and the sticky phone button behave as they do now.
- No industry leads the page; sample websites keep their balanced mix.
- No change to the opening, so the hero test stays valid. The test is still a draft; when you start it, this date is the start of the new period.

## Check when built
- Phone (393 wide): measure the new page length, confirm every remaining button and anchor link works, and that the sticky button still appears and steps aside correctly.
- Tablet and desktop: confirm the page is unchanged.

## Technical details
- All changes are in `src/pages/Orders.tsx` (plus phone-only classes in `HomePlans.tsx` for the compact cards); sections are hidden below the `md` breakpoint with `max-md:hidden`, matching the sticky button's phone breakpoint. Hidden lazy sections sit inside `MountWhenNear`, so they never load on phones.
- Nothing is deleted: text stays in the page for search engines, and FAQ structured data is untouched.
- `data-primary-cta` markers stay on the remaining main buttons so `StickyCreateCta` keeps working.
- No changes to tracking events, prices, plans, setup flow or the database.

## Optional ideas
- Later, compare sign-ups before and after this change in the Daily Brief's Sites funnel to decide whether any removed part should return.
