import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { memo, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  CircleAlert,
  ExternalLink,
  GripVertical,
  Menu,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { getSite } from "@/lib/sites.functions";
import { listPages } from "@/lib/pages.functions";
import {
  createMenu,
  deleteMenu,
  listMenus,
  replaceMenuItems,
  setMenuPublished,
  setMenuSlot,
} from "@/lib/menus.functions";
import { PRESETS, themeToVars, type SiteTheme } from "@/lib/theme";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";

export const Route = createFileRoute("/_authenticated/sites/$siteId/menus/")({
  head: () => ({
    meta: [
      { title: "Navigation menus — Sitebuilder" },
      {
        name: "description",
        content: "Arrange header and footer links and preview your website navigation.",
      },
      { property: "og:title", content: "Navigation menus in Sitebuilder" },
      {
        property: "og:description",
        content: "Build, reorder, publish, and preview your website menus.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MenusPage,
});

type DraftItem = {
  label: string;
  type: "page" | "url" | "anchor";
  pageId: string | null;
  url: string | null;
  anchor: string | null;
  openInNewTab: boolean;
};

type MenuRecord = {
  id: string;
  key: string;
  label: string;
  isPublished: boolean;
  items: Array<{
    id: string;
    label: string;
    type: string;
    pageId: string | null;
    url: string | null;
    anchor: string | null;
    openInNewTab: boolean;
  }>;
};

function MenusPage() {
  const { siteId } = Route.useParams();
  const qc = useQueryClient();
  const getSiteFn = useServerFn(getSite);
  const listMenusFn = useServerFn(listMenus);
  const listPagesFn = useServerFn(listPages);
  const createMenuFn = useServerFn(createMenu);
  const deleteMenuFn = useServerFn(deleteMenu);
  const replaceFn = useServerFn(replaceMenuItems);
  const setMenuSlotFn = useServerFn(setMenuSlot);
  const setPublishedFn = useServerFn(setMenuPublished);

  const siteQuery = useQuery({
    queryKey: ["site", siteId],
    queryFn: () => getSiteFn({ data: { id: siteId } }),
  });
  const menusQuery = useQuery({
    queryKey: ["menus", siteId],
    queryFn: () => listMenusFn({ data: { siteId } }),
  });
  const pagesQuery = useQuery({
    queryKey: ["pages", siteId],
    queryFn: () => listPagesFn({ data: { siteId } }),
  });
  const invalidateMenus = useCallback(
    () => qc.invalidateQueries({ queryKey: ["menus", siteId] }),
    [qc, siteId],
  );

  const createMut = useMutation({
    mutationFn: (input: { key: string; label: string }) =>
      createMenuFn({ data: { siteId, ...input } }),
    onSuccess: invalidateMenus,
  });
  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteMenuFn({ data: { id } }),
    onSuccess: invalidateMenus,
  });

  const [newOpen, setNewOpen] = useState(false);
  const [newKey, setNewKey] = useState("primary");
  const [newLabel, setNewLabel] = useState("Primary navigation");
  const [drafts, setDrafts] = useState<Record<string, DraftItem[]>>({});
  const itemsChangeHandlers = useMemo(() => new Map<string, (items: DraftItem[]) => void>(), []);
  const getItemsChangeHandler = useCallback(
    (menuId: string) => {
      let handler = itemsChangeHandlers.get(menuId);
      if (!handler) {
        handler = (items: DraftItem[]) => setDrafts((current) => ({ ...current, [menuId]: items }));
        itemsChangeHandlers.set(menuId, handler);
      }
      return handler;
    },
    [itemsChangeHandlers],
  );

  const site = siteQuery.data;
  const menus = menusQuery.data ?? [];
  const pages = pagesQuery.data ?? [];
  const primaryMenu = menus.find((menu) => menu.key === "primary" && menu.isPublished);
  const footerMenu = menus.find((menu) => menu.key === "footer" && menu.isPublished);
  const pagesById = useMemo(
    () => Object.fromEntries(pages.map((page) => [page.id, page])),
    [pages],
  );
  const primaryDraft = useMemo(() => resolveDraft(primaryMenu, drafts), [primaryMenu, drafts]);
  const footerDraft = useMemo(() => resolveDraft(footerMenu, drafts), [footerMenu, drafts]);

  const siteTheme = (site?.theme as SiteTheme | undefined) ?? undefined;
  const [previewPreset, setPreviewPreset] = useState("__site");
  const previewTheme: SiteTheme | undefined = useMemo(() => {
    if (previewPreset === "__site") return siteTheme;
    const tokens = PRESETS[previewPreset];
    return tokens ? { preset: previewPreset, tokens } : siteTheme;
  }, [previewPreset, siteTheme]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        title="Navigation"
        description="Arrange the links in your header and footer, then publish them when they are ready."
        actions={
          <Button onClick={() => setNewOpen((value) => !value)}>
            {newOpen ? <X /> : <Plus />}
            {newOpen ? "Cancel" : "New menu"}
          </Button>
        }
      />

      {newOpen ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            createMut.mutate(
              { key: newKey, label: newLabel },
              {
                onSuccess: () => {
                  setNewOpen(false);
                  setNewKey("primary");
                  setNewLabel("Primary navigation");
                },
              },
            );
          }}
          className="mb-8 rounded-lg border bg-card p-5"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="menu-key">Menu key</Label>
              <Input
                id="menu-key"
                required
                placeholder="primary, footer, or legal"
                value={newKey}
                onChange={(event) => setNewKey(event.target.value)}
                pattern={"^[a-z0-9_\\-]+$"}
                className="font-mono"
              />
              <p className="text-xs text-muted-foreground">
                Use primary for the header or footer for the footer.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="menu-label">Menu name</Label>
              <Input
                id="menu-label"
                required
                placeholder="Primary navigation"
                value={newLabel}
                onChange={(event) => setNewLabel(event.target.value)}
              />
            </div>
          </div>
          {createMut.error ? (
            <p role="alert" className="mt-4 text-sm text-destructive">
              {createMut.error.message}
            </p>
          ) : null}
          <div className="mt-5 flex justify-end border-t pt-4">
            <Button type="submit" disabled={createMut.isPending}>
              {createMut.isPending ? "Creating…" : "Create menu"}
            </Button>
          </div>
        </form>
      ) : null}

      {deleteMut.error ? (
        <p
          role="alert"
          className="mb-6 rounded-lg border border-destructive/25 bg-destructive/5 p-4 text-sm text-destructive"
        >
          {deleteMut.error.message}
        </p>
      ) : null}

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0">
          {menusQuery.isLoading ? (
            <div className="space-y-4" aria-label="Loading menus">
              <div className="h-44 animate-pulse rounded-lg border bg-card" />
              <div className="h-44 animate-pulse rounded-lg border bg-card" />
            </div>
          ) : menusQuery.error ? (
            <div
              role="alert"
              className="rounded-lg border border-destructive/25 bg-destructive/5 p-5 text-sm text-destructive"
            >
              <p className="font-medium">Navigation could not be loaded.</p>
              <p className="mt-1">{menusQuery.error.message}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => menusQuery.refetch()}
              >
                Try again
              </Button>
            </div>
          ) : menus.length === 0 ? (
            <EmptyState
              icon={Menu}
              title="No menus yet"
              description="Create a primary menu to customize your website header, or a footer menu for footer links."
              action={
                <Button onClick={() => setNewOpen(true)}>
                  <Plus />
                  New menu
                </Button>
              }
            />
          ) : (
            <div className="space-y-6">
              {menus.map((menu) => (
                <MenuEditor
                  key={menu.id}
                  menu={menu}
                  pages={pages}
                  onItemsChange={getItemsChangeHandler(menu.id)}
                  onSave={(items) =>
                    replaceFn({ data: { menuId: menu.id, items } }).then(invalidateMenus)
                  }
                  onSetSlot={(slot) =>
                    setMenuSlotFn({ data: { id: menu.id, slot } }).then(invalidateMenus)
                  }
                  onTogglePublished={(isPublished) =>
                    setPublishedFn({ data: { id: menu.id, isPublished } }).then(invalidateMenus)
                  }
                  onDelete={() => {
                    if (confirm(`Delete menu "${menu.label}"?`)) deleteMut.mutate(menu.id);
                  }}
                />
              ))}
            </div>
          )}
        </div>

        <aside
          className="space-y-4 lg:sticky lg:top-20 lg:self-start"
          aria-label="Menu preview controls"
        >
          <ThemePicker
            value={previewPreset}
            onChange={setPreviewPreset}
            sitePresetName={siteTheme?.preset}
          />
          <MenuPreview
            siteName={site?.name ?? "Your site"}
            siteSlug={site?.slug ?? ""}
            theme={previewTheme}
            primaryItems={primaryDraft}
            footerItems={footerDraft}
            primaryAssigned={!!primaryMenu}
            footerAssigned={!!footerMenu}
            pagesById={pagesById}
          />
          <p className="text-xs leading-5 text-muted-foreground">
            The preview includes published menus and your unsaved link changes. Save and publish a
            menu before visitors can see it.
          </p>
        </aside>
      </div>
    </div>
  );
}

