# The Dot. — Readable Subject Choices

## Goal
Make the subject choices under “What should we focus on?” easy to read and select, especially on phones, without redesigning The Dot.

## What the code shows
The choices appear after a successful subscription when a preferences token is returned. They currently use 12px text. Unselected buttons combine a pale secondary background with muted text; in the homepage’s forest signup section that muted text becomes light, without changing the pale button background. The shared signup also appears on article, resource and footer surfaces.

## Changes
1. Give subject buttons explicit, paired foreground/background colors rather than inheriting mismatched section colors. Use pearl with dark ink for unselected choices and a strong contrasting fill for selected choices, consistent with The Dot.’s palette.
2. Increase labels to approximately 14px, use semibold sans-serif text and comfortable line height, and provide at least 44px-high tap areas. Allow long labels to wrap without clipping or horizontal overflow.
3. Make selected choices unmistakable with a checkmark as well as color. Retain `aria-pressed` and add clear keyboard focus and hover states.
4. Improve the question label’s readability with normal sentence-case styling and less letter spacing. Keep the question and optional status unchanged.
5. Apply the fix through the shared signup so the same choices remain readable on both dark and light surfaces. Leave subscription, preference saving, email delivery, topic names and all other editorial styling unchanged.

## Verification
- Exercise the successful-subscription view with mocked responses; do not create a real subscriber or send an email.
- Check unselected, selected, hover and keyboard-focus states on the forest homepage and light article signup surfaces.
- Check phone, tablet and desktop widths, including long labels and touch-target sizes.
- Measure normal-text contrast against a minimum 4.5:1 ratio and confirm selecting/deselecting still sends the existing preference updates.
- Run relevant existing tests and check the latest build results.

## Technical scope
Limit edits to `src/components/thedot/TheDotSignup.tsx` and narrowly scoped subject-control rules in `src/index.css` as needed. Use the shared control’s own paired color tokens so other placements do not depend on `.dot-publication` being present. No changes to stored data, subscription services or production infrastructure.
