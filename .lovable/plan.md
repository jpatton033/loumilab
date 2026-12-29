# Sites visual editor — Phase 1

## Goal and scope

Make the existing customer website editor easier to personalize on phones, tablets and computers. Leave the public Sites marketing page and its recent phone-only changes unchanged.

Use structured editing, not unrestricted drag-and-drop. Preserve current websites, customer data, plan entitlements, checkout, inventory, payments and order management. Deliver Phase 1 first; do not implement speculative features from later phases.

## Confirmed starting point

- Site Studio already supports section selection and settings, image uploads, themes, colors, fonts, button styles, undo/redo, automatic draft saving, publishing and published-version restoration.
- Page editing and desktop/tablet/mobile preview choices already exist. Selection currently targets a whole section rather than an individual heading, photo or logo.
- The shared website renderer reads the business logo and name from storefront details. The design format does not yet hold a separate draft brand identity.
- Uploads currently return signed image links from the private merchant-media storage area. Live storage policies restrict listing and changes to the owning merchant, with staff read access. No public media-library table was found.
- Published designs are separate from drafts, and publishing checks ownership and validates the design on the server. Restoration currently makes the selected old version live immediately; preserve that behavior and clearly label it.

## Implementation order

### 1. Establish a backward-compatible personalization contract

- Add optional draft brand settings for website display name, logo selection/removal, bounded logo size and alignment, and favicon. These are website appearance changes, not changes to the account or legal business identity.
- Explicitly distinguish “use existing storefront logo” from “remove logo.” Missing settings in old designs continue using the current storefront name/logo and existing appearance.
- Add optional image descriptions and non-destructive framing settings for supported image elements. Keep existing image-link fields compatible with older designs.
- Update client and server validation together. Preserve selling-site requirements and existing valid designs; do not silently replace customer designs with a template.

### 2. Add reusable, isolated media management

- Introduce a merchant-scoped media catalogue in Lovable Cloud, reusing the private storage area and existing ownership model rather than creating a second upload system.
- Include asset name, storage path, type, dimensions, byte size, alternative text and an optional folder/category. Make names and metadata searchable, sortable and editable.
- Provide a reusable media picker with multi-file upload, drag-and-drop, previews, search, filtering and reuse for logos and section images. Keep catalog product editing in its existing workflow; index existing product images without changing product data.
- Discover existing files under the authorized merchant’s storage path and reconcile them with existing storefront, product and design references. Do not require re-uploading working images or rewrite existing links as a side effect.
- Keep the current 5 MB upload limit. Validate actual file content and dimensions on the server, not only browser-supplied file types. Optimize new raster uploads, preserve transparent logos and provide appropriately sized display variants. Do not accept unsanitized SVG content.
- Show storage usage against the existing plan allowance; add no new pricing or plan restrictions.
- Replacing an image creates a new immutable asset and updates the selected draft reference. Never overwrite an image that an existing live website or version uses.
- Before deletion, check references server-side across draft designs, published designs, retained versions, storefront branding and products. In-use assets cannot be permanently deleted; explain where they are used and let the owner choose another image for the current draft. Removing a photo from a section does not delete its file.
- Keep original files and library metadata private. Anonymous visitors receive only images deliberately referenced by a public website or public product, not library listings or unrelated account files. Do not make the storage area public or broaden existing access.

### 3. Add direct element selection and contextual editing

- In editing mode, let users select supported headings, text, button labels, photos, gallery photos, logos and section backgrounds directly from the website preview.
- Show a small element-specific toolbar: Edit text, Change image, Adjust image, Edit logo, or Background as appropriate. Do not show irrelevant controls or expose commerce actions as editable transactions.
- Allow plain-text inline editing with explicit commit/cancel behavior, validated length limits and safe paste handling. Keep the existing settings panel available for precise edits.
- Use selection/touch and keyboard access, not hover alone. On phones, open a compact editing sheet; on larger screens, use the contextual toolbar and side panel. Selecting an element must not navigate away, add to cart or submit a form.
- Group one completed edit into one undo step. Make undo shortcuts safe while a text field is active.
- Retain existing section controls and entitlements. Do not add unrestricted positioning, arbitrary HTML or code, or the later-phase section/page catalogue.

### 4. Centralize Brand & Appearance

- Combine current theme controls with website name, logo and favicon management in one Brand & Appearance area.
- Support upload, reuse, replacement and removal of the logo; preserve its original aspect ratio, bound its size and show the business name without empty space when no logo is selected.
- Provide image focus and non-destructive crop/framing for supported photos, with a preview of the result. Logo controls use contain-style fitting, not cropping.
- Reuse existing color, typography, button and corner settings. Add only the bounded global settings needed for Phase 1, with supported section overrides and a confirmed reset-to-default action.
- Reflect draft appearance consistently across the editor’s pages. Published brand settings and favicon come from the published design only; draft changes must not update live storefront fields.

### 5. Keep saving and publishing clear

- Route all personalization changes through the existing design draft and undo/redo history.
- Keep automatic saving and add a manual Save action with clear Saving, Draft saved, Unpublished changes and Published states.
- Ensure a delayed save cannot report a newer edit as saved or overwrite it with an older draft. Publishing waits for the exact current draft to save successfully before proceeding.
- Preserve version history and restoration; old versions without the new optional fields still render normally. Explain that restoring a published version makes it live.
- Keep device preview controls reachable on all devices and show editing controls only in edit mode. Public rendering contains no editing toolbars, selection handlers or editable text fields.

## Technical details

- Extend the existing modules in `src/pages/orders/WebsiteBuilder.tsx`, `src/components/orders/builder/`, `src/lib/orders/builder/` and `src/lib/orders/media.ts`; continue sharing `SiteRenderer` with public storefronts.
- Introduce a typed element-selection target containing page, section, field and optional gallery index. Use one edit-command path for inline edits and settings-panel edits.
- Add only the media catalogue/reference metadata and authorized operations required for Phase 1. Use merchant ownership checks, row-level policies and server-validated upload/deletion operations. Match existing permissions; do not introduce new staff or customer roles.
- Keep immutable published versions and existing publish/restore RPCs. Extend `validate_storefront_design` alongside the TypeScript contract, including optional branding, safe image references and bounded framing values.
- Scope favicon changes to customer storefronts and restore the normal app icon when leaving them. Do not alter Loumilab’s own page metadata or marketing branding.
- Record the personalization contract, media access rules and draft/publish separation in architecture guidance during implementation.

## Verification and acceptance

- Add focused tests for old-design compatibility, brand fallback versus explicit logo removal, input validation, image framing limits, reference-aware deletion, merchant isolation, undo grouping and save ordering.
- Exercise authenticated upload/reuse/rename, logo removal, text editing, refresh persistence, draft saving, publishing and restoration on phones, tablets and computers.
- Verify with two separate merchants that neither can list, select, modify or delete the other’s media; verify anonymous visitors cannot read library metadata or unrelated files.
- Verify a draft logo, text or image change leaves the live website unchanged until Publish. Confirm retained versions still have their images after replacement.
- Check existing selling and non-selling websites, older designs, navigation and representative cart/checkout behavior. Confirm editing controls never appear on public sites and there is no horizontal overflow.
- Run the relevant existing tests and check the latest build results. Any authenticated checks that cannot be exercised must be reported as unverified, not passed.

## Not included in Phase 1

New section types, expanded page/navigation management, redesigned commerce tools, advanced integrations, business modules, AI generation, new films and Loumilab Spaces integration remain later phases. Existing capabilities in these areas stay available and are not rebuilt.