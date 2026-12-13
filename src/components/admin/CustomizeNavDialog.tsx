import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, GripVertical, Plus, Star, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { adminNavItems } from "@/components/admin/adminNav";
import { moveInArray, type NavLayout } from "@/lib/admin/navLayout";
import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  layout: NavLayout;
  isSuper: boolean;
  saving: boolean;
  onSave: (layout: NavLayout, scope: "personal" | "org") => void;
  onRestore: (scope: "personal" | "org") => void;
}

const itemById = new Map(adminNavItems.map((i) => [i.id, i]));

/** Dedicated edit mode for the sidebar: reorder, move, hide, favorite, rename groups. Buttons work without dragging. */
const CustomizeNavDialog = ({ open, onOpenChange, layout, isSuper, saving, onSave, onRestore }: Props) => {
  const [draft, setDraft] = useState<NavLayout>(layout);
  const [scope, setScope] = useState<"personal" | "org">("personal");
  const [drag, setDrag] = useState<{ g: number; i?: number } | null>(null);

  useEffect(() => { if (open) setDraft(structuredClone(layout)); }, [open, layout]);

  const setGroups = (fn: (g: NavLayout["groups"]) => NavLayout["groups"]) => setDraft((d) => ({ ...d, groups: fn(d.groups) }));
  const toggle = (key: "hidden" | "favorites", id: string) =>
    setDraft((d) => ({ ...d, [key]: d[key].includes(id) ? d[key].filter((x) => x !== id) : [...d[key], id] }));
  const moveItem = (from: number, idx: number, to: number, toIdx?: number) =>
    setGroups((gs) => {
      const next = gs.map((g) => ({ ...g, items: g.items.slice() }));
      const [id] = next[from].items.splice(idx, 1);
      next[to].items.splice(toIdx ?? next[to].items.length, 0, id);
      return next;
    });
  const onDrop = (g: number, i?: number) => {
    if (!drag) return;
    if (drag.i === undefined) { if (i === undefined) setGroups((gs) => moveInArray(gs, drag.g, g)); }
    else moveItem(drag.g, drag.i, g, i);
    setDrag(null);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-hidden p-0">
        <DialogHeader className="border-b border-border px-6 py-4">
          <DialogTitle>Customize navigation</DialogTitle>
          <DialogDescription>
            Reorder, move, hide and pin pages. This only changes the menu — it never changes who can open a page.
          </DialogDescription>
          {isSuper && (
            <div className="flex items-center gap-2 pt-2">
              <Switch id="nav-scope" checked={scope === "org"} onCheckedChange={(c) => setScope(c ? "org" : "personal")} />
              <Label htmlFor="nav-scope" className="text-xs">Edit the organization default (recorded in the Audit Log)</Label>
            </div>
          )}
        </DialogHeader>

        <div className="max-h-[60vh] space-y-4 overflow-y-auto px-6 py-4">
          {draft.groups.map((g, gi) => (
            <section
              key={g.id}
              draggable
              onDragStart={(e) => { e.stopPropagation(); setDrag({ g: gi }); }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.stopPropagation(); onDrop(gi); }}
              className="rounded-2xl border border-border bg-card p-3"
            >
              <div className="mb-2 flex items-center gap-2">
                <GripVertical className="h-4 w-4 cursor-grab text-muted-foreground" aria-hidden />
                <Input
                  aria-label={`Group name ${g.label}`}
                  value={g.label}
                  onChange={(e) => setGroups((gs) => gs.map((x, k) => (k === gi ? { ...x, label: e.target.value } : x)))}
                  className="h-8 flex-1 text-sm font-semibold"
                />
                <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Switch
                    checked={!g.collapsed}
                    onCheckedChange={(c) => setGroups((gs) => gs.map((x, k) => (k === gi ? { ...x, collapsed: !c } : x)))}
                    aria-label={`Expand ${g.label} by default`}
                  />
                  Open
                </label>
                <Button size="icon" variant="ghost" className="h-8 w-8" aria-label={`Move ${g.label} up`} disabled={gi === 0} onClick={() => setGroups((gs) => moveInArray(gs, gi, gi - 1))}><ArrowUp className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" className="h-8 w-8" aria-label={`Move ${g.label} down`} disabled={gi === draft.groups.length - 1} onClick={() => setGroups((gs) => moveInArray(gs, gi, gi + 1))}><ArrowDown className="h-4 w-4" /></Button>
                {g.custom && g.items.length === 0 && (
                  <Button size="icon" variant="ghost" className="h-8 w-8" aria-label={`Delete ${g.label}`} onClick={() => setGroups((gs) => gs.filter((_, k) => k !== gi))}><Trash2 className="h-4 w-4" /></Button>
                )}
              </div>
              <ul className="space-y-1">
                {g.items.map((id, ii) => {
                  const it = itemById.get(id);
                  if (!it) return null;
                  const hidden = draft.hidden.includes(id);
                  const fav = draft.favorites.includes(id);
                  return (
                    <li
                      key={id}
                      draggable
                      onDragStart={(e) => { e.stopPropagation(); setDrag({ g: gi, i: ii }); }}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => { e.stopPropagation(); onDrop(gi, ii); }}
                      className={cn("flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-muted/60", hidden && "opacity-50")}
                    >
                      <GripVertical className="h-3.5 w-3.5 cursor-grab text-muted-foreground" aria-hidden />
                      <it.icon className="h-4 w-4 shrink-0" />
                      <span className="flex-1 truncate text-sm">{it.title}</span>
                      <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={fav ? `Unpin ${it.title}` : `Pin ${it.title} to Favorites`} onClick={() => toggle("favorites", id)}>
                        <Star className={cn("h-3.5 w-3.5", fav && "fill-current")} />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={hidden ? `Show ${it.title}` : `Hide ${it.title}`} onClick={() => toggle("hidden", id)}>
                        {hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={`Move ${it.title} up`} disabled={ii === 0} onClick={() => moveItem(gi, ii, gi, ii - 1)}><ArrowUp className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={`Move ${it.title} down`} disabled={ii === g.items.length - 1} onClick={() => moveItem(gi, ii, gi, ii + 1)}><ArrowDown className="h-3.5 w-3.5" /></Button>
                      <Select value={g.id} onValueChange={(to) => moveItem(gi, ii, draft.groups.findIndex((x) => x.id === to))}>
                        <SelectTrigger className="h-7 w-[120px] text-xs" aria-label={`Move ${it.title} to group`}><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {draft.groups.map((x) => <SelectItem key={x.id} value={x.id}>{x.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </li>
                  );
                })}
                {g.items.length === 0 && <li className="px-2 py-1 text-xs text-muted-foreground">Empty — drop or move pages here.</li>}
              </ul>
            </section>
          ))}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setGroups((gs) => [...gs, { id: `custom-${crypto.randomUUID().slice(0, 8)}`, label: "New group", items: [], custom: true }])}
          >
            <Plus className="h-4 w-4" /> New group
          </Button>
        </div>

        <DialogFooter className="gap-2 border-t border-border px-6 py-4 sm:justify-between">
          <Button variant="ghost" onClick={() => onRestore(scope)} disabled={saving}>Restore defaults</Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button onClick={() => onSave(draft, scope)} disabled={saving}>{saving ? "Saving…" : "Save changes"}</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CustomizeNavDialog;