function resolveDraft(
  menu: MenuRecord | undefined,
  drafts: Record<string, DraftItem[]>,
): DraftItem[] {
  if (!menu) return EMPTY_DRAFTS;
  const draft = drafts[menu.id];
  if (draft) return draft;
  return menu.items.map((item) => ({
    label: item.label,
    type: (item.type as DraftItem["type"]) ?? "page",
    pageId: item.pageId,
    url: item.url,
    anchor: item.anchor,
    openInNewTab: item.openInNewTab,
  }));
}
const EMPTY_DRAFTS: DraftItem[] = [];

function resolveDraftHref(
  item: DraftItem,
  pagesById: Record<string, { path: string }>,
): string | null {
  if (item.type === "page") {
    if (!item.pageId) return null;
    return pagesById[item.pageId]?.path ?? null;
  }
  if (item.type === "url") return item.url || null;
  if (item.type === "anchor") {
    if (!item.anchor) return null;
    return item.anchor.startsWith("#") ? item.anchor : `#${item.anchor}`;
  }
  return null;
}

const ThemePicker = memo(function ThemePicker({
  value,
  onChange,
  sitePresetName,
}: {
  value: string;
  onChange: (value: string) => void;
  sitePresetName?: string;
}) {
  return (
    <div className="space-y-2 rounded-lg border bg-card p-4">
      <Label htmlFor="preview-theme">Preview theme</Label>
      <NativeSelect
        id="preview-theme"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="__site">Site default{sitePresetName ? ` (${sitePresetName})` : ""}</option>
        {Object.keys(PRESETS).map((key) => (
          <option key={key} value={key}>
            {key}
          </option>
        ))}
      </NativeSelect>
    </div>
  );
});

