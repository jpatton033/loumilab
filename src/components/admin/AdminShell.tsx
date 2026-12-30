import { ReactNode, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import Wordmark from "@/components/brand/Wordmark";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { adminNavGroups, adminNavItems } from "@/components/admin/adminNav";
import AdminNavSearch from "@/components/admin/AdminNavSearch";
import CustomizeNavDialog from "@/components/admin/CustomizeNavDialog";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { defaultLayout, resolveLayout } from "@/lib/admin/navLayout";
import { useNavPrefs, useSaveNavPrefs } from "@/lib/admin/navPrefs";

const byId = new Map(adminNavItems.map((i) => [i.id, i]));
import { useQuery } from "@tanstack/react-query";
import { useAdminCounts } from "@/lib/admin/queries";
import { ChevronRight, ExternalLink, LogOut, RefreshCw, Search, Settings2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { installAdminMediaFallback } from "@/lib/kc/adminMediaFallback";

const COLLAPSE_KEY = "loumilab.admin.nav.collapsed";
const readCollapsed = (): Record<string, boolean> => {
  try { return JSON.parse(localStorage.getItem(COLLAPSE_KEY) || "{}"); } catch { return {}; }
};

const AdminSidebar = ({ email }: { email: string | null }) => {
  const { pathname } = useLocation();
  const { state, isMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;
  const { data: counts } = useAdminCounts();
  const navigate = useNavigate();
  // Support-only staff see just the support pages; full admins see everything.
  const { data: isFullAdmin = false } = useQuery({
    queryKey: ["admin", "is-full-admin"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return false;
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", u.user.id);
      return !!data?.some((r) => r.role === "admin");
    },
  });
  const viewer = useMemo(() => ({ isFullAdmin, isStaff: true }), [isFullAdmin]);
  const { data: prefs } = useNavPrefs();
  const save = useSaveNavPrefs();
  const layout = useMemo(
    () => resolveLayout(adminNavGroups, adminNavItems, viewer, prefs?.personal ?? prefs?.org),
    [viewer, prefs],
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [customizing, setCustomizing] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>(readCollapsed);

  const isActive = (url: string, match?: string[]) =>
    pathname === url || (match ?? []).some((m) => pathname.startsWith(m));
  const groupHasActive = (ids: string[]) =>
    ids.some((id) => { const it = byId.get(id); return !!it && isActive(it.url, it.match); });
  const isOpen = (g: { id: string; collapsed?: boolean; items: string[] }) =>
    groupHasActive(g.items) || (open[g.id] ?? !g.collapsed);
  const setGroupOpen = (id: string, v: boolean) =>
    setOpen((o) => { const n = { ...o, [id]: v }; localStorage.setItem(COLLAPSE_KEY, JSON.stringify(n)); return n; });

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate("/login", { replace: true });
  };

  const renderItem = (id: string) => {
    const item = byId.get(id);
    if (!item) return null;
    const badge = item.badge?.(counts);
    return (
      <SidebarMenuItem key={id}>
        <SidebarMenuButton asChild isActive={isActive(item.url, item.match)} tooltip={item.title}>
          <NavLink to={item.url} className="flex items-center gap-2">
            <item.icon className="h-4 w-4 shrink-0" />
            {!collapsed && <span className="flex-1 truncate">{item.title}</span>}
            {!collapsed && badge !== undefined && (
              <span className="rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-accent-foreground">{badge}</span>
            )}
          </NavLink>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  };

  let lastSection: string | undefined;

  return (
    <Sidebar collapsible="icon" className="border-r border-border">
      <SidebarHeader className="gap-3 px-3 py-4">
        <Link to="/admin/overview" className="flex items-center gap-2 overflow-hidden">
          <Wordmark size="sm" className={cn("[&_img]:invert [&_img]:hue-rotate-180", collapsed && "hidden")} />
          <span className={cn("font-display text-[10px] font-semibold uppercase tracking-[0.18em] text-sidebar-foreground/70", collapsed && "hidden")}>
            Admin
          </span>
          {collapsed && <span className="font-display text-lg font-bold">L</span>}
        </Link>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Search (Ctrl K)" onClick={() => setSearchOpen(true)} className="border border-sidebar-border text-sidebar-foreground/80">
              <Search className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="flex-1 text-left">Search pages</span>}
              {!collapsed && <kbd className="rounded border border-sidebar-border px-1 text-[10px]">⌘K</kbd>}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {layout.favorites.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel className="text-sidebar-foreground/60">Favorites</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>{layout.favorites.map(renderItem)}</SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
        {layout.groups.map((g) => {
          const ids = g.items.filter((id) => !layout.hidden.includes(id));
          if (!ids.length) return null;
          const showSection = g.section && g.section !== lastSection;
          lastSection = g.section;
          const expanded = collapsed || isOpen({ ...g, items: ids });
          return (
            <div key={g.id}>
              {showSection && !collapsed && (
                <p className="px-4 pb-0 pt-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-sidebar-foreground/50">{g.section}</p>
              )}
              <Collapsible open={expanded} onOpenChange={(v) => setGroupOpen(g.id, v)}>
                <SidebarGroup className="py-1">
                  {!collapsed && (
                    <SidebarGroupLabel asChild className="text-sidebar-foreground/65 hover:text-sidebar-foreground">
                      <CollapsibleTrigger className="flex w-full items-center">
                        <span className="flex-1 text-left">{g.label}</span>
                        <ChevronRight className={cn("h-3.5 w-3.5 transition-transform", expanded && "rotate-90")} />
                      </CollapsibleTrigger>
                    </SidebarGroupLabel>
                  )}
                  <CollapsibleContent>
                    <SidebarGroupContent>
                      <SidebarMenu>{ids.map(renderItem)}</SidebarMenu>
                    </SidebarGroupContent>
                  </CollapsibleContent>
                </SidebarGroup>
              </Collapsible>
            </div>
          );
        })}
      </SidebarContent>

      <SidebarFooter className="gap-2 border-t border-border px-3 py-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Customize navigation" onClick={() => setCustomizing(true)} className="text-sidebar-foreground/80">
              <Settings2 className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Customize navigation</span>}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        {!collapsed && (
          <>
            <p className="truncate text-xs text-sidebar-foreground/70">{email ?? "Signed in"}</p>
            <a href="/" className="inline-flex items-center gap-1.5 text-xs text-sidebar-foreground/70 transition-colors hover:text-sidebar-foreground">
              <ExternalLink className="h-3.5 w-3.5" /> View site
            </a>
          </>
        )}
        <Button variant="outline" size="sm" onClick={signOut} className="w-full justify-center border-sidebar-border bg-transparent text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
          <LogOut className="h-4 w-4" />
          {!collapsed && <span>Sign out</span>}
        </Button>
      </SidebarFooter>

      <AdminNavSearch open={searchOpen} onOpenChange={setSearchOpen} viewer={viewer} />
      <CustomizeNavDialog
        open={customizing}
        onOpenChange={setCustomizing}
        layout={layout}
        isSuper={!!prefs?.isSuper}
        saving={save.isPending}
        onSave={(l, scope) =>
          save.mutate({ layout: l, scope }, {
            onSuccess: () => { setCustomizing(false); toast.success(scope === "org" ? "Organization default saved" : "Navigation saved"); },
            onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save"),
          })
        }
        onRestore={(scope) =>
          save.mutate({ layout: scope === "org" ? defaultLayout(adminNavGroups, adminNavItems) : null, scope }, {
            onSuccess: () => { setCustomizing(false); toast.success("Default layout restored"); },
            onError: (e) => toast.error(e instanceof Error ? e.message : "Could not restore"),
          })
        }
      />
    </Sidebar>
  );
};

interface AdminShellProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}

const AdminShell = ({ title, description, actions, children }: AdminShellProps) => {
  // Lets signed-in admins see media that only drafts use; the public cannot.
  useEffect(() => installAdminMediaFallback(), []);
  const [email, setEmail] = useState<string | null>(null);
  const qc = useQueryClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null));
  }, []);

  const refresh = () => {
    qc.invalidateQueries();
  };

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-surface-subtle">
        <AdminSidebar email={email} />

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex flex-wrap items-center gap-3 border-b border-border bg-background/95 px-4 py-3 backdrop-blur lg:px-8">
            <SidebarTrigger />
            <div className="min-w-0 flex-1">
              <h1 className="truncate font-hero text-xl font-semibold tracking-tight lg:text-2xl">{title}</h1>
              {description && (
                <p className="truncate text-xs text-muted-foreground lg:text-sm">{description}</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              {actions}
              <Button variant="ghost" size="sm" onClick={refresh} aria-label="Refresh data">
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </header>

          <main className="flex-1 px-4 py-6 lg:px-8 lg:py-10">
            <div className="mx-auto max-w-6xl">{children}</div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default AdminShell;
