import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command";
import { adminNavGroups, adminNavItems } from "@/components/admin/adminNav";
import { searchNav, type Viewer } from "@/lib/admin/navLayout";

/** Ctrl/Cmd+K admin page search. Lists only pages the viewer can open, hidden ones included. */
const AdminNavSearch = ({ open, onOpenChange, viewer }: { open: boolean; onOpenChange: (o: boolean) => void; viewer: Viewer }) => {
  const [q, setQ] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  const results = useMemo(() => searchNav(adminNavItems, adminNavGroups, viewer, q), [q, viewer]);
  const label = (g: string) => {
    const d = adminNavGroups.find((x) => x.id === g);
    return d?.section ? `${d.section} · ${d.label}` : d?.label ?? "";
  };

  return (
    <CommandDialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setQ(""); }}>
      <CommandInput placeholder="Search admin pages…" value={q} onValueChange={setQ} />
      <CommandList>
        <CommandEmpty>No matching pages.</CommandEmpty>
        <CommandGroup heading="Pages">
          {results.map((i) => (
            <CommandItem
              key={i.id}
              value={`${i.id} ${i.title} ${label(i.group)} ${(i.keywords ?? []).join(" ")}`}
              onSelect={() => { onOpenChange(false); setQ(""); navigate(i.url); }}
            >
              <i.icon className="mr-2 h-4 w-4" />
              <span className="flex-1">{i.title}</span>
              <span className="text-xs text-muted-foreground">{label(i.group)}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
};

export default AdminNavSearch;
