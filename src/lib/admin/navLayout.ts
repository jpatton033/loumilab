/**
 * Admin navigation layout: pure merge of the page registry with saved layouts.
 * Layouts only reference stable item ids; they never grant access — `canSee` decides that.
 */
export type NavRequirement = "admin" | "support";

export interface NavItemDef {
  id: string;
  title: string;
  url: string;
  group: string;
  requires?: NavRequirement;
  keywords?: string[];
}

export interface NavGroupDef {
  id: string;
  label: string;
  section?: string;
}

export interface LayoutGroup {
  id: string;
  label: string;
  section?: string;
  items: string[];
  collapsed?: boolean;
  custom?: boolean;
}

export interface NavLayout {
  v: 1;
  groups: LayoutGroup[];
  hidden: string[];
  favorites: string[];
}

export interface Viewer {
  isFullAdmin: boolean;
  isStaff: boolean;
}

export const canSee = (item: NavItemDef, viewer: Viewer) =>
  viewer.isFullAdmin || (item.requires === "support" && viewer.isStaff);

export const defaultLayout = (groups: NavGroupDef[], items: NavItemDef[]): NavLayout => ({
  v: 1,
  groups: groups.map((g) => ({
    id: g.id,
    label: g.label,
    section: g.section,
    items: items.filter((i) => i.group === g.id).map((i) => i.id),
  })),
  hidden: [],
  favorites: [],
});

const isLayout = (x: unknown): x is NavLayout =>
  !!x && typeof x === "object" && Array.isArray((x as NavLayout).groups);

/**
 * Resolve the layout a viewer sees: saved (personal, else org default, else registry default),
 * dropping unknown/unauthorized ids and appending new registry items to their default group.
 */
export const resolveLayout = (
  groups: NavGroupDef[],
  items: NavItemDef[],
  viewer: Viewer,
  saved?: unknown,
): NavLayout => {
  const base = defaultLayout(groups, items);
  const src = isLayout(saved) ? saved : base;
  const byId = new Map(items.map((i) => [i.id, i]));
  const allowed = (id: string) => {
    const it = byId.get(id);
    return !!it && canSee(it, viewer);
  };
  const seen = new Set<string>();
  const out: LayoutGroup[] = [];
  for (const g of src.groups) {
    if (!g || typeof g.id !== "string") continue;
    const def = groups.find((d) => d.id === g.id);
    if (!def && !g.custom) continue;
    const ids = (Array.isArray(g.items) ? g.items : []).filter((id) => {
      if (typeof id !== "string" || seen.has(id) || !byId.has(id)) return false;
      seen.add(id);
      return true;
    });
    out.push({
      id: g.id,
      label: (typeof g.label === "string" && g.label.trim()) || def?.label || "Group",
      section: def?.section,
      items: ids,
      collapsed: !!g.collapsed,
      custom: !def,
    });
  }
  // New pages (or groups missing from an old layout) slot into their default group.
  for (const item of items) {
    if (seen.has(item.id)) continue;
    let g = out.find((x) => x.id === item.group);
    if (!g) {
      const def = groups.find((d) => d.id === item.group)!;
      g = { id: def.id, label: def.label, section: def.section, items: [] };
      const at = groups.findIndex((d) => d.id === def.id);
      const after = out.findIndex((x) => groups.findIndex((d) => d.id === x.id) > at);
      out.splice(after === -1 ? out.length : after, 0, g);
    }
    g.items.push(item.id);
    seen.add(item.id);
  }
  const filtered = out
    .map((g) => ({ ...g, items: g.items.filter(allowed) }))
    .filter((g) => g.items.length > 0 || g.custom);
  return {
    v: 1,
    groups: filtered,
    hidden: (Array.isArray(src.hidden) ? src.hidden : []).filter((id) => typeof id === "string" && allowed(id)),
    favorites: (Array.isArray(src.favorites) ? src.favorites : []).filter(
      (id, i, a) => typeof id === "string" && allowed(id) && a.indexOf(id) === i,
    ),
  };
};

/** Case-insensitive search over title, group label and keywords; authorized items only. */
export const searchNav = <T extends NavItemDef>(
  items: T[],
  groups: NavGroupDef[],
  viewer: Viewer,
  query: string,
): T[] => {
  const q = query.trim().toLowerCase();
  const visible = items.filter((i) => canSee(i, viewer));
  if (!q) return visible;
  const score = (i: T) => {
    const g = groups.find((x) => x.id === i.group);
    const hay = [i.title, g?.label, g?.section, ...(i.keywords ?? [])].filter(Boolean).map((s) => s!.toLowerCase());
    if (i.title.toLowerCase().startsWith(q)) return 3;
    if (hay.some((h) => h.startsWith(q))) return 2;
    if (hay.some((h) => h.includes(q))) return 1;
    return 0;
  };
  return visible.map((i) => [i, score(i)] as const).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]).map(([i]) => i);
};

export const moveInArray = <T,>(arr: T[], from: number, to: number): T[] => {
  if (to < 0 || to >= arr.length || from === to) return arr;
  const next = arr.slice();
  const [x] = next.splice(from, 1);
  next.splice(to, 0, x);
  return next;
};
