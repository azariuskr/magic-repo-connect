import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate, useParams, useRouter } from "@tanstack/react-router";
import {
  FileText,
  FormInput,
  Globe2,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Sun,
  Newspaper,
  Package,
  PanelLeftClose,
  Plug,
  ShoppingBag,
  Sparkles,
  Workflow,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";

const siteLinks = [
  { label: "Pages", segment: "pages", icon: FileText, to: "/sites/$siteId/pages" },
  { label: "Navigation", segment: "menus", icon: Menu, to: "/sites/$siteId/menus" },
  { label: "Blog", segment: "blog", icon: Newspaper, to: "/sites/$siteId/blog" },
  { label: "Forms", segment: "forms", icon: FormInput, to: "/sites/$siteId/forms" },
  { label: "Products", segment: "products", icon: Package, to: "/sites/$siteId/products" },
  { label: "Orders", segment: "orders", icon: ShoppingBag, to: "/sites/$siteId/orders" },
  { label: "Workflows", segment: "workflows", icon: Workflow, to: "/sites/$siteId/workflows" },
  { label: "Integrations", segment: "integrations", icon: Plug, to: "/sites/$siteId/integrations" },
  { label: "AI assistant", segment: "ai", icon: Sparkles, to: "/sites/$siteId/ai" },
  { label: "Activity", segment: "audit", icon: History, to: "/sites/$siteId/audit" },
] as const;

export function BuilderShell({ userEmail, children }: { userEmail?: string; children: ReactNode }) {
  const location = useLocation();
  const params = useParams({ strict: false });
  const siteId = "siteId" in params && typeof params.siteId === "string" ? params.siteId : undefined;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dark, setDark] = useState(false);
  useEffect(() => {
    try { setDark(localStorage.getItem("builder-theme") === "dark"); } catch { /* Storage may be disabled. */ }
  }, []);
  function toggleTheme() {
    const next = !dark;
    setDark(next);
    try { localStorage.setItem("builder-theme", next ? "dark" : "light"); } catch { /* Keep the current session preference. */ }
  }
  const navigate = useNavigate();
  const router = useRouter();

  useEffect(() => setMobileOpen(false), [location.pathname]);

  const currentLink = siteLinks.find((link) => siteId && location.pathname.startsWith(`/sites/${siteId}/${link.segment}`));
  const pageName = location.pathname.startsWith("/dashboard") ? "Your sites" : currentLink?.label ?? "Edit page";

  const navigation = (
    <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3 py-4" aria-label="Builder navigation">
      <Link
        to="/dashboard"
        className={cn(
          "flex min-h-10 items-center gap-3 rounded-md px-3 text-sm font-medium text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
          location.pathname.startsWith("/dashboard") && "bg-sidebar-accent text-sidebar-foreground",
        )}
      >
        <LayoutDashboard className="size-4" strokeWidth={1.8} aria-hidden="true" />
        All sites
      </Link>

      {siteId ? (
        <div className="mt-5">
          <p className="mb-2 px-3 text-xs font-medium text-sidebar-foreground/55">Current site</p>
          <div className="space-y-0.5">
            {siteLinks.map(({ label, segment, icon: Icon, to }) => {
              const active = location.pathname.startsWith(`/sites/${siteId}/${segment}`);
              return (
                <Link
                  key={segment}
                  to={to}
                  params={{ siteId }}
                  className={cn(
                    "flex min-h-10 items-center gap-3 rounded-md px-3 text-sm text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                    active && "bg-sidebar-accent font-medium text-sidebar-foreground",
                  )}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon className="size-4" strokeWidth={1.8} aria-hidden="true" />
                  {label}
                </Link>
              );
            })}
          </div>
        </div>
      ) : null}
    </nav>
  );

  const account = (
    <div className="border-t border-sidebar-border p-3">
      <div className="mb-2 flex items-center gap-2.5 px-2 py-1.5">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
          {(userEmail?.[0] ?? "A").toUpperCase()}
        </span>
        <span className="min-w-0 flex-1 truncate text-xs text-sidebar-foreground/70">{userEmail}</span>
      </div>
      <Button
        variant="ghost"
        size="sm"
        className="w-full justify-start text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
        onClick={async () => {
          await authClient.signOut();
          await router.invalidate();
          navigate({ to: "/auth" });
        }}
      >
        <LogOut aria-hidden="true" />
        Sign out
      </Button>
    </div>
  );

  return (
    <div className={cn(dark && "dark", "min-h-screen bg-background text-foreground")}>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <div className="flex h-14 shrink-0 items-center border-b border-sidebar-border px-5">
          <Brand />
        </div>
        {navigation}
        {account}
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-foreground/25" onClick={() => setMobileOpen(false)} aria-label="Close navigation overlay" />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-sidebar-border bg-sidebar">
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-sidebar-border px-4">
              <Brand />
              <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)} aria-label="Close navigation">
                <PanelLeftClose />
              </Button>
            </div>
            {navigation}
            {account}
          </aside>
        </div>
      ) : null}

      <div className="min-w-0 lg:pl-60">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
              <Menu />
            </Button>
            <span className="truncate text-sm font-medium">{pageName}</span>
          </div>
          <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={dark ? "Switch to light theme" : "Switch to dark theme"} title={dark ? "Switch to light theme" : "Switch to dark theme"}>
            {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
          </Button>
          <Link to="/dashboard" className="hidden items-center gap-2 rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground sm:flex">
            <Globe2 className="size-3.5" aria-hidden="true" />
            My websites
          </Link>
          </div>
        </header>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