const MenuPreview = memo(function MenuPreview({
  siteName,
  siteSlug,
  theme,
  primaryItems,
  footerItems,
  primaryAssigned,
  footerAssigned,
  pagesById,
}: {
  siteName: string;
  siteSlug: string;
  theme: SiteTheme | undefined;
  primaryItems: DraftItem[];
  footerItems: DraftItem[];
  primaryAssigned: boolean;
  footerAssigned: boolean;
  pagesById: Record<string, { path: string; title: string }>;
}) {
  const publicHref = siteSlug ? `/s/${siteSlug}` : "#";
  return (
    <section className="overflow-hidden rounded-lg border bg-card" aria-label="Live menu preview">
      <div className="flex items-center justify-between gap-3 border-b bg-muted/30 px-4 py-3">
        <h2 className="text-sm font-semibold">Live preview</h2>
        {siteSlug ? (
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="-mr-2 h-8 px-2 text-muted-foreground"
          >
            <a href={publicHref} target="_blank" rel="noreferrer">
              Open site
              <ExternalLink />
            </a>
          </Button>
        ) : null}
      </div>

      <PreviewSection label="Header" assigned={primaryAssigned} theme={theme}>
        <div
          className="flex items-center justify-between gap-3 border-b px-4 py-3"
          style={{ borderColor: "color-mix(in srgb, var(--site-fg) 10%, transparent)" }}
        >
          <span className="truncate text-xs font-semibold" style={{ color: "var(--site-fg)" }}>
            {siteName}
          </span>
          <nav
            className="flex flex-wrap items-center justify-end gap-1"
            aria-label="Primary menu preview"
          >
            {primaryItems.length === 0 ? (
              <span className="text-[11px]" style={{ color: "var(--site-muted)" }}>
                {primaryAssigned ? "Empty menu" : "No menu"}
              </span>
            ) : (
              primaryItems.map((item, index) => (
                <PreviewLink key={`${item.label}-${index}`} item={item} pagesById={pagesById} />
              ))
            )}
          </nav>
        </div>
        <div className="px-4 py-7 text-center text-[11px]" style={{ color: "var(--site-muted)" }}>
          Page content
        </div>
      </PreviewSection>

      <PreviewSection label="Footer" assigned={footerAssigned} theme={theme}>
        <div
          className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 text-[11px]"
          style={{ color: "var(--site-muted)" }}
        >
          <span>
            © {new Date().getFullYear()} {siteName}
          </span>
          <nav className="flex flex-wrap gap-2" aria-label="Footer menu preview">
            {footerItems.length === 0 ? (
              <span>{footerAssigned ? "Empty menu" : "No menu"}</span>
            ) : (
              footerItems.map((item, index) => (
                <PreviewLink
                  key={`${item.label}-${index}`}
                  item={item}
                  pagesById={pagesById}
                  subtle
                />
              ))
            )}
          </nav>
        </div>
      </PreviewSection>
    </section>
  );
});

