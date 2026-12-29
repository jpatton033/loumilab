import type { Design, Section } from "./schema";

export type ElementField = "heading" | "body" | "cta" | "cta2" | "eyebrow" | "tagline" | "headerCta" | "info" | "linkLabel" | "image" | "images" | "logo" | "background";
export interface ElementTarget { pageId: string | null; sectionId: string; field: ElementField; index?: number }

/** Undefined inherits legacy branding; null explicitly removes an image. */
export function resolveBrand(design: Design, legacy: { name: string; logoUrl?: string | null; monogram?: string }) {
  return { ...legacy, name: design.brand?.name ?? legacy.name,
    logoUrl: design.brand?.logo === undefined ? legacy.logoUrl : design.brand.logo,
    monogram: design.brand?.logo === null ? "" : legacy.monogram,
    logoSize: design.brand?.logoSize ?? (design.brand?.logo ? 40 : undefined), logoAlign: design.brand?.logoAlign };
}

export function editElement(design: Design, target: ElementTarget, value: string): Design {
  if (target.field === "logo") return { ...design, brand: { ...design.brand, logo: value || null } };
  const edit = (s: Section): Section => {
    if (s.id !== target.sectionId) return s;
    if (target.field === "images") {
      const images = [...(s.props.images ?? [])];
      if (target.index === undefined || target.index < 0 || target.index >= images.length) return s;
      images[target.index] = value;
      return { ...s, props: { ...s.props, images } };
    }
    if (target.field === "background") return s;
    return { ...s, props: { ...s.props, [target.field]: value } };
  };
  // Shared header/footer belong to Home even while editing an extra page.
  const home = design.sections.some((s) => s.id === target.sectionId);
  return home ? { ...design, sections: design.sections.map(edit) }
    : { ...design, pages: design.pages?.map((p) => p.id === target.pageId ? { ...p, sections: p.sections.map(edit) } : p) };
}

/** Serializes writes; an older save can never finish after a newer write. */
export function createSaveQueue<T>(write: (value: T) => Promise<void>) {
  let tail: Promise<void> = Promise.resolve();
  return (value: T) => {
    const job = tail.catch(() => undefined).then(() => write(value));
    tail = job;
    return job;
  };
}