function PreviewSection({
  label,
  assigned,
  theme,
  children,
}: {
  label: string;
  assigned: boolean;
  theme: SiteTheme | undefined;
  children: ReactNode;
}) {
  return (
    <div className="border-b last:border-0">
      <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-3">
        <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </span>
        {!assigned ? <Badge variant="secondary">Unpublished</Badge> : null}
      </div>
      <div style={themeToVars(theme)}>{children}</div>
    </div>
  );
}

const PreviewLink = memo(function PreviewLink({
  item,
  pagesById,
  subtle = false,
}: {
  item: DraftItem;
  pagesById: Record<string, { path: string; title: string }>;
  subtle?: boolean;
}) {
  const href = resolveDraftHref(item, pagesById);
  return (
    <span
      className="inline-flex max-w-full items-center gap-1 rounded px-1.5 py-1 text-[11px]"
      style={{
        color: href ? "var(--site-fg)" : "var(--site-muted)",
        backgroundColor: subtle
          ? "transparent"
          : "color-mix(in srgb, var(--site-fg) 6%, transparent)",
        opacity: href ? 1 : 0.7,
      }}
      title={href ?? "Select a destination for this link"}
    >
      <span className="max-w-32 truncate">{item.label || "Untitled link"}</span>
      {!href ? <CircleAlert className="size-3" aria-label="Missing destination" /> : null}
    </span>
  );
});

const MenuEditor = memo(function MenuEditor({
  menu,
  pages,
  onSave,
  onSetSlot,
  onTogglePublished,
  onItemsChange,
  onDelete,
}: {
  menu: MenuRecord;
  pages: Array<{ id: string; title: string; path: string }>;
  onSave: (items: DraftItem[]) => Promise<unknown>;
  onSetSlot: (slot: "primary" | "footer" | "none") => Promise<unknown>;
  onTogglePublished: (isPublished: boolean) => Promise<unknown>;
  onItemsChange: (items: DraftItem[]) => void;
  onDelete: () => void;
}) {
  const [items, setItems] = useState<DraftItem[]>(() => resolveDraft(menu, {}));
  const [saving, setSaving] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);

  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 2500);
    return () => clearTimeout(timer);
  }, [saved]);

  useEffect(() => {
    onItemsChange(items);
    // The parent supplies a stable per-menu handler.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  function markChanged() {
    setSaved(false);
    setError(null);
  }
  function update(index: number, patch: Partial<DraftItem>) {
    markChanged();
    setItems((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
    );
  }
  function remove(index: number) {
    markChanged();
    setItems((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }
  function reorder(from: number, to: number) {
    markChanged();
    setItems((current) => {
      if (from === to || from < 0 || to < 0 || from >= current.length || to >= current.length)
        return current;
      const next = [...current];
      const [moved] = next.splice(from, 1);
      if (!moved) return current;
      next.splice(to, 0, moved);
      return next;
    });
  }
  function addItem(type: DraftItem["type"]) {
    markChanged();
    setItems((current) => [
      ...current,
      {
        label: type === "page" ? (pages[0]?.title ?? "New link") : "New link",
        type,
        pageId: type === "page" ? (pages[0]?.id ?? null) : null,
        url: type === "url" ? "https://" : null,
        anchor: type === "anchor" ? "#section" : null,
        openInNewTab: false,
      },
    ]);
  }
  async function updateSettings(action: () => Promise<unknown>) {
    setSettingsSaving(true);
    setError(null);
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The menu settings could not be saved.");
    } finally {
      setSettingsSaving(false);
    }
  }

  const slot: "primary" | "footer" | "none" =
    menu.key === "primary" ? "primary" : menu.key === "footer" ? "footer" : "none";

  return (
    <section
      className="overflow-hidden rounded-lg border bg-card"
      aria-labelledby={`menu-${menu.id}-title`}
    >
      <header className="border-b bg-muted/30 p-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id={`menu-${menu.id}-title`} className="font-semibold">
                {menu.label}
              </h2>
              <Badge variant={slot === "none" ? "secondary" : "outline"}>
                {slot === "none" ? "Unassigned" : slot}
              </Badge>
              <Badge variant={menu.isPublished ? "success" : "warning"}>
                {menu.isPublished ? "Published" : "Draft"}
              </Badge>
            </div>
            <p className="mt-1 font-mono text-xs text-muted-foreground">{menu.key}</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={onDelete}
          >
            <Trash2 />
            Delete
          </Button>
        </div>

        <div className="mt-4 grid gap-4 border-t pt-4 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-end">
          <div className="space-y-2">
            <Label htmlFor={`menu-slot-${menu.id}`}>Website location</Label>
            <NativeSelect
              id={`menu-slot-${menu.id}`}
              value={slot}
              disabled={settingsSaving}
              onChange={(event) =>
                updateSettings(() => onSetSlot(event.target.value as "primary" | "footer" | "none"))
              }
              className="bg-card"
            >
              <option value="none">Unassigned</option>
              <option value="primary">Primary header</option>
              <option value="footer">Footer</option>
            </NativeSelect>
          </div>
          <Label className="flex h-10 items-center gap-2 text-sm font-normal">
            <Checkbox
              checked={menu.isPublished}
              disabled={settingsSaving}
              onCheckedChange={(checked) =>
                updateSettings(() => onTogglePublished(checked === true))
              }
              aria-label={`Publish ${menu.label}`}
            />
            Published
          </Label>
          <Button
            className="sm:min-w-28"
            disabled={saving || settingsSaving}
            onClick={async () => {
              setSaving(true);
              setSaved(false);
              setError(null);
              try {
                await onSave(items);
                setSaved(true);
              } catch (cause) {
                setError(cause instanceof Error ? cause.message : "The menu could not be saved.");
              } finally {
                setSaving(false);
              }
            }}
          >
            {saved ? <Check /> : null}
            {saving ? "Saving…" : saved ? "Saved" : "Save links"}
          </Button>
        </div>
        {error ? (
          <p role="alert" className="mt-4 text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </header>

      <div className="divide-y">
        {items.length === 0 ? (
          <div className="px-5 py-8 text-center">
            <p className="text-sm font-medium">This menu is empty</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Add a page, web address, or section link below.
            </p>
          </div>
        ) : (
          items.map((item, index) => (
            <div
              key={index}
              draggable
              onDragStart={(event) => {
                setDragIdx(index);
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", String(index));
              }}
              onDragOver={(event) => {
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                if (dragOver !== index) setDragOver(index);
              }}
              onDrop={(event) => {
                event.preventDefault();
                const from = dragIdx ?? Number(event.dataTransfer.getData("text/plain"));
                if (!Number.isNaN(from)) reorder(from, index);
                setDragIdx(null);
                setDragOver(null);
              }}
              onDragEnd={() => {
                setDragIdx(null);
                setDragOver(null);
              }}
              className={`p-4 transition-colors ${dragOver === index && dragIdx !== index ? "bg-accent/60" : ""} ${dragIdx === index ? "opacity-50" : ""}`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-1">
                  <GripVertical
                    className="size-4 cursor-grab text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span className="text-xs font-medium text-muted-foreground">
                    Link {index + 1}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    onClick={() => reorder(index, index - 1)}
                    disabled={index === 0}
                    aria-label={`Move link ${index + 1} up`}
                  >
                    <ArrowUp />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    onClick={() => reorder(index, index + 1)}
                    disabled={index === items.length - 1}
                    aria-label={`Move link ${index + 1} down`}
                  >
                    <ArrowDown />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => remove(index)}
                    aria-label={`Remove link ${index + 1}`}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>

              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor={`menu-${menu.id}-label-${index}`}>Label</Label>
                  <Input
                    id={`menu-${menu.id}-label-${index}`}
                    value={item.label}
                    onChange={(event) => update(index, { label: event.target.value })}
                    placeholder="About us"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`menu-${menu.id}-type-${index}`}>Link type</Label>
                  <NativeSelect
                    id={`menu-${menu.id}-type-${index}`}
                    value={item.type}
                    onChange={(event) =>
                      update(index, { type: event.target.value as DraftItem["type"] })
                    }
                  >
                    <option value="page">Website page</option>
                    <option value="url">External web address</option>
                    <option value="anchor">Page section</option>
                  </NativeSelect>
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor={`menu-${menu.id}-destination-${index}`}>Destination</Label>
                  {item.type === "page" ? (
                    <NativeSelect
                      id={`menu-${menu.id}-destination-${index}`}
                      value={item.pageId ?? ""}
                      onChange={(event) => update(index, { pageId: event.target.value || null })}
                    >
                      <option value="">Select a page</option>
                      {pages.map((page) => (
                        <option key={page.id} value={page.id}>
                          {page.title} ({page.path})
                        </option>
                      ))}
                    </NativeSelect>
                  ) : (
                    <Input
                      id={`menu-${menu.id}-destination-${index}`}
                      value={item.type === "url" ? (item.url ?? "") : (item.anchor ?? "")}
                      onChange={(event) =>
                        update(
                          index,
                          item.type === "url"
                            ? { url: event.target.value }
                            : { anchor: event.target.value },
                        )
                      }
                      placeholder={item.type === "url" ? "https://example.com" : "#section"}
                      className="font-mono text-xs"
                    />
                  )}
                </div>
              </div>
              <Label className="mt-4 flex items-center gap-2 text-sm font-normal text-muted-foreground">
                <Checkbox
                  checked={item.openInNewTab}
                  onCheckedChange={(checked) => update(index, { openInNewTab: checked === true })}
                />
                Open in a new tab
              </Label>
            </div>
          ))
        )}
      </div>

      <footer className="flex flex-wrap gap-2 border-t bg-muted/20 p-4">
        <Button type="button" variant="outline" size="sm" onClick={() => addItem("page")}>
          <Plus />
          Page link
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => addItem("url")}>
          <Plus />
          External link
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => addItem("anchor")}>
          <Plus />
          Section link
        </Button>
      </footer>
    </section>
  );
});